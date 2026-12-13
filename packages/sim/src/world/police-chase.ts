import type { HeatLevel, HeatState, Vec3 } from "@seki/core";
import { CREW_SIZE } from "./police-crew";
import type { PoliceDispatch, PoliceUnit } from "./police-unit";

/*
 * Tessen's hunt by its patrol cars (ADR-0116 §5, stage 6b): while Tessen hunts her, the level brings its
 * number of cars to the last known position, with the siren on the way (`respond`, stage 5c). Pattern: the
 * dispatch of GTA's and Cyberpunk's police, a number of units by the wanted level sent to where she was last
 * seen; here the levels are the heat's three (1, 2, 3 cars), the place `lastKnown`. Differences: no unit of its
 * own kind; a call of the hunt is a call to `lastKnown` (`kind` "secure", `CHASE_SECONDS`), and what the units do
 * while Tessen hunts comes of the heat, saved in the domain, so the save stays as it is (v61). Every unit out,
 * on the hunt's call or another's, is one of the level's: it keeps its place while she was last seen near it
 * (`CHASE_NEAR`), and goes after her once she was seen farther. All rules here are pure; the system steps them.
 */

/** The patrol cars on the hunt at each level of the heat (§5: one, two, three). */
export const CHASE_UNITS: Readonly<Record<HeatLevel, number>> = { 0: 0, 1: 1, 2: 2, 3: 3 };
/** How often the dispatch looks again for the cars the level lacks (s): no free patrol, or no lane near her, now. */
export const CHASE_RETRY = 1;
/** A unit at its place keeps it while she was last seen this near it (m); seen farther, it goes after her. */
export const CHASE_NEAR = 60;
/** A car goes for her only where she was last seen this near a lane of cars (m): its crew walks the rest. */
export const CHASE_LANE = 30;
/** How long a unit of the hunt keeps the place she was last seen at after the hunt is over (s). */
export const CHASE_SECONDS = 10;

/** The cars of a hunt to one place park this far apart along the lane (m, centre to centre): a car's 4.6 m and §5's 6 m between them. */
export const PARK_GAP = 11;

/** Does Tessen hunt her now, knowing where she was last seen? */
export const tessenHunts = (heat: HeatState): heat is HeatState & { readonly lastKnown: Vec3 } =>
  heat.level > 0 && heat.faction === "tessen" && heat.lastKnown !== null;

/** The units on the hunt: the calls not yet answered and the units not yet going back to their beats. */
export const onTheHunt = (d: PoliceDispatch): number => d.calls.length + d.units.filter((u) => u.stage !== "return").length;

/** How many cars the level lacks now: none between the retries (`CHASE_RETRY`, by the step, so a save loads into the same tries). */
export const chaseLacks = (d: PoliceDispatch, heat: HeatState, tick: number, dt: number): number => {
  if (!tessenHunts(heat) || tick % Math.max(1, Math.round(CHASE_RETRY / dt)) !== 0) return 0;
  return Math.max(0, CHASE_UNITS[heat.level] - onTheHunt(d));
};

/** Was she last seen far from the unit's place (it goes after her)? */
export const seenAway = (u: Pick<PoliceUnit, "call">, heat: HeatState): boolean =>
  tessenHunts(heat) && Math.hypot(heat.lastKnown.x - u.call.at.x, heat.lastKnown.z - u.call.at.z) > CHASE_NEAR;

/**
 * The crews of the hunt's cars still on their way to her (§5: the car brings the level's men, "support 1 as
 * today"): those not yet out of a car going to where she was last seen. Tessen's men on foot wait for them;
 * after her in a car (`driving`), the crews stay in, and nobody waits.
 */
export const crewsComing = (d: PoliceDispatch, heat: HeatState, driving: boolean): number =>
  driving || !tessenHunts(heat) ? 0 : CREW_SIZE * d.units.filter((u) => (u.stage === "respond" || u.stage === "arrive") && !seenAway(u, heat)).length;

/**
 * Is the unit one of the level's on the hunt: the first `CHASE_UNITS` of those out (not going back), by id? The rest
 * keep no place and go after nobody: they finish their call and go back (a level dropped, a call of the board's, v1742).
 */
export const keptOnHunt = (d: PoliceDispatch, u: PoliceUnit, heat: HeatState): boolean => {
  const out = d.units.filter((o) => o.stage !== "return").sort((a, b) => a.id - b.id);
  return out.indexOf(u) < CHASE_UNITS[heat.level];
};
