/**
 * The city's carriageways measured on the orthophoto (`widths.ts`, ADR-0080 PR 10): which ways are
 * measured, their junctions, the photograph from the tool's cache and the generated table with
 * its report (`widths-build.ts`).
 * A way is measured when the import would estimate its width: a carriageway (not `service`, not
 * on a bridge or in a tunnel, not an area) without `width` or `width:carriageway` in the map or in
 * the manual corrections. A width pinned by hand off the photograph (`PINNED`, the T-247 entries
 * that were corrections) takes the measure's place in the table; a way `HELD` is left out of it.
 */
import { join } from "node:path";
import { TAG_CORRECTIONS, type TagCorrection, correctedLine } from "../../osm-import/src/corrections.ts";
import { withoutReplaced } from "../../osm-import/src/corrections-alchemia.ts";
import { type Line, extractFeatures } from "../../osm-import/src/features.ts";
import { type Pt, lineLength, ringBounds } from "../../osm-import/src/geometry.ts";
import { isCarriageway } from "../../osm-import/src/ground.ts";
import { loadInputs } from "../../osm-import/src/load.ts";
import { type OsmData } from "../../osm-import/src/osm.ts";
import { parseLength } from "../../osm-import/src/building-tags.ts";
import { oneway } from "../../osm-import/src/markings.ts";
import { MIN_FITTED, roadWidth } from "../../osm-import/src/street-section.ts";
import { puwgFrame } from "../../osm-import/src/project.ts";
import { COVER, colourStats } from "./classify.ts";
import { CELLS, type CellSpec, FLIGHTS, REPO, defaultCache } from "./config.ts";
import { type Cover, coverAt, coverFor } from "./cover.ts";
import { type Tile, loadTile, pixelAt } from "./tiles.ts";
import { type Probe, type WalkAt, type WayMeasure, measureWay } from "./widths.ts";

/** A way to measure: its axis as the import reads it, the width it would estimate and the points where other carriageways meet it. */
export interface Candidate {
  readonly id: string;
  readonly name: string;
  readonly axis: readonly Pt[];
  readonly estimate: number;
  /** The narrowest width the street keeps its lanes in (m): one-way 3, two-way 4.5, 2.25 a mapped lane (`fitLanes`, T-063). */
  readonly least: number;
  readonly junctions: readonly Pt[];
  /** The mapped walks (footways, paths, sidewalks) near it, as segments: under the asphalt a measure would lay (G-802). */
  readonly walks?: readonly (readonly [Pt, Pt])[];
}

export interface Measured extends Candidate {
  readonly measure: WayMeasure;
}

/**
 * Ways left at the import's estimate although measured: the areas laid by hand beside them were
 * fitted to the estimate and reviewed by the curator, so a measured kerb leaves a strip of bare
 * ground or lays the asphalt over them. They wait for the curator's review of PR 10: way, why.
 */
