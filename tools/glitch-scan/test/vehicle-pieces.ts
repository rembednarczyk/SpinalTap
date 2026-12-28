import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { VEHICLE_SIZE, type VehicleModel, bodySpec, driverSeat, hoverSpec, isDrivable } from "../../../packages/core/src";
import { parseCityKit } from "../../../packages/engine/src/renderer/city-kit-data";
import { type CityProps, kitUvs, mergeCityProps, parseCityProps } from "../../../packages/engine/src/renderer/city-props";
import { type VehicleProps, type VehicleTemplate, closeUpTemplate, paintOf, vehicleTemplates } from "../../../packages/engine/src/renderer/vehicle-models";
import { VEHICLE_VARIANTS, type VehicleVariant, pickVariant } from "../../../packages/engine/src/renderer/vehicle-variants";
import type { ParkedCar } from "../../../packages/sim/src/content/parked-cars";
import { FACTION_COLORS, TESSEN_LIGHTS } from "../../../packages/engine/src/renderer/faction-colors";
import { decodePng } from "../../../packages/engine/test/png-rgba";
import { sourceRemnants } from "../../../packages/engine/test/skin-probes";
import { doorFaults } from "../../../packages/engine/test/vehicle-door-probes";
import { type GlassKind, type PlatesAt, type SeatAt, glbExtras, openRays, seatFaults, sedanWindowHits, windowHits } from "../../../packages/engine/test/vehicle-probes";

/**
 * The street's vehicles of ADR-0058 stage 4 as the renderer draws them, against the bodies the
 * simulation gives them (`VEHICLE_SIZE`: what the player bumps into and hides behind). A look is
 * a model fitted to a body; a look that leaves part of its body bare, reaches out of it or hangs
 * above the road is a glitch wherever such a vehicle stands. Every parked car of the city is
 * checked in the look its seed picks (near, far and on the phone), and every look once for the
 * traffic, whose seeds come as it drives. With the file loaded, as the game draws them: the
 * fallbacks before it loads (the kit's cars with the boxes far away, the procedural trolleybus)
 * are not looks. And every look's close-up (`-hi`, in the props or a file of its own, 4.12) on every
 * body it fits, once: against its body as the others, and on the bodies she drives from its seat
 * (`vehicle-probes.ts`: her seat's room, the cabin closed round her, her window clear). Tessen's patrol car on
 * repulsors too (ADR-0116, `LOOKED`), though no body of the city wears it yet: its lowest the pods' undersides at
 * its hover, her seat its file's (`seat`: the simulation's is a car's until stage 3). And the civilian hovercar (stage
 * 7a), a share of the traffic's draw, with its close-up (ADR-0131 stage 2).
 */

type Finding = { readonly at: string; readonly what: string };
export type VehicleLod = "near" | "far" | "lite" | "hi";

/** How far a look may reach out of its body's footprint (m): the trolleybus's neon strips stand 3 cm off its sides. */
const OUT = 0.02;
const OUT_TROLLEY = 0.04;
/** The share of its body's length and width a look must cover. */
const COVER_LENGTH = 0.97;
const COVER_WIDTH = 0.9;
/** How far its lowest point may stand off the road (m), a hover's off its hover. */
const OFF_ROAD = 0.05;
/**
 * How far a hover's phone version may stand off its hover (m): its rings are their lit hoops alone, the tyre round them
 * left out, their undersides 6 cm over the near version's (the civilian hovercar, `vehicle-cyber-look.test.ts`).
 * Nothing of it meets the road, so no gap shows.
 */
const OFF_HOVER_LITE = 0.08;
/**
 * The bodies whose looks the scan checks: every body the renderer has a look for, the city's, the patrol car (ADR-0116
 * stage 2) and the civilian hovercar (stage 7a). Taken from the renderer's table, not listed here: the hovercar was
 * missed by such a list (G-1612).
 */
export const LOOKED = Object.keys(VEHICLE_VARIANTS) as readonly VehicleModel[];

const extent = (t: VehicleTemplate) => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < t.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, t.positions[i + k]!);
      max[k] = Math.max(max[k]!, t.positions[i + k]!);
    }
  }
  return { min: min as [number, number, number], max: max as [number, number, number] };
};

