import { VEHICLE_SIZE, type VehicleModel } from "@seki/core";
import type { KitModel } from "./city-kit-data";
import { type CityProps, swatchAt } from "./city-props";

/**
 * Where a vehicle's headlights are (ADR-0134 stage 1), in its own frame (front +z, wheels on y = 0, centred): the middle
 * of its `headlight` triangles (ADR-0058's role, a swatch of the palette) on either side of its front half, weighted by
 * their area. Their beams go along the car's axis: a dipped beam's pattern is the reflector's, not its glass's tilt,
 * which follows the body's lines. Pure data, no Babylon.
 */
export interface HeadLamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A lamp counts as a headlight only on the front half of the body past this share of its half-length (G-1679's lamps at the back). */
const FRONT_SHARE = 0.4;

/**
 * Headlights where the model has none to read (the kit's cars before the props are in, the procedural trolleybus, a
 * look without the role, G-250): two lamps at the front corners, a third of the height up.
 */
export const defaultHeadlamps = (model: VehicleModel): readonly HeadLamp[] => {
  const s = VEHICLE_SIZE[model];
  return [-1, 1].map((side) => ({ x: side * s.width * 0.36, y: s.height * 0.38, z: s.length / 2 - 0.05 }));
};

/** Area × centre of a side's lamp triangles, and their area. */
interface Sum {
  x: number;
  y: number;
  z: number;
  area: number;
}

/**
 * The headlights of a props model `m` fitted to a vehicle's body as `propsVehicle` fits it (turned to face +z,
 * stretched by `sx, sy, sz`): one lamp per side, a lone side mirrored; null when its front has no `headlight`.
 */
export const headlampsOf = (props: CityProps, m: KitModel, sx: number, sy: number, sz: number): readonly HeadLamp[] | null => {
  const lamp = props.swatches.findIndex((s) => s.name === "headlight");
  if (lamp < 0) return null;
  const halfLength = (m.size.z * sz) / 2;
  // Area × centre on either side (x < 0, x ≥ 0), and the area.
  const sides: [Sum, Sum] = [
    { x: 0, y: 0, z: 0, area: 0 },
    { x: 0, y: 0, z: 0, area: 0 },
  ];
  const p = m.positions;
  // Turned round (turn π: x and z change sign) and stretched, as `GeometrySink.addModel` places it.
  const at = (i: number, k: 0 | 1 | 2): number => (k === 1 ? 1 : -1) * (p[i * 3 + k] ?? 0) * (k === 0 ? sx : k === 1 ? sy : sz);
  for (let t = 0; t + 2 < m.indices.length; t += 3) {
    const a = m.indices[t] ?? 0;
    const b = m.indices[t + 1] ?? 0;
    const c = m.indices[t + 2] ?? 0;
    if (swatchAt(props, m.uvs[a * 2] ?? 0, m.uvs[a * 2 + 1] ?? 0) !== lamp) continue;
    const [ux, uy, uz] = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)];
    const [wx, wy, wz] = [at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
    const area = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
    const cx = (at(a, 0) + at(b, 0) + at(c, 0)) / 3;
    const cz = (at(a, 2) + at(b, 2) + at(c, 2)) / 3;
    if (area <= 0 || cz < FRONT_SHARE * halfLength) continue;
    const side = sides[cx < 0 ? 0 : 1];
    side.x += cx * area;
    side.y += ((at(a, 1) + at(b, 1) + at(c, 1)) / 3) * area;
    side.z += cz * area;
    side.area += area;
  }
  const lampOf = (s: Sum): HeadLamp | null => (s.area > 0 ? { x: s.x / s.area, y: s.y / s.area, z: s.z / s.area } : null);
  const left = lampOf(sides[0]);
  const right = lampOf(sides[1]);
  const mirror = (l: HeadLamp): HeadLamp => ({ x: -l.x, y: l.y, z: l.z });
  if (left && right) return [left, right];
  if (left) return [left, mirror(left)];
  if (right) return [mirror(right), right];
  return null;
};