export const HELD: readonly (readonly [id: string, reason: string])[] = [
  ["w1004769663", "al. Tysiąclecia by the Dworzec: the north pavement of T-173 (G-350) ends at the estimated kerb"],
  ["w202337368", "al. Tysiąclecia by the Dworzec, the other carriageway: its north edge with w1004769663's south one (G-350)"],
  ["w40049337", "Peowiaków: the setts of T-221 up to the frontage end at the estimated kerb"],
  ["w216497220", "Lubartowska by Bajkowskiego: the ramp and the footway of ADR-0074 stage 7 laid to the estimate"],
  ["w173074313", "Furmańska by Cyrulicza: the turns of G-006 from both carriageways into one-way Cyrulicza"],
  ["w232362877", "Furmańska's other carriageway at Cyrulicza (G-006)"],
  ["w173531007", "Świętoduska's one-way end of G-024 (measured 5.35 m left, 1.25 m right of its axis)"],
  ["w335831606", "Hugona Kołłątaja: a two-way lane's car 0.8 m from the kerb (G-090)"],
  ["w1150131461", "Staszica: the mapped sidewalks w1261814240 lie under the measured asphalt (G-802); they wait for the section's sidewalks (PR 7)"],
  ["w296749774", "Karmelicka: the measured 6.45 m south of its axis lays its asphalt over the footway w232805935 by w232805965 and round Staszica's corner over w1261814240 (G-802)"],
  ["w300663409", "Cicha: measured 7.05 m left of its axis, the asphalt over the pavement and its OSM ticket machine n9596788055 (G-802)"],
  ["w174600671", "Kościuszki: the measured 4.95 m left of its axis lays the asphalt over the footways before the Sąd Okręgowy and the façades (G-436, G-440; G-802)"],
  ["w1150131460", "Staszica south: its tagged sidewalk's ring on the moved carriageway crosses itself at 184, 46 (ground-partition, ground-ring-self-cross)"],
  ["w225998472", "Mełgiewska: measured as estimated (9.7 m against 9.75), but the 2.5 cm move puts a lamp of the lit rule on the map's east edge at y 0 (2700, 93.5)"],
  ["w40052496", "Królewska east: a parking strip by the measured kerb puts parked cars in the chunks round the start, which the street furniture's streaming test reads as furniture"],
  ["w216204918", "Al. Unii Lubelskiej south of Podwale: measured 10.1 m (6.45 left, 3.65 right of its axis), the 1.4 m move's ramp leaves ground strip gaps at 990,-212 and 991,-205, a sidewalk gap at 983,-214 and a road overlap with a kerb gap at the crossing 999,-148 (G-1513)"],
  ["w176562951", "Ogrodowa: measured 5 m against 3.25 (3.35 right of its axis), the 1.7 m wider right side leaves kerb gaps at -255,75..115, sidewalk gaps at -253,112..120 and lamps on the carriageway at -246,135..152 (G-1792, T-439)"],
  ["w40049900", "Al. Solidarności north carriageway: measured 10.4 m against 9.75 (5.55 right of its axis), its south edge leaves ground strip and kerb gaps and sidewalk gaps at -200..-120, 530..540 by the Niecała grid's areas (G-1792, T-440)"],
  ["w351479482", "Al. Solidarności north carriageway east of w40049900: BDOT10k's 10.7 m wins on the map, the photograph shows about 13.5 m (the southern arrowed lane lies off the game's carriageway); the measure's 0.85 m axis shift leaves sidewalk width jumps at -85,528 and -67,527 (G-1793, T-441)"],
  ["w507406952", "Al. Solidarności at Bolesława Prusa: BDOT10k's width wins on the map (bdot-ways.ts), but lane-place-on-green moves its band by the measure's 0.5 m (ORTHO_OFFSETS) and finds the lawn at 50..60, 540..550 (G-1794)"],
];

/** Widths measured by hand on the photograph (T-247), kept in the table over the measure: way, width (m), why. */
export const PINNED: readonly (readonly [id: string, width: number, reason: string])[] = [
  ["w66829063", 6.5, "T-247 Królewska: 6,5–7 m asfaltu na ortofoto PZGiK (zebra, oś), krawężnik 0,3 m od szacunku z lanes=2; pas 2,6 m na północ to chodnik z latarniami"],
];

const key = (p: Pt) => `${Math.round(p.x * 100)},${Math.round(p.z * 100)}`;
const bridged = (t: Line["tags"]) => (t.bridge !== undefined && t.bridge !== "no") || t.covered === "yes";

/**
 * The ways the import would lay at a width it estimates, in id order, each with the points of its
 * axis another carriageway's axis passes through (`manual`: the corrections by hand, without the
 * measured table, so a measure never reads its own output).
 */