/** What is wrong with a drawn vehicle in its own frame against its body, by check; empty when nothing. */
export const vehicleFaults = (model: VehicleModel, lod: VehicleLod, t: VehicleTemplate): Partial<Record<"vehicle-off-body" | "vehicle-short-of-body" | "vehicle-floating", string>> => {
  const { width, length, height } = VEHICLE_SIZE[model];
  const { min, max } = extent(t);
  const out: Partial<Record<"vehicle-off-body" | "vehicle-short-of-body" | "vehicle-floating", string>> = {};
  const reach = model === "trolleybus" ? OUT_TROLLEY : OUT;
  // The trolleybus's booms rise to the wires above its body.
  const top = model === "trolleybus" && lod !== "far" ? Infinity : height + 0.01;
  if (Math.max(-min[0], max[0]) > width / 2 + reach || Math.max(-min[2], max[2]) > length / 2 + reach || max[1] > top) {
    out["vehicle-off-body"] = `${lod} x ${min[0].toFixed(2)}..${max[0].toFixed(2)}, z ${min[2].toFixed(2)}..${max[2].toFixed(2)}, top ${max[1].toFixed(2)} for ${width} x ${length} x ${height}`;
  }
  if (max[2] - min[2] < length * COVER_LENGTH || max[0] - min[0] < width * COVER_WIDTH) {
    out["vehicle-short-of-body"] = `${lod} ${(max[0] - min[0]).toFixed(2)} x ${(max[2] - min[2]).toFixed(2)} for ${width} x ${length}`;
  }
  const hover = hoverSpec(model)?.repulsors.hover;
  const ground = hover ?? 0;
  const off = hover !== undefined && lod === "lite" ? OFF_HOVER_LITE : OFF_ROAD;
  if (min[1] > ground + off || min[1] < ground - 0.01) out["vehicle-floating"] = `${lod} lowest at ${min[1].toFixed(2)} m`;
  return out;
};

const cityFile = (name: string) => new URL(`../../../packages/app/public/city/${name}`, import.meta.url);
const file = (name: string): ArrayBuffer => {
  const b = readFileSync(cityFile(name));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/**
 * The looks with files of their own (4.12, `city/vehicles/<look>.glb`), which the game loads with the props: every look
 * of the renderer's table that has one, not a list of its own (G-1612: `veh-cyber` was left out of one).
 */
export const lookFiles = (): string[] => [...new Set(LOOKED.flatMap((m) => VEHICLE_VARIANTS[m].map((v) => v.key)))].filter((k) => existsSync(cityFile(`vehicles/${k}.glb`)));

/** The city kit and the looks' props as the game loads them: the looks with files of their own (4.12) with the props. */
export const loadLooks = (): { readonly kit: ReturnType<typeof parseCityKit>; readonly look: VehicleProps } => {
  const kit = parseCityKit(file("city-kit.glb"));
  const props = lookFiles().reduce((p, k) => mergeCityProps(p, parseCityProps(file(`vehicles/${k}.glb`))), parseCityProps(file("vehicle-props.glb")));
  return { kit, look: { data: props, uvs: kitUvs(props, kit) } };
};

/** Every look of every body the checks take, fitted to it as the renderer fits it (its close-up's file in `pair.closeUp`). */
export const fittedLooks = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps) =>
  LOOKED.flatMap((model) => VEHICLE_VARIANTS[model].map((variant) => ({ model, variant, pair: vehicleTemplates(kit, model, 0, { props: look, variant }) })));

