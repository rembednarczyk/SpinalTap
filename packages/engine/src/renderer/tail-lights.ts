import type { EntityId, Transform } from "@seki/core";
import { REAR_AS_BUILT, type RearLamps } from "./tail-lamps";

/**
 * The street cars' rear lamps (ADR-0134 stage 2), read off their motion as the renderer gets it (the simulation's speed,
 * `Transform.ownSpeed` where it gives one, else `Transform.speed`; its way along the car's axis out of two transforms in a row): the stop lamps light while
 * the speed along the car's axis drops faster than BRAKE_DECEL, and stay lit while the car stands after it (a car in
 * a queue holds its brake), out once it pulls away; the reversing lamp while it goes backwards. At night the rear
 * position lamps glow at POSITION_LEVEL, the stops at full: two levels of the one `taillight` role. By day (the
 * dipped beam off, daytime running lamps at the front, art. 51 ust. 2 PoRD) the position lamps are out. Pure
 * arithmetic, no Babylon.
 */

/** m/s²: the speed along the axis dropping faster than this lights the stops. */
export const BRAKE_DECEL = 1;
/** m/s²: lit, the stops go out once it drops slower than this (hysteresis: a car easing off does not blink). */
export const BRAKE_RELEASE = 0.5;
/** m/s: slower than this a car stands; one that stands holds its stops. */
export const STANDING = 0.3;
/** m/s²: a standing car speeding up faster than this pulls away: its stops go out. */
export const PULL_AWAY = 0.2;
/** m/s backwards (along its axis) for the reversing lamp: above the jitter of a car at rest. */
export const REVERSING = 0.1;
/** m: a move along its axis shorter than this between two frames tells nothing of which way it goes. */
const STILL = 1e-4;
/** s: the time constant of the smoothed speed and of its change. */
export const SMOOTH = 0.12;
/** The rear position lamps' share of full at night (the stops are full). */
export const POSITION_LEVEL = 0.35;

/** A car's rear lamps: where it was, which way it goes, its smoothed speed along its axis (null till known), its change. */
export interface TailState {
  x: number;
  z: number;
  back: boolean;
  speed: number | null;
  accel: number;
  braking: boolean;
}

/** A car first seen at `x, z`: nothing known of its speed, its stops out. */
export const tailsAt = (x: number, z: number): TailState => ({ x, z, back: false, speed: null, accel: 0, braking: false });

/**
 * Moves a car's rear lamps `dt` s on to its place `x, z`, heading `yaw` (front `(sin yaw, cos yaw)`, the frame of
 * `placeTemplate`) and the simulation's speed `speed` (m/s, `Transform.speed`: its step's, so a frame whose steps the
 * loop cut short reads no braking); which way it goes from its move along its axis (kept while it stands). A speed seen at
 * the world's time scale reads its change as braking (the scanner's 0.6, the traffic's clock back from its hurry 1.3 to 1:
 * stops lit some 0.7 s, G-1773), so `TailLights` steps a street car on its own speed. A null `dt` (the reference frame, a world stepped by hand) forgets the speed: no stop
 * and no reversing lamp, so a still is the same however long its frames took. Returns the state.
 */
export const stepTails = (s: TailState, x: number, z: number, yaw: number, speed: number, dt: number | null): TailState => {
  if (dt === null) {
    Object.assign(s, tailsAt(x, z));
    return s;
  }
  const along = (x - s.x) * Math.sin(yaw) + (z - s.z) * Math.cos(yaw);
  if (Math.abs(along) > STILL) s.back = along < 0;
  s.x = x;
  s.z = z;
  const v = s.back ? -Math.abs(speed) : Math.abs(speed);
  if (s.speed === null) {
    s.speed = v;
    return s;
  }
  if (dt <= 0) return s;
  const k = 1 - Math.exp(-dt / SMOOTH);
  const before = Math.abs(s.speed);
  s.speed += (v - s.speed) * k;
  s.accel += ((Math.abs(s.speed) - before) / dt - s.accel) * k;
  s.braking = s.braking ? s.accel < -BRAKE_RELEASE : s.accel < -BRAKE_DECEL;
  return s;
};

/** Whether the stops are lit: braking, or standing after it (not while pulling away); out while its speed is unknown. */
export const stopLit = (s: TailState): boolean => s.speed !== null && (s.braking || (Math.abs(s.speed) < STANDING && s.accel <= PULL_AWAY));

/** Whether the reversing lamp is lit: going backwards along its axis. */
export const reversing = (s: TailState): boolean => s.speed !== null && s.speed < -REVERSING;

/** How bright the `taillight` glass is, 0..1: full with the stops, else the position lamps' share of the dipped beam's `beam` level. */
export const tailLevel = (s: TailState, beam: number): number => (stopLit(s) ? 1 : POSITION_LEVEL * Math.max(0, Math.min(1, beam)));

/** The driving cars' rear lamps (ADR-0134 stage 2): each car's last transform (`see`), stepped once a frame. */
export class TailLights {
  private readonly cars = new Map<EntityId, { readonly s: TailState; at: Transform }>();
  /** The pace of the street's traffic's clock: its own seconds a real one (G-1790), kept while none of its cars drives. */
  private pace = 1;

  /** A driving car's transform now: a new one starts with nothing known. */
  see(id: EntityId, t: Transform): void {
    const car = this.cars.get(id);
    if (car) car.at = t;
    else this.cars.set(id, { s: tailsAt(t.position.x, t.position.z), at: t });
  }

  forget(id: EntityId): void {
    this.cars.delete(id);
  }

  clear(): void {
    this.cars.clear();
  }

  /**
   * Steps every car `dt` s on to its last transform; null in the reference frame (`stepTails`). On a street car's own speed
   * (G-1773): its braking is the driver's, not the world's slowing. And over its own time (G-1790): `speed` is its move over
   * the step's real time, `ownSpeed` the same move over its own, so their ratio is the pace of the traffic's one clock (the
   * scanner's 0.6, the overdrive's 0.3, the hurry's 1.3), and BRAKE_DECEL is its braking in its own time at any of them. The
   * median over the street's driving cars: one stepping aside round her, or put back on its timetable unseen (tens of metres
   * in a step), moves by more than its own speed and would read its braking over a slower clock.
   */
  step(dt: number | null): void {
    const paces = [...this.cars.values()].flatMap(({ at }) => (at.ownSpeed !== undefined && at.ownSpeed > 0 ? [at.speed / at.ownSpeed] : []));
    if (paces.length > 0) this.pace = paces.sort((a, b) => a - b)[paces.length >> 1]!;
    for (const { s, at } of this.cars.values()) {
      const own = at.ownSpeed !== undefined;
      stepTails(s, at.position.x, at.position.z, at.yaw, at.ownSpeed ?? at.speed, dt === null || !own ? dt : dt * this.pace);
    }
  }

  /** A car's rear lamps with its dipped beam at `beam` (0..1); as built for a car it does not know. */
  rear(id: EntityId, beam: number): RearLamps {
    const c = this.cars.get(id);
    return c ? { tail: tailLevel(c.s, beam), backwards: reversing(c.s) } : REAR_AS_BUILT;
  }
}
