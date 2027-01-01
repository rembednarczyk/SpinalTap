import type { AudioListenerPose } from "@seki/core";
import { interiorAt, metroHallAt } from "@seki/sim";
import type { FileRetries } from "../file-retry";
import type { AmbientScape } from "./ambience";
import type { Graph } from "./audio-graph";
import { footstepVoice } from "./footstep-voice";
import { FootstepClock } from "./footsteps";
import type { LayeredMusic } from "./layered-music";
import type { RadioPlayer } from "./radio";
import type { RoomScape } from "./room-scape";
import { DEFAULT_POSE } from "./spatial";
import type { SynthVoices } from "./synth-voices";
import type { W3Scape } from "./w3-scape";
import { type W3Place, W3_STREET_LEVEL } from "./w3-sound-map";

/**
 * How much of the street (rain, thunder, traffic, the neon's hum) comes through a room's walls and
 * glass (G-1048): Alchemia's gallery, the old town's rooms and shops, Tessen's office. Between W-3's
 * hall (0.3) and its office (0.5). Pattern: the occlusion of an ambience bed by the listener's room,
 * as game audio ducks the outside in interiors.
 */
export const INDOOR_STREET_LEVEL = 0.35;

/**
 * How much of the street comes down to the metro's car (G-1048, ADR-0036): the tunnel under the city,
 * the rain and the traffic left above, a strike's thunder a murmur through the ground.
 */
export const METRO_STREET_LEVEL = 0.1;

/**
 * The street's level where the listener is: in the metro's car the tunnel's, W-3's by its place there
 * (its hall, basement and office keep their own levels), a room's under its roof elsewhere (a metro
 * station's hall too, G-1061), else the full street.
 */
export const streetLevelAt = (pose: AudioListenerPose, w3Place: W3Place, riding = false): number =>
  riding ? METRO_STREET_LEVEL : w3Place !== "outside" ? W3_STREET_LEVEL[w3Place] : interiorAt(pose.position) || metroHallAt(pose.position) ? INDOOR_STREET_LEVEL : 1;

/** The looping parts of the mix that the scheduler drives. */
export interface SoundscapeParts {
  readonly voices: SynthVoices;
  readonly ambient: AmbientScape;
  readonly music: LayeredMusic;
  readonly radio: RadioPlayer;
  readonly w3: W3Scape;
  /** The rooms' steady sounds from their things (§17). */
  readonly rooms: RoomScape;
  /** When to ask again for the recordings lost to the connection (G-2130). */
  readonly files: FileRetries;
}

/**
 * The scheduler steps of the soundscape (ADR-0013): score and radio, ambience and footsteps,
 * W-3's sectors (ADR-0082 stage 4), all following the listener pose. Owns the pose, the gait and
 * the time of the last step.
 */
export class SoundscapeClock {
  private readonly steps = new FootstepClock();
  private lastTick = 0;
  private pose: AudioListenerPose = DEFAULT_POSE;
  /** In the metro's car (ADR-0036): the player is off the street, her last pose the platform she left. */
  private riding = false;
  /** The world stands (`hold`). */
  private held = false;

  constructor(private readonly parts: SoundscapeParts) {
    parts.radio.updateListener(this.pose);
  }

  /** New listener pose; positional ambience follows at once when the graph exists. */
  setPose(pose: AudioListenerPose, g: Graph | null): void {
    this.pose = pose;
    if (pose.footfalls !== undefined) this.steps.feel(pose.footfalls);
    this.parts.radio.updateListener(pose);
    if (!g) return;
    const now = g.ctx.currentTime;
    this.parts.ambient.updatePositional(pose, now, false);
    this.parts.w3.update(pose, now);
    this.parts.rooms.update(pose, now);
    // Under W-3's roof and in a room the street's rain and traffic come through dull (G-1048).
    this.parts.ambient.setStreetLevel(streetLevelAt(pose, this.parts.w3.place, this.riding), now);
  }

  /** The metro's ride begins (true) or ends (false): the street goes quiet in the tunnel and comes back on the platform. */
  setRiding(riding: boolean, g: Graph | null): void {
    this.riding = riding;
    if (g) this.parts.ambient.setStreetLevel(streetLevelAt(this.pose, this.parts.w3.place, riding), g.ctx.currentTime);
  }

  /**
   * The world on the screen stands (a pause, G-1941) or goes on: standing, what its things sound one by one (a car
   * passing, W-3's arms and steam, a room's drips) is put off, not made up for; the rain, the loops and the music play on.
   */
  hold(on: boolean): void {
    this.held = on;
  }

  /** Starts rain, traffic, neon hum, steam and the music loop. Idempotent. */
  start(g: Graph): void {
    const { ambient, music } = this.parts;
    const now = g.ctx.currentTime;
    ambient.start(g);
    if (music.start(now)) ambient.resetSchedule(now);
    this.lastTick = now;
    music.refresh(g, now);
    ambient.updatePositional(this.pose, now, true);
    this.parts.w3.update(this.pose, now, true);
    this.parts.rooms.update(this.pose, now);
    ambient.setStreetLevel(streetLevelAt(this.pose, this.parts.w3.place, this.riding), now);
  }

  /** One scheduler step. */
  tick(g: Graph): void {
    const { voices, ambient, music, radio } = this.parts;
    const now = g.ctx.currentTime;
    const since = Math.max(0, now - this.lastTick);
    this.parts.files.update(since);
    const dt = Math.min(0.25, since);
    const held = this.held ? since : 0;
    this.lastTick = now;
    voices.prune(now);
    music.refresh(g, now);
    const mood = music.moodAt(now);
    music.setScore(g, radio.scoreLevel(mood), now);
    music.schedule(g, now);
    // Like the score, the radio plays once the soundscape runs (autoStart or startAmbience).
    if (music.running) radio.schedule(g, now, mood);
    ambient.tick(g, now, held);
    if (music.running) {
      this.parts.w3.tick(g, now, held);
      this.parts.rooms.tick(g, now, held);
    }
    // Her step as her body makes it (ADR-0013, dopisek 13.12): its gap, loudness, pitch and timbre.
    const step = footstepVoice(this.pose.step, this.pose.speed);
    const n = this.steps.take(this.pose.speed, dt, now, step.interval);
    for (let i = 0; i < n; i++) voices.footstep(g, now + 0.01 + i * 0.05, this.pose.speed, step, this.steps);
  }
}