export const candidateWays = (osm: OsmData, manual: ReadonlyMap<string, TagCorrection>): Candidate[] => {
  const lines = withoutReplaced(extractFeatures(osm)).lines.map((l) => correctedLine(l, manual));
  const roads = lines.filter((l) => isCarriageway(l.tags) && l.line.length >= 2);
  const usedBy = new Map<string, Set<string>>();
  for (const l of roads) for (const p of l.line) usedBy.set(key(p), (usedBy.get(key(p)) ?? new Set()).add(l.id));
  const out: Candidate[] = [];
  const held = new Set(HELD.map(([id]) => id));
  const walks = lines.filter((l) => WALKS.has(l.tags.highway ?? "") && l.tags.footway !== "crossing" && l.tags.path !== "crossing").flatMap((l) => l.line.slice(1).map((b, i) => [l.line[i]!, b] as const));
  for (const l of roads) {
    const t = l.tags;
    if (t.highway === "service" || bridged(t) || held.has(l.id) || parseLength(t.width ?? t["width:carriageway"]) !== null) continue;
    const junctions = l.line.filter((p) => usedBy.get(key(p))!.size > 1);
    const least = Math.max(oneway(t) ? MIN_FITTED.oneway : MIN_FITTED.twoWay, (Math.round(Number(t.lanes)) || 0) * 2.25);
    const box = ringBounds(l.line);
    const reach = roadWidth(t) / 2 + 8;
    const near = walks.filter(([a, b]) => Math.max(a.x, b.x) > box.minX - reach && Math.min(a.x, b.x) < box.maxX + reach && Math.max(a.z, b.z) > box.minZ - reach && Math.min(a.z, b.z) < box.maxZ + reach);
    out.push({ id: l.id, name: t.name ?? "", axis: l.line, estimate: roadWidth(t), least, junctions, walks: near });
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
};

/** The class of the cover at a point, of whichever district's raster holds it. */
const coverLookup = (covers: readonly Cover[]) => (x: number, z: number): number => {
  const c = coverFor(covers, { x, z });
  return c ? coverAt(c, x, z) : COVER.none;
};

/** Half the side of the square of pixels a look's colour is the mean of (m): a 0.5 m square, as a cover sample. */
const LOOK_HALF = 0.125;

/**
 * The photograph at a point (`Probe`): the cover's class and the colour of the current image's tiles
 * (one a map cell, `cells`), the mean of four pixels round it. World to grid by the similarity of
 * `puwgFrame` (as `sampleColours`).
 */
export const photoProbe = (covers: readonly Cover[], tiles: readonly { readonly cell: CellSpec; readonly tile: Tile }[]): Probe => {
  const cls = coverLookup(covers);
  const f = puwgFrame();
  const [cs, sn] = [Math.cos((f.gammaDeg * Math.PI) / 180) * f.scale, Math.sin((f.gammaDeg * Math.PI) / 180) * f.scale];
  const subs = [-LOOK_HALF, LOOK_HALF];
  return (x, z) => {
    const t = tiles.find(({ cell: { rect: r } }) => x >= r.minX && x < r.maxX && z >= r.minZ && z < r.maxZ)?.tile;
    if (!t) return null;
    let [r, g, b, n] = [0, 0, 0, 0];
    for (const dx of subs)
      for (const dz of subs) {
        const [px, pz] = [x + dx, z + dz];
        const i = pixelAt(t, { e: f.origin.e + cs * px - sn * pz, n: f.origin.n + sn * px + cs * pz });
        if (i < 0) continue;
        [r, g, b, n] = [r + t.rgb[i * 3]!, g + t.rgb[i * 3 + 1]!, b + t.rgb[i * 3 + 2]!, n + 1];
      }
    if (n < 4) return null;
    const st = colourStats([r / n, g / n, b / n]);
    return { cls: cls(x, z), l: st.l, s: st.s };
  };
};

/** The footways a measure's ray may cross: walks along a street, not its crossings (`candidateWays`). */
const WALKS: ReadonlySet<string> = new Set(["footway", "path", "pedestrian", "cycleway"]);

/** Whether one of `walks` runs along the ray from `p` along `n` (within 30° of the street) and crosses it within `reach` m. */
export const walkAcross = (walks: readonly (readonly [Pt, Pt])[]): WalkAt => (p, n, reach) =>
  walks.some(([a, b]) => {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const len = Math.hypot(dx, dz);
    if (len < 1e-6 || Math.abs((dx * n.x + dz * n.z) / len) > 0.5) return false;
    // p + t n = a + u (b - a): t along the ray, u along the segment.
    const den = n.x * dz - n.z * dx;
    const t = ((a.x - p.x) * dz - (a.z - p.z) * dx) / den;
    const u = ((a.x - p.x) * n.z - (a.z - p.z) * n.x) / den;
    return t > 0 && t < reach && u >= 0 && u <= 1;
  });

export const measureCity = (ways: readonly Candidate[], probe: Probe): Measured[] =>
  ways.map((w) => ({ ...w, measure: measureWay(probe, w.axis, w.estimate, w.junctions, w.least, walkAcross(w.walks ?? [])) }));

/** The generated table the import reads. */
export const TABLE_FILE = join(REPO, "tools/osm-import/src/ortho-widths.generated.ts");

/** Whether the cache holds the current image of every map cell (`measureFromCache` needs it). */
export const cachedImage = (cache = defaultCache()): boolean => CELLS.every((cell) => loadTile(cache, FLIGHTS[0]!.id, cell) !== undefined);

/**
 * The city measured: the committed OSM extracts and cover rasters, the corrections by hand, and the
 * current image (leaf-off, the ground under the trees) from the orthophoto tool's cache.
 */
export const measureFromCache = (cache = defaultCache(), root = REPO): Measured[] => {
  const inputs = loadInputs(root);
  const ways = candidateWays(inputs.osm, new Map(TAG_CORRECTIONS.map((c) => [c.id, c])));
  const tiles = CELLS.map((cell) => ({ cell, tile: loadTile(cache, FLIGHTS[0]!.id, cell) }));
  const missing = tiles.filter((t) => !t.tile).map((t) => t.cell.id);
  if (missing.length) throw new Error(`no ${FLIGHTS[0]!.id} tiles in ${cache} for ${missing.join(", ")}: run the orthophoto fetch (tools/orto/src/fetch.ts)`);
  return measureCity(ways, photoProbe(inputs.covers, tiles.map((t) => ({ cell: t.cell, tile: t.tile! }))));
};

/**
 * The table's rows: way, width (m), the carriageway's reach left and right of the axis (m; half the
 * estimate on a side not measured), the sides measured (`l`, `r`, `lr`), ref of a width pinned by
 * hand (`""` measured; pinned: both sides, half the width each).
 */
export type WidthRow = readonly [id: string, width: number, left: number, right: number, sides: string, ref: string];

export const tableRows = (measured: readonly Measured[]): WidthRow[] => {
  const pinned = new Map(PINNED.map(([id, w]) => [id, w]));
  const rows: WidthRow[] = [];
  for (const m of measured) {
    const p = pinned.get(m.id);
    const { left, right, width } = m.measure;
    if (p !== undefined) rows.push([m.id, p, p / 2, p / 2, "lr", "T-247"]);
    else if (width !== null) {
      const sides = `${left.median !== null ? "l" : ""}${right.median !== null ? "r" : ""}`;
      rows.push([m.id, width, left.median ?? m.estimate / 2, right.median ?? m.estimate / 2, sides, ""]);
    }
  }
  return rows;
};

/** The report: ways and km measured, by why not, and the axes' asymmetry. */
export const widthsReport = (measured: readonly Measured[]): string => {
  const by = new Map<string, { n: number; m: number }>();
  for (const w of measured) {
    const e = by.get(w.measure.reason) ?? { n: 0, m: 0 };
    by.set(w.measure.reason, { n: e.n + 1, m: e.m + lineLength(w.axis) });
  }
  const rows = tableRows(measured);
  const off = rows.filter((r) => Math.abs(r[2] - r[3]) > 1).length;
  const one = rows.filter((r) => r[4].length === 1).length;
  const parts = [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, e]) => `${k} ${e.n} ways ${(e.m / 1000).toFixed(2)} km`);
  return `ways ${measured.length}: ${parts.join(", ")}; table ${rows.length} rows (${PINNED.length} pinned, ${one} measured on one side, ${HELD.length} held), axis off the middle by over 0.5 m: ${off}`;
};

export const tableText = (measured: readonly Measured[]): string => {
  const rows = tableRows(measured);
  return `/**
 * Generated by \`pnpm orto:widths\` (tools/orto/src/widths-build.ts) from the OSM extracts and the
 * cover rasters (\`data/orto\`, ADR-0077): the carriageways' widths measured on the orthophoto
 * (ADR-0080 PR 10), source \`ortho\` of the street's section. Do not edit; pin a width by hand in
 * \`PINNED\` (tools/orto/src/widths-city.ts).
 * ${widthsReport(measured)}
 */
/** Way, width (m), the carriageway's reach left and right of its axis (m), the sides measured, ref of a width pinned by hand (\`WidthRow\`). */
export const ORTHO_WIDTHS: readonly (readonly [id: string, width: number, left: number, right: number, sides: string, ref: string])[] = [
${rows.map((r) => `  ${JSON.stringify(r)},`).join("\n")}
];
`;
};
