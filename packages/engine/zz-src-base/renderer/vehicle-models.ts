import { VEHICLE_SIZE, type Vec3, type VehicleModel } from "@seki/core";
import { type CityKitData, GeometrySink, type KitModel, hexRgb, swatchUv } from "./city-kit-data";
import { type CityProps, kitUvs, swatchAt } from "./city-props";
import { TROLLEY_LIVERY, type VehicleVariant } from "./vehicle-variants";
import { type WheelPart, wheelParts } from "./vehicle-wheels";
import { type DoorPart, doorPart } from "./vehicle-door";
import type { TemplateBeacon } from "./vehicle-hover-fx";
import { solidDoor } from "./vehicle-door-shell";
import { type HeadLamp, defaultHeadlamps, headlampsOf } from "./vehicle-lamps";
import { tailVertices } from "./tail-lamps";

/**
 * The street's vehicles (ADR-0050) as geometry on the city kit's texture (ADR-0022), in the
 * vehicle's own frame: front +z, wheels on y = 0, centred. The cars are the kit's Car Kit models
 * stretched to real sizes (VEHICLE_SIZE); the trolleybus is procedural, white and green with a
 * red roof like Lublin's, with its two booms up to the wires. Each has a far version of a few
 * boxes. With `vehicle-props.glb` (ADR-0058 stage 4) a vehicle has the look its variant picks,
 * fitted to its body, with that model's phone (`-lite`) and far (`-far`) versions; the
 * trolleybus is then Yo.Ri's РоАЗ-5236 in MPK Lublin's livery, with the same booms. Pure data, no Babylon.
 */

export interface VehicleTemplate {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly colors: Float32Array;
  readonly indices: Uint32Array;
  readonly vertexCount: number;
  /** On a texture of its own (`KitModel.skin`): its UVs are the skin's, its colour the paint for the skin's tinted texels. */
  readonly skin?: string;
  /** Its wheels the engine turns (a close-up's, `KitModel.wheels`, ADR-0097 §3). */
  readonly wheels?: readonly WheelPart[];
  /** Its driver's door the engine opens (a close-up's, `KitModel.door`, 21.11). */
  readonly door?: DoorPart;
  /** Its other seat's door, opened as the driver's (`KitModel.doorRight`, ADR-0116 stage 5b2). */
  readonly doorRight?: DoorPart;
  /** Its light bar's lamps the engine flashes in turn (a hover's, `KitModel.beacon`, ADR-0116). */
  readonly beacon?: TemplateBeacon;
  /** Its reversing lamps (`KitModel.reverse`, ADR-0134 stage 2): [first vertex, vertex count], folded away unless it goes backwards. */
  readonly reverse?: readonly [number, number];
  /** Its vertices on the `taillight` swatch (ADR-0134 stage 2): their vertex alpha is how bright they glow (`tailVertices`). */
  readonly tail?: Uint32Array;
  /** A close-up's panes (`KitModel.glass`, ADR-0131 stage 3a), as the glass of stage 3b will draw them. */
  readonly glass?: GlassPart;
}

/** A close-up's panes: its triangles of glass together, and how dark each vertex of them is. */
export interface GlassPart {
  /** [first index, index count] of the template's indices: the model's own, first in it. */
  readonly range: readonly [number, number];
  /** Each of the template's vertices' tint (0.25 ahead of the B-pillar, 0.65 behind it), 0 off the panes (the parts added after the model's). */
  readonly tint: Float32Array;
}

/** The kit's model behind each car (a look's own body the kit's car nearest it, till the look's file is in). */
export const KIT_CARS: Readonly<Partial<Record<VehicleModel, string>>> = {
  sedan: "car-sedan",
  datsun: "car-sedan",
  hatchback: "car-hatchback",
  taxi: "car-taxi",
  van: "car-van",
  delivery: "car-delivery",
};

/**
 * Paints of Lublin 2077, dark (user's notes of 21.11: "more dark cyberpunk"): deep magenta, dark teal,
 * gunmetal, graphite, burnt amber, oxblood, night violet, midnight blue, black. The neon and the
 * lamps of the models stay bright against them.
 */
export const PAINTS = ["#6e1446", "#0f4f57", "#4a505c", "#23293a", "#7a5418", "#4e121e", "#2e1f4d", "#16243f", "#0f1015"] as const;

