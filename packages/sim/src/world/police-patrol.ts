import { CITY_DISTRICT_IDS, type CityDistrictId, type EntityId, type GameClock } from "@seki/core";
import { TRAFFIC_DISTRICTS, TRAFFIC_LOOPS, TRAFFIC_RANGE, TRAFFIC_ROUTES, TRAFFIC_ROWS, type TrafficRow } from "../content/traffic";
import { lazy } from "../content/lazy";
import type { World } from "miniplex";
import type { Entity, VehicleState } from "./components";
import { VEHICLE_IDS_PER_ROUTE, type VehiclePlan, lanePose, timetable, vehiclePlan } from "./traffic";

/*
 * Tessen's patrol cars on their beats (ADR-0116 §4, stage 4). Pattern: a waypoint patrol (Millington,
 * "AI for Games", patrol paths) whose waypoints are a lane of the traffic (`TRAFFIC_ROUTES`), driven on a
 * deterministic schedule as the traffic's own (`vehiclePlan`, ADR-0050): where a patrol is, is a pure
 * function of the seed and the clock, never saved, at any hour. Round the player, within `PATROL_RADIUS`,
 * the traffic drives it as one of its vehicles (kinematic on its lane, the vehicle ahead, the crossings
 * and the player in its way); everywhere else it is just its timetable (`patrolOn`).
 */

/** The patrols' ids: above every lane's block of the traffic's (3 000 000 + 32 a route), below Tessen's parked car (3 979 000). */
export const PATROL_ID_BASE = 3_978_000;
/**
 * How far from the player the traffic drives a patrol (m), whatever the traffic's density (G-1147,
 * decision of 6.12): the density is a setting of the graphics and thins the street's cars, while a
 * patrol is the game's, its crew's sight costs heat (ADR-0116 §5 point 2). The full traffic's reach, the
 * ring of full physics of ADR-0116 §4.
 */
export const PATROL_RADIUS = TRAFFIC_RANGE.high.radius;
/** Beats in each district with car lanes. */
export const PATROLS_PER_DISTRICT = 2;
/** No beat on a stub of a street (m). */
const MIN_BEAT = 150;

/** One patrol's beat: its unit, the lane it drives and the district it keeps. */
export interface PatrolBeat {
  readonly unit: number;
  readonly route: number;
  readonly district: CityDistrictId;
}

/** Could a patrol keep this lane: cars' (no Rynek, no deptak: theirs are the delivery vans'), the city's own, long enough? */
const beatable = (r: TrafficRow): boolean => r.use === "cars" && !r.ownWay && !r.then && r.length >= MIN_BEAT;

/**
 * The beats (ADR-0116 §4): two in each district, on the lanes of `TRAFFIC_ROUTES` that come back to
 * where they start first, then the longest, never two on one street. The Old Town has no car lanes
 * (ADR-0050: deliveries only), so no beat; its neighbours' run along its edge. Plain data of the net,
 * made once, on first use; a plain array for the traffic's look round the player. Of each lane only
 * what the table of routes holds: its row (`TRAFFIC_ROWS`, plain data, ADR-0115 B3c6b2), its district and whether it
 * loops (`TRAFFIC_DISTRICTS`, `TRAFFIC_LOOPS`; B3c5c4, W1), so the beats are the city's whichever tiles are in.
 */
export const patrolBeats = lazy((): readonly PatrolBeat[] => {
  const out: PatrolBeat[] = [];
  for (const district of CITY_DISTRICT_IDS) {
    const lanes = TRAFFIC_ROWS.flatMap((r, i) => (beatable(r) && TRAFFIC_DISTRICTS[i] === district ? [{ r, i, round: TRAFFIC_LOOPS[i]! }] : []));
    lanes.sort((a, b) => Number(b.round) - Number(a.round) || b.r.length - a.r.length || a.i - b.i);
    const streets = new Set<string>();
    for (const { r, i } of lanes) {
      if (streets.size >= PATROLS_PER_DISTRICT) break;
      if (streets.has(r.street)) continue;
      streets.add(r.street);
      out.push({ unit: out.length, route: i, district });
    }
  }
  return out;
});

export const patrolId = (unit: number): EntityId => PATROL_ID_BASE + unit;

/**
 * Where on its lane a patrol's timetable starts: halfway along the widest gap between the lane's own
 * vehicles at full traffic, so it never turns up on one of them; every vehicle of a lane drives at the
 * lane's pace, so the gap holds.
 */
const midGap = (seed: number, route: number): number => {
  const r = TRAFFIC_ROWS[route]!;
  const n = Math.max(1, Math.min(VEHICLE_IDS_PER_ROUTE, Math.ceil(r.vehicles)));
  const at = Array.from({ length: n }, (_, i) => vehiclePlan(seed, route, i).phase).sort((a, b) => a - b);
  let best = { from: at[n - 1]!, gap: at[0]! + r.length - at[n - 1]! };
  for (let i = 1; i < n; i++) if (at[i]! - at[i - 1]! > best.gap) best = { from: at[i - 1]!, gap: at[i]! - at[i - 1]! };
  return (best.from + best.gap / 2) % r.length;
};

const plans = new Map<string, VehiclePlan>();

/** A patrol's timetable in the game of `seed`: Tessen's car, at its lane's pace. Memoised. */
export const patrolPlan = (seed: number, unit: number): VehiclePlan => {
  const key = `${seed}:${unit}`;
  const known = plans.get(key);
  if (known) return known;
  const { route } = patrolBeats()[unit]!;
  // The lane's own pace, the one its vehicles all drive at.
  const plan: VehiclePlan = { route, index: unit, model: "tessen-hover", tint: 0, speed: vehiclePlan(seed, route, 0).speed, phase: midGap(seed, route) };
  plans.set(key, plan);
  return plan;
};

/** The timetable of a vehicle of the traffic: a patrol's own, else its lane's. */
export const planOf = (seed: number, st: Pick<VehicleState, "route" | "index" | "patrol">): VehiclePlan =>
  st.patrol ? patrolPlan(seed, st.patrol.unit) : vehiclePlan(seed, st.route, st.index);

/**
 * Where a patrol's timetable puts it at the clock, its lane and the arc length along it (the kinematic patrol away from
 * the player): of its lane only the table's part (length, speed, use), so it reads no tile, the lane a ghost or whole
 * (ADR-0115 B3c5c4, linear referencing as the traffic's vehicles off the ring).
 */
export const patrolOn = (seed: number, unit: number, clock: GameClock): { route: number; s: number } => {
  const plan = patrolPlan(seed, unit);
  return { route: plan.route, s: timetable(plan, clock).s };
};

/** `patrolOn` with its pose on the lane: the lane's points, so only on a whole one. */
export const patrolAt = (seed: number, unit: number, clock: GameClock): { route: number; s: number; x: number; z: number; yaw: number } => {
  const { route, s } = patrolOn(seed, unit, clock);
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  return { route, s, x: p.x, z: p.z, yaw: p.yaw };
};

/** A patrol's watch as it comes onto the street: nothing seen, nobody followed. */
export const freshWatch = (unit: number): NonNullable<VehicleState["patrol"]> => ({ unit, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity });

/** A patrol keeping behind the player: off its timetable till it drives on (then back on it, out of sight at once: `RESYNC`). */
export const following = (st: Pick<VehicleState, "patrol">): boolean => (st.patrol?.follow ?? 0) > 0;

/** Does any patrol's crew see her this step (one of Tessen's eyes, for the hunt's contact)? */
export const patrolSighted = (world: World<Entity>): boolean => world.with("vehicle").entities.some((v) => v.vehicle.patrol?.sees === true);
