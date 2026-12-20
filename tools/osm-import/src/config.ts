/**
 * What the importer covers (ADR-0042): the four districts of Lublin 2077 as rectangles in world
 * metres around `LUBLIN_ANCHOR` (x east, z north) and their split into streaming chunks.
 */
import { type Rect } from "./geometry.ts";

export interface DistrictSpec {
  /** District id the game already uses (ADR-0042 keeps the ids). */
  readonly id: "shinsekai-7" | "kanal" | "targ" | "doki" | "czechowka" | "podwale" | "niecala" | "chopina" | "narutowicza";
  /** File and chunk id prefix. */
  readonly slug: string;
  readonly name: string;
  readonly rect: Rect;
  /** Chunks across (x) and along (z). */
  readonly cols: number;
  readonly rows: number;
  /**
   * The chunks' edges along z, south to north, when the rows are not even: a district grown past
   * its first grid keeps the old edges, so the chunk ids and what the game streams around its
   * places stay as they were. Even rows over `rect` without it.
   */
  readonly zEdges?: readonly number[];
  /** Floors of a building without height tags. */
  readonly defaultLevels: readonly [number, number];
}

export const DISTRICTS: readonly DistrictSpec[] = [
  {
    id: "shinsekai-7",
    slug: "krakowskie",
    name: "Krakowskie Przedmieście",
    // South to z = -270 for Teatr Osterwy and the Bernardine church (G-052, ADR-0042); the
    // southern row takes the strip, the deptak's seam at z = -20 stays.
    rect: { minX: -200, minZ: -270, maxX: 460, maxZ: 160 },
    cols: 3,
    rows: 2,
    zEdges: [-270, -20, 160],
    defaultLevels: [3, 4],
  },
  {
    id: "kanal",
    slug: "stare-miasto",
    name: "Stare Miasto",
    rect: { minX: 460, minZ: -240, maxX: 760, maxZ: 160 },
    cols: 2,
    rows: 2,
    defaultLevels: [3, 3],
  },
  {
    id: "targ",
    slug: "podzamcze",
    name: "Podzamcze",
    // North to z = 790 for the rest of the Targ na Ruskiej, cut at the old edge (the new row keeps
    // the old chunk ids and edges).
    rect: { minX: 520, minZ: 160, maxX: 1120, maxZ: 790 },
    cols: 3,
    rows: 3,
    zEdges: [160, 370, 580, 790],
    defaultLevels: [3, 4],
  },
  {
    id: "doki",
    slug: "nabrzeze",
    name: "Nabrzeże Bystrzycy",
    rect: { minX: 2300, minZ: 60, maxX: 2700, maxZ: 480 },
    cols: 2,
    rows: 2,
    defaultLevels: [2, 4],
  },
  {
    // The pilot of ADR-0114 E5, raw (no edge checks until the whole city is merged): from Krakowskie's
    // north edge over Świętoduska, Kowalska and Probostwo down into the Czechówka's valley (Aleja
    // Solidarności), west of Podzamcze (Lubartowska), its rows on Podzamcze's edges. The Czwartek hill
    // itself lies in Podzamcze's north row.
    id: "czechowka",
    slug: "czechowka",
    name: "Dolina Czechówki",
    rect: { minX: 100, minZ: 160, maxX: 520, maxZ: 790 },
    cols: 2,
    rows: 3,
    defaultLevels: [2, 4],
  },
  {
    // The first raw district after the pilot (ADR-0114 E5, raw: no edge checks until the whole city is
    // merged): east of Stare Miasto and south of Podzamcze, from Podwale under the Old Town's walls to
    // Aleja Unii Lubelskiej; its rows on Stare Miasto's edges (z -40), its east edge Podzamcze's.
    id: "podwale",
    slug: "podwale",
    name: "Podwale",
    rect: { minX: 760, minZ: -240, maxX: 1120, maxZ: 160 },
    cols: 2,
    rows: 2,
    defaultLevels: [3, 4],
  },
  {
    // Raw (ADR-0114, after Podwale; no edge checks until the whole city is merged): the corner west of
    // the Czechówka's valley and north of Krakowskie, from 3 Maja, Cicha and Staszica down Niecała and
    // Dolna 3 Maja into the valley (Aleja Solidarności); its rows on the valley's edges.
    id: "niecala",
    slug: "niecala",
    name: "Niecała",
    rect: { minX: -200, minZ: 160, maxX: 100, maxZ: 790 },
    cols: 2,
    rows: 3,
    defaultLevels: [3, 4],
  },
  {
    // Raw (ADR-0114, the next one from the centre: 200 m west of Plac Litewski; no edge checks until
    // the whole city is merged): west of Krakowskie, from Krakowskie Przedmieście's west end (the
    // courts, the Lutheran church) over Chopina and Ogrodowa down to Okopowa, Lipowa and the Lutheran
    // cemetery; its rows on Krakowskie's edges (z -20).
    id: "chopina",
    slug: "chopina",
    name: "Chopina",
    rect: { minX: -500, minZ: -270, maxX: -200, maxZ: 160 },
    cols: 2,
    rows: 2,
    zEdges: [-270, -20, 160],
    defaultLevels: [3, 4],
  },
  {
    // Raw (ADR-0114, after Chopina; no edge checks until the whole city is merged): south of Krakowskie,
    // from its south edge (z -270: Pałac Tarłów, the Ursulines, Centrum Kultury's south front) down
    // Narutowicza, Zesłańców Sybiru, Dolna Panny Marii and Bernardyńska; its columns on Krakowskie's edges.
    id: "narutowicza",
    slug: "narutowicza",
    name: "Narutowicza",
    rect: { minX: -200, minZ: -520, maxX: 460, maxZ: -270 },
    cols: 3,
    rows: 1,
    defaultLevels: [3, 4],
  },
  {
    // Raw (ADR-0114, G-1752: Narutowicza's second way out; no edge checks until the whole city is merged): east of
    // Narutowicza, south of Stare Miasto, from its south edge (z -240) down Bernardyńska, Miedziana, Wyszyńskiego to
    // Misjonarska; its columns on Stare Miasto's edges. Narutowicza's cells in the game (its id) until a card of its own.
    id: "narutowicza",
    slug: "bernardynska",
    name: "Bernardyńska",
    rect: { minX: 460, minZ: -450, maxX: 760, maxZ: -240 },
    cols: 2,
    rows: 1,
    defaultLevels: [3, 4],
  },
  {
    // Raw (ADR-0114, G-1752 step b, G-1807: the patrols' way out of Bernardyńska; no edge checks until the whole city
    // is merged): south of Bernardyńska, Wyszyńskiego and Misjonarska down Zamojska to its bend at z -900 and east
    // to Al. Unii Lubelskiej. The columns split at x 770, so the school w106936576 sticks out under 40 m; the seam with
    // Bernardyńska at z -450, so the seminary w107044035 (centred at z -470) sticks out of zamojska-0-1 under 40 m.
    id: "narutowicza",
    slug: "zamojska",
    name: "Zamojska",
    rect: { minX: 540, minZ: -940, maxX: 1000, maxZ: -450 },
    cols: 2,
    rows: 2,
    defaultLevels: [3, 4],
  },
  {
    // Raw (as Zamojska): Al. Unii Lubelskiej north from Zamojska's cells to Podwale's south edge (z -240).
    id: "narutowicza",
    slug: "unii",
    name: "Aleja Unii Lubelskiej",
    rect: { minX: 870, minZ: -450, maxX: 1020, maxZ: -240 },
    cols: 1,
    rows: 1,
    defaultLevels: [3, 4],
  },
];

