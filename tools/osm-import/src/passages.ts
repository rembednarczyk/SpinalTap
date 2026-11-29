/**
 * Passages through buildings (ADR-0048): the tenements' gateways and the Old Town's covered
 * lanes the map draws as ways with `tunnel=building_passage` running under a building, or as
 * tunnels at street level (`streetLevelTunnels`). Each
 * becomes a straight vaulted passage cut through the building's solid, from a little before its
 * facade on one side to a little past the other. A way that only leads into a building (into a
 * courtyard the outline does not cut out) makes none: its far end would open into the solid. Nor
 * does one with an end off the map's data: there is no ground there to come out on, and cut
 * short it would end inside the building.
 */
import { parseLength } from "./building-tags.ts";
import { type Area, type Line } from "./features.ts";
import { type Pt, type Rect, lineLength, pointAlong, pointInRing, r1, rectsOverlap, ringBounds } from "./geometry.ts";
import { type OsmData, type Tags } from "./osm.ts";

export interface PassageOut {
  /** The building it runs through (`w<id>`, `r<id>`). */
  readonly building: string;
  readonly from: { readonly x: number; readonly z: number };
  readonly to: { readonly x: number; readonly z: number };
  readonly width: number;
  /** Clear height under the crown of the vault, and how far the vault rises under it (m). */
  readonly height: number;
  readonly rise: number;
}

/** How far the passage runs on beyond each facade (m), as the gates do. */
const BEYOND = 0.6;
/** Shortest run under a building that makes a passage (m): a way grazing a corner makes none. */
const MIN_RUN = 2;
const STEP = 0.25;

/** Width when the map gives none, by the way's kind (m): a gateway for carts, a lane, a footpath. */
const widthOf = (l: Line): number => parseLength(l.tags.width) ?? (l.tags.highway === "service" ? 3.2 : l.tags.highway === "pedestrian" ? 3.4 : 2.4);

/** Clear height under the crown when the map gives a `maxheight` only as under the default (m): a lorry's 4 m will not pass. */
const BELOW_DEFAULT = 3.6;
/**
 * The range a mapped `maxheight` may set the crown to (m): above a walker's head with the
 * springing above a door, and no higher than the Castle's carriage gate (5.8 m measured, G-078).
 * A typo in the map ("1.8" for a car park barrier, "50") would otherwise seal or swallow the passage.
 */
const VAULT_RANGE: readonly [number, number] = [2.2, 6];

/**
 * Crown and rise of the vault (m): the default by width, or lower to the map's `maxheight` (G-089),
 * the vault scaled with it so the walls still spring at the same share of the height.
 */
const vaultOf = (l: Line, width: number): { height: number; rise: number } => {
  const height = width >= 3 ? 4 : 3.4;
  const rise = width >= 3 ? 1.1 : 0.9;
  const max = l.tags.maxheight === "below_default" ? Math.min(height, BELOW_DEFAULT) : parseLength(l.tags.maxheight);
  if (max === null) return { height, rise };
  const crown = Math.min(VAULT_RANGE[1], Math.max(VAULT_RANGE[0], max));
  return { height: Math.round(crown * 100) / 100, rise: Math.round(((rise * crown) / height) * 100) / 100 };
};

/** The runs of `line` inside `ring`, as arc lengths [enter, leave] that both lie strictly within the line. */
const runsInside = (line: readonly Pt[], ring: readonly Pt[]): [number, number][] => {
  const total = lineLength(line);
  const out: [number, number][] = [];
  let start: number | null = null;
  for (let s = 0; s <= total + 1e-6; s += STEP) {
    const inside = pointInRing(pointAlong(line, Math.min(s, total)), ring);
    if (inside && start === null) start = s;
    if (!inside && start !== null) {
      // Entered from outside (not from the line's own start inside) and left again.
      if (start > 0 && s - start >= MIN_RUN) out.push([start, s]);
      start = null;
    }
  }
  return out;
};