/** The checks of the vehicles' looks over the city's parked cars and the traffic's looks. */
export const vehicleChecks = (parked: readonly ParkedCar[]): Record<string, () => Finding[]> => {
  let memo: Map<string, Partial<Record<string, string>>> | null = null;
  const { kit, look } = loadLooks();
  const props = look.data;
  const has = (k: string) => kit.models.has(k) || props.models.has(k);
  const keyOf = (model: VehicleModel, v: VehicleVariant | null) => `${model}:${v?.key ?? "procedural"}`;
  const skins: Skins = new Map();
  const closeUps = closeUpChecks(kit, look, skins);
  /** The faults of every look of every body, near, far and on the phone. */
  const faults = (): Map<string, Partial<Record<string, string>>> => {
    if (memo) return memo;
    memo = new Map();
    for (const { model, variant, pair } of fittedLooks(kit, look)) {
      const lite = vehicleTemplates(kit, model, 0, { props: look, variant, lite: true });
      if (!pair || !lite) continue;
      memo.set(keyOf(model, variant), { ...vehicleFaults(model, "far", pair.far), ...vehicleFaults(model, "lite", lite.near), ...vehicleFaults(model, "near", pair.near) });
    }
    return memo;
  };
  const check = (name: string) => (): Finding[] => {
    const all = faults();
    const cars = parked.flatMap((c) => {
      const what = all.get(keyOf(c.model, pickVariant(c.model, c.tint, has)))?.[name];
      return what ? [{ at: `${c.x.toFixed(0)},${c.z.toFixed(0)}`, what: `${c.model} (paint ${paintOf(c.model, c.tint)}): ${what}` }] : [];
    });
    const looks = [...all].flatMap(([k, f]) => (f[name] ? [{ at: `traffic ${k}`, what: f[name] }] : []));
    return [...cars, ...looks];
  };
  return {
    /** A vehicle drawn out of its body: past its footprint or above its roof (the trolleybus's booms aside). */
    "vehicle-off-body": check("vehicle-off-body"),
    /** A vehicle drawn short of its body: the player bumps into a car where none shows. */
    "vehicle-short-of-body": check("vehicle-short-of-body"),
    /** A vehicle hanging over the road or sunk into it. */
    "vehicle-floating": check("vehicle-floating"),
    ...closeUps,
    /**
     * A skin keeping its source's colour or white amid its paint, lit and untinted (#1378: the Merc's yellow round its
     * star, the white specks of its bumper's lip half grown into by the paint).
     */
    "vehicle-skin-remnant": () => skinRemnants(kit, look, skins),
  };
};

/** The skins' texels decoded so far, by the skin's name: the close-ups' doors read them first, the remnants' check again. */
type Skins = Map<string, ReturnType<typeof decodePng>>;

/** The colours of the bakes' own decals (a Porsche's stripe in Hebi's green, Tessen's lights): not remnants. */
const OWN_DECALS: readonly string[] = [...Object.values(FACTION_COLORS).filter((c): c is string => c !== undefined), ...TESSEN_LIGHTS];

/**
 * The skins of the looks, near and close up, as the renderer finds them (a look's model's `skin` in its file): each
 * once, by name (`skin <name>`), with the count of its source's colour left amid its paint (`sourceRemnants`).
 */
const skinRemnants = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps, decoded: Skins): Finding[] => {
  const skins = new Map<string, CityProps>();
  const add = (data: CityProps, key: string) => {
    const skin = data.models.get(key)?.skin;
    if (skin && data.skins?.has(skin) && !skins.has(skin)) skins.set(skin, data);
  };
  for (const { variant, pair } of fittedLooks(kit, look)) {
    add(look.data, variant.key);
    if (pair?.closeUp) add(parseCityProps(file(`vehicles/${pair.closeUp}.glb`)), pair.closeUp);
    else add(look.data, `${variant.key}-hi`);
  }
  return [...skins].flatMap(([skin, data]) => {
    const { count, at } = sourceRemnants(decoded.get(skin) ?? decodePng(data.skins!.get(skin)!.color, inflateSync), OWN_DECALS);
    return count > 0 ? [{ at: `skin ${skin}`, what: `${count} texels of the source's colour or white amid the paint, the first at ${at!.join(",")}` }] : [];
  });
};

/**
 * What a close-up's triangle is to her window's probe (G-1635), from its file's glass range (`glass`, ADR-0131 3a) and
 * inside (the palette tool's hovercar); none for a file that does not say its inside (Kozioł's says its glass only): the
 * probe keeps a sedan's window.
 */
export const kindIn = (name: string): ((triangle: number) => GlassKind) | undefined => {
  const extras = glbExtras(file(`vehicles/${name}.glb`), name);
  if (!extras.glass || !extras.inside) return undefined;
  const [{ first: g, count: gn }, [first, count]] = [extras.glass as { first: number; count: number }, extras.inside as [number, number]];
  // `glass` counts indices (the renderer's range), `inside` triangles.
  return (i) => (i * 3 >= g && i * 3 < g + gn ? "glass" : i >= first && i < first + count ? "inside" : "body");
};

