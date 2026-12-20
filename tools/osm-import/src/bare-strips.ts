/**
 * The kerbs' strips of the bare ground rule (ADR-0077 step 1.2, `bare-cover.ts`): the bare ground
 * between a carriageway and the next piece of the map past it (a pavement, a footway, a lawn), up
 * to a few metres across, is laid from the cover however narrow it is, as a town's paved place is.
 * Such a strip is what `kerb-gap-bare` and `kerb-strip-bare` count: a pavement or a verge the map's
 * bands miss by a metre or two, which the orthophoto shows paved or green.
 */
import { COVER } from "../../orto/src/classify.ts";
import { type Cover, coverAt } from "../../orto/src/cover.ts";
import { type Cells, LABEL as CELL_LABEL, STEP, scratch, taken } from "./bare-cells.ts";
import { type StripRegions, zoneStrips } from "./bare-clean.ts";
import { type GroundOut } from "./model.ts";

// A module-local copy of the labels the cell loops read: Vitest's module runner reads an imported
// binding through a getter of the module's namespace, at each cell.
const LABEL = { ...CELL_LABEL } as const;

/** Column steps of the cells round a cell, row by row from the south-west. */
const DI = [-1, 0, 1, -1, 1, -1, 0, 1] as const;

/** What the walks share: the raster's labels, the steps round a cell and a queue. */
interface Walk {
  readonly nx: number;
  readonly size: number;
  readonly label: Uint8Array;
  readonly dk: Int32Array;
  readonly queue: Int32Array;
}

/**
 * The steps (8 round a cell) from the cells `from` marks, through free cells, into `dist`: 0 on
 * them, up to `reach`, and `reach + 1` for the free cells further and the rest. A function of its
 * own: V8 optimises its loops once for all the walks (see `bare-clean.ts`).
 */
const steps = (w: Walk, from: Uint8Array, reach: number, dist: Int16Array): void => {
  const { nx, size, label, dk, queue } = w;
  dist.fill(reach + 1);
  let n = 0;
  for (let k = 0; k < size; k++)
    if (from[k]) {
      dist[k] = 0;
      queue[n++] = k;
    }
  for (let q = 0; q < n; q++) {
    const k = queue[q]!;
    const d = dist[k]! + 1;
    if (d > reach) continue;
    const i = k % nx;
    for (let r = 0; r < 8; r++) {
      const ii = i + DI[r]!;
      const m = k + dk[r]!;
      if (ii < 0 || ii >= nx || m < 0 || m >= size || dist[m]! <= d) continue;
      const l = label[m]!;
      if (l === LABEL.covered || l === LABEL.blocked) continue;
      dist[m] = d;
      queue[n++] = m;
    }
  }
};

/**
 * Marks the free cells of a strip at most `band` metres across between a carriageway (or a car
 * park) and a piece past it a strip ends at (`Cells.side`) a town's paved place (`Cells.zone`), so
 * the loose regions' rule (`dropLoose`) keeps what the cover lays there: a cell whose steps from
 * the nearest carriageway and from the nearest such piece, through free cells, add up to the
 * strip's width and one. Between two carriageways alone (an island) or by one with nothing past
 * it, nothing; but the strip reaches on `margin` metres within `band` of the carriageway, so a
 * corner where two streets meet by it is not left bare at the kerb (which would turn the strip
 * behind it bare: `keepKerbs`).
 */
export const kerbStrips = (cells: Cells, band: number, margin: number): void => {
  const { nx, nz, label, road, side, zone } = cells;
  const size = nx * nz;
  const reach = Math.round(band / STEP);
  const grow = Math.round(margin / STEP);
  const w: Walk = { nx, size, label, dk: Int32Array.from(DI, (di, r) => (r < 3 ? -nx : r < 5 ? 0 : nx) + di), queue: scratch.i32("strips.queue", size, null) };
  const mark = scratch.u8("strips.mark", size, null);
  const fromRoad = scratch.i16("strips.road", size, null);
  const fromSide = scratch.i16("strips.side", size, null);
  // A cell both a carriageway's and a pavement's is the pavement's kerb: no strip starts there.
  for (let k = 0; k < size; k++) mark[k] = label[k] === LABEL.covered && road[k] !== 0 && side[k] === 0 ? 1 : 0;
  steps(w, mark, reach, fromRoad);
  for (let k = 0; k < size; k++) mark[k] = label[k] === LABEL.covered && side[k] === 1 ? 1 : 0;
  steps(w, mark, reach, fromSide);
  for (let k = 0; k < size; k++) mark[k] = fromRoad[k]! > 0 && fromSide[k]! > 0 && fromRoad[k]! + fromSide[k]! <= reach + 1 ? 1 : 0;
  steps(w, mark, grow, fromSide);
  for (let k = 0; k < size; k++) if (fromSide[k]! <= grow && fromRoad[k]! > 0 && fromRoad[k]! <= reach) zone[k] = 1;
};

