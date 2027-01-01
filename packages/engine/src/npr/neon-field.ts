/**
 * The coloured light of the city in the air (ADR-0143 P1d-2, `?look=neony`): every sign, tube, rod, lantern, shop front and
 * street lamp of the map written once into a grid of cells, dark behind the buildings, so how many there are costs a pixel
 * nothing. After the vision's `swiatlo.js` (`docs/plany/karta-wizji.md`, "Światło neonów na powierzchniach"). Pattern:
 * irradiance volumes with a toroidal window, as a clipmap: the grid goes with the eye in blocks, and a cell always lies at
 * its place in the world modulo the grid, so a step only writes the blocks that come in, out where the light has faded.
 * Pure data: the texture is `toon-neon.ts`, the sources are read off the city's plans by `renderer/mapcity/neon-sources.ts`.
 */

/** A light: its place, its colour in linear light, how strong, how far it reaches (m) and which way it looks (none: all round). */
export interface NeonSource {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: readonly [number, number, number];
  readonly power: number;
  readonly reach: number;
  readonly n?: readonly [number, number, number];
  /** A shop front, a cyan one of a venue, a street lamp, a sign of the game's own or a curtain's rod; every other is a neon of the map (`NEON_FIELD.share`). */
  readonly by?: "shop" | "lamp" | "own" | "venue" | "rod";
}

/** A building in the light's way: where its outline is and how high it stands (world y). */
export interface NeonSolid {
  readonly ring: readonly { readonly x: number; readonly z: number }[];
  readonly top: number;
}

export const NEON_FIELD = {
  /** Metres to a side of the window and up it, and to a side of the blocks it is written in. */
  size: 256,
  tall: 40,
  block: 16,
  /** Metres to a cell on a computer and on a phone: the vision has 1. */
  step: { full: 1, lite: 2 },
  /** Metres to a cell of the mist's share: the mean of the grid's cells in it (`neon-air.ts`). */
  mist: 4,
  /** How far under the street the window's foot lies, and in what steps it follows the street (m). */
  under: 8,
  rise: 8,
  /** The most light a cell holds; it is kept as the root of its share of this, so that the dim ones have steps enough. */
  most: 12,
  /** The farthest any source reaches (m): a block needs those of its neighbours alone. */
  reach: 14,
  /** Metres from the eye the light on the walls begins to go and is gone, under the blocks that are not written yet. */
  fade: [96, 112],
  /** The eye going further than this at once has the light come up again (m). */
  jump: 48,
  /**
   * How much of what it gives the walls a neon, a sign of the game's own (it is five times as strong), a venue's cyan front, any other front, a street lamp and a curtain's rod give the street and the mist: there the signs
   * tell, as in the vision; `tell`: its colour counts for so much where several fall. On the street so much of an amber lamp's and front's light goes over to `white` (`pale`), and `amber` of it is left.
   */
  share: { neon: { street: 2.2, air: 1.8, tell: 3 }, own: { street: 1.02, air: 0.7, tell: 100 }, venue: { street: 3.2, air: 1.4, tell: 1 }, shop: { street: 0.2, air: 1, tell: 1 }, lamp: { street: 0.2, air: 0.4, tell: 1 }, rod: { street: 2, air: 3.2, tell: 3 } },
  pale: 0.75,
  amber: 0.6,
  /**
   * The same for the street the wet look has (ADR-0143 P1c). The fronts light the stone before them in their own colour, a pink one and a green one as a venue's cyan does and a warm one amber: the warm one
   * over the lamps' paleness was grey. A sign's and a front's light on the stone holds for `near` metres and is gone at the end of them: beyond, the street mirrors them (`wet-mirror.ts`). In the mist
   * the amber of the lamps and the fronts goes by `rose` over to `blush`: together they made it sand.
   */
  wet: {
    street: { neon: 2.2, own: 1.3, venue: 2.4, shop: 2.4, lamp: 0.2, rod: 1.2 },
    tell: { neon: 3, own: 400, venue: 1, shop: 3, lamp: 1, rod: 3 },
    warm: { street: 0.9, tell: 0.3 },
    near: [2.2, 4.4],
    /** The same of a sign: a board of the map and one of the game's own. */
    board: [1.4, 3.2],
    rose: 0.85,
    blush: [0.95, 0.4, 0.44],
  },
  white: [0.5, 0.38, 0.95],
  /** How far apart two hues are, of a grey-free colour's three channels, for the second light on a figure to be another one's. */
  unlike: 0.7,
  /** A map's boards hang high and are weak: on the street this power of their light, or none of it would come three metres off the wall. */
  low: 0.7,
  /** Over the street the light on it is taken (m). */
  over: 0.42,
} as const;

