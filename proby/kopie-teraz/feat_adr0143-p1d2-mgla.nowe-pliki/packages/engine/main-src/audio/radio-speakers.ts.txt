import type { AudioListenerPose, MusicMood, Vec3 } from "@seki/core";
import { type ChunkDef, SCENE_RADIOS, type SceneRadio, WORLD_CHUNKS } from "@seki/sim";
import { nearRing } from "./near-ring";
import type { RadioStationId } from "./radio-stations";
import { emitterMix } from "./spatial";

/**
 * Diegetic radio (ADR-0036): a speaker in the door of every bar, karaoke and some shops, found by
 * the label of their neon in the world's content. Each venue plays its own station.
 */
export const VENUE_STATIONS: Readonly<Record<string, RadioStationId>> = {
  BAR: "drift",
  "NEON KOI": "drift",
  PACHINKO: "drift",
  PACHI: "drift",
  KARAOKE: "yoru",
  SAKE: "yoru",
  TAKO: "yoru",
  RAMEN: "tessen",
  DENKI: "tessen",
};

export interface RadioSpeaker {
  readonly position: Vec3;
  readonly station: RadioStationId;
  readonly label: string;
}

/** Height of the speaker over the street: above the door, under the sign. */
const SPEAKER_HEIGHT = 2.4;
/** The speaker hangs this far under the bottom of its sign. */
const SPEAKER_DROP = 0.4;

/** The station a scene's speaker plays by its venue's kind (`SCENE_RADIOS`): street food the news, bars the night drive. */
export const VENUE_KIND_STATIONS: Readonly<Record<string, RadioStationId>> = {
  "fast-food": "tessen",
  restaurant: "yoru",
  cafe: "yoru",
  bar: "drift",
  pub: "drift",
  club: "drift",
};

/** The scenes' speakers (no entity: at the doors of the map's venues whose signs the renderer hangs), with a station. */
export const sceneSpeakers = (radios: readonly SceneRadio[] = SCENE_RADIOS): RadioSpeaker[] =>
  radios.flatMap((r) => {
    const station = VENUE_KIND_STATIONS[r.kind];
    return station ? [{ position: r.at, station, label: r.label }] : [];
  });

/** A chunk's speakers, one per venue sign of its own. */
const speakersOf = (chunk: ChunkDef): RadioSpeaker[] =>
  chunk.props.flatMap((p) => {
    if (p.view.kind !== "neon" || !p.view.label) return [];
    const station = VENUE_STATIONS[p.view.label];
    // Under the sign, over the door (the signs hang a metre or two above the speakers).
    const y = Math.max(p.center.y - p.view.size.y / 2 - SPEAKER_DROP, p.center.y - SPEAKER_HEIGHT);
    return station ? [{ position: { x: p.center.x, y, z: p.center.z }, station, label: p.view.label }] : [];
  });

/**
 * Speakers of every chunk (or the ones given), one per venue sign, and the scenes' own (`sceneSpeakers`): the whole
 * city, read at once, for the tests and the tools; the game hears those round the listener (`chunkSpeakers`).
 */
export const radioSpeakers = (chunks: readonly ChunkDef[] = WORLD_CHUNKS, radios: readonly SceneRadio[] = SCENE_RADIOS): RadioSpeaker[] => [...chunks.flatMap(speakersOf), ...sceneSpeakers(radios)];

/** The speakers round a place (the listener's): the same array while the chunks round it stay the same. */
export type SpeakersAt = (at: Vec3) => readonly RadioSpeaker[];

/**
 * The speakers per chunk (ADR-0115 C2): those of the chunks in the scenery's near ring round the listener, with its
 * hysteresis, each chunk's found once from its signs, in the table's order, and the scenes' own (a short list of the
 * map's venues, not per chunk). A speaker is heard within `SPEAKER_MAX` (24 m), far inside the ring (700 m), so the
 * station heard is the one of the whole city; the rest of the city's chunks are not read.
 * Pattern: Spatial Partition (Nystrom) over the chunks, the listener as the streaming source (World Partition).
 */
export const chunkSpeakers = (chunks: readonly ChunkDef[] = WORLD_CHUNKS, radios: readonly SceneRadio[] = SCENE_RADIOS): SpeakersAt => {
  const byChunk = new Map<string, readonly RadioSpeaker[]>();
  const ring = nearRing();
  let scenes: readonly RadioSpeaker[] | null = null;
  let speakers: readonly RadioSpeaker[] = [];
  return (at) => {
    const want = ring(at, chunks);
    if (!want) return speakers;
    scenes ??= sceneSpeakers(radios);
    speakers = [
      ...chunks.flatMap((c) => {
        if (!want.has(c.id)) return [];
        let mine = byChunk.get(c.id);
        if (!mine) byChunk.set(c.id, (mine = speakersOf(c)));
        return mine;
      }),
      ...scenes,
    ];
    return speakers;
  };
};

/** Distance at which a speaker is loudest, and beyond which it is silent (a small speaker in a doorway). */
export const SPEAKER_REF = 3;
export const SPEAKER_MAX = 24;

export interface SpeakerMix {
  readonly station: RadioStationId;
  readonly gain: number;
  readonly pan: number;
}

/** The station the listener hears from the speakers: the loudest one, with its level and pan. */
export const speakerMix = (pose: AudioListenerPose, speakers: readonly RadioSpeaker[]): SpeakerMix | null => {
  let best: SpeakerMix | null = null;
  const stations = new Set(speakers.map((s) => s.station));
  for (const station of stations) {
    const mix = emitterMix(pose, speakers.filter((s) => s.station === station).map((s) => ({ position: s.position, level: 1 })), SPEAKER_REF, SPEAKER_MAX);
    if (mix.gain > 0.01 && (!best || mix.gain > best.gain)) best = { station, gain: mix.gain, pan: mix.pan };
  }
  return best;
};

/**
 * How loud the score and the radio play (0..1 each). A station picked by the player replaces
 * the score while exploring; a fight brings the score back and lowers the radio. Without a
 * station of her own, a nearby speaker plays over a lowered score. Dialogue ducks both, since
 * the radio runs on the music bus.
 */
export const radioMix = (mood: MusicMood, own: RadioStationId | null, speaker: number): { score: number; radio: number } => {
  const fight = mood === "combat" || mood === "overdrive";
  if (own) return fight ? { score: 1, radio: 0.3 } : { score: 0, radio: 1 };
  const s = Math.max(0, Math.min(1, speaker));
  return { score: 1 - (fight ? 0.2 : 0.65) * s, radio: s * (fight ? 0.4 : 1) };
};
