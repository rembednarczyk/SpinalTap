import type { MusicMood } from "@seki/core";
import type { AmbientScape } from "./ambience";
import type { AudioContextHost } from "./audio-context-host";
import type { LayeredMusic } from "./layered-music";
import type { RadioPlayer } from "./radio";
import type { RadioStationId } from "./radio-stations";
import type { RoomScape } from "./room-scape";
import type { RoomMix } from "./room-sound-map";
import type { EmitterMix } from "./spatial";
import type { SynthVoices } from "./synth-voices";
import type { W3Scape } from "./w3-scape";
import type { W3Mix } from "./w3-sound-map";

/**
 * What the mix is doing, for tests and the debug overlay (ADR-0031: read-outs kept out of
 * `SynthAudio`'s methods, G-1048). Pattern: a read-only inspection view beside a facade.
 */
export interface AudioProbe {
  /** Voices currently held in the pool. */
  readonly voiceCount: number;
  /**
   * Last positional mix of the neon hum and steam, W-3's soundscape (ADR-0082 stage 4): built or not, what the listener
   * hears of it and how loud the street is under its roof; and the rooms' things (§17).
   */
  readonly positional: {
    readonly hum: EmitterMix;
    readonly steam: EmitterMix;
    readonly sector: { readonly active: boolean; readonly mix: W3Mix; readonly street: number };
    readonly rooms: { readonly active: boolean; readonly mix: RoomMix };
  };
  /** The score's mood now. */
  readonly currentMood: MusicMood;
  /** The station heard right now: her own, a speaker's nearby, or none. */
  readonly radioAudible: RadioStationId | null;
}

/** The parts of the mix the probe reads. */
export interface ProbedParts {
  readonly host: AudioContextHost;
  readonly voices: SynthVoices;
  readonly ambient: AmbientScape;
  readonly music: LayeredMusic;
  readonly radio: RadioPlayer;
  readonly w3: W3Scape;
  readonly rooms: RoomScape;
}

/** A live view of the parts: every read is of the mix as it is now. */
export const audioProbe = (p: ProbedParts): AudioProbe => ({
  get voiceCount() {
    return p.voices.size;
  },
  get positional() {
    return { ...p.ambient.positional, sector: { active: p.w3.active, mix: p.w3.mix, street: p.ambient.streetLevel }, rooms: { active: p.rooms.active, mix: p.rooms.mix } };
  },
  get currentMood() {
    return p.music.moodAt(p.host.graph?.ctx.currentTime ?? 0);
  },
  get radioAudible() {
    return p.radio.audible;
  },
});
