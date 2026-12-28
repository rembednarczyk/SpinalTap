import type { Vec3 } from "@seki/core";
import { type BoxFace, type CityKitData, GeometrySink, swatchUv } from "../city-kit-data";
import { type CityProps, kitUvs, swatchAt } from "../city-props";
import { DRONE_SIZE, type DroneKind } from "./drone-flight";
import { type DroneFlash, type DroneLamp, type DroneTemplate, LENS_DOME, STROBE, STROBE_SWATCH, withLenses } from "./drone-lenses";
import type { DroneRotor } from "./drone-rotors";

/**
 * The drones' geometry on the city kit's texture (ADR-0022), in the drone's own frame: front +z,
 * foot on y = 0, centred. Near: the model of its kind from `drone-props.glb` (ADR-0058 stage 7,
 * tools/city_drones.py), or boxes without it; far: a few boxes after the kind's shape, its lights
 * kept, since at night they are what shows, set into its boxes as the model's are (G-1155). Pure
 * data, no Babylon.
 */

export type { DroneTemplate } from "./drone-lenses";

const toTemplate = (sink: GeometrySink, flashes?: readonly DroneFlash[], lamps?: readonly DroneLamp[], rotors?: readonly DroneRotor[]): DroneTemplate => ({
  positions: Float32Array.from(sink.positions),
  normals: Float32Array.from(sink.normals),
  uvs: Float32Array.from(sink.uvs),
  colors: Float32Array.from(sink.colors),
  indices: Uint32Array.from(sink.indices),
  vertexCount: sink.vertexCount,
  ...(flashes ? { flashes } : {}),
  ...(lamps ? { lamps } : {}),
  ...(rotors ? { rotors } : {}),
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

/** A lamp sinks this far into the face it is set in (m), as the model's (tools/city_drones.py). */
const SINK = 0.01;
/** The lamps' half sizes, 0 along the way they look, as the model's: under the rims the navigation lights and the strobes, under the hull its light and strobe, the top's and the beacon on it. */
const NAV: Vec3 = { x: 0.05, y: 0, z: 0.08 };
const STROBE_LAMP: Vec3 = { x: 0.05, y: 0, z: 0.05 };
const BELLY: Vec3 = { x: 0.12, y: 0, z: 0.2 };
const BELLY_STROBE: Vec3 = { x: 0.08, y: 0, z: 0.08 };
const TOP: Vec3 = { x: 0.15, y: 0, z: 0.11 };
const TOP_BEACON = BELLY_STROBE;
/** The upper beacon ahead of the top's lights (G-1176), as the model's (`TOP_Z`, tools/city_drones.py). */
const TOP_BEACON_Z = 0.3;
/** How far a lamp stands out of its face: its lens's dome and a bezel (`city_drones.py` `proud`). */
const proud = (half: Vec3): number => SINK + LENS_DOME * Math.min(...[half.x, half.y, half.z].filter((h) => h > 0));
/** The courier's hanger, its half size across and where along (z) it meets the hull, as the model's (`HANGER`, `HANG_Z`). */
const HANGER = 0.04;
const HANG_Z = -0.03;
/** The ad drone's screen posts, their half size across and how far out (x) they meet the airframe, as the model's (`POST`, `POST_X`): under the fan's arm. */
const POST = 0.04;
const POST_X = 0.5;
/** Where along under the fans' rims (z) the navigation lights sit, and the strobes aft of them. */
const NAV_Z = -0.11;
const STROBE_Z = NAV_Z - NAV.z - STROBE_LAMP.z - 0.01;

/**
 * The far drone, and the near one without the props file: a hull between two fans, the lights on
 * top, under each fan's rim at its outer edge its navigation light (red on the left, -x, green on the right) and
 * the white strobe aft of it, the light and a strobe under the hull, a strobe on its top ahead of the top's lights
 * (aviation's upper beacon, seen from over the drone, G-1176), the parcel on its hanger or the screen on its posts under it. The
 * lamps stand in their faces, their foot faces open (`drone-lenses.ts` reads which way they look).
 * Some 150 triangles.
 */
export const boxDrone = (data: CityKitData, kind: DroneKind): DroneTemplate => {
  const sink = new GeometrySink();
  const { width, height, length, frame: span } = DRONE_SIZE[kind];
  const look = LOOK[kind];
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, swatch: string) => sink.box({ x, y, z }, AXES, [hx, hy, hz], swatchUv(data, swatch));
  const lamps: DroneLamp[] = [];
  /** A lamp in a face at `at`, looking `out` along the axis its half size is 0 on; its vertex range, flashing as a strobe. */
  const lamp = (at: Vec3, half: Vec3, out: 1 | -1, swatch: string): DroneFlash => {
    const axis = half.x === 0 ? "x" : half.y === 0 ? "y" : "z";
    const from = sink.vertexCount;
    const c = { ...at, [axis]: at[axis] + (out * (proud(half) - SINK)) / 2 };
    const h = { ...half, [axis]: (proud(half) + SINK) / 2 };
    sink.box(c, AXES, [h.x, h.y, h.z], swatchUv(data, swatch), [1, 1, 1], new Set<BoxFace>([`${out > 0 ? "-" : "+"}${axis}`]));
    lamps.push({ from, to: sink.vertexCount, at: [at.x, at.y, at.z], size: 2 * Math.min(...[half.x, half.y, half.z].filter((v) => v > 0)) });
    return { ...STROBE, from, to: sink.vertexCount };
  };
  // The frame: patrols are all frame, the others carry their gear under it.
  const frame = kind === "patrol" ? height : Math.min(height, span * FRAME_HEIGHT);
  const y0 = height - frame;
  const fan = Math.min(length / 2, span / 6);
  const rim = span / 2;
  const arm = { y: y0 + frame * 0.45, half: 0.04 };
  box(0, y0 + frame * 0.45, 0, span * 0.1, frame * 0.35, length * 0.45, look.hull);
  const flashes: DroneFlash[] = [];
  for (const sx of [-1, 1] as const) {
    box(sx * (rim - fan), y0 + frame * 0.4, 0, fan, frame * 0.12, fan, "trim");
    box(sx * span * 0.15, arm.y, 0, span * 0.1, arm.half, 0.06, "metal");
    const edge = { x: sx * (rim - NAV.x - 0.01), y: y0 + frame * 0.28 };
    lamp({ ...edge, z: NAV_Z }, NAV, -1, sx < 0 ? "neon-red" : "neon-green");
    flashes.push(lamp({ ...edge, z: STROBE_Z }, STROBE_LAMP, -1, STROBE_SWATCH));
  }
  // Under the hull's bottom, the strobe aft, and on its top, the beacon ahead.
  lamp({ x: 0, y: y0 + frame * 0.1, z: 0.3 }, BELLY, -1, look.belly);
  flashes.push(lamp({ x: 0, y: y0 + frame * 0.1, z: -0.26 }, BELLY_STROBE, -1, STROBE_SWATCH));
  lamp({ x: -0.16, y: y0 + frame * 0.8, z: 0 }, TOP, 1, look.lights[0]);
  lamp({ x: 0.16, y: y0 + frame * 0.8, z: 0 }, TOP, 1, look.lights[1]);
  flashes.push(lamp({ x: 0, y: y0 + frame * 0.8, z: TOP_BEACON_Z }, TOP_BEACON, 1, STROBE_SWATCH));
  if (kind === "delivery") {
    box(0, y0 * 0.45, 0, 0.4, y0 * 0.42, 0.4, "dumpster");
    // G-1163: the parcel hangs from the hull, its hanger from the parcel's top up into the hull's bottom.
    const [top, hull] = [y0 * 0.87, y0 + frame * 0.1 + SINK];
    box(0, (top + hull) / 2, HANG_Z, HANGER, (hull - top) / 2, HANGER, "metal");
  }
  if (kind === "ad") {
    const face = y0 - 0.3;
    box(0, face / 2, 0, width / 2, face / 2, 0.05, "sign-back");
    // G-1194: the screen hangs from the airframe, its posts from its top up into the fan's arm's bottom.
    const top = arm.y - arm.half + SINK;
    for (const sx of [-1, 1] as const) box(sx * POST_X, (face + top) / 2, 0, POST, (top - face) / 2, POST, "metal");
    for (const [k, s] of ["neon-pink", "neon-cyan", "neon-violet"].entries()) box(0, 0.3 + (k * (face - 0.6)) / 2, 0, width * 0.42, face / 14, 0.06, s);
  }
  return toTemplate(sink, flashes, lamps);
};

/**
 * The model of a kind from the props, turned to face +z, on the kit's UVs, its fans' rotors with it (turned as it is:
 * x and z negated; the fan on +x spinning one way, the other the other way); null when the props lack it.
 */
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
  const rotors = m.rotors?.map(({ range: [first, count], at, axis }): DroneRotor => ({ from: first, to: first + count, at: [-at.x, at.y, -at.z], axis: [-axis.x, axis.y, -axis.z], spin: at.x < 0 ? 1 : -1 }));
  return toTemplate(sink, undefined, undefined, rotors);
};

/** The near and far geometry of each kind: the props' model near when there is one, its lights as lenses (`drone-lenses.ts`). */
export const droneTemplates = (data: CityKitData, props: CityProps | null): Readonly<Record<DroneKind, { readonly near: DroneTemplate; readonly far: DroneTemplate }>> => {
  const pair = (kind: DroneKind) => {
    const far = boxDrone(data, kind);
    return { near: withLenses(data, (props && propsDrone(data, props, kind)) ?? far), far };
  };
  return { patrol: pair("patrol"), delivery: pair("delivery"), ad: pair("ad") };
};