/** The paint a vehicle's tint seed picks (a trolleybus keeps its livery). */
export const paintOf = (model: VehicleModel, tint: number): number => (model === "trolleybus" ? 0 : (tint >>> 3) % PAINTS.length);

const rest = (sink: GeometrySink, skin?: string): Omit<VehicleTemplate, "positions" | "wheels" | "door" | "doorRight"> => ({
  normals: Float32Array.from(sink.normals),
  uvs: Float32Array.from(sink.uvs),
  colors: Float32Array.from(sink.colors),
  indices: Uint32Array.from(sink.indices),
  vertexCount: sink.vertexCount,
  ...(skin ? { skin } : {}),
});

/** A template with its `taillight` vertices found (on the palette: a skin's lamps are in its texture). */
const lit = (t: VehicleTemplate, data: CityKitData): VehicleTemplate => (t.skin ? t : { ...t, tail: tailVertices(t.uvs, data) });

/** A template from the sink; a close-up's wheels (vertex ranges) become its parts (`vehicle-wheels.ts`). */
const toTemplate = (sink: GeometrySink, skin?: string, wheels?: readonly (readonly [number, number])[], door?: readonly [number, number], parts?: Pick<KitModel, "beacon" | "reverse" | "glass" | "tint">, doorRight?: readonly [number, number]): VehicleTemplate => {
  const positions = Float32Array.from(sink.positions);
  return {
    positions,
    ...rest(sink, skin),
    ...(wheels ? { wheels: wheelParts(positions, wheels) } : {}),
    ...(door ? { door: doorPart(positions, door) } : {}),
    ...(doorRight ? { doorRight: doorPart(positions, doorRight) } : {}),
    ...(parts?.beacon ? { beacon: parts.beacon } : {}),
    ...(parts?.reverse ? { reverse: parts.reverse } : {}),
    ...(parts?.glass && parts.tint ? { glass: glassPart(parts.glass, parts.tint, sink.vertexCount) } : {}),
  };
};

/** The model's panes in a template of `vertices` (the model's first, its tint padded with zeros for the rest). */
const glassPart = (range: readonly [number, number], tint: Float32Array, vertices: number): GlassPart => {
  const all = new Float32Array(vertices);
  all.set(tint.subarray(0, vertices));
  return { range, tint: all };
};

const X: Vec3 = { x: 1, y: 0, z: 0 };
const Y: Vec3 = { x: 0, y: 1, z: 0 };
const Z: Vec3 = { x: 0, y: 0, z: 1 };

/** A box of the vehicle's frame on a swatch, tinted when given (the swatch must be a "tint" one to show it). */
const box = (sink: GeometrySink, data: CityKitData, c: Vec3, half: readonly [number, number, number], swatch: string, tint?: string, axes: readonly [Vec3, Vec3, Vec3] = [X, Y, Z]): void => {
  const from = sink.vertexCount;
  sink.box(c, axes, half, swatchUv(data, swatch));
  if (!tint) return;
  const [r, g, b] = hexRgb(tint);
  for (let v = from; v < sink.vertexCount; v++) sink.colors.splice(v * 4, 3, r, g, b);
};

/** A thin box from `a` to `b` (a boom), `r` thick. */
const rod = (sink: GeometrySink, data: CityKitData, a: Vec3, b: Vec3, r: number, swatch: string): void => {
  const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const len = Math.hypot(d.x, d.y, d.z);
  const u = { x: d.x / len, y: d.y / len, z: d.z / len };
  // An axis across the boom, and the third from both.
  const side = { x: 1, y: 0, z: 0 };
  const up = { x: u.y * side.z - u.z * side.y, y: u.z * side.x - u.x * side.z, z: u.x * side.y - u.y * side.x };
  box(sink, data, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, [r, r, len / 2], swatch, undefined, [side, up, u]);
};

/** The props files as the kit sees them (ADR-0058): their models and the kit's UV of each of their swatches. */
export interface VehicleProps {
  readonly data: CityProps;
  readonly uvs: readonly (readonly [number, number])[];
}

/** How a vehicle is drawn: its look, from the props when they have it, and the phone's versions. */
export interface VehicleLook {
  readonly props?: VehicleProps | null;
  readonly variant?: VehicleVariant | null;
  /** The Low quality (`low`, on any device, 4.12): the variant's `-lite` model near. */
  readonly lite?: boolean;
}