const F = NEON_FIELD;
const BLOCKS = F.size / F.block;
const NO_SOLID = -99;

/** What the source gives at a distance `d` from it: the vision's falloff, 0 from its reach on. */
export const neonFalloff = (d: number, reach: number): number => {
  if (d >= reach) return 0;
  const f = 1 - (d / reach) ** 3;
  return (f * f) / (d * d * 0.55 + 0.6);
};

/** Smooth noise 0..1 over a lattice a metre to a cell, the same everywhere. */
const smoothNoise = (x: number, z: number): number => {
  const [i, k] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - k].map((t) => t * t * (3 - 2 * t)) as [number, number];
  const at = (a: number, b: number): number => {
    const h = Math.imul(Math.imul(a, 374761393) ^ Math.imul(b, 668265263), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
  };
  return (at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v;
};

/** How thick the mist is over a place of the street: the vision's banks of 33 m and 10 m, thin between them. */
export const mistDensity = (x: number, z: number): number => {
  const t = Math.max(0, Math.min(1, (0.7 * smoothNoise(x / 33, z / 33) + 0.5 * smoothNoise(x / 10, z / 10) - 0.4) / 0.32));
  return 0.25 + 1.3 * t * t * (3 - 2 * t);
};

/** The corners of a metre from its middle, a little within it. */
const CORNERS = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] as const;
/** Whether a place lies in an outline. */
export const within = (ring: NeonSolid["ring"], x: number, z: number): boolean => {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [p, q] = [ring[a]!, ring[b]!];
    if (p.z > z !== q.z > z && x < ((q.x - p.x) * (z - p.z)) / (q.z - p.z) + p.x) inside = !inside;
  }
  return inside;
};

const mod = (a: number, n: number): number => ((a % n) + n) % n;
const blockKey = (bx: number, bz: number): string => `${bx}:${bz}`;
/** The warm light of a street lamp or a front. */
const isAmber = ({ by, color: [r, g, b] }: NeonSource): boolean => (by === "shop" || by === "lamp") && r >= g && g >= b;
const signature = (s: NeonSource): string => `${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)},${s.power.toFixed(3)},${s.reach},${s.color.map((c) => c.toFixed(3)).join()}`;

interface Slot {
  bx: number;
  bz: number;
  floor: number;
  dirty: boolean;
}

/** A block half written: its light so far and the source to go on from. */
interface Job {
  readonly slot: Slot;
  readonly at: number;
  readonly bx: number;
  readonly bz: number;
  readonly floor: number;
  readonly sources: readonly NeonSource[];
  /** The street's height, cell by cell. */
  readonly street: Float32Array;
  next: number;
}

type Rgb = readonly [number, number, number];

/** A second light at a place (`NeonField.otherAt`). */
export interface OtherLight {
  readonly color: Rgb;
  readonly x: number;
  readonly z: number;
  readonly s: number;
}

/** A colour's hue, grey taken out of it and its brightest channel 1; null for one too grey to have a hue. */
const clearHue = (c: Rgb): Rgb | null => {
  const [low, top] = [Math.min(...c), Math.max(...c)];
  return top <= 0 || (top - low) / top < 0.5 ? null : [(c[0] - low) / (top - low), (c[1] - low) / (top - low), (c[2] - low) / (top - low)];
};

