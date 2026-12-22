import type { RouteUse } from "../content/traffic-lane";
import { CIVIL, type DriverProfile } from "../world/driver-profile";

/**
 * A street driver's gap and speed under the Polish highway code (ADR-0133 point 3, stage P2a).
 *
 * The code gives no gap in metres in town: art. 19 ust. 2 pkt 3 PoRD asks for "the gap needed to avoid a collision
 * should the vehicle ahead brake or stop". The gap is read off the speed by the car-following model of Gipps
 * (P. G. Gipps, Transportation Research B 15, 1981): the driver brakes `reaction` s after the one ahead starts to, both at
 * `brake`, and comes to rest `s0` short of it. At equal speeds that is about s0 + v·T (IDM's s0 and T, Treiber 2000).
 */

/** Town's speed limit (m/s): art. 20 ust. 1 PoRD, 50 km/h in a built-up area. */
export const CITY_LIMIT = 50 / 3.6;

/**
 * A living street's speed limit (m/s): art. 20 ust. 2 PoRD, 20 km/h in a home zone (strefa zamieszkania, D-40, art. 2
 * pkt 16). The traffic's delivery lanes run only where cars do not: OSM's `living_street` and the pedestrian streets
 * (`DELIVERY_KINDS`), the Old Town's streets and the deptak (T-324); on the pedestrian ones by the same rule, a rule of
 * the game (`docs/prawo-drogowe.md`).
 */
export const LIVING_LIMIT = 20 / 3.6;

/**
 * The fastest a vehicle goes by the player closer than 1 m going round her (m/s, G-1857), `gap` m before it is level with her
 * and braking at `brake` m/s² to be at 20 km/h there: art. 3 ust. 1 PoRD asks for care and art. 24 ust. 2 for a safe gap,
 * neither with a number; a home zone's limit (art. 20 ust. 2) by analogy, a rule of the game (ADR-0133 P2b2).
 */
export const creepBy = (gap: number, brake: number): number => Math.sqrt(LIVING_LIMIT * LIVING_LIMIT + 2 * brake * Math.max(0, gap));

/** The speed limit of a lane of `use` (m/s): a delivery lane's a home zone's, any other's the town's (art. 20 PoRD). */
export const laneLimit = (use: RouteUse): number => (use === "deliveries" ? LIVING_LIMIT : CITY_LIMIT);

/**
 * The fastest a vehicle of a lane of `use` driving at `pace` m/s catches up with its timetable at (m/s): `hurry` × its
 * pace, never over the lane's limit, a bold driver's share over it (`DriverProfile.overLimit`, ADR-0133 question 2).
 */
export const hurryCap = (pace: number, hurry: number, use: RouteUse, driver: DriverProfile): number => Math.min(pace * hurry, laneLimit(use) * driver.overLimit);

/** A civil driver's reaction time T (s): `CIVIL` (ADR-0133 question 3, `world/driver-profile.ts`). */
export const CIVIL_REACTION = CIVIL.reaction;

/**
 * Closing up the last metre at a crawl (m/s): rule of the game, no rule of the code. Near s0 Gipps's speed falls as
 * (gap − s0) / T and never reaches the stop; at a crawl the reaction's way is a few centimetres, so the driver comes up at
 * it as far as its braking way alone lets it, and stands at s0 (a car stood creeping 0.1 m/s short of a wreck for good).
 */
export const CRAWL = 2;

/**
 * The most a driver may drive at `gap` m behind something going its way at `lead` m/s (0: standing) and stop `s0`
 * short of it should it brake at once, the driver braking `reaction` s later, both at `brake` m/s² (Gipps 1981):
 * v = −b·T + √((b·T)² + 2·b·(gap − s0) + lead²); below `CRAWL` its braking way alone, √(2·b·(gap − s0)), up to `CRAWL`.
 * At or within `s0` none.
 */
export const safeSpeed = (gap: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {
  if (gap <= s0) return 0;
  const bt = brake * reaction;
  const gipps = -bt + Math.sqrt(bt * bt + 2 * brake * (gap - s0) + lead * lead);
  return Math.max(gipps, Math.min(CRAWL, Math.sqrt(2 * brake * (gap - s0))));
};

/**
 * The way a driver at `v` m/s covers before it stands, should something stand in its way: its reaction's way and its
 * braking way, v·T + v²/(2b) (m). One appearing or jumping back onto its timetable at `v` with nothing standing within
 * s0 and this way ahead drives on at `v`, as `safeSpeed` behind one standing lets it (art. 19 ust. 2 pkt 3 PoRD,
 * G-1849: read off the braking way alone, it came on within its reaction's way and braked at once).
 */
export const stopWay = (v: number, brake: number, reaction: number = CIVIL_REACTION): number => v * reaction + (v * v) / (2 * brake);

/**
 * How far before a turn round a vehicle at `v` m/s starts slowing to `turn` m/s, braking at `brake` m/s²:
 * (v² − turn²)/(2b), never short of `least` (m). A car fleeing a shot at 1.7 times its pace (up to 18 m/s)
 * took a turn round at 8-9 m/s from the fixed 12 m (audit R6, ADR-0133 P2b2); up to the town limit `least` decides.
 */
export const turnBrakeWay = (v: number, turn: number, brake: number, least: number): number => Math.max(least, (v * v - turn * turn) / (2 * brake));
