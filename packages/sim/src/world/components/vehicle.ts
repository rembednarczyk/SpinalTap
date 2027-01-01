import type { TurnSignal } from "@seki/core";
import type { DriverProfile } from "../driver-profile";
/** A vehicle driving its lane (ADR-0050). Transient: a load puts it back on its timetable. */
export interface VehicleState {
  /** Index of its lane in `TRAFFIC_ROUTES` (another one's once it drives on as a guest), and its own index on its first lane. */
  route: number;
  readonly index: number;
  /**
   * Driven on from its own lane's end onto the next one in the player's view (`TrafficRoute.then`, G-1008): no timetable
   * there (the lane's are its own vehicles'; a trolleybus's own `phase` of it, for its stops), it cruises behind the one ahead and goes out of sight at the next end it
   * reaches unseen, and its own lane puts it back on its timetable from then.
   */
  guest: boolean;
  /** Half its footprint: across, along (m). */
  readonly half: { readonly w: number; readonly l: number };
  /** Arc length along the lane, and the speed it drives at (m, m/s). */
  s: number;
  v: number;
  /** How far it has stepped right of its lane to pass someone standing in the road (m; negative: left). */
  aside: number;
  /** Seconds the player has kept it stopped. */
  blocked: number;
  /** Seconds before it may sound its horn again. */
  horn: number;
  /**
   * Its body's damage, 0 whole .. 1 a wreck (ADR-0130 §3): a car's scale (ADR-0097 §5), its share of each crash over
   * its body's `wreckEnergy`. Past `WEAK_FROM` it drives the slower, a wreck stands. Always set, as `patrol`.
   */
  damage: number;
  /** Frightened by a shot: stopping dead or speeding away, for `left` seconds. */
  panic: { readonly kind: "stop" | "flee"; left: number } | null;
  /**
   * One of Tessen's patrol cars on its beat (ADR-0116 stage 4): its own timetable and what its crew sees; null for
   * the lane's vehicles. Always set, so every vehicle's state has one shape (the traffic's look ahead reads them all).
   */
  patrol: PatrolWatch | null;
  /**
   * Its turn signal this step (ADR-0134 stage 3, `traffic-signal.ts`): read off its way for the picture, never saved.
   * Absent: none. The traffic sets it, and `bend`, on every vehicle it brings, so their states keep one shape.
   */
  signal?: TurnSignal;
  /** Its next bend as last found (`nextBend`), kept from step to step; null before its first step. */
  bend?: NextBend | null;
  /** A trolleybus driven on as a guest onto another line: its phase on that line's timetable (`plannedFrom`, G-2342); null for the rest. */
  phase?: number | null;
  /** Seconds it has stood or crawled before the roundabout it comes in on (G-2327, `traffic-rounds.ts`), as `signal`: set on every one. */
  queued?: number;
  /** Who drives it (ADR-0133 point 5, `driverOf`), drawn as it comes; absent: a civil driver (`CIVIL`). */
  readonly driver?: DriverProfile;
}

/** A bend of a traffic lane (ADR-0134 stage 3, `traffic-signal.ts`): its arc length range and which way it turns the car. */
export interface LaneBend {
  readonly a: number;
  readonly b: number;
  readonly side: TurnSignal;
}

/**
 * A car's next bend, found as it comes onto the stretch before it and only read every step after (`nextBend`): the
 * lane it was found on (its `TrafficRoute`, kept to tell it from another: a lane a tile brings again is a new object,
 * found again), the arc lengths `[from, to)` it holds for (from the farthest end of the bends before it to its own end)
 * and the bend, null past the lane's last one.
 */
export interface NextBend {
  readonly lane: object;
  readonly from: number;
  readonly to: number;
  readonly bend: LaneBend | null;
}

/** What a patrol's crew sees of the player and does about it (ADR-0116 §5 point 2). Never saved, as the traffic. */
export interface PatrolWatch {
  /** Its beat (`patrolBeats`), which names its timetable and its id. */
  readonly unit: number;
  /** The crew's suspicion, as a guard's (ADR-0069): 0..1, full when they believe their eyes. */
  seen: number;
  /** They see her this step (the suspicion full, or at once while Tessen hunts her). */
  sees: boolean;
  /** Seconds left of keeping behind her (Tessen wary), and before it does so again. */
  follow: number;
  rest: number;
  /** The most it drives this step while it keeps behind her (m/s; Infinity: its timetable's). */
  cap: number;
}