export class NeonField {
  readonly step: number;
  /** Cells to a side of the window, up it, and to a side of a block. */
  readonly cells: number;
  readonly high: number;
  readonly side: number;
  /** The grid, four bytes to a cell (the colour and the strength), x first, then y, then z. */
  readonly data: Uint8Array;
  /** The mean of the grid over `mist` metres times the mist's density there, kept as the grid is. */
  readonly mist = new Uint8Array(4 * (F.size / F.mist) ** 2 * (F.tall / F.mist));
  /** The light on the street under the window, four bytes to a cell, x first, then z: one reading of it is all a pixel of the street takes. */
  readonly street: Uint8Array;
  /** The foot of the window (world y). */
  floor = -F.under;
  private readonly slots: Slot[] = Array.from({ length: BLOCKS * BLOCKS }, () => ({ bx: NaN, bz: NaN, floor: NaN, dirty: true }));
  /** The sources by the block they lie in, by who gave them. */
  private readonly given = new Map<string, Map<string, { readonly list: readonly NeonSource[]; readonly sign: string }>>();
  private readonly solidTops = new Map<string, Float32Array>();
  /** The block's light on the walls, on the street, and in the cells of the mist. */
  private readonly sums: { readonly walls: Float32Array; readonly street: Float32Array; readonly air: Float32Array };
  private job: Job | null = null;
  private eye: { readonly x: number; readonly z: number } | null = null;
  /** Blocks of the window still to be written. */
  pending = 0;

  constructor(
    lite: boolean,
    /** The buildings whose outlines meet a box: they are in the light's way. */
    private readonly solids: (minX: number, minZ: number, maxX: number, maxZ: number) => readonly NeonSolid[],
    /** A block was written, its first cells in the grid (x, z): the texture takes it. */
    private readonly put: (cx: number, cz: number) => void = () => undefined,
    /** The street's height at a place; null where none is known. */
    private readonly heightAt: (x: number, z: number) => number | null = () => null,
    /** The street is the wet look's (`NEON_FIELD.wet`). */
    private readonly wet = false,
  ) {
    this.step = lite ? F.step.lite : F.step.full;
    this.cells = F.size / this.step;
    this.high = F.tall / this.step;
    this.side = F.block / this.step;
    this.data = new Uint8Array(4 * this.cells * this.high * this.cells);
    this.street = new Uint8Array(4 * this.cells * this.cells);
    this.sums = { walls: new Float32Array(4 * this.side * this.high * this.side), street: new Float32Array(4 * this.side * this.side), air: new Float32Array(4 * (F.block / F.mist) ** 2 * (F.tall / F.mist)) };
  }

  /** The sources somebody (`owner`: a cell of the city, the lamps) gives now, in place of those it gave before; only the blocks they change are written again. */
  give(owner: string, sources: readonly NeonSource[]): void {
    const now = new Map<string, NeonSource[]>();
    for (const s of sources) {
      const key = blockKey(Math.floor(s.x / F.block), Math.floor(s.z / F.block));
      const list = now.get(key);
      if (list) list.push(s);
      else now.set(key, [s]);
    }
    for (const [key, by] of this.given) {
      if (!by.has(owner) || now.has(key)) continue;
      by.delete(owner);
      this.touchBlock(key);
    }
    for (const [key, list] of now) {
      const sign = list.map(signature).join(";");
      const by = this.given.get(key) ?? new Map<string, { readonly list: readonly NeonSource[]; readonly sign: string }>();
      this.given.set(key, by);
      if (by.get(owner)?.sign === sign) continue;
      by.set(owner, { list, sign });
      this.touchBlock(key);
    }
  }

  /** A building came or went over a box: what it hid is lit, what it hides goes dark. */
  touch(minX: number, minZ: number, maxX: number, maxZ: number): void {
    const [x0, x1] = [Math.floor(minX / F.block), Math.floor(maxX / F.block)];
    const [z0, z1] = [Math.floor(minZ / F.block), Math.floor(maxZ / F.block)];
    for (let bx = x0; bx <= x1; bx++) for (let bz = z0; bz <= z1; bz++) {
      this.solidTops.delete(blockKey(bx, bz));
      this.touchBlock(blockKey(bx, bz));
    }
  }

  /** The light of a block changed: it and its neighbours are written again, the old light in them till then. */
  private touchBlock(key: string): void {
    const [bx, bz] = key.split(":").map(Number) as [number, number];
    for (const s of this.slots) {
      if (Math.abs(s.bx - bx) > 1 || Math.abs(s.bz - bz) > 1) continue;
      s.dirty = true;
      if (this.job?.slot === s) this.job = null;
    }
  }

