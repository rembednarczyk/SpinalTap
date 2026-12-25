import { type Mesh, type Plane, VertexBuffer } from "../../babylon";
import type { CityKitData } from "../city-kit-data";
import type { CityProps } from "../city-props";
import { VertexRanges } from "../vertex-ranges";
import { DRONE_KINDS, type DroneKind, type DronePose } from "./drone-flight";
import { flashLit, lampGrowth } from "./drone-lenses";
import { type DroneTemplate, droneTemplates } from "./drone-models";
import { type Spun, spinBuffers, spinRotors } from "./drone-rotors";
import type { PatrolPose } from "./patrol-flight";
import { type PatrolTemplate, patrolTemplates } from "./patrol-models";
import { layPool, poolDrop, poolRadius } from "./patrol-pool";

/** The pool shrinks to nothing over this many metres short of the near model's distance: far slots draw none (m). */
const POOL_FADE = 20;
/** A pool is laid again when its radius changes by more than this (m): not with the drone's bob. */
export const POOL_RELAY = 0.1;

/** What a slot holds: a canyon drone of a kind, or a low patrol (`watch`), or a scout of Tessen's. */
export type SlotKind = DroneKind | "watch" | "scout";

/**
 * Tessen's scout drones over her at the top of the hunt (ADR-0116 stage 7b): the simulation's entities, drawn with
 * the low patrol's model in slots of their own on every quality, phones too, always the near model: they hang 10 m
 * over her. As many slots as the simulation flies at most.
 */
const SCOUT_SLOTS = 2;

/** A drone as a slot holds it: where it is, how far from the camera, its own shift of the clock. */
export interface Flown {
  readonly p: DronePose | PatrolPose;
  readonly dist: number;
  readonly beat: number;
}

/** A place in the shared buffers for one drone of a kind at one level of detail. */
export interface Slot {
  readonly kind: SlotKind;
  readonly near: boolean;
  readonly template: DroneTemplate | PatrolTemplate;
  readonly offset: number;
  /** How far from its place the template's body reaches, its rotors turning and its lamps grown (m). */
  readonly reach: number;
  shown: boolean;
  /** The drone it holds this frame, null when free. */
  flown: Flown | null;
  /** Its vertices hold a drone, not a point: `show` has folded the others. */
  written: boolean;
  /** Where a patrol's pool was laid on the paving last (its place and radius), null for nowhere. */
  pool: { readonly x: number; readonly z: number; readonly r: number } | null;
  /** The pool's distinct points as laid there, and whether the slot's vertices hold them. */
  readonly laid: Float32Array;
  poolWritten: boolean;
  /** The template with its rotors turned this frame (`drone-rotors.ts`), null without rotors. */
  readonly spun: Spun | null;
}

/** How many slots a kind has near and far. */
export interface SlotCounts {
  readonly nearSlots: number;
  readonly farSlots: number;
}

const isPatrol = (t: DroneTemplate | PatrolTemplate): t is PatrolTemplate => "beam" in t;

/**
 * How far from its foot a template's body reaches (m), a patrol's pool left out: a rotor's blades wherever they turn to, a
 * lamp at its largest (`lampGrowth`), so no vertex a slot writes for it lies further from its pose, whatever its heading.
 */
export const reachOf = (t: DroneTemplate | PatrolTemplate): number => {
  const from = (v: number, [x, y, z]: readonly [number, number, number]) => Math.hypot(t.positions[v * 3]! - x, t.positions[v * 3 + 1]! - y, t.positions[v * 3 + 2]! - z);
  let reach = 0;
  for (let v = 0; v < (isPatrol(t) ? t.beam : t.vertexCount); v++) reach = Math.max(reach, from(v, [0, 0, 0]));
  const about = [...(t.rotors ?? []).map((r) => ({ ...r, k: 1 })), ...(t.lamps ?? []).map((l) => ({ ...l, k: lampGrowth(l.size, Infinity) }))];
  for (const { from: first, to, at, k } of about) for (let v = first; v < to; v++) reach = Math.max(reach, Math.hypot(...at) + from(v, at) * k);
  return reach;
};

/** Whether the box round (x, y, z), `across` to its sides and `low` to `high` tall, reaches into the view the planes bound (Babylon's: inside is `≥ 0`). */
const boxInView = (planes: readonly Plane[], x: number, z: number, across: number, low: number, high: number): boolean =>
  planes.every(({ normal: n, d }) => n.x * x + n.z * z + d + (Math.abs(n.x) + Math.abs(n.z)) * across + Math.max(n.y * low, n.y * high) >= 0);

/**
 * The places of the drones' one shared mesh and what is written in them (`DroneViews` says which drone takes which). Only
 * a drone in the view is written: `show` gets the planes the frame is drawn by, folds a drone that left the view once and
 * sends the card the places it wrote, not the whole buffers (ADR-0079, plan `odchudzanie-miasta` stage 4).
 */
export class DroneSlots {
  slots: Slot[] = [];
  private positions = new Float32Array(0);
  private normals = new Float32Array(0);
  private readonly ranges = new VertexRanges();
  /** Slots in the view at the last `show`. */
  inView = 0;