/** How a model of the props is stretched to a body: its footprint, and never above its height. */
const fitOf = (m: KitModel, model: VehicleModel): { sx: number; sy: number; sz: number } => {
  const size = VEHICLE_SIZE[model];
  return { sx: size.width / m.size.x, sy: Math.min(Math.max(1, size.length / m.size.z), size.height / m.size.y), sz: size.length / m.size.z };
};

/**
 * A model of the props stretched to the body's footprint and never above its height (the
 * trolleybus's booms aside), on the kit's UVs; each vertex coloured by its swatch (`color`), which
 * only the tinted swatches show. On a body longer than the model (the sports car on a van's or a
 * delivery's) it grows in height with its length, up to the body's.
 */
const propsVehicle = (props: VehicleProps, m: KitModel, model: VehicleModel, color: (swatch: string) => string, extra?: (sink: GeometrySink) => void): VehicleTemplate => {
  const sink = new GeometrySink();
  // Front +z in the file is -z once parsed (like the kit's cars): turned round.
  sink.addModel(m, { key: m.key, x: 0, y: 0, z: 0, turn: Math.PI, ...fitOf(m, model), tint: "#ffffff" });
  if (m.skin) {
    // Its own texture (the close-up, 21.11): its UVs as they are, the paint on every vertex (the skin's alpha says where it shows).
    const [r, g, b] = hexRgb(color("paint"));
    for (let v = 0; v * 4 < sink.colors.length; v++) sink.colors.splice(v * 4, 3, r, g, b);
    // The kit's sink moves UVs into the palette's rows: the skin's are its own.
    for (let i = 0; i < m.uvs.length; i++) sink.uvs[i] = m.uvs[i] ?? 0;
    // The door solid, so that it has an inside when it is up (3.12), while it is still the sink's last range;
    // a lined door has its own (4.12: the copy of its window showed as a black slab from the seat).
    const door = m.door && (m.doorLined ? m.door : solidDoor(sink, m.door));
    // The other seat's door (ADR-0116 stage 5b2) is the model's last range, unlined: made solid as the driver's was.
    const doorRight = m.doorRight && solidDoor(sink, m.doorRight);
    extra?.(sink);
    return toTemplate(sink, m.skin, m.wheels, door, m, doorRight);
  }
  for (let v = 0; v * 2 < m.uvs.length; v++) {
    const s = swatchAt(props.data, m.uvs[v * 2] ?? 0, m.uvs[v * 2 + 1] ?? 0);
    const uv = props.uvs[s] ?? [0, 0];
    sink.uvs[v * 2] = uv[0];
    sink.uvs[v * 2 + 1] = uv[1];
    const [r, g, b] = hexRgb(color(props.data.swatches[s]?.name ?? ""));
    sink.colors.splice(v * 4, 3, r, g, b);
  }
  extra?.(sink);
  return toTemplate(sink, undefined, undefined, undefined, m);
};

/** A car of the kit stretched to its real size, its paint in the vertex colour. */
const kitCar = (data: CityKitData, model: VehicleModel, paint: string): VehicleTemplate | null => {
  const key = KIT_CARS[model];
  const m = key ? data.models.get(key) : undefined;
  if (!m) return null;
  const size = VEHICLE_SIZE[model];
  const sink = new GeometrySink();
  // The kit's cars face -z: turned round to face +z.
  sink.addModel(m, { key: m.key, x: 0, y: 0, z: 0, turn: Math.PI, sx: size.width / m.size.x, sy: size.height / m.size.y, sz: size.length / m.size.z, tint: paint });
  return toTemplate(sink);
};

/**
 * Where the gear meets the trolleybus's body: the destination sign on the front of the procedural body,
 * or 8 cm back on РоАЗ-5236's windscreen, which leans back to 5.90 m at the sign's height; the neon line
 * 2 cm out of the procedural body's side, or on the model's, 1.26 m out at the roof's edge (4.12).
 */
const GEAR_FIT = { box: { front: 0.02, side: 0.02 }, model: { front: -0.08, side: -0.01 } } as const;

