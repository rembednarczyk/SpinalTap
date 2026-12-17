import { VEHICLE_MODELS, type VehicleModel, hoverSpec, isDrivable } from "@seki/core";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isVec = (v: unknown): boolean => isObject(v) && isNum(v.x) && isNum(v.y) && isNum(v.z);
const isUnit = (v: unknown): boolean => isNum(v) && v >= -1 && v <= 1;

const isQuat = (q: unknown): boolean => isObject(q) && isNum(q.w) && isNum(q.x) && isNum(q.y) && isNum(q.z) && Math.abs(Math.hypot(q.w, q.x, q.y, q.z) - 1) <= 1e-3;

/**
 * An overturned car (G-1158, v57): its seconds lying at least 0; its turns since it last stood a whole
 * count, the seconds since at least 0; its turn under way between two attitudes, onto ground whose
 * normal points up, shifted level, from 0 s in.
 */
const findRightingError = (c: Json): string | null => {
  if (c.overturned !== undefined && !(isNum(c.overturned) && c.overturned >= 0)) return "car overturned";
  const tries = c.rightings;
  if (tries !== undefined && !(isObject(tries) && Number.isInteger(tries.n) && (tries.n as number) >= 0 && isNum(tries.stood) && tries.stood >= 0)) return "car rightings";
  const r = c.righting;
  if (r === undefined) return null;
  if (!isObject(r) || !isVec(r.n) || ((r.n as Json).y as number) <= 0 || !isVec(r.shift) || (r.shift as Json).y !== 0) return "car righting";
  return isQuat(r.from) && isQuat(r.to) && isNum(r.y0) && isNum(r.sunk) && r.sunk >= 0 && isNum(r.ground) && isNum(r.t) && r.t >= 0 ? null : "car righting";
};

/** A saved car's controls: throttle and brake 0..1, the steer -1..1, the handbrake on or off. */
const findControlsError = (c: unknown): string | null =>
  isObject(c) && isNum(c.throttle) && c.throttle >= 0 && c.throttle <= 1 && isNum(c.brake) && c.brake >= 0 && c.brake <= 1 && isUnit(c.steer) && typeof c.handbrake === "boolean" ? null : "car controls";

/**
 * The bodies a saved car may have: the street's drivable ones, Tessen's patrol car on repulsors (v55, ADR-0116) and the
 * civilian hovercar (ADR-0116 stage 7a: a value more, no field, so a save of before reads as it did).
 */
const SAVED_MODELS: readonly VehicleModel[] = [...VEHICLE_MODELS.filter(isDrivable), "tessen-hover", "cyber-hover"];

/** A car on repulsors (v55): no wheels, one compression a pod (or null out of reach), the air brake 0..1; on wheels four wheels and neither. */
const findDriveError = (c: Json, model: VehicleModel): string | null => {
  const spec = hoverSpec(model);
  if (!spec) {
    if (!Array.isArray(c.wheels) || c.wheels.length !== 4 || !c.wheels.every((w) => isObject(w) && isNum(w.omega) && isNum(w.compression) && isNum(w.alpha))) return "car wheels";
    return c.repulsors === undefined && c.airBrake === undefined ? null : "car repulsors";
  }
  if (!Array.isArray(c.wheels) || c.wheels.length !== 0) return "car wheels";
  const pods = c.repulsors;
  if (pods !== undefined && !(Array.isArray(pods) && pods.length === spec.repulsors.pods.length && pods.every((r) => r === null || isNum(r)))) return "car repulsors";
  if (c.airBrake !== undefined && !(isNum(c.airBrake) && c.airBrake >= 0 && c.airBrake <= 1)) return "car repulsors";
  return null;
};

/** One saved car (ADR-0097, v52); also a patrol car's on a call (ADR-0116 stage 5b, `validate-police.ts`). */
export const findCarError = (c: unknown): string | null => {
  if (!isObject(c)) return "car";
  if (typeof c.model !== "string" || !(SAVED_MODELS as readonly string[]).includes(c.model)) return "car model";
  if (!Number.isInteger(c.tint) || (c.tint as number) < 0) return "car tint";
  if (!isVec(c.pos) || !isVec(c.vel) || !isVec(c.ang)) return "car motion";
  if (!isQuat(c.q)) return "car attitude";
  const drive = findDriveError(c, c.model as VehicleModel);
  if (drive) return drive;
  if (c.locator !== undefined && !(isNum(c.locator) && c.locator >= 0)) return "car locator";
  const righting = findRightingError(c);
  if (righting) return righting;
  if (!isNum(c.rpm) || !Number.isInteger(c.gear) || !isNum(c.shift) || !isNum(c.still) || typeof c.asleep !== "boolean") return "car drivetrain";
  const controls = findControlsError(c.controls);
  if (controls) return controls;
  if (c.hold !== undefined && !isVec(c.hold)) return "car hold";
  if (c.driving !== undefined && c.driving !== true) return "car driving";
  if (c.damage !== undefined && !(isNum(c.damage) && c.damage >= 0 && c.damage <= 1)) return "car damage";
  if (c.trunk !== undefined && c.trunk !== true) return "car trunk";
  const act = c.act;
  if (act !== undefined && !(c.driving === true && isObject(act) && (act.kind === "enter" || act.kind === "exit") && isNum(act.t))) return "car act";
  return null;
};

/** The player's cars (ADR-0097, v52): optional; valid cars, at most one she drives. */
export const findCarsError = (cars: unknown): string | null => {
  if (cars === undefined) return null;
  if (!Array.isArray(cars)) return "cars";
  for (const c of cars) {
    const error = findCarError(c);
    if (error) return error;
  }
  return cars.filter((c) => isObject(c) && c.driving === true).length > 1 ? "cars driven" : null;
};
