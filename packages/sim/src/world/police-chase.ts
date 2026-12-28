import type { HeatLevel, HeatState, Vec3 } from "@seki/core";
import { CALL_REACH, MAX_UNITS } from "../content/police-reach";
import type { LanePoint } from "../content/lane-graph";
import { nearestLanePoint } from "./police-lanes";
import { deserted } from "./police-seats";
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

/** Is the unit out on the hunt or its call: not going back to its beat, nor left with nobody to drive it, a car abandoned on the street (G-2007)? */
export const isOut = (u: PoliceUnit): boolean => u.stage !== "return" && !deserted(u);

/**
 * Are `MAX_UNITS` out, those going back too? One nobody is left to drive is a car abandoned on the street, none of them (G-2007):
 * at level 3 no other came for it as long as she looked at it.
 */
export const allOut = (d: PoliceDispatch): boolean => d.units.filter((u) => !deserted(u)).length >= MAX_UNITS;

/** The units on the hunt: the calls not yet answered and the units out (`isOut`). */
export const onTheHunt = (d: PoliceDispatch): number => d.calls.length + d.units.filter(isOut).length;

/**
 * A patrol on its beat that saw her while Tessen hunts her and joined the hunt (stage 8b): a flag of the domain, `<id>` the
 * unit's, so a load keeps it, as the hunt's cars of stage 6b2 (`tessen-hunt-car:`); down once the unit is off the street.
 */
export const JOINED_PREFIX = "tessen-joined:";

export const joinedFlag = (id: number): string => `${JOINED_PREFIX}${id}`;

/** The ids of the units that joined the hunt, from the flags. */
export const joinedUnits = (flags: readonly string[]): number[] =>
  flags.flatMap((f) => (f.startsWith(JOINED_PREFIX) ? [Number(f.slice(JOINED_PREFIX.length))] : []));

/**
 * She fired while Tessen hunted her, or her shot brought the hunt on (stage 6c2): a flag of the domain, up till the hunt
 * is over (heat 0, or another's), so a save keeps it. From the hunt's level 2 its cars fire from their windows then only.
 */
export const FIRED_FLAG = "tessen-fired";

/** Is it Tessen's hunt, whatever it knows of where she is? */
export const tessenOn = (heat: HeatState): boolean => heat.level > 0 && heat.faction === "tessen";

/**
 * A patrol on its beat setting off to stop her for reckless driving (stage 8c2), or a patrol (a car's crew or a guard)
 * checking her after a weapon warning she heeded (`check`, stage 8d1): a flag of the domain, `<id>@<tick>` the unit's (the
 * guard's) and the step it set off at, `#check` for a check, so a load keeps it and its time, as the joined ones; down once
 * she stopped, ran or the patrol is off the street. A flag with no reason is the reckless driving's (8c2 saves).
 */
export const STOP_PREFIX = "tessen-stop:";

/** Why a patrol stops her: her driving (8c2), or a check after the weapon warning (8d1). */
export type StopReason = "reckless" | "check";

export const stopFlag = (id: number, tick: number, reason: StopReason = "reckless"): string =>
  `${STOP_PREFIX}${id}@${tick}${reason === "check" ? "#check" : ""}`;

/** The patrols trying to stop her, from the flags: each one's id, the step it set off at, why, and its flag. */
export const stopsOf = (flags: readonly string[]): { readonly id: number; readonly since: number; readonly reason: StopReason; readonly flag: string }[] =>
  flags.flatMap((flag) => {
    if (!flag.startsWith(STOP_PREFIX)) return [];
    const [body, why] = flag.slice(STOP_PREFIX.length).split("#");
    const [id, since] = body!.split("@").map(Number);
    return [{ id: id!, since: since!, reason: why === "check" ? "check" : "reckless", flag }];
  });

/**
 * How many cars the level lacks now: none between the retries (`CHASE_RETRY`, by the step, so a save loads into the same tries).
 * The units that joined on seeing her (`joined`, stage 8b) are past the level's number: they do not stand for its cars.
 */
export const chaseLacks = (d: PoliceDispatch, heat: HeatState, tick: number, dt: number, joined: readonly number[] = []): number => {
  if (!tessenHunts(heat) || tick % Math.max(1, Math.round(CHASE_RETRY / dt)) !== 0) return 0;
  const extra = d.units.filter((u) => isOut(u) && joined.includes(u.id)).length;
  return Math.max(0, CHASE_UNITS[heat.level] - (onTheHunt(d) - extra));
};

/** Was she last seen far from the unit's place (it goes after her)? */
export const seenAway = (u: Pick<PoliceUnit, "call">, heat: HeatState): boolean =>
  tessenHunts(heat) && Math.hypot(heat.lastKnown.x - u.call.at.x, heat.lastKnown.z - u.call.at.z) > CHASE_NEAR;

/**
 * Where a call for her last seen at `at`, she at `her`, is answered: `at`, or farther than the call's reach of her
 * (`CALL_REACH`, the ring of lanes the searches read) the point that far from her on the line to it (v1742c: she 93 m
 * from it, the support came on foot). The car parks by the lane there, its crew walks on to `at`.
 */
export const callPlace = (her: Vec3 | null, at: Vec3): Vec3 => {
  const d = her ? Math.hypot(at.x - her.x, at.z - her.z) : 0;
  if (!her || d <= CALL_REACH) return at;
  const k = CALL_REACH / d;
  return { x: her.x + (at.x - her.x) * k, y: at.y, z: her.z + (at.z - her.z) * k };
};

/**
 * Where a car of the hunt goes for her last seen at `at`, she at `her` (stage 6b): the lane's point nearest the call's
 * place (`callPlace`), if within `CHASE_LANE` of it; else none goes (a roof, a yard, W-3 with no road to it). Where one
 * goes, Tessen's support comes by car only (the user's decision of 13.12): no man of Tessen's on foot from the security's entries.
 */
export const chaseGoal = (her: Vec3 | null, at: Vec3): LanePoint | null => {
  if (!her) return null;
  const p = callPlace(her, at);
  const near = nearestLanePoint(p.x, p.z);
  return near && near.d <= CHASE_LANE ? { route: near.route, s: near.s } : null;
};

/**
 * Is the unit one of the level's on the hunt: the first `CHASE_UNITS` of those out (not going back), by id? The rest
 * keep no place and go after nobody: they finish their call and go back (a level dropped, a call of the board's, v1742).
 * One that joined on seeing her (`joined`, stage 8b) is on the hunt past the level's number while it lasts. One going
 * back is on it no more, joined or not (G-1619), nor is one whose crew is dead (G-2007): the next one is the level's.
 */
export const keptOnHunt = (d: PoliceDispatch, u: PoliceUnit, heat: HeatState, joined: readonly number[] = []): boolean => {
  if (!isOut(u)) return false;
  if (joined.includes(u.id)) return true;
  const out = d.units.filter((o) => isOut(o) && !joined.includes(o.id)).sort((a, b) => a.id - b.id);
  return out.indexOf(u) < CHASE_UNITS[heat.level];
};