/**
 * The trolleybus's gear over any body: the roof's box, two booms up to the wires, the destination sign at
 * the top of the windscreen, and Lublin 2077's thin cyan neon line along the roof's edge, in the red band
 * (MPK's livery has none: kept off its white and green, 4.12).
 */
const trolleyGear = (sink: GeometrySink, data: CityKitData, fit: { readonly front: number; readonly side: number }): void => {
  const { width, length } = VEHICLE_SIZE.trolleybus;
  const hw = width / 2;
  const hl = length / 2;
  box(sink, data, { x: 0, y: 3.18, z: -1.5 }, [0.8, 0.14, 2.4], "metal");
  for (const sx of [-1, 1]) {
    rod(sink, data, { x: sx * 0.32, y: 3.32, z: 0.8 }, { x: sx * 0.32, y: 6.05, z: -4.6 }, 0.04, "dark");
    box(sink, data, { x: sx * (hw + fit.side), y: 2.88, z: 0 }, [0.01, 0.01, hl - 0.6], "neon-cyan");
  }
  box(sink, data, { x: 0, y: 2.46, z: hl + fit.front }, [0.8, 0.12, 0.02], "neon-amber");
};

/** Lublin's trolleybus: white over a green skirt, a red roof, dark glass, two booms up to the wires. */
const trolleybus = (data: CityKitData): VehicleTemplate => {
  const sink = new GeometrySink();
  const { width, length } = VEHICLE_SIZE.trolleybus;
  const hw = width / 2;
  const hl = length / 2;
  box(sink, data, { x: 0, y: 1.75, z: 0 }, [hw, 1.15, hl], "paint", TROLLEY_LIVERY.paint);
  box(sink, data, { x: 0, y: 0.62, z: 0 }, [hw + 0.01, 0.3, hl + 0.01], "wall-dark", TROLLEY_LIVERY["wall-dark"]);
  box(sink, data, { x: 0, y: 1.95, z: -0.3 }, [hw + 0.015, 0.5, hl - 0.5], "glass-dark");
  box(sink, data, { x: 0, y: 1.8, z: hl + 0.01 }, [hw - 0.15, 0.75, 0.02], "glass-blue");
  box(sink, data, { x: 0, y: 2.97, z: 0 }, [hw - 0.08, 0.08, hl - 0.2], "wall", TROLLEY_LIVERY.wall);
  for (const sx of [-1, 1]) {
    box(sink, data, { x: sx * 0.85, y: 0.9, z: hl + 0.02 }, [0.2, 0.09, 0.02], "headlight");
    box(sink, data, { x: sx * 0.95, y: 0.95, z: -hl - 0.02 }, [0.14, 0.12, 0.02], "taillight");
    for (const z of [-3.9, 3.6]) box(sink, data, { x: sx * (hw - 0.12), y: 0.5, z }, [0.16, 0.5, 0.5], "tyre");
  }
  trolleyGear(sink, data, GEAR_FIT.box);
  return toTemplate(sink);
};

/** The far vehicle: its body, a cabin, lamps front and back. A few dozen vertices. */
const farVehicle = (data: CityKitData, model: VehicleModel, paint: string): VehicleTemplate => {
  const sink = new GeometrySink();
  const { width, length, height } = VEHICLE_SIZE[model];
  const hw = width / 2;
  const hl = length / 2;
  const bus = model === "trolleybus";
  const body = bus ? TROLLEY_LIVERY.paint : paint;
  const low = bus ? height * 0.92 : height * 0.55;
  box(sink, data, { x: 0, y: 0.25 + low / 2, z: 0 }, [hw, low / 2, hl], "paint", body);
  if (!bus) box(sink, data, { x: 0, y: 0.25 + low + (height - low - 0.25) / 2, z: -hl * 0.1 }, [hw * 0.85, (height - low - 0.25) / 2, hl * 0.55], "glass-dark");
  for (const sx of [-1, 1]) {
    box(sink, data, { x: sx * hw * 0.65, y: 0.7, z: hl + 0.02 }, [0.18, 0.08, 0.02], "headlight");
    box(sink, data, { x: sx * hw * 0.7, y: 0.75, z: -hl - 0.02 }, [0.15, 0.08, 0.02], "taillight");
  }
  return toTemplate(sink);
};