/** The pieces a strip to a lawn begins at (`lawnStrips`): the pavements and the footways. */
const WALKS: ReadonlySet<string> = new Set(["sidewalk", "footway"]);

const ringOf = (flat: readonly number[]) => Array.from({ length: flat.length >> 1 }, (_, k) => ({ x: flat[2 * k]!, z: flat[2 * k + 1]! }));

/**
 * The paving of a strip at most `band` metres across between a pavement or a footway and a lawn
 * of the chunk's `ground`, however far from the asphalt it lies, a town's paved place (G-902): the
 * pavement's edge the map's bands miss, which the loose regions' rule left bare for its size
 * (Podzamcze, (1068; 482): the light paving between the sidewalk w793299545 and the lawn
 * w804709930, cut off where the kerbs' strip ends 5 m from Ruska). A cell is in the strip as in
 * `kerbStrips`: its steps from the nearest walk and the nearest lawn, through free cells, add up
 * to the strip's width and one; what of it is laid, region by region, `zoneStrips` says, with the
 * cells `cover` itself shows green.
 */
export const lawnStrips = (cells: Cells, cover: Cover, ground: readonly GroundOut[], band: number, regions: StripRegions): void => {
  const { nx, nz, label } = cells;
  const size = nx * nz;
  const reach = Math.round(band / STEP);
  const [walk, lawn, green] = [scratch.u8("strips.walk", size), scratch.u8("strips.lawn", size), scratch.u8("strips.green", size, null)];
  for (const g of ground) if (WALKS.has(g.surface) || g.surface === "grass") cells.mark(ringOf(g.outline), g.surface === "grass" ? lawn : walk);
  for (let j = 0, k = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, k++) {
      const p = cells.at(i, j);
      green[k] = coverAt(cover, p.x, p.z) === COVER.green ? 1 : 0;
    }
  const w: Walk = { nx, size, label, dk: Int32Array.from(DI, (di, r) => (r < 3 ? -nx : r < 5 ? 0 : nx) + di), queue: scratch.i32("strips.queue", size, null) };
  const fromWalk = scratch.i16("strips.road", size, null);
  const fromLawn = scratch.i16("strips.side", size, null);
  steps(w, walk, reach, fromWalk);
  steps(w, lawn, reach, fromLawn);
  const strip = scratch.u8("strips.mark", size, null);
  for (let k = 0; k < size; k++) strip[k] = fromWalk[k]! > 0 && fromLawn[k]! > 0 && fromWalk[k]! + fromLawn[k]! <= reach + 1 ? 1 : 0;
  zoneStrips(cells, strip, green, regions);
};

/**
 * A gap up to `snap` metres across between a walk and a lawn of the chunk's `ground`, left bare, is
 * closed as the cover reads it (gap closing, as GIS topology's `ST_Snap`): its green the lawn's,
 * snapped to the walk's edge, its light paving beside that green the walk's; the rest stays bare. Narrower than a piece the tracing lays (`FILL.minArea`), it stayed bare between the
 * two (147 samples of the new row of Podzamcze, the backlog's diagnosis of 24.11). A pass of its
 * own, last (`coverFills`), on the cells the other passes left bare: snapped in the first pass, a
 * lawn at the walk's edge cut the frontages' zones off their walks in the second, and their paving
 * went (the curator's review of #1087: 135 m² on the castle's slope and by Plac Wolności). Then the
 * green gaps up to `gap` metres between two lawns (`lawnGaps`), on the labels the cover gave first.
 */
export const snapLawns = (cells: Cells, cover: Cover, ground: readonly GroundOut[], snap: number, gap: number): void => {
  const { nx, nz, label } = cells;
  const size = nx * nz;
  const reach = Math.round(snap / STEP);
  const [walk, lawn] = [scratch.u8("snap.walk", size), scratch.u8("snap.lawn", size)];
  for (const g of ground) if (WALKS.has(g.surface) || g.surface === "grass") cells.mark(ringOf(g.outline), g.surface === "grass" ? lawn : walk);
  const was = scratch.u8("snap.was", size, null);
  was.set(label);
  const w: Walk = { nx, size, label, dk: Int32Array.from(DI, (di, r) => (r < 3 ? -nx : r < 5 ? 0 : nx) + di), queue: scratch.i32("snap.queue", size, null) };
  const [fromWalk, fromLawn] = [scratch.i16("snap.walkSteps", size, null), scratch.i16("snap.lawnSteps", size, null)];
  steps(w, walk, reach, fromWalk);
  steps(w, lawn, reach, fromLawn);
  // The pass lays these alone: every other free cell is left bare. The gap's green first, the
  // lawn's; then its light paving beside that green, the walk's: left bare, it lay between the walk
  // and the lawn snapped, a strip of paving between them (`walk-lawn-bare`). Paving elsewhere in a
  // gap stays as the other passes left it: laid there, a strip a step below the sidewalk.
  const cls = scratch.u8("snap.cls", size);
  for (let j = 0, k = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, k++) {
      const gap = !taken(label[k]!) && fromWalk[k]! > 0 && fromLawn[k]! > 0 && fromWalk[k]! + fromLawn[k]! <= reach + 1;
      const p = cells.at(i, j);
      cls[k] = gap ? coverAt(cover, p.x, p.z) : COVER.none;
    }
  const green = (k: number) => k >= 0 && k < size && cls[k] === COVER.green;
  for (let k = 0; k < size; k++) {
    if (taken(label[k]!)) continue;
    const besideGreen = (k % nx > 0 && green(k - 1)) || (k % nx < nx - 1 && green(k + 1)) || green(k - nx) || green(k + nx);
    label[k] = cls[k] === COVER.green ? LABEL.grass : cls[k] === COVER.paving && besideGreen ? LABEL.square : LABEL.other;
    cells.zone[k] = label[k] === LABEL.other ? 0 : 1;
  }
  lawnGaps(cells, cover, lawn, was, gap);
};