export interface ChunkSpec {
  readonly id: string;
  readonly district: DistrictSpec;
  readonly rect: Rect;
}

/** Chunks of a district: a grid over its rectangle (rows on `zEdges` if given), west to east, then south to north. */
export const chunksOf = (d: DistrictSpec): ChunkSpec[] => {
  const out: ChunkSpec[] = [];
  const w = (d.rect.maxX - d.rect.minX) / d.cols;
  const h = (d.rect.maxZ - d.rect.minZ) / d.rows;
  const z = d.zEdges ?? Array.from({ length: d.rows + 1 }, (_, r) => d.rect.minZ + r * h);
  for (let r = 0; r < d.rows; r++) {
    for (let c = 0; c < d.cols; c++) {
      out.push({
        id: `${d.slug}-${c}-${r}`,
        district: d,
        rect: { minX: d.rect.minX + c * w, minZ: z[r]!, maxX: d.rect.minX + (c + 1) * w, maxZ: z[r + 1]! },
      });
    }
  }
  return out;
};

export const ALL_CHUNKS: readonly ChunkSpec[] = DISTRICTS.flatMap(chunksOf);

/** Map data is fetched this far around each district, so ways crossing the edge are whole. */
export const FETCH_MARGIN = 40;
/** Largest OSM API tile in degrees (the API refuses more than 50 000 nodes). */
export const MAX_TILE_DEG = { lon: 0.0075, lat: 0.0045 } as const;
/** The terrain model is fetched this far around each district; the EU-DEM fallback on this lattice (metres). */
export const ELEVATION_STEP = 25;
export const ELEVATION_MARGIN = 50;

/** Who asks the services (ADR-0042): a generic name, nothing of the user or the repository. */
export const USER_AGENT = "SekiSenshi-topo/1.0";
