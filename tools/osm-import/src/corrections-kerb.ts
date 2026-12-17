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

/** The way's length, the ramps of a measured way's offset `off` at its ends (m) and its points' distances along it. */
const orthoRamp = (l: Line, off: number) => {
  const length = lineLength(l.line);
  const at: number[] = [0];
  for (let i = 1; i < l.line.length; i++) at.push(at[i - 1]! + Math.hypot(l.line[i]!.x - l.line[i - 1]!.x, l.line[i]!.z - l.line[i - 1]!.z));
  return { length, ramp: Math.min(Math.abs(off) / ORTHO_RAMP, length / 2), at };
};

/** Metres a way's carriageway lies left of its line at its point `i` as `orthoPieces` lays it: 0 at its ends, the whole `ORTHO_OFFSETS` past its ramps. */
export const orthoOffsetAt = (l: Line, i: number, offsets: Offsets = ORTHO_OFFSETS): number => {
  const off = offsets.get(l.id);
  if (!off) return 0;
  const { length, ramp, at } = orthoRamp(l, off);
  return ramp > 0 ? off * Math.min(1, at[i]! / ramp, (length - at[i]!) / ramp) : 0;
};

/**
 * A measured way's carriageway moved aside onto the asphalt (`ORTHO_OFFSETS`), as `fitLanes` lays
 * a fitted piece, but from its ends on a ramp of `ORTHO_RAMP`: its ends stay on the nodes it shares
 * with the next ways, so their bands meet and join there (`joinedPoints`). Null on its axis.
 */
export const orthoPieces = (l: Line, offsets: Offsets = ORTHO_OFFSETS): Line[] | null => {
  const off = offsets.get(l.id);
  if (!off) return null;
  const { length, ramp, at } = orthoRamp(l, off);
  // The ramps' ends as points of the line, so the offset runs straight between them.
  const cuts = [...new Set([ramp, length - ramp])].filter((s) => !at.some((a) => Math.abs(a - s) < 0.01));
  const pts = [...l.line.map((p, i) => ({ p, s: at[i]! })), ...cuts.map((s) => ({ p: pointAlong(l.line, s), s }))].sort((a, b) => a.s - b.s);
  const along = pts.map(({ s }) => (ramp > 0 ? off * Math.min(1, s / ramp, (length - s) / ramp) : 0));
  return [{ ...l, line: offsetPoints(pts.map((x) => x.p), along) }];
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

/**
 * Ciasna w227679341: OSM redrew it as `highway=service` on 11.12.2026 (the extracts of 17.12, ADR-0114 E5), off the
 * street graph, so BDOT10k's line and `KERBS_CHECKED` no longer measure it and it fell to a service road's 4 m. The
 * orthophoto PZGiK 2025-04 gives 5 m at its mouth off Lubartowska, between the wall and the kiosk; its north-south run
 * is the aisle of the lot w227679484, which the lot's own surface covers (T-363).
 */
const CIASNA: TagCorrection = {
  id: "w227679341",
  tags: { "width:carriageway": "5" },
  reason: "Ciasna: wylot z Lubartowskiej 5 m między ścianą a kioskiem na ortofoto PZGiK, w OSM highway=service bez szerokości",
  ref: "T-363",
};

/** The tail of `TAG_CORRECTIONS`: the pedestrian streets' widths (T-199), the setts of the streets the game closes to cars (T-324), Ciasna (T-363). */
export const TAG_CORRECTIONS_TAIL: readonly TagCorrection[] = [CIASNA, ...DEPTAKI_CORRECTIONS, ...CAR_FREE_CORRECTIONS, ...KATEDRA_CORRECTIONS, ...TRYNITARSKA_CORRECTIONS, ...MURKI_CORRECTIONS, ...KATEDRALNY_PARKING_CORRECTIONS, ...PATHS_UNDER_WORKS, ...CASTLE_GATE];
