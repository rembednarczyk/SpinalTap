import type { Vec3 } from "@seki/core";
import { type BoxFace, type CityKitData, GeometrySink, swatchUv } from "../city-kit-data";
import { type CityProps, kitUvs, swatchAt } from "../city-props";
import { DRONE_SIZE, type DroneKind } from "./drone-flight";
import { type DroneFlash, type DroneTemplate, STROBE, STROBE_SWATCH, withLenses } from "./drone-lenses";

/**
 * The drones' geometry on the city kit's texture (ADR-0022), in the drone's own frame: front +z,
 * foot on y = 0, centred. Near: the model of its kind from `drone-props.glb` (ADR-0058 stage 7,
 * tools/city_drones.py), or boxes without it; far: a few boxes after the kind's shape, its lights
 * kept, since at night they are what shows, set into its boxes as the model's are (G-1155). Pure
 * data, no Babylon.
 */

export type { DroneTemplate } from "./drone-lenses";

const toTemplate = (sink: GeometrySink, flashes?: readonly DroneFlash[]): DroneTemplate => ({
  positions: Float32Array.from(sink.positions),
  normals: Float32Array.from(sink.normals),
  uvs: Float32Array.from(sink.uvs),
  colors: Float32Array.from(sink.colors),
  indices: Uint32Array.from(sink.indices),
  vertexCount: sink.vertexCount,
  ...(flashes ? { flashes } : {}),
});

const AXES: readonly [Vec3, Vec3, Vec3] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Each kind's hull, the lights on its top and the light under it on the kit's swatches. */
const LOOK: Readonly<Record<DroneKind, { readonly hull: string; readonly lights: readonly [string, string]; readonly belly: string }>> = {
  patrol: { hull: "paint", lights: ["neon-red", "neon-blue"], belly: "neon-blue" },
  delivery: { hull: "fabric-amber", lights: ["neon-amber", "neon-amber"], belly: "neon-amber" },
  ad: { hull: "dark", lights: ["neon-pink", "neon-cyan"], belly: "neon-pink" },
};

/** The airframe's height for its fans' span (the model's proportions). */
const FRAME_HEIGHT = 0.303;

/** A lamp sinks this far into the face it is set in and stands this far out of it (m), as the model's (tools/city_drones.py). */
const SINK = 0.01;
const PROUD = 0.02;
/** The lamps' half sizes, 0 along the way they look: the navigation lights, the strobes, the belly light, the top's. */
const NAV: Vec3 = { x: 0, y: 0.022, z: 0.045 };
const STROBE_LAMP: Vec3 = { x: 0, y: 0.018, z: 0.028 };
const BELLY: Vec3 = { x: 0.035, y: 0, z: 0.09 };
const TOP: Vec3 = { x: 0.15, y: 0, z: 0.11 };
/** Where along the fans' rims (z) the navigation lights sit, and the strobes aft of them. */
const NAV_Z = -0.11;
const STROBE_Z = -0.19;

/**
 * The far drone, and the near one without the props file: a hull between two fans, the lights on
 * top, on each fan's outer rim its navigation light (red on the left, -x, green on the right) and
 * the white strobe aft of it, the light under the hull, the parcel or the screen under it. The
 * lamps stand in their faces, their foot faces open (`drone-lenses.ts` reads which way they look).
 * Some 150 triangles.
 */
