/**
 * The kerbs the orthophoto (PZGiK) places otherwise than the import's rule (T-247, G-570). Along a
 * street the map gives no width, a gap of a metre and more between its carriageway and the paving
 * beside it is taken for asphalt the estimate left out (`kerbFills`): parking lanes and bus bays,
 * mostly. Where the gap is a lawn, or the estimate is the asphalt's true width and the gap a
 * pavement, the map is corrected here: a lawn the map lacks (the march to the paving stops at it),
 * or the width measured on the photograph (the street's width is then no estimate): the widths go
 * to the table measured on the orthophoto (`ORTHO_CORRECTIONS`, ADR-0080 PR 10).
 */
import type { AddedArea, TagCorrection } from "./corrections.ts";
import { CAR_FREE_CORRECTIONS } from "./corrections-car-free.ts";
import { DEPTAKI_CORRECTIONS } from "./corrections-deptaki.ts";
import { PATHS_UNDER_WORKS } from "./corrections-paths.ts";
import { CASTLE_GATE } from "./corrections-castle.ts";
import { KATEDRA_CORRECTIONS, KATEDRA_PARTS, TRYNITARSKA_AREAS, TRYNITARSKA_CORRECTIONS } from "./corrections-katedra.ts";
import { KATEDRALNY_PARKING_CORRECTIONS, MURKI_CORRECTIONS } from "./corrections-murki.ts";
import { KRAKOWSKIE_ADDED_AREAS } from "./corrections-radziwillowska.ts";
import type { Line } from "./features.ts";
import { type Pt, lineLength, offsetPoints, pointAlong } from "./geometry.ts";
import { ORTHO_WIDTHS } from "./ortho-widths.generated.ts";

/** An added area of T-247: corners off the map's nodes. */
const t247 = (name: string, tags: AddedArea["tags"], ring: readonly Pt[], reason: string): AddedArea => ({
  id: `T-247/${name}`,
  tags,
  ring,
  nodesOf: ring.map(() => null),
  reason,
  ref: "T-247",
});

const pts = (xz: readonly (readonly [number, number])[]): Pt[] => xz.map(([x, z]) => ({ x, z }));

/**
 * The verge between Andersa's northbound carriageway w231037230 and its sidewalk on the east, from
 * the junction at z 345 to the one at z 413: 1.6-2.5 m of grass on the photograph, no area in the
 * map. 0.4 m under the carriageway's band and 0.5 m under the sidewalk's, both drawn over it.
 */
const ANDERSA_VERGE: AddedArea = t247(
  "trawnik-andersa",
  { landuse: "grass" },
  pts([
    [2391.45, 345.22],
    [2387.74, 352.33],
    [2385.82, 357.48],
    [2384.31, 363.64],
    [2383.7, 370.61],
    [2384.61, 381.07],
    [2390.81, 413.57],
    [2393.61, 413.4],
    [2387.79, 384.21],
    [2386.2, 371.28],
    [2386.99, 363.39],
    [2389.07, 355.16],
    [2392.14, 348.53],
    [2394.02, 345.67],
  ]),
  "pas trawy 1,6–2,5 m między jezdnią Andersa w231037230 a chodnikiem na ortofoto PZGiK, w OSM bez obszaru; reguła G-570 kładła tu asfalt",
);

/**
 * The strip of grass before the garden centre's greenhouses along the parking aisle w1561106064
 * (x 2672-2697): 0.8-1.2 m between the bands, 0.3 m under each.
 */
const AISLE_VERGE: AddedArea = t247(
  "trawnik-w1561106064",
  { landuse: "grass" },
  pts([
    [2672.99, 289.38],
    [2673.79, 289.1],
    [2678.76, 289.6],
    [2680.05, 289.86],
    [2685.93, 293.65],
    [2687.11, 294.54],
    [2694.91, 300.73],
    [2696.66, 298.54],
    [2688.05, 293.34],
    [2679.05, 287.94],
    [2674.67, 285.91],
    [2671.88, 286.1],
  ]),
  "pas trawy przed szklarniami przy alejce parkingu w1561106064 na ortofoto PZGiK, w OSM bez obszaru; import kładł tu chodnik",
);

/** The tail of `ADDED_AREAS` in draw order: Krakowskie Przedmieście's (T-243, T-245), T-247's lawns, then the Archikatedra's parts (T-349). */
export const ADDED_AREAS_TAIL: readonly AddedArea[] = [...KRAKOWSKIE_ADDED_AREAS, ANDERSA_VERGE, AISLE_VERGE, ...KATEDRA_PARTS, ...TRYNITARSKA_AREAS];

/**
 * The carriageways' widths measured on the orthophoto (ADR-0080 PR 10, `pnpm orto:widths`, the
 * generated table), T-247's widths by hand pinned in it: a way's `width:carriageway`, so the street
 * is no estimate (source `ortho`) and `kerbFills` leaves it as it is. A correction by hand of the
 * same way keeps its own tags over it (`corrections.ts`).
 */
