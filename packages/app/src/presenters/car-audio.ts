import { type AudioCue, type DomainEvents, type EngineSound, type EntityId, type Vec3, propulsionOf, vehicleSpec } from "@seki/core";
import { SENSOR_RANGE, type Simulation, carKmh, carSkid, drivenCar, rearGap } from "@seki/sim";

/** Where she is with the car she drives (ADR-0097). */
type Seat = "out" | "entering" | "in" | "exiting";

/**
 * The sounds of a change of seat: the door as she opens and shuts it, the engine stopped as she gets out.
 * Seated she hears no starter (user's notes of 21.11): the engine runs, and its revs rise a moment (`BLIP`).
 */
const CHANGES: Readonly<Record<`${Seat}>${Seat}`, readonly AudioCue[]>> = {
  "out>out": [],
  "out>entering": ["car-door-open"],
  "out>in": ["car-door-close"],
  "out>exiting": ["car-door-open"],
  "entering>out": ["car-door-close"],
  "entering>entering": [],
  "entering>in": ["car-door-close"],
  "entering>exiting": ["car-door-open"],
  "in>out": ["engine-stop", "car-door-open", "car-door-close"],
  "in>entering": [],
  "in>in": [],
  "in>exiting": ["engine-stop", "car-door-open"],
  "exiting>out": ["car-door-close"],
  "exiting>entering": [],
  "exiting>in": ["car-door-close"],
  "exiting>exiting": [],
};

/** Where the sounds go: one-shot cues and the audio adapter's engine loop (`SynthAudio.engine`). */
export interface CarAudioPorts {
  play(cue: AudioCue): void;
  readonly engine?: { set(engine: EngineSound | null): void };
}

/**
 * The car she drives as heard (ADR-0097), read once a frame from the simulation: the doors and
 * the engine's stop at the changes of her seat (getting in sounds when she reaches the door, as
 * `VehicleEntered` marks it since 3.12; getting out when she opens the door), and while
 * she sits at the wheel the engine's revs and throttle for its loop, a blip of the throttle as she
 * sits down. A state machine
 * over the seat, as the HUD's parts read the frame (`VehicleHud`).
 */
export class CarAudio {
  private seat: Seat = "out";
  private car: EntityId | null = null;
  /** Seconds since she sat down at the wheel, while the blip of the revs runs; null after it. */
  private blip: number | null = null;
  /** The gear last frame, for its change's clunk; null out of the car. */
  private gear: number | null = null;
  /** Seconds to the parking sensor's next beep while she backs towards something; null with nothing behind. */
  private beep: number | null = null;
  /** The running game's session, a new one after a load or a new game; null before the first frame. */
  private session: Simulation["session"] | null = null;
  /** The car she sits in (or last sat in) has no engine: a car on repulsors. */
  private engineless = false;

  constructor(private readonly audio: CarAudioPorts) {}

  /**
   * One rendered frame, `dt` seconds after the last. With the clock standing (`running` false: the pause,
   * a menu, the title, death) the car is silent, and she is still where she was as it goes on (G-1876).
   */
  frame(sim: Pick<Simulation, "session" | "world">, dt: number, running: boolean): void {
    if (!running) {
      this.audio.engine?.set(null);
      this.beep = null;
      return;
    }
    const s = sim.session;
    // On her way to the door she is still out: its sound comes as it goes up (3.12).
    const seat: Seat = s.driving === null || (s.carAct?.walk?.length ?? 0) > 0 ? "out" : s.carAct?.kind === "enter" ? "entering" : s.carAct?.kind === "exit" ? "exiting" : "in";
    // Another game (a load, a new game) is no change of seat: she is where it has her, without a sound (G-1883).
    if (s !== this.session) this.take(s, seat);
    // Another car starts from outside it.
    const from = s.driving !== null && s.driving !== this.car && this.seat !== "out" ? "out" : this.seat;
    const car = drivenCar(sim);
    if (car) this.engineless = propulsionOf(car.model) === "hover";
    // A car on repulsors has no engine to stop (ADR-0116 stage 3): its doors only.
    for (const cue of CHANGES[`${from}>${seat}`]) if (!(cue === "engine-stop" && this.engineless)) this.audio.play(cue);
    if (seat === "in" && from !== "in") this.blip = 0;
    else if (this.blip !== null) this.blip += Math.max(0, dt);
    if (this.blip !== null && (seat !== "in" || this.blip > BLIP.length)) this.blip = null;
    this.seat = seat;
    this.car = s.driving;
    const engine = seat === "in" ? engineOf(sim) : null;
    this.audio.engine?.set(engine && this.blip !== null ? blipped(engine, this.blip) : engine);
    this.gearbox(seat === "in" ? drivenCar(sim) : null);
    this.sensor(sim, seat === "in" ? drivenCar(sim) : null, dt);
  }

  /** The game that is on now, with her seat in it. */
  private take(session: Simulation["session"], seat: Seat): void {
    this.session = session;
    this.seat = seat;
    this.car = session.driving;
    this.blip = null;
    this.gear = null;
    this.beep = null;
  }

