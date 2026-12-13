import type { RadioStationId } from "../world/wave2";
import type { LightningStrike } from "../world/lightning";
import type { Weather } from "../world/weather";
import type { Vec3 } from "../math/vec3";
import type { AudioCue } from "./types";

export interface AudioPort {
  play(cue: AudioCue): void;
  stopAll(): void;
  /** The sky over the city now (ADR-0112): the street's rain plays as hard as it falls; a strike's thunder comes after its delay. */
  setWeather?(weather: Weather, strike?: LightningStrike): void;
  /**
   * The metro's ride (ADR-0036), from `MetroDeparted` (true) to `MetroArrived` or a load (false), as
   * `RenderPort.setMetroRide`: the player is off the street, so the street's rain, thunder and
   * traffic stay above (G-1048).
   */
  setMetroRide?(riding: boolean): void;
}

/** Musical situation. The adapter crossfades music layers between moods. */
export type MusicMood = "explore" | "combat" | "overdrive" | "dialog";

/**
 * Mixer buses with their own volume. `master` scales all of them. `dialogue` carries spoken
 * lines and `radio` the stations (ADR-0060 stage 1); music and radio duck under speech.
 */
export type AudioBus = "master" | "music" | "sfx" | "ambience" | "dialogue" | "radio";

/** Where the player hears the world from. Sent once per rendered frame. */
export interface AudioListenerPose {
  readonly position: Vec3;
  /** Rotation around Y in radians, same convention as `Transform.yaw`. */
  readonly yaw: number;
  /** Horizontal speed of the player in m/s; drives footsteps. */
  readonly speed: number;
  /**
   * Her feet coming down in the picture since the last pose (user notes of 18.11). Given, the
   * footsteps go with them; absent (no figure drawn), the footsteps keep their own clock.
   */
  readonly footfalls?: number;
  /**
   * Her step as her body makes it (ADR-0013, dopisek 13.12): the gait she moves in and the stats and
   * clothes behind it. Absent (no character yet), the footsteps follow the speed alone.
   */
  readonly step?: FootstepProfile;
}

/** How she moves: crouched and quiet, her own pace, or a sprint. */
export type FootstepGait = "sneak" | "walk" | "sprint";

/**
 * One footstep from the character's base parameters (ADR-0013, dopisek 13.12), built by the
 * simulation and only heard by the audio: nothing here is a sound setting.
 */
export interface FootstepProfile {
  readonly gait: FootstepGait;
  /** Her speed in this gait (m/s): the walk speed of her stats times the gait's multiplier. */
  readonly speed: number;
  /** Metres one step covers at that speed. */
  readonly stride: number;
  /** Her mass with the armour she wears over her unarmoured body (1). */
  readonly mass: number;
  /** Her speed in this gait over the base sprint (1 for the unarmoured character's sprint). */
  readonly pace: number;
}

/**
 * The engine of the car the player drives (ADR-0097), sent to the audio adapter's engine once per
 * rendered frame while she drives: `rpm` its revs as a share from idle (0) to the limiter (1), `throttle` the pedal 0..1,
 * `skid` how hard its tyres slide (0 gripping .. 1 a full slide, none at a walking pace) for their squeal;
 * `speed` its speed over the road (m/s) for the tyres' roll and the wind; `scrape` how fast its body slides
 * along a wall it touches (m/s, 0 off it) for the scrape and the sparks (recorded loops, 22.11).
 */
export interface EngineSound {
  readonly rpm: number;
  readonly throttle: number;
  readonly skid?: number;
  readonly speed?: number;
  readonly scrape?: number;
}

/**
 * Continuous audio state (ADR-0013): music mood, listener for positional ambience and
 * footsteps, bus volumes for the settings screen. Separate from `AudioPort` so one-shot cues
 * stay a one-method contract and fakes in tests stay trivial.
 */
export interface AudioScenePort {
  setMood(mood: MusicMood): void;
  setListener(pose: AudioListenerPose): void;
  /** Linear volume 0..1; values outside are clamped. */
  setVolume(bus: AudioBus, value: number): void;
  getVolume(bus: AudioBus): number;
  /** Radio on its own bus (ADR-0036, ADR-0060); null switches it off. Dialogue ducks it like music. */
  setRadioStation?(id: RadioStationId | null): void;
  /**
   * Plays a voiced line by its key on the dialogue bus (ADR-0060), replacing the line still
   * speaking. A key without a recording is not an error: the subtitle stays on its own.
   */
  playLine?(key: string): void;
  /** Cuts the line being spoken (a skipped or closed conversation). */
  stopLine?(): void;
}