/**
 * Her window from her seat in a close-up: along a sedan's window, and with its file's panes and inside (`kind`) along
 * every ray through them too. Each alone misses what the other finds (G-1635, verifier of 19.12): the panes' probe a pane
 * turned to her (G-1104's black slab) and a pane painted over with its lining (the flank before G-1636: the body's paint
 * is no pane), a sedan's window a lining laid over a pane off its three rays. A plate behind the panes (`plates`) is
 * a sedan's window's finding before a pane alone (`sedanWindowHits`).
 */
export const closeUpWindow = (t: VehicleTemplate, seat: SeatAt, kind?: (triangle: number) => GlassKind, plates?: PlatesAt): string[] =>
  kind ? [...sedanWindowHits(t, seat, plates), ...windowHits(t, seat, kind)] : sedanWindowHits(t, seat, plates);

/**
 * A close-up's plates behind its panes and its panes (its file's `plates` and `glass`, indices, ADR-0131 pkt 5), for a
 * sedan's window (`sedanWindowHits`); none for a file with no plates.
 */
export const platesIn = (name: string): PlatesAt | undefined => {
  const extras = glbExtras(file(`vehicles/${name}.glb`), name);
  const [plates, glass] = [extras.plates, extras.glass] as ({ first: number; count: number } | undefined)[];
  if (!plates || !glass) return undefined;
  const within = (r: { first: number; count: number }) => (i: number) => i * 3 >= r.first && i * 3 < r.first + r.count;
  return { plate: within(plates), glass: within(glass) };
};

/** Where she sits in a look's close-up: the simulation's seat, its height a hover's file's (`seat`, ADR-0116). */
export const seatIn = (model: VehicleModel, name: string): { readonly x: number; readonly y: number; readonly z: number } => {
  const seat = driverSeat(bodySpec(model));
  if (!hoverSpec(model)) return seat;
  const hips = (glbExtras(file(`vehicles/${name}.glb`), name).seat as number[] | undefined)?.[1];
  return { ...seat, y: hips ?? seat.y };
};

type CloseUpKind = "vehicle-closeup-off-body" | "vehicle-closeup-short-of-body" | "vehicle-closeup-floating" | "vehicle-closeup-seat" | "vehicle-closeup-cabin-open" | "vehicle-closeup-window" | "vehicle-closeup-door";
/** The probes of a close-up, each run once for the kinds it finds. */
type CloseUpStage = "box" | "seat" | "cabin-open" | "window" | "door";
const STAGE_OF: Record<CloseUpKind, CloseUpStage> = {
  "vehicle-closeup-off-body": "box",
  "vehicle-closeup-short-of-body": "box",
  "vehicle-closeup-floating": "box",
  "vehicle-closeup-seat": "seat",
  "vehicle-closeup-cabin-open": "cabin-open",
  "vehicle-closeup-window": "window",
  "vehicle-closeup-door": "door",
};
/** A look's close-up on a body it fits: its template, the props it comes from, whether in a file of its own, her seat if she drives it. */
interface CloseUp {
  readonly key: string;
  readonly model: VehicleModel;
  readonly name: string;
  readonly t: VehicleTemplate;
  readonly data: CityProps | undefined;
  readonly file: boolean;
  readonly seat: SeatAt | null;
}

/**
 * The checks of the looks' close-ups (4.12): each look's `-hi` on each body it fits, at hand in the props
 * (`veh-koziol-hi`) or in a file of its own (`city/vehicles/<look>-hi.glb`), as the renderer fits it. A close-up
 * is the same on every car of its look, so it is found once a body and look (`closeup <body>:<close-up>`), not
 * at every parked car.
 */
