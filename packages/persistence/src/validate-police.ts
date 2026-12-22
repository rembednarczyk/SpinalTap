import { MOST_POLICE_BEATS } from "@seki/core";
import { findCarError } from "./validate-cars";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isVec = (v: unknown): boolean => isObject(v) && isNum(v.x) && isNum(v.y) && isNum(v.z);
const isUnit = (v: unknown): boolean => isNum(v) && v >= -1 && v <= 1;
const isShare = (v: unknown): boolean => isNum(v) && v >= 0 && v <= 1;

/** The stages of a unit on a call (ADR-0116 §4). */
const STAGES: readonly string[] = ["respond", "arrive", "dismount", "engage", "remount", "return"];
/** A crew member's key: a reinforcement's (`security:<n>@<since>`, G-202). */
const CREW_KEY = /^security:\d+@\d+$/;

/** A call: a place, to secure, for seconds at least 0. */
const isCall = (c: unknown): boolean => isObject(c) && isVec(c.at) && c.kind === "secure" && isNum(c.seconds) && c.seconds >= 0;

/** Its line's length (m): its points as pairs of numbers. */
const lineLength = (points: readonly (readonly number[])[]): number => points.slice(1).reduce((l, q, i) => l + Math.hypot(q[0]! - points[i]![0]!, q[1]! - points[i]![1]!), 0);

/** A way: a line of some length (two points apart at least; a unit on none stands for good), a speed above 0 at each, a cost at least 0. */
const isPath = (p: unknown): boolean =>
  isObject(p) &&
  Array.isArray(p.points) &&
  p.points.every((q) => Array.isArray(q) && q.length === 2 && isNum(q[0]) && isNum(q[1])) &&
  lineLength(p.points as number[][]) > 0 &&
  Array.isArray(p.speeds) &&
  p.speeds.length === p.points.length &&
  p.speeds.every((v) => isNum(v) && v > 0) &&
  isNum(p.cost) &&
  p.cost >= 0;

/** A driver's controls: throttle and brake 0..1, the steer -1..1, the handbrake on or off. */
const isInput = (c: unknown): boolean => isObject(c) && isShare(c.throttle) && isShare(c.brake) && isUnit(c.steer) && typeof c.handbrake === "boolean";

/** One unit on a call (v59): a beat, a call, a stage, a way and where along it, its counters, its controls, its car of Tessen's and its crew's keys. */
const findUnitError = (u: unknown): string | null => {
  if (!isObject(u)) return "police unit";
  if (!Number.isInteger(u.unit) || (u.unit as number) < 0 || (u.unit as number) >= MOST_POLICE_BEATS) return "police unit beat";
  if (!isCall(u.call)) return "police unit call";
  if (typeof u.stage !== "string" || !STAGES.includes(u.stage)) return "police unit stage";
  if (!isPath(u.path)) return "police unit path";
  if (![u.along, u.stuck, u.ghost, u.unseen, u.blocked].every((n) => isNum(n) && n >= 0) || !isNum(u.left) || !isNum(u.aside)) return "police unit counters";
  if (!isInput(u.input)) return "police unit input";
  if (u.car !== undefined) {
    const car = findCarError(u.car);
    if (car) return `police ${car}`;
    if ((u.car as Json).model !== "tessen-hover" || (u.car as Json).driving !== undefined) return "police car";
  }
  const crew = u.crew;
  if (crew !== undefined && !(Array.isArray(crew) && crew.every((k) => typeof k === "string" && CREW_KEY.test(k)) && new Set(crew).size === crew.length)) return "police unit crew";
  if (!isSeats(u.seats, ((crew ?? []) as string[]).length)) return "police unit seats";
  if (u.doors !== undefined && !(Array.isArray(u.doors) && u.doors.length === 2 && u.doors.every(isShare))) return "police unit doors";
  return findActsError(u.acts, (crew ?? []) as string[]);
};

/** Who sits in the car (v70): optional; the coupé's two seats, as many out of it as its crew's keys (`out`). */
const isSeats = (seats: unknown, out: number): boolean =>
  seats === undefined || (Array.isArray(seats) && seats.length === 2 && seats.every((s) => s === "in" || s === "out" || s === "gone") && seats.filter((s) => s === "out").length === out);

/** A unit's crew at its doors (v60): optional; each a key of its crew, once, a side, a clip and its time (as her car's `act`). */
const findActsError = (acts: unknown, crew: readonly string[]): string | null => {
  if (acts === undefined) return null;
  if (!Array.isArray(acts)) return "police unit acts";
  for (const a of acts) {
    if (!isObject(a) || (a.kind !== "enter" && a.kind !== "exit") || typeof a.key !== "string" || !crew.includes(a.key) || typeof a.right !== "boolean" || !isNum(a.t)) return "police unit act";
    if (a.walk !== undefined && !(a.kind === "enter" && Array.isArray(a.walk) && a.walk.length === 2 && a.walk.every(isNum))) return "police unit act walk";
  }
  return new Set(acts.map((a) => (a as Json).key)).size === acts.length ? null : "police unit acts keys";
};

/** Tessen's calls and its units on them (ADR-0116 stage 5b, v59): optional; valid calls and units, one a beat. */
export const findPoliceError = (police: unknown): string | null => {
  if (police === undefined) return null;
  if (!isObject(police) || !Array.isArray(police.calls) || !Array.isArray(police.units)) return "police";
  if (!police.calls.every(isCall)) return "police call";
  for (const u of police.units) {
    const error = findUnitError(u);
    if (error) return error;
  }
  const beats = police.units.map((u) => (u as Json).unit);
  return new Set(beats).size === beats.length ? null : "police units beats";
};

/** The line a way of one point becomes on loading (m). */
const STAND = 0.01;

/**
 * Till G-1873 the game gave a unit with nowhere to go (back on its beat already, or sent where it stood) a way of one
 * point, which `isPath` refuses, and with it the whole save. Such a save loads with the way made a short line up to that
 * point, facing where the game had the unit face on it (+z); all else is left for `findPoliceError` to judge.
 */
export const mendPoliceWays = (payload: Json): Json => {
  const police = payload.police;
  if (!isObject(police) || !Array.isArray(police.units)) return payload;
  const units: unknown[] = police.units.map((u: unknown) => {
    const path = isObject(u) ? u.path : null;
    if (!isObject(u) || !isObject(path) || !Array.isArray(path.points) || !Array.isArray(path.speeds)) return u;
    const p: unknown = path.points[0];
    if (path.points.length !== 1 || path.speeds.length !== 1 || !Array.isArray(p) || !isNum(p[1])) return u;
    return { ...u, path: { ...path, points: [[p[0], p[1] - STAND], p], speeds: [path.speeds[0], path.speeds[0]] } };
  });
  return { ...payload, police: { ...police, units } };
};