  /** The gearbox's clunk as the gear changes (automatic or hers), none as she sits down. */
  private gearbox(car: { readonly gear: number } | null): void {
    const gear = car?.gear ?? null;
    if (gear !== null && this.gear !== null && gear !== this.gear) this.audio.play("car-shift");
    this.gear = gear;
  }

  /** The parking sensor in reverse: beeps faster the nearer what is behind, one tone touching it. */
  private sensor(sim: Pick<Simulation, "session" | "world">, car: Parameters<typeof rearGap>[1] | null, dt: number): void {
    const gap = car && car.gear < 0 ? rearGap(sim.world as Parameters<typeof rearGap>[0], car) : null;
    const every = gap === null ? null : beepInterval(gap);
    if (every === null) {
      this.beep = null;
      return;
    }
    this.beep = this.beep === null ? 0 : Math.min(this.beep, every) - Math.max(0, dt);
    if (this.beep <= 0) {
      this.audio.play("car-sensor");
      this.beep = every;
    }
  }
}

/** The parking sensor's beat (s between beeps) for the gap behind (m): from `SENSOR_RANGE` slow, faster nearer, one tone under `SENSOR_SOLID`. */
export const SENSOR_SOLID = 0.3;
export const beepInterval = (gap: number): number | null => {
  if (gap > SENSOR_RANGE) return null;
  if (gap <= SENSOR_SOLID) return 0.08;
  return 0.12 + ((gap - SENSOR_SOLID) / (SENSOR_RANGE - SENSOR_SOLID)) * (0.6 - 0.12);
};

/** The engine of the car she drives: its revs from idle to the limiter, its throttle; null with no car. */
/**
 * The energies (J) of her car's hits for the sedan's 1350 kg (the user's request of 22.11: taps, impacts,
 * crashes): under `BUMP_ENERGY` a tap (to about 12 km/h into a wall), a bump to `CRASH_ENERGY` (some
 * 24 km/h), a crash to `HEAVY_ENERGY` (some 48 km/h), past it a heavy crash with its glass going.
 */
export const BUMP_ENERGY = 8_000;
export const CRASH_ENERGY = 30_000;
export const HEAVY_ENERGY = 120_000;

/** The sound of her car hitting something, by the kinetic energy taken out of it. */
export const hitCue = (energy: number): AudioCue =>
  energy >= HEAVY_ENERGY ? "car-crash-heavy" : energy >= CRASH_ENERGY ? "car-crash" : energy >= BUMP_ENERGY ? "car-bump" : "car-tap";

/**
 * Another's crash (two of Tessen's cars, one into a wall, ADR-0116 stage 6e) farther from her than this (m) is not
 * heard (G-1827): its cue has no place (`AudioPort.play`), so it would sound as hers; the engine's emitters fall
 * silent at 30 m too (`emitterMix`).
 */
export const CRASH_HEARD = 30;

/** Is the hit heard: one of the car she drives (`mine`) always, another's within `CRASH_HEARD` of her (`her`), any without her place. */
export const crashHeard = (e: DomainEvents["VehicleHit"], mine: EntityId | null, her: Vec3 | null): boolean => {
  if (mine !== null && (e.vehicleId === mine || e.other === mine)) return true;
  if (her === null) return true;
  return Math.hypot(e.at.x - her.x, e.at.y - her.y, e.at.z - her.z) <= CRASH_HEARD;
};

/** The speed (km/h) from which the tyres' slide is heard in full. */
export const SQUEAL_PACE = 20;

export const engineOf = (sim: Pick<Simulation, "session" | "world">): EngineSound | null => {
  const car = drivenCar(sim);
  // A wreck's engine is dead (ADR-0097 §5): no loop. A car on repulsors has no engine, gears or tyres
  // (ADR-0116 stage 3): its drive is heard as its repulsors' hum (`hoversHeard`), not as a car's engine.
  if (!car || car.damage >= 1 || propulsionOf(car.model) === "hover") return null;
  const { idle, limiter } = vehicleSpec(car.model).engine;
  // The tyres' slide for their squeal, none at a walking pace (a slip angle at a crawl is no slide).
  const pace = Math.min(1, Math.abs(carKmh(car)) / SQUEAL_PACE);
  // Its speed over the road for the tyres' roll and the wind; its slide along a wall it touches for the scrape and sparks.
  return { rpm: Math.min(1, Math.max(0, (car.rpm - idle) / (limiter - idle))), throttle: car.controls.throttle, skid: carSkid(car) * pace, speed: Math.abs(carKmh(car)) / 3.6, scrape: car.scrape ?? 0 };
};

/** The blip as she sits down: the revs up to `peak` of the range in `rise` seconds, back down with time constant `fall`, over in `length`. */
export const BLIP = { peak: 0.45, rise: 0.15, fall: 0.25, length: 1.2 } as const;

/** The engine with the blip `t` seconds after she sat down laid over it: the revs and the pedal, whichever is higher. */
export const blipped = (e: EngineSound, t: number): EngineSound => {
  const k = t < BLIP.rise ? t / BLIP.rise : Math.exp(-(t - BLIP.rise) / BLIP.fall);
  return { rpm: Math.max(e.rpm, BLIP.peak * k), throttle: Math.max(e.throttle, k) };
};