  /** The window goes to the eye over a street this high; true when it went so far that nothing in it is of here. */
  aim(x: number, z: number, street: number): boolean {
    const jumped = this.eye === null || Math.hypot(x - this.eye.x, z - this.eye.z) > F.jump;
    this.eye = { x, z };
    const foot = street - F.under;
    // Half a step of slack: on a slope between two steps the window would go up and down with every pace.
    if (jumped || foot < this.floor || foot >= this.floor + 1.5 * F.rise) this.floor = Math.floor(foot / F.rise) * F.rise;
    return jumped;
  }

  /** Writes the blocks that are due, the nearest to the eye first, till `until` says the time is spent. */
  write(until: () => boolean): void {
    if (!this.eye) return;
    const due = this.due();
    this.pending = due.length;
    for (const { at, bx, bz } of due) {
      if (!this.job || this.job.at !== at || this.job.bx !== bx || this.job.bz !== bz || this.job.floor !== this.floor) this.job = this.begin(at, bx, bz);
      while (this.job.next < this.job.sources.length) {
        this.splat(this.job, this.job.sources[this.job.next++]!);
        if (until()) return;
      }
      this.finish(this.job);
      this.job = null;
      this.pending--;
      if (until()) return;
    }
  }

  /** How far round the eye (m, along the axes, or `straight`) the light is of here: to the nearest block not written since it came in, `fade`'s end at the most. */
  written(straight = false): number {
    if (!this.eye) return 0;
    const { x, z } = this.eye;
    const [x0, z0] = [Math.round(x / F.block) - BLOCKS / 2, Math.round(z / F.block) - BLOCKS / 2];
    const off = (v: number, b: number): number => Math.max(b * F.block - v, v - (b + 1) * F.block, 0);
    let far: number = F.fade[1];
    for (let bx = x0; bx < x0 + BLOCKS; bx++) for (let bz = z0; bz < z0 + BLOCKS; bz++) {
      const s = this.slots[mod(bz, BLOCKS) * BLOCKS + mod(bx, BLOCKS)]!;
      if (s.bx !== bx || s.bz !== bz) far = Math.min(far, straight ? Math.hypot(off(x, bx), off(z, bz)) : Math.max(off(x, bx), off(z, bz)));
    }
    return far;
  }

