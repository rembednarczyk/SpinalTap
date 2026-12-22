import type { Vec3 } from "@seki/core";

/**
 * A model's rotors from its node's extras (the drones' fans, tools/city_drone_rotors.py, the user's decision of
 * 17.12): the vertices that spin and the axis they spin about. Babylon space, as the model's positions (glTF Z negated).
 */
export interface KitRotor {
  /** Its vertices: [first vertex, vertex count], one of the model's last ranges. */
  readonly range: readonly [number, number];
  /** Its hub's centre, the point it turns about. */
  readonly at: Vec3;
  /** Its axis (unit), up. */
  readonly axis: Vec3;
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const vec = (v: unknown): Vec3 => {
  const [x, y, z] = Array.isArray(v) ? v.map(num) : [];
  return { x: x ?? 0, y: y ?? 0, z: -(z ?? 0) };
};

/** The rotors of `extras.rotors` ([{first, count, at, axis}], glTF's frame), or nothing. */
export const rotorsOf = (raw: unknown): { rotors?: readonly KitRotor[] } => {
  if (!Array.isArray(raw)) return {};
  const rotors = raw.map((r: unknown): KitRotor => {
    const o = (typeof r === "object" && r !== null ? r : {}) as Record<string, unknown>;
    const axis = vec(o.axis);
    const n = Math.hypot(axis.x, axis.y, axis.z) || 1;
    // Unit again: the file rounds it to four decimals.
    return { range: [num(o.first), num(o.count)], at: vec(o.at), axis: { x: axis.x / n, y: axis.y / n, z: axis.z / n } };
  });
  return rotors.length > 0 && rotors.every((r) => r.range[1] > 0 && r.axis.y > 0) ? { rotors } : {};
};