/**
 * A strip or a pocket of bare ground between two lawns (`lawn`: the chunk's `ground`, the other
 * passes' fills too), all of it green on the cover, is laid a lawn (G-1798): a 4-connected region
 * of the free cells the passes left bare, each in a gap up to `gap` metres across along a row or a
 * column between two lawns, each read green (`was`, the labels before `snapLawns`: shade and crowns
 * resolved) and none paving the leaf-off flight shows under crowns. Dropped for its width by the
 * loose regions' rule (`dropLoose`) or given way behind a kerb (`keepKerbs`), it was bare ground on
 * the photograph's grass between the lawns (`fill-removed-on-green`). A region laid whole or not at
 * all: a part laid would leave the rest a narrower bare strip by the lawn (`ground-strip-gap`). In
 * this pass, last, as `snapLawns`: laid in the first, a lawn between the frontages' walks and their
 * paving cut their zones off. The lawns `snapLawns` lays end no gap: their edges by a walk step
 * along the cells, and a gap's slivers on them come out cracks.
 */
const lawnGaps = (cells: Cells, cover: Cover, lawn: Uint8Array, was: Uint8Array, gap: number): void => {
  const { nx, nz, label } = cells;
  const size = nx * nz;
  const [bare, green] = [scratch.u8("gaps.bare", size, null), scratch.u8("gaps.green", size, null)];
  for (let j = 0, k = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, k++) {
      const p = cells.at(i, j);
      bare[k] = !lawn[k] && !taken(label[k]!) && label[k] !== LABEL.grass ? 1 : 0;
      green[k] = bare[k] && was[k] === LABEL.grass && coverAt(cover, p.x, p.z) !== COVER.canopyHard ? 1 : 0;
    }
  const most = Math.round(gap / STEP);
  const g: Gap = { label, lawn, inGap: scratch.u8("gaps.in", size) };
  for (let j = 0; j < nz; j++) gapRuns(g, j * nx, 1, nx, most);
  for (let i = 0; i < nx; i++) gapRuns(g, i, nx, nz, most);
  const queue = scratch.i32("gaps.queue", size, null);
  for (let s = 0; s < size; s++) {
    if (!bare[s]) continue;
    // The region from `s`, its cells taken off `bare` as it goes.
    let [n, whole] = [1, true];
    queue[0] = s;
    bare[s] = 0;
    for (let q = 0; q < n; q++) {
      const k = queue[q]!;
      whole &&= green[k] === 1 && g.inGap[k] === 1;
      const i = k % nx;
      for (const m of [i + 1 < nx ? k + 1 : -1, i > 0 ? k - 1 : -1, k + nx < size ? k + nx : -1, k - nx])
        if (m >= 0 && bare[m]) {
          bare[m] = 0;
          queue[n++] = m;
        }
    }
    if (whole) for (let q = 0; q < n; q++) label[queue[q]!] = LABEL.grass;
  }
};

/** What `gapRuns` reads: the labels and the lawns' cells, and the cells in a gap it marks. */
interface Gap {
  readonly label: Uint8Array;
  readonly lawn: Uint8Array;
  readonly inGap: Uint8Array;
}

/**
 * Marks in `inGap` the cells of the gaps of `lawnGaps` along a line of `n` cells from `first`, `by`
 * apart: runs of free cells off a lawn, up to `most` of them, with a lawn at both ends. A function
 * of its own (see `steps`).
 */
const gapRuns = (g: Gap, first: number, by: number, n: number, most: number): void => {
  const { label, lawn, inGap } = g;
  const off = (s: number) => !lawn[first + s * by] && !taken(label[first + s * by]!);
  for (let s = 0; s < n; ) {
    if (!off(s)) {
      s++;
      continue;
    }
    let e = s + 1;
    while (e < n && off(e)) e++;
    if (s > 0 && e < n && e - s <= most && lawn[first + (s - 1) * by] && lawn[first + e * by]) for (let t = s; t < e; t++) inGap[first + t * by] = 1;
    s = e;
  }
};