  private due(): { at: number; bx: number; bz: number; d: number }[] {
    const { x, z } = this.eye!;
    const [x0, z0] = [Math.round(x / F.block) - BLOCKS / 2, Math.round(z / F.block) - BLOCKS / 2];
    const out: { at: number; bx: number; bz: number; d: number }[] = [];
    for (let i = 0; i < BLOCKS; i++) for (let k = 0; k < BLOCKS; k++) {
      const [bx, bz] = [x0 + i, z0 + k];
      const at = mod(bz, BLOCKS) * BLOCKS + mod(bx, BLOCKS);
      const s = this.slots[at]!;
      if (s.bx === bx && s.bz === bz && s.floor === this.floor && !s.dirty) continue;
      out.push({ at, bx, bz, d: Math.hypot((bx + 0.5) * F.block - x, (bz + 0.5) * F.block - z) });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  private begin(at: number, bx: number, bz: number): Job {
    const sources: NeonSource[] = [];
    for (let i = bx - 1; i <= bx + 1; i++) for (let k = bz - 1; k <= bz + 1; k++) {
      for (const { list } of this.given.get(blockKey(i, k))?.values() ?? []) {
        for (const s of list) if (s.y + s.reach > this.floor && s.y - s.reach < this.floor + F.tall) sources.push(s);
      }
    }
    for (const s of Object.values(this.sums)) s.fill(0);
    const { side, step } = this;
    const street = Float32Array.from({ length: side * side }, (_, o) => (this.heightAt(bx * F.block + ((o % side) + 0.5) * step, bz * F.block + (Math.floor(o / side) + 0.5) * step) ?? this.floor + F.under) + F.over);
    return { slot: this.slots[at]!, at, bx, bz, floor: this.floor, sources, street, next: 0 };
  }

  /** The tops of the buildings over a block, metre by metre; `NO_SOLID` over the street and in a metre a wall runs through, or a wall would stand in the way of the light along it. */
  private topsOf(bx: number, bz: number): Float32Array {
    const key = blockKey(bx, bz);
    const kept = this.solidTops.get(key);
    if (kept) return kept;
    const tops = new Float32Array(F.block * F.block).fill(NO_SOLID);
    const [x0, z0] = [bx * F.block, bz * F.block];
    for (const { ring, top } of this.solids(x0, z0, x0 + F.block, z0 + F.block)) {
      for (let k = 0; k < F.block; k++) for (let i = 0; i < F.block; i++) {
        const [x, z] = [x0 + i + 0.5, z0 + k + 0.5];
        if (CORNERS.every(([dx, dz]) => within(ring, x + dx, z + dz))) tops[k * F.block + i] = Math.max(tops[k * F.block + i]!, top);
      }
    }
    if (this.solidTops.size > 4 * BLOCKS * BLOCKS) this.solidTops.clear();
    this.solidTops.set(key, tops);
    return tops;
  }

  private topAt(x: number, z: number): number {
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    return this.topsOf(Math.floor(cx / F.block), Math.floor(cz / F.block))[mod(cz, F.block) * F.block + mod(cx, F.block)]!;
  }

  /** The roofs over the way from (x, z) to the source, metre by metre: how far along it (0..1) and how high each stands. */
  private wayFrom(x: number, z: number, s: NeonSource, flat: number): void {
    const { way } = this;
    way.length = 0;
    const n = Math.floor(flat);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const top = this.topAt(x + (s.x - x) * t, z + (s.z - z) * t);
      if (top > NO_SOLID) way.push(t, top);
    }
  }

  private readonly way: number[] = [];

  /** Adds a source's light to the block's cells. */
  private splat(job: Job, s: NeonSource): void {
    const { step, side, high, way } = this;
    const { walls: sum, air: sumAir } = this.sums;
    const [x0, z0] = [job.bx * F.block, job.bz * F.block];
    const range = (from: number, at: number, count: number): [number, number] => [Math.max(0, Math.ceil((at - s.reach - from) / step - 0.5)), Math.min(count - 1, Math.floor((at + s.reach - from) / step - 0.5))];
    const [i0, i1] = range(x0, s.x, side);
    const [k0, k1] = range(z0, s.z, side);
    const [j0, j1] = range(job.floor, s.y, high);
    const [r, g, b] = s.color;
    const [mr, mg, mb] = this.wet && isAmber(s) ? ([0, 1, 2] as const).map((c) => s.color[c] + (F.wet.blush[c]! - s.color[c]) * F.wet.rose) as [number, number, number] : s.color;
    const air = F.share[s.by ?? "neon"].air;
    const per = F.mist / step;
    const [across, up] = [side / per, high / per];
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const [x, z] = [x0 + (i + 0.5) * step, z0 + (k + 0.5) * step];
      const [dx, dz] = [s.x - x, s.z - z];
      const flat = Math.hypot(dx, dz);
      if (flat >= s.reach) continue;
      this.wayFrom(x, z, s, flat);
      this.onStreet(job, s, k * side + i, dx, dz, flat);
      const column = (Math.floor(k / per) * across + Math.floor(i / per)) * up;
      for (let j = j0; j <= j1; j++) {
        const f = this.through(s, dx, s.y - job.floor - (j + 0.5) * step, dz, flat, way);
        if (f <= 0) continue;
        const o = ((k * side + i) * high + j) * 4;
        sum[o]! += r * f;
        sum[o + 1]! += g * f;
        sum[o + 2]! += b * f;
        sum[o + 3]! += f;
        const a = (column + Math.floor(j / per)) * 4;
        const w = Math.min(F.most, f * air);
        sumAir[a]! += mr * w;
        sumAir[a + 1]! += mg * w;
        sumAir[a + 2]! += mb * w;
        sumAir[a + 3]! += w;
      }
    }
  }