  constructor(
    private readonly drones: SlotCounts,
    /** The low patrols' slots; their near model, and with it their pool, shows within `near` m. */
    private readonly patrols: SlotCounts & { readonly near: number },
    /** The paving the patrols' pools lie on. */
    private readonly surfaceAt: (x: number, z: number) => number,
  ) {}

  /** Lays the shared buffers out in `mesh`: per kind its near slots, then its far ones. */
  layout(mesh: Mesh, data: CityKitData, props: CityProps | null): void {
    const templates = droneTemplates(data, props);
    const watch = patrolTemplates(data, props);
    const reaches = new Map<DroneTemplate, number>();
    this.slots = [];
    let total = 0;
    const add = (count: number, kind: SlotKind, near: boolean, template: DroneTemplate | PatrolTemplate): void => {
      for (let k = 0; k < count; k++) {
        const reach = reaches.get(template) ?? reachOf(template);
        reaches.set(template, reach);
        const laid = new Float32Array(isPatrol(template) ? template.poolPoints.length * 1.5 : 0);
        this.slots.push({ kind, near, template, offset: total, reach, shown: false, flown: null, written: false, pool: null, laid, poolWritten: false, spun: spinBuffers(template) });
        total += template.vertexCount;
      }
    };
    for (const kind of DRONE_KINDS) {
      add(this.drones.nearSlots, kind, true, templates[kind].near);
      add(this.drones.farSlots, kind, false, templates[kind].far);
    }
    add(this.patrols.nearSlots, "watch", true, watch.near);
    add(this.patrols.farSlots, "watch", false, watch.far);
    add(SCOUT_SLOTS, "scout", true, watch.near);
    this.positions = new Float32Array(total * 3);
    this.normals = new Float32Array(total * 3);
    const uvs = new Float32Array(total * 2);
    const colors = new Float32Array(total * 4);
    const indices = new Uint32Array(this.slots.reduce((n, s) => n + s.template.indices.length, 0));
    let k = 0;
    for (const s of this.slots) {
      uvs.set(s.template.uvs, s.offset * 2);
      colors.set(s.template.colors, s.offset * 4);
      for (const i of s.template.indices) indices[k++] = i + s.offset;
    }
    mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false, 2);
    mesh.setVerticesData(VertexBuffer.ColorKind, colors, false, 4);
    mesh.setIndices(indices, total);
    this.ranges.clear();
  }

  /** A free slot of the kind, near or far, now holding `flown`, or null when all are taken. */
  take(kind: SlotKind, near: boolean, flown: Flown): Slot | null {
    const slot = this.slots.find((f) => f.kind === kind && f.near === near && !f.flown);
    if (!slot) return null;
    slot.flown = flown;
    if (isPatrol(slot.template) && "ground" in flown.p) this.movePool(slot, slot.template, flown.p, flown.dist);
    return slot;
  }

  /** Every slot free, before the frame's drones take theirs; `settle` once they have. */
  free(): void {
    for (const slot of this.slots) slot.flown = null;
  }

  /** The slots nobody took let go of their pools. */
  settle(): void {
    for (const slot of this.slots) {
      slot.shown = slot.flown !== null;
      if (!slot.shown) slot.pool = null;
    }
  }

  /**
   * Writes the drones in the view of `planes` (null: every one) at `time`, folds those that left it or their slot, and
   * sends `mesh` what it wrote.
   */
  show(mesh: Mesh, planes: readonly Plane[] | null, time: number): void {
    this.inView = 0;
    for (const slot of this.slots) {
      const flown = slot.flown;
      const seen = flown !== null && (planes === null || this.seen(slot, flown.p, planes));
      if (seen) {
        this.inView++;
        this.place(slot, flown, time);
      } else if (slot.written) this.fold(slot);
      else continue;
      slot.written = seen;
      this.ranges.add(slot.offset, slot.template.vertexCount);
    }
    if (this.ranges.any) this.ranges.send(mesh, { [VertexBuffer.PositionKind]: this.positions, [VertexBuffer.NormalKind]: this.normals });
  }

  /** Whether the drone or the pool of its searchlight reaches into the view: a drone over the frame lights the paving in it. */
  private seen({ reach, pool, laid }: Slot, p: DronePose | PatrolPose, planes: readonly Plane[]): boolean {
    if (boxInView(planes, p.x, p.z, reach, p.y - reach, p.y + reach)) return true;
    if (!pool) return false;
    let [low, high] = [Infinity, -Infinity];
    for (let i = 1; i < laid.length; i += 3) {
      low = Math.min(low, laid[i]!);
      high = Math.max(high, laid[i]!);
    }
    return boxInView(planes, pool.x, pool.z, pool.r, low, high);
  }

  /** Writes a slot's template, its rotors spun, turned by the yaw, scaled and moved to the pose; a patrol's pool after it (`placePool`). */
  private place(slot: Slot, { p, dist, beat }: Flown, time: number): void {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    if (slot.spun) spinRotors(slot.template, time, beat, slot.spun);
    const src = slot.spun?.positions ?? slot.template.positions;
    const nsrc = slot.spun?.normals ?? slot.template.normals;
    const beam = isPatrol(slot.template) ? slot.template.beam * 3 : src.length;
    const scale = "scale" in p ? p.scale : 1;
    let o = slot.offset * 3;
    for (let i = 0; i < src.length; i += 3, o += 3) {
      if (i < beam) {
        const x = (src[i] as number) * scale;
        const z = (src[i + 2] as number) * scale;
        this.positions[o] = p.x + x * c + z * s;
        this.positions[o + 1] = p.y + (src[i + 1] as number) * scale;
        this.positions[o + 2] = p.z - x * s + z * c;
      }
      const nx = nsrc[i] as number;
      const nz = nsrc[i + 2] as number;
      this.normals[o] = nx * c + nz * s;
      this.normals[o + 1] = nsrc[i + 1] as number;
      this.normals[o + 2] = -nx * s + nz * c;
    }
    this.grow(slot, p, dist, scale);
    this.flash(slot, beat, time);
    if (isPatrol(slot.template)) this.placePool(slot, slot.template, p);
  }

  /**
   * Lays a patrol's searchlight pool on the paving under it (`layPool`: each distinct point read once), wider the higher
   * the drone, shrinking to nothing from `POOL_FADE` short of the near model's distance; none in a far slot or higher
   * than `BEAM_FROM`. Laid again only when the drone moves or the radius changes by over `POOL_RELAY`, not with its bob;
   * laid out of the view too, for its light of the scene and to know whether it reaches into the view.
   */
  private movePool(slot: Slot, t: PatrolTemplate, p: PatrolPose, dist: number): void {
    const drop = poolDrop(p);
    const r = drop === null || !slot.near ? 0 : poolRadius(drop) * Math.max(0, Math.min(1, (this.patrols.near - dist) / POOL_FADE));
    const last = slot.pool;
    if (r > 0 && last && Math.hypot(p.x - last.x, p.z - last.z) < 0.01 && Math.abs(r - last.r) < POOL_RELAY) return;
    slot.poolWritten = false;
    slot.pool = r > 0 ? { x: p.x, z: p.z, r } : null;
    if (r > 0) layPool(p.x, p.z, r, t.poolPoints, this.surfaceAt, slot.laid);
  }

  /** Writes the pool's vertices where it was laid, or folds them into the drone's foot without one. */
  private placePool(slot: Slot, t: PatrolTemplate, p: DronePose | PatrolPose): void {
    if (slot.pool && slot.poolWritten) return;
    const end = (slot.offset + t.vertexCount) * 3;
    for (let j = 0, o = (slot.offset + t.beam) * 3; o < end; j++, o += 3) {
      const k = (t.poolIndex[j] as number) * 3;
      this.positions[o] = slot.pool ? (slot.laid[k] as number) : p.x;
      this.positions[o + 1] = slot.pool ? (slot.laid[k + 1] as number) : p.y;
      this.positions[o + 2] = slot.pool ? (slot.laid[k + 2] as number) : p.z;
    }
    slot.poolWritten = slot.pool !== null;
  }

  /**
   * Each lamp of a slot placed at `p` at least `LIGHT_POINT` across seen from `dist` away: grown about its foot
   * (`lampGrowth`, by the template's size, so a patrol fading out takes its lamps with it).
   */
  private grow(slot: Slot, p: DronePose | PatrolPose, dist: number, scale: number): void {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    for (const l of slot.template.lamps ?? []) {
      const k = lampGrowth(l.size, dist);
      if (k === 1) continue;
      const [x, y, z] = [l.at[0] * scale, l.at[1] * scale, l.at[2] * scale];
      const at = [p.x + x * c + z * s, p.y + y, p.z - x * s + z * c] as const;
      for (let o = (slot.offset + l.from) * 3; o < (slot.offset + l.to) * 3; o += 3) {
        for (let a = 0; a < 3; a++) this.positions[o + a] = at[a]! + (this.positions[o + a]! - at[a]!) * k;
      }
    }
  }

  /**
   * The lights that flash (a patrol's bar, red and blue in turn; the white strobes) on the game's clock, each drone's
   * cycle shifted by its `beat` so the strobes do not fire as one; an unlit lens folds into its first vertex.
   */
  private flash(slot: Slot, beat: number, time: number): void {
    for (const f of slot.template.flashes ?? []) if (!flashLit(f, time, beat)) this.foldRange(slot.offset + f.from, slot.offset + f.to);
  }

  /** Folds a slot's vertices into one point, so its triangles draw nothing. */
  private fold(slot: Slot): void {
    slot.poolWritten = false;
    this.foldRange(slot.offset, slot.offset + slot.template.vertexCount);
  }

  /** The vertices `from` up to `to` into the first of them. */
  private foldRange(from: number, to: number): void {
    const [x, y, z] = [this.positions[from * 3]!, this.positions[from * 3 + 1]!, this.positions[from * 3 + 2]!];
    for (let o = from * 3; o < to * 3; o += 3) {
      this.positions[o] = x;
      this.positions[o + 1] = y;
      this.positions[o + 2] = z;
    }
  }
}