const closeUpChecks = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps, skins: Skins): Record<CloseUpKind, () => Finding[]> => {
  let fitted: CloseUp[] | null = null;
  const memo = new Map<CloseUpStage, Map<string, Partial<Record<CloseUpKind, string>>>>();
  const files = new Map<string, CityProps>();
  /** A close-up's skin's texels, decoded once a skin. */
  const skinOf = (data: CityProps, key: string) => {
    if (!skins.has(key)) skins.set(key, decodePng(data.skins!.get(key)!.color, inflateSync));
    return skins.get(key)!;
  };
  /** Every look's close-up on every body it fits, with her seat on a body she drives. */
  const closeUps = (): CloseUp[] => {
    if (fitted) return fitted;
    fitted = [];
    for (const { model, variant, pair } of fittedLooks(kit, look)) {
      const name = pair?.closeUp ?? `${variant.key}-hi`;
      if (pair?.closeUp && !files.has(name)) files.set(name, parseCityProps(file(`vehicles/${name}.glb`)));
      const t = pair?.high ?? (pair?.closeUp ? closeUpTemplate(kit, files.get(name)!, name, model, 0, variant.livery) : null);
      if (!t) continue;
      const data = pair?.high ? look.data : files.get(name);
      fitted.push({ key: `${model}:${name}`, model, name, t, data, file: !!pair?.closeUp, seat: isDrivable(model) ? seatIn(model, name) : null });
    }
    return fitted;
  };
  /** What a stage finds on a close-up, by kind. */
  const findsOf = (stage: CloseUpStage, { model, name, t, data, file: own, seat }: CloseUp): Partial<Record<CloseUpKind, string>> => {
    if (stage === "box") {
      const box = vehicleFaults(model, "hi", t);
      return {
        ...(box["vehicle-off-body"] ? { "vehicle-closeup-off-body": box["vehicle-off-body"] } : {}),
        ...(box["vehicle-short-of-body"] ? { "vehicle-closeup-short-of-body": box["vehicle-short-of-body"] } : {}),
        ...(box["vehicle-floating"] ? { "vehicle-closeup-floating": box["vehicle-floating"] } : {}),
      };
    }
    if (!seat) return {};
    if (stage === "seat") {
      const room = seatFaults(t, seat);
      return room.length ? { "vehicle-closeup-seat": room.join("; ") } : {};
    }
    if (stage === "cabin-open") {
      const open = openRays(t, seat);
      return open.length ? { "vehicle-closeup-cabin-open": `${open.length} rays out (az/el): ${open.join(" ")}` } : {};
    }
    if (stage === "window") {
      const window = closeUpWindow(t, seat, own ? kindIn(name) : undefined, own ? platesIn(name) : undefined);
      return window.length ? { "vehicle-closeup-window": `the driver's window hidden from her seat (dy/dz or az/el): ${window.join(" ")}` } : {};
    }
    if (!(t.door && t.skin && data?.skins?.has(t.skin))) return {};
    const d = doorFaults(t, skinOf(data, t.skin), seat);
    const rays = [d.opening, d.card].flatMap((l, i) => (l.length ? [`${l.length} ${i ? "card" : "opening"} rays on paint or street, the first ${l[0]}`] : []));
    const what = [...d.strips, ...rays, ...d.shape];
    return what.length ? { "vehicle-closeup-door": what.join("; ") } : {};
  };
  // A stage runs in the first test of its kinds, not all of them in the first close-up's (G-1831: the door's and the
  // rays' probes made `vehicle-closeup-off-body` 15 s of 20 on CI): the same findings, a close-up's last on its key.
  const faults = (stage: CloseUpStage): Map<string, Partial<Record<CloseUpKind, string>>> => {
    const found = memo.get(stage) ?? new Map(closeUps().map((c) => [c.key, findsOf(stage, c)] as const));
    memo.set(stage, found);
    return found;
  };
  const check = (kind: CloseUpKind) => (): Finding[] => [...faults(STAGE_OF[kind])].flatMap(([k, f]) => (f[kind] ? [{ at: `closeup ${k}`, what: f[kind] }] : []));
  return {
    /** A close-up out of its body: past its footprint or above its roof. */
    "vehicle-closeup-off-body": check("vehicle-closeup-off-body"),
    /** A close-up short of its body. */
    "vehicle-closeup-short-of-body": check("vehicle-closeup-short-of-body"),
    /** A close-up hanging over the road or sunk into it. */
    "vehicle-closeup-floating": check("vehicle-closeup-floating"),
    /** Where the simulation seats her: no floor under her, no cushion, a part through her up to her chest, no roof over her head. */
    "vehicle-closeup-seat": check("vehicle-closeup-seat"),
    /** The cabin open round her eye: the road through the floor, the sky through the roof. */
    "vehicle-closeup-cabin-open": check("vehicle-closeup-cabin-open"),
    /** Her own window hidden from her seat by a face of the door (G-1104: the engine's copy of its glass, a black slab). */
    "vehicle-closeup-window": check("vehicle-closeup-window"),
    /**
     * Her door cut off the car's line (the user's decision of 6.12): a strip of the body's paint on it or of its own
     * left on the body, paint or street through its opening or on its card from her seat, its outline off the side's.
     */
    "vehicle-closeup-door": check("vehicle-closeup-door"),
  };
};