export const ORTHO_CORRECTIONS: readonly TagCorrection[] = ORTHO_WIDTHS.map(([id, width, left, right, sides, ref]) => ({
  id,
  tags: { "width:carriageway": String(width) },
  reason: ref ? `szerokość ${width} m z ortofoto PZGiK, ustalona ręcznie (${ref})` : `szerokość ${width} m z ortofoto PZGiK (pomiar co 5 m, strony ${sides}: ${left} m w lewo, ${right} m w prawo od osi)`,
  ref: ref || "ADR-0080",
}));

/** Metres a measured way's carriageway lies left of its axis in OSM (negative: right): half its sides' difference to 0.1 m (the measure's step; finer is no truer), 0 for a width pinned by hand. */
export const ORTHO_OFFSETS: ReadonlyMap<string, number> = new Map(ORTHO_WIDTHS.map(([id, , left, right]) => [id, Math.round(((left - right) / 2) * 10) / 10]));

const ORTHO_BY_ID = new Map(ORTHO_WIDTHS.map((r) => [r[0], r]));

/** The sides of a way's carriageway (left, right) whose width the orthophoto gives; none for a way not in the table. */
export const orthoSides = (id: string): readonly [boolean, boolean] | undefined => {
  const row = ORTHO_BY_ID.get(id);
  return row && [row[4].includes("l"), row[4].includes("r")];
};

/** The carriageway's width the orthophoto measures for a way (m), or null for a way not in the table. */
export const orthoWidth = (id: string): number | null => ORTHO_BY_ID.get(id)?.[1] ?? null;

/** How fast a measured carriageway moves aside from its ends (m aside per m along), as the ADR's ramp between stations. */
const ORTHO_RAMP = 0.1;

/** Metres a measured way's carriageway lies left of its line, by way id: the orthophoto's (`ORTHO_OFFSETS`), or BDOT10k's over them (`bdot-ways.ts`). */
export type Offsets = ReadonlyMap<string, number>;
/** A measured way's end where its street runs on into the next measured way (`runOnEnds`): the offset both take there, and the next way's point past the node. */
export interface RunOnEnd {
  readonly off: number;
  readonly past: Pt;
}
/** A measured way's ends (its first point, its last) where its street runs on into the next measured way, by way id. */
export type RunOn = ReadonlyMap<string, readonly [RunOnEnd | null, RunOnEnd | null]>;

/**
 * The ends of the measured ways where the street runs on into its next measured way and nothing
 * else meets it: one other street's way of the same name ends there. The carriageway does not come
 * back to the map's line there: both ways lie off it at the node by the mean of their offsets
 * (each in its own way's sense). Back to the line and out again, two of 0.6 m each turned the
 * lanes by 0.2 rad within 12 m, and a trolleybus's end swung into the oncoming lane (G-1546).
 * Only between two ways whose axis `orthoPieces` lays too (`laid`): one whose axis stays on its
 * line keeps its end on the node, and the next one's end moved off it left the street's axis a jog
 * of up to 0.95 m (T-424).
 */
export const runOnEnds = (lines: readonly Line[], offsets: Offsets, laid: (l: Line) => boolean = () => true): RunOn => {
  const key = (p: Pt) => `${p.x},${p.z}`;
  const at = new Map<string, Line[]>();
  for (const l of lines) if (l.tags.highway) for (const k of new Set(l.line.map(key))) at.set(k, [...(at.get(k) ?? []), l]);
  const runOn = (l: Line, first: boolean): RunOnEnd | null => {
    const p = first ? l.line[0]! : l.line.at(-1)!;
    const others = at.get(key(p))!.filter((o) => o !== l);
    const o = others[0];
    const off = offsets.get(o?.id ?? "");
    if (others.length !== 1 || !l.tags.name || o!.tags.name !== l.tags.name || !off || !laid(o!)) return null;
    // The next way runs on the same way as this one when it starts where this one ends (or ends where it starts).
    const oFirst = key(o!.line[0]!) === key(p);
    if (!oFirst && key(o!.line.at(-1)!) !== key(p)) return null;
    const own = offsets.get(l.id)!;
    return { off: (own + (first !== oFirst ? off : -off)) / 2, past: oFirst ? o!.line[1]! : o!.line.at(-2)! };
  };
  const out = new Map<string, readonly [RunOnEnd | null, RunOnEnd | null]>();
  for (const l of lines) {
    if (!l.tags.highway || !offsets.get(l.id) || l.line.length < 2 || !laid(l)) continue;
    const ends = [runOn(l, true), runOn(l, false)] as const;
    if (ends[0] || ends[1]) out.set(l.id, ends);
  }
  return out;
};