  /** What of a source comes to a place: (dx, dy, dz) the way to it, `flat` its length over the ground, `way` the roofs over it; 0 behind them. */
  private through(s: NeonSource, dx: number, dy: number, dz: number, flat: number, way: readonly number[]): number {
    const d = Math.hypot(flat, dy);
    let f = neonFalloff(d, s.reach) * s.power;
    if (f <= 0) return 0;
    if (s.n) f *= Math.max(0.12, 0.5 - (0.5 * (s.n[0] * dx + s.n[1] * dy + s.n[2] * dz)) / (d + 0.3));
    for (let q = 0; q < way.length; q += 2) if (s.y - dy * (1 - way[q]!) < way[q + 1]!) return 0;
    return f;
  }

  /** A source's light on the street under a column of cells. */
  private onStreet(job: Job, s: NeonSource, o: number, dx: number, dz: number, flat: number): void {
    if (this.wet) return this.onWetStreet(job, s, o, dx, dz, flat);
    const amber = isAmber(s);
    const its = this.through(s, dx, s.y - job.street[o]!, dz, flat, this.way) * F.share[s.by ?? "neon"].street * (amber ? F.amber : 1);
    if (its <= 0) return;
    const f = s.by && s.by !== "rod" ? its : its ** F.low;
    const pale = amber ? F.pale : 0;
    // By the cube of its strength: the strongest light there gives the hue, or three signs side by side would be one grey.
    for (const c of [0, 1, 2] as const) this.sums.street[4 * o + c]! += (s.color[c] + (F.white[c] - s.color[c]) * pale) * f ** 3 * F.share[s.by ?? "neon"].tell;
    this.sums.street[4 * o + 3]! += f;
  }

  /** The same under the wet look: the fronts' own colours, near them alone. */
  private onWetStreet(job: Job, s: NeonSource, o: number, dx: number, dz: number, flat: number): void {
    const by = s.by ?? "neon";
    const W = F.wet;
    const warm = isAmber(s) && by === "shop";
    let f = this.through(s, dx, s.y - job.street[o]!, dz, flat, this.way) * (warm ? W.warm.street : W.street[by]);
    if (f <= 0) return;
    if (by === "neon" || by === "rod") f **= F.low;
    // The lanterns, the rods and the lamps hang over the street; what is on a wall lights the foot of it.
    const near = by === "own" || (by === "neon" && s.n) ? W.board : by === "shop" || by === "venue" ? W.near : null;
    if (near) f *= Math.min(1, Math.max(0, (near[1] - flat) / (near[1] - near[0]))) ** 2;
    const pale = by === "lamp" ? F.pale : 0;
    const tell = f ** 3 * (warm ? W.warm.tell : W.tell[by]);
    for (const c of [0, 1, 2] as const) this.sums.street[4 * o + c]! += (s.color[c] + (F.white[c] - s.color[c]) * pale) * tell;
    this.sums.street[4 * o + 3]! += f;
  }

  /** The block's light goes into the grid whole, so a pixel never sees half of it. */
  private finish(job: Job): void {
    const { side, high, cells, data, sums: { walls: sum } } = this;
    const [cx, cz] = [mod(job.bx, BLOCKS) * side, mod(job.bz, BLOCKS) * side];
    const foot = Math.round(job.floor / this.step);
    for (let k = 0; k < side; k++) for (let j = 0; j < high; j++) {
      const row = ((cz + k) * high + mod(foot + j, high)) * cells + cx;
      for (let i = 0; i < side; i++) {
        const from = ((k * side + i) * high + j) * 4;
        for (let c = 0; c < 4; c++) data[(row + i) * 4 + c] = Math.round(255 * Math.sqrt(Math.min(1, sum[from + c]! / F.most)));
      }
    }
    const lit = this.sums.street;
    for (let k = 0; k < side; k++) for (let i = 0; i < side; i++) {
      const [from, to] = [4 * (k * side + i), 4 * ((cz + k) * cells + cx + i)];
      const most = lit[from + 3]! / Math.max(lit[from]!, lit[from + 1]!, lit[from + 2]!, 1e-9);
      for (let c = 0; c < 4; c++) this.street[to + c] = Math.round(255 * Math.sqrt(Math.min(1, (lit[from + c]! * (c < 3 ? most : 1)) / F.most)));
    }
    this.thin(job, cx, cz);
    Object.assign(job.slot, { bx: job.bx, bz: job.bz, floor: job.floor, dirty: false });
    this.put(cx, cz);
  }