export const boxDrone = (data: CityKitData, kind: DroneKind): DroneTemplate => {
  const sink = new GeometrySink();
  const { width, height, length, frame: span } = DRONE_SIZE[kind];
  const look = LOOK[kind];
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, swatch: string) => sink.box({ x, y, z }, AXES, [hx, hy, hz], swatchUv(data, swatch));
  /** A lamp in a face at `at`, looking `out` along the axis its half size is 0 on; its vertex range, flashing as a strobe. */
  const lamp = (at: Vec3, half: Vec3, out: 1 | -1, swatch: string): DroneFlash => {
    const axis = half.x === 0 ? "x" : half.y === 0 ? "y" : "z";
    const from = sink.vertexCount;
    const c = { ...at, [axis]: at[axis] + (out * (PROUD - SINK)) / 2 };
    const h = { ...half, [axis]: (PROUD + SINK) / 2 };
    sink.box(c, AXES, [h.x, h.y, h.z], swatchUv(data, swatch), [1, 1, 1], new Set<BoxFace>([`${out > 0 ? "-" : "+"}${axis}`]));
    return { ...STROBE, from, to: sink.vertexCount };
  };
  // The frame: patrols are all frame, the others carry their gear under it.
  const frame = kind === "patrol" ? height : Math.min(height, span * FRAME_HEIGHT);
  const y0 = height - frame;
  const fan = Math.min(length / 2, span / 6);
  // The fans' rims stand in from the span by the lamps out of them: the drone keeps its width.
  const rim = span / 2 - PROUD;
  box(0, y0 + frame * 0.45, 0, span * 0.1, frame * 0.35, length * 0.45, look.hull);
  const flashes: DroneFlash[] = [];
  for (const sx of [-1, 1] as const) {
    box(sx * (rim - fan), y0 + frame * 0.4, 0, fan, frame * 0.12, fan, "trim");
    box(sx * span * 0.15, y0 + frame * 0.45, 0, span * 0.1, 0.04, 0.06, "metal");
    lamp({ x: sx * rim, y: y0 + frame * 0.4, z: NAV_Z }, NAV, sx, sx < 0 ? "neon-red" : "neon-green");
    flashes.push(lamp({ x: sx * rim, y: y0 + frame * 0.4, z: STROBE_Z }, STROBE_LAMP, sx, STROBE_SWATCH));
  }
  // Under the hull's bottom and on its top.
  lamp({ x: 0, y: y0 + frame * 0.1, z: 0.3 }, BELLY, -1, look.belly);
  lamp({ x: -0.16, y: y0 + frame * 0.8, z: 0 }, TOP, 1, look.lights[0]);
  lamp({ x: 0.16, y: y0 + frame * 0.8, z: 0 }, TOP, 1, look.lights[1]);
  if (kind === "delivery") box(0, y0 * 0.45, 0, 0.4, y0 * 0.42, 0.4, "dumpster");
  if (kind === "ad") {
    const face = y0 - 0.3;
    box(0, face / 2, 0, width / 2, face / 2, 0.05, "sign-back");
    for (const [k, s] of ["neon-pink", "neon-cyan", "neon-violet"].entries()) box(0, 0.3 + (k * (face - 0.6)) / 2, 0, width * 0.42, face / 14, 0.06, s);
  }
  return toTemplate(sink, flashes);
};

/** The model of a kind from the props, turned to face +z, on the kit's UVs; null when the props lack it. */
export const propsDrone = (data: CityKitData, props: CityProps, kind: DroneKind): DroneTemplate | null => {
  const m = props.models.get(`drone-${kind}`);
  if (!m) return null;
  const sink = new GeometrySink();
  // Props face -z in Babylon space (glTF's +z): turned round.
  sink.addModel(m, { key: m.key, x: 0, y: 0, z: 0, turn: Math.PI, sx: 1, sy: 1, sz: 1, tint: "#ffffff" });
  const uvs = kitUvs(props, data);
  for (let v = 0; v * 2 < m.uvs.length; v++) {
    const uv = uvs[swatchAt(props, m.uvs[v * 2] ?? 0, m.uvs[v * 2 + 1] ?? 0)] ?? [0, 0];
    sink.uvs[v * 2] = uv[0];
    sink.uvs[v * 2 + 1] = uv[1];
  }
  return toTemplate(sink);
};

/** The near and far geometry of each kind: the props' model near when there is one, its lights as lenses (`drone-lenses.ts`). */
export const droneTemplates = (data: CityKitData, props: CityProps | null): Readonly<Record<DroneKind, { readonly near: DroneTemplate; readonly far: DroneTemplate }>> => {
  const pair = (kind: DroneKind) => {
    const far = boxDrone(data, kind);
    return { near: withLenses(data, (props && propsDrone(data, props, kind)) ?? far), far };
  };
  return { patrol: pair("patrol"), delivery: pair("delivery"), ad: pair("ad") };
};