/** The way's length, the offsets at its first and last ends and their ramps to its whole offset `off` (m), and its points' distances along it. */
const orthoRamp = (l: Line, off: number, runOn: RunOn) => {
  const length = lineLength(l.line);
  const at: number[] = [0];
  for (let i = 1; i < l.line.length; i++) at.push(at[i - 1]! + Math.hypot(l.line[i]!.x - l.line[i - 1]!.x, l.line[i]!.z - l.line[i - 1]!.z));
  const [v0, v1] = (runOn.get(l.id) ?? [null, null]).map((e) => e?.off ?? 0) as [number, number];
  const [r0, r1] = [Math.abs(off - v0) / ORTHO_RAMP, Math.abs(off - v1) / ORTHO_RAMP];
  const fit = r0 + r1 > length ? length / (r0 + r1) : 1;
  return { length, off, v0, v1, r0: r0 * fit, r1: r1 * fit, at };
};

/** A measured way's offset at `s` m along it: its ends' (0, or the one shared with the next way), ramping to the whole past them. */
const offsetAlong = ({ length, off, v0, v1, r0, r1 }: ReturnType<typeof orthoRamp>, s: number): number => {
  if (s < r0) return v0 + ((off - v0) * s) / r0;
  if (s > length - r1) return v1 + ((off - v1) * (length - s)) / r1;
  return off;
};

/** Metres a way's carriageway lies left of its line at its point `i` as `orthoPieces` lays it: 0 at its ends, the whole `ORTHO_OFFSETS` past its ramps. */
export const orthoOffsetAt = (l: Line, i: number, offsets: Offsets = ORTHO_OFFSETS, runOn: RunOn = new Map()): number => {
  const off = offsets.get(l.id);
  if (!off) return 0;
  const ramp = orthoRamp(l, off, runOn);
  return offsetAlong(ramp, ramp.at[i]!);
};

/**
 * The point an end where the street runs on (`runOnEnds`) is laid at: its node offset at the corner
 * the two ways make there, the same to the bit from either way (`joinedPoints` keys them exactly).
 */
const runOnPoint = (node: Pt, own: Pt, first: boolean, e: RunOnEnd): Pt => {
  const k = (p: Pt) => `${p.x},${p.z}`;
  const [p, q] = k(own) < k(e.past) ? [own, e.past] : [e.past, own];
  // The way runs p, node, q when the next way's point comes first at its first end, or its own at its last.
  const same = first ? p === e.past : p === own;
  return offsetPoints([p, node, q], [0, same ? e.off : -e.off, 0])[1]!;
};

/**
 * A measured way's carriageway moved aside onto the asphalt (`ORTHO_OFFSETS`), as `fitLanes` lays
 * a fitted piece, but from its ends on a ramp of `ORTHO_RAMP`: its ends stay on the nodes it shares
 * with the next ways, so their bands meet and join there (`joinedPoints`). Null on its axis. An end
 * where the street runs on into the next measured way (`runOnEnds`) lies off the node, where that
 * way's end does.
 */
export const orthoPieces = (l: Line, offsets: Offsets = ORTHO_OFFSETS, runOn: RunOn = new Map()): Line[] | null => {
  const off = offsets.get(l.id);
  if (!off) return null;
  const ramp = orthoRamp(l, off, runOn);
  const { length, r0, r1, at } = ramp;
  // The ramps' ends as points of the line, so the offset runs straight between them.
  const cuts = [...new Set([r0, length - r1])].filter((s) => !at.some((a) => Math.abs(a - s) < 0.01));
  const pts = [...l.line.map((p, i) => ({ p, s: at[i]! })), ...cuts.map((s) => ({ p: pointAlong(l.line, s), s }))].sort((a, b) => a.s - b.s);
  const line = offsetPoints(pts.map((x) => x.p), pts.map(({ s }) => offsetAlong(ramp, s)));
  const [e0, e1] = runOn.get(l.id) ?? [null, null];
  if (e0) line[0] = runOnPoint(l.line[0]!, l.line[1]!, true, e0);
  if (e1) line[line.length - 1] = runOnPoint(l.line.at(-1)!, l.line.at(-2)!, false, e1);
  return [{ ...l, line }];
};

/** The corrections by id: those by hand (`manual`), each over the width measured for the same way. */
export const withOrtho = (manual: readonly TagCorrection[]): Map<string, TagCorrection> => {
  const out = new Map(ORTHO_CORRECTIONS.map((c) => [c.id, c]));
  for (const c of manual) {
    const o = out.get(c.id);
    out.set(c.id, o ? { ...c, tags: { ...o.tags, ...c.tags } } : c);
  }
  return out;
};

/** The tail of `TAG_CORRECTIONS`: the pedestrian streets' widths (T-199) and the setts of the streets the game closes to cars (T-324). */
export const TAG_CORRECTIONS_TAIL: readonly TagCorrection[] = [...DEPTAKI_CORRECTIONS, ...CAR_FREE_CORRECTIONS, ...KATEDRA_CORRECTIONS, ...TRYNITARSKA_CORRECTIONS, ...MURKI_CORRECTIONS, ...KATEDRALNY_PARKING_CORRECTIONS, ...PATHS_UNDER_WORKS, ...CASTLE_GATE];