  /** The block's mean over the mist's cells, in the mist there. */
  private thin(job: Job, cx: number, cz: number): void {
    const { side, mist } = this;
    const { air: sumAir } = this.sums;
    const per = F.mist / this.step;
    const [across, up] = [F.size / F.mist, F.tall / F.mist];
    const foot = Math.round(job.floor / F.mist);
    for (let k = 0; k < side / per; k++) for (let j = 0; j < up; j++) for (let i = 0; i < side / per; i++) {
      const thick = mistDensity(job.bx * F.block + (i + 0.5) * F.mist, job.bz * F.block + (k + 0.5) * F.mist);
      const to = 4 * (((cz / per + k) * up + mod(foot + j, up)) * across + cx / per + i);
      const from = 4 * ((k * (side / per) + i) * up + j);
      for (let c = 0; c < 4; c++) mist[to + c] = Math.round(255 * Math.sqrt(Math.min(1, (thick * sumAir[from + c]!) / per ** 3 / F.most)));
    }
  }

  /** The light in the air at a place, linear, its colour and its strength; null where none is written. */
  lightAt(x: number, y: number, z: number): readonly [number, number, number, number] | null {
    const [bx, bz] = [Math.floor(x / F.block), Math.floor(z / F.block)];
    const slot = this.slots[mod(bz, BLOCKS) * BLOCKS + mod(bx, BLOCKS)]!;
    if (slot.bx !== bx || slot.bz !== bz || y < slot.floor || y >= slot.floor + F.tall) return null;
    const cell = (v: number, n: number): number => mod(Math.floor(v / this.step), n);
    const o = 4 * ((cell(z, this.cells) * this.high + cell(y, this.high)) * this.cells + cell(x, this.cells));
    const at = (c: number): number => (this.data[o + c]! / 255) ** 2 * F.most;
    return [at(0), at(1), at(2), at(3)];
  }
  /** The colour of the light at a place by its sources, linear, the strongest sign's over the fronts' and the lamps' as on the street: the grid only knows their mix. */
  signAt(x: number, y: number, z: number): [number, number, number] {
    const out: [number, number, number] = [0, 0, 0];
    this.around(x, y, z, (s, light) => {
      const f = light ** 3 * F.wet.tell[s.by ?? "neon"];
      for (const c of [0, 1, 2] as const) out[c] += s.color[c] * f;
    });
    return out;
  }

  /** The light at a place of the sources whose hue is clear and unlike `than` (linear): its colour, the way to it over the ground and how strong it is. */
  otherAt(x: number, y: number, z: number, than: Rgb): OtherLight {
    const main = clearHue(than);
    const out = { color: [0, 0, 0] as [number, number, number], x: 0, z: 0, s: 0 };
    this.around(x, y, z, (s, light, dx, dz) => {
      const hue = clearHue(s.color);
      if (!hue || (main && Math.hypot(hue[0] - main[0], hue[1] - main[1], hue[2] - main[2]) < F.unlike)) return;
      const d = Math.hypot(dx, dz) || 1;
      for (const c of [0, 1, 2] as const) out.color[c] += s.color[c] * light ** 3;
      out.x += (dx / d) * light;
      out.z += (dz / d) * light;
      out.s += light;
    });
    return out;
  }

  /** Every source that lights a place, no building in its way: how strong it is there and the way to it. */
  private around(x: number, y: number, z: number, each: (s: NeonSource, light: number, dx: number, dz: number) => void): void {
    const [bx, bz] = [Math.floor(x / F.block), Math.floor(z / F.block)];
    for (let i = bx - 1; i <= bx + 1; i++) for (let k = bz - 1; k <= bz + 1; k++) {
      for (const { list } of this.given.get(blockKey(i, k))?.values() ?? []) for (const s of list) {
        const [dx, dz] = [s.x - x, s.z - z];
        const light = this.through(s, dx, s.y - y, dz, Math.hypot(dx, dz), []);
        if (light > 0) each(s, light, dx, dz);
      }
    }
  }
}