/** The line run on 1.5 m past both ends: a passage way is usually drawn from facade to facade. */
const extended = (line: readonly Pt[]): Pt[] => {
  const on = (a: Pt, b: Pt): Pt => {
    const d = Math.hypot(a.x - b.x, a.z - b.z) || 1;
    return { x: a.x + ((a.x - b.x) / d) * 1.5, z: a.z + ((a.z - b.z) / d) * 1.5 };
  };
  return [on(line[0]!, line[1]!), ...line, on(line[line.length - 1]!, line[line.length - 2]!)];
};

/** Is p in one of the rects (edges included)? */
const inAny = (p: Pt, area: readonly Rect[]): boolean => area.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ);

/** A way under ground or under a roof: a tunnel, a cellar's corridor, a covered lane. */
const tunnelled = (t: Tags): boolean => t.tunnel === "yes" || t.covered === "yes" || Number(t.layer ?? 0) < 0;

/**
 * The map's tunnels at street level (G-076), by OSM id: highways with `tunnel=yes` or
 * `covered=yes` that share no node with another tunnelled way. Lublin's mappers draw many a
 * gateway so (Gruella under the Trinitarian Tower, the tenements' gates on Królewska, often with
 * `layer=-1`), open to the street at both ends. Tunnels joined to one another (the Underground
 * Route under the Old Town) lie wholly under the streets and make no passage.
 */
export const streetLevelTunnels = (data: OsmData): Set<number> => {
  const under = new Map<number, number>();
  for (const w of data.ways.values()) if (w.tags?.highway && tunnelled(w.tags)) for (const n of new Set(w.nodes)) under.set(n, (under.get(n) ?? 0) + 1);
  const out = new Set<number>();
  for (const w of data.ways.values()) {
    const t = w.tags;
    if (t?.highway && (t.tunnel === "yes" || t.covered === "yes") && w.nodes.every((n) => under.get(n) === 1)) out.add(w.id);
  }
  return out;
};

/**
 * The passages of the map's `tunnel=building_passage` ways and of its tunnels at street level
 * (`atStreet`, OSM ids) through the buildings they run under, in the ways' order, those with both
 * ends in `area` (the chunks' rects) when it is given.
 */
export const buildingPassages = (lines: readonly Line[], buildings: readonly Area[], area?: readonly Rect[], atStreet: ReadonlySet<number> = new Set()): PassageOut[] => {
  const boxes = buildings.map((b) => ({ b, box: ringBounds(b.ring) as Rect }));
  const out: PassageOut[] = [];
  const seen = new Set<string>();
  for (const l of lines) {
    if (!(l.tags.tunnel === "building_passage" || atStreet.has(l.osmId)) || !l.tags.highway || l.line.length < 2) continue;
    const line = extended(l.line);
    const box = ringBounds(line);
    for (const { b, box: bb } of boxes) {
      if (!rectsOverlap(box, bb)) continue;
      for (const [a, z] of runsInside(line, b.ring)) {
        // Straight from where it goes in to where it comes out, on beyond both facades.
        const enter = pointAlong(line, a);
        const leave = pointAlong(line, z);
        const len = Math.hypot(leave.x - enter.x, leave.z - enter.z) || 1;
        const ux = (leave.x - enter.x) / len;
        const uz = (leave.z - enter.z) / len;
        const from = { x: enter.x - ux * BEYOND, z: enter.z - uz * BEYOND };
        const to = { x: leave.x + ux * BEYOND, z: leave.z + uz * BEYOND };
        if (area && !(inAny({ x: r1(from.x), z: r1(from.z) }, area) && inAny({ x: r1(to.x), z: r1(to.z) }, area))) continue;
        const key = `${b.id}:${r1(from.x)},${r1(from.z)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const width = widthOf(l);
        out.push({ building: b.id, from: { x: r1(from.x), z: r1(from.z) }, to: { x: r1(to.x), z: r1(to.z) }, width, ...vaultOf(l, width) });
      }
    }
  }
  return out;
};