/** A vehicle's geometry: near, far, its close-up when its look has one at hand, or the name of its close-up's own file. */
export interface VehicleTemplates {
  readonly near: VehicleTemplate;
  readonly far: VehicleTemplate;
  readonly high?: VehicleTemplate;
  /** Its close-up's own file (`KitModel.closeUp`), loaded when needed (4.12). */
  readonly closeUp?: string;
  /** Its headlights in its own frame (ADR-0134): off its near model's `headlight` triangles, else at the front corners. */
  readonly lamps: readonly HeadLamp[];
}

/** Each swatch's colour on a body in a paint (an index into PAINTS): its look's livery, the trolleybus's, else the paint. */
const tints = (model: VehicleModel, paint: number, livery?: VehicleVariant["livery"]) => {
  const color = PAINTS[paint] ?? PAINTS[0];
  return (swatch: string): string => livery?.[swatch] ?? (model === "trolleybus" ? (TROLLEY_LIVERY[swatch] ?? color) : color);
};

/** The trolleybus's roof gear and booms, added to its near version and its close-up. */
const gearOf = (data: CityKitData, model: VehicleModel) => (model === "trolleybus" ? (sink: GeometrySink) => trolleyGear(sink, data, GEAR_FIT.model) : undefined);

/**
 * The near and far geometry of a model in a paint (index into PAINTS), in the look given; null for
 * a car the kit lacks. A look's model missing from the props falls back to the kit's car (or the
 * procedural trolleybus), and its far version to the boxes.
 */
export const vehicleTemplates = (
  data: CityKitData,
  model: VehicleModel,
  paint: number,
  look: VehicleLook = {},
): VehicleTemplates | null => {
  const color = PAINTS[paint] ?? PAINTS[0];
  const props = look.props ?? null;
  const key = look.variant?.key;
  const fromProps = (k: string): KitModel | undefined => (props && key !== undefined ? props.data.models.get(k) : undefined);
  const tintOf = tints(model, paint, look.variant?.livery);
  const gear = gearOf(data, model);
  const nearModel = (look.lite ? fromProps(`${key}-lite`) : undefined) ?? fromProps(key ?? "");
  const near = props && nearModel ? propsVehicle(props, nearModel, model, tintOf, gear) : model === "trolleybus" ? trolleybus(data) : kitCar(data, model, color);
  const farModel = fromProps(`${key}-far`);
  const far = props && farModel ? propsVehicle(props, farModel, model, tintOf) : farVehicle(data, model, color);
  // The close-up of the nearest few (19.11), not at the Low quality (`lite`, any device).
  const highModel = look.lite ? undefined : fromProps(`${key}-hi`);
  const high = props && highModel ? propsVehicle(props, highModel, model, tintOf, gear) : undefined;
  // Or in a file of its own, loaded when needed (4.12): its name off the near model.
  const closeUp = high || look.lite ? undefined : fromProps(key ?? "")?.closeUp;
  // The lamps off the near model (not its phone version's, G-1679, nor its close-up's skin, G-1673), the same at every distance.
  const lampModel = fromProps(key ?? "");
  const fit = lampModel && fitOf(lampModel, model);
  const lamps = (props && lampModel && fit ? headlampsOf(props.data, lampModel, fit.sx, fit.sy, fit.sz) : null) ?? defaultHeadlamps(model);
  return near ? { near: lit(near, data), far: lit(far, data), lamps, ...(high ? { high: lit(high, data) } : {}), ...(closeUp ? { closeUp } : {}) } : null;
};

/**
 * The close-up of a look from its own file (`city/vehicles/<look>-hi.glb`, loaded when needed, 4.12),
 * fitted to the body in a paint (an index into PAINTS, or its look's `livery.paint`: Tessen's navy), as
 * `vehicleTemplates` fits one of the props: on the palette (the trolleybus's and the civilian hovercar's,
 * ADR-0131 stage 2) each swatch tinted as its near version, the trolleybus's gear on its roof; null when
 * the file lacks it.
 */
export const closeUpTemplate = (data: CityKitData, file: CityProps, name: string, model: VehicleModel, paint: number, livery?: VehicleVariant["livery"]): VehicleTemplate | null => {
  const m = file.models.get(name);
  if (!m) return null;
  return lit(propsVehicle({ data: file, uvs: kitUvs(file, data) }, m, model, tints(model, paint, livery), gearOf(data, model)), data);
};
