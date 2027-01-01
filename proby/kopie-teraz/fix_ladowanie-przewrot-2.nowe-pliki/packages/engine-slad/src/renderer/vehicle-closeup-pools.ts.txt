import type { Transform } from "@seki/core";
import type { GlowLayer, Plane, Scene, ShaderMaterial, Vector3 } from "../babylon";
import type { BeaconLamp } from "./vehicle-hover-fx";
import type { VehicleTemplate } from "./vehicle-models";
import { CloseUpPool, type PoolMember } from "./vehicle-closeups";
import { REAR_AS_BUILT, type RearLamps } from "./tail-lamps";

/** Seconds a look's pool stays laid out with no vehicle of that look in it before it is let go. */
export const CLOSE_UP_IDLE = 20;

/** A fleet's vehicle as the pools see it: its pool's look while it holds a place. */
export interface LookMember extends PoolMember {
  pool: string | null;
}

interface LookPool<M extends LookMember> {
  readonly pool: CloseUpPool<M>;
  readonly material: ShaderMaterial;
  idle: number;
}

/**
 * The close-ups of a fleet, one pool per look (ADR-0058, user's decision of 4.12 "option 3"): every
 * look has its own close-up `-hi` with its own skin, seat, door and wheels, so a car taken on the move
 * keeps its look. Object Pool ("Game Programming Patterns"), one per look: a pool's mesh has one
 * topology and one material, so looks cannot share it. The places are shared; the fleet gives them to
 * the nearest of one look at a time (`Fleet`, the nearest's), so one pool is drawn, one draw call over
 * the fleet's as with the one pool before (PR #1347: two looks near put the car park P-2 over its
 * budget). A look's pool is laid out at its first vehicle (each takes up to all the places), hidden
 * while it holds none and let go `CLOSE_UP_IDLE` seconds after its last. The places come with the quality, not the
 * device: High and Medium have them, phones too, Low none, so no pool (the user's decision of 4.12).
 */
export class CloseUpPools<M extends LookMember> {
  private readonly pools = new Map<string, LookPool<M>>();
  private heldCount = 0;

  constructor(
    private readonly scene: Scene,
    private readonly name: string,
    private readonly glow: GlowLayer | null,
    /** The fleet's view test: a pool is in the view when one of the fleet's vehicles is. */
    private readonly inView: (planes: readonly Plane[]) => boolean,
    /** A look's pool let go: its file may go too. */
    private readonly onLetGo: (look: string) => void = () => undefined,
    /** The scene's glass (`vehicle-glass.ts`): the close-ups' panes drawn through it; null (Low) leaves them as the body's. */
    private readonly glass: ShaderMaterial | null = null,
  ) {}

  /** Places for close-ups, shared by the looks (`VEHICLE_LOD`); none lays nothing out. */
  places = 0;

  /** Close-ups worn now, every look. */
  get held(): number {
    return this.heldCount;
  }

  /** Looks with a pool laid out (stats, tests). */
  get looks(): readonly string[] {
    return [...this.pools.keys()];
  }

  /** Pool meshes drawn (stats). */
  get drawn(): number {
    let n = 0;
    for (const p of this.pools.values()) if (p.pool.drawn) n++;
    return n;
  }

  /** CPU bytes of the pools laid out (memory, measured). */
  get bytes(): number {
    let n = 0;
    for (const p of this.pools.values()) n += p.pool.bytes;
    return n;
  }

  /** The material of a look's pool, null with none laid out. */
  materialOf(look: string): ShaderMaterial | null {
    return this.pools.get(look)?.material ?? null;
  }

  /** A place for `m` in the pool of `look`, laid out at its first need on `material`; false when every place is held. */
  take(m: M, look: string, high: VehicleTemplate, material: () => ShaderMaterial): boolean {
    if (this.heldCount >= this.places) return false;
    let p = this.pools.get(look);
    if (!p) {
      const pool = new CloseUpPool<M>(this.scene, `${this.name}-hi-${look}`, this.glow, this.inView);
      p = { pool, material: material(), idle: 0 };
      pool.layout(high, this.places, p.material, this.glass);
      this.pools.set(look, p);
    }
    if (!p.pool.take(m, high)) return false;
    m.pool = look;
    p.idle = 0;
    this.heldCount++;
    return true;
  }

  /** Gives back the place `m` holds, its close-up folded where it is. */
  release(m: M): void {
    const p = m.pool === null ? undefined : this.pools.get(m.pool);
    if (p && m.slot >= 0) {
      p.pool.release(m.slot, m.transform.position);
      this.heldCount--;
    }
    m.pool = null;
    m.slot = -1;
  }

  /**
   * Writes the close-up `high` of `m` where its transform puts it, its light bar's `dark` lamp folded (a hover's), its
   * rear lamps' glass at `lamps.tail` and its reversing lamps lit only `lamps.backwards` (ADR-0134 stage 2), its panes
   * at `tint` (null: its file's, ADR-0131 stage 3b).
   */
  place(m: M, high: VehicleTemplate, tr: Transform, dark: BeaconLamp | null = null, lamps: RearLamps = REAR_AS_BUILT, tint: number | null = null): void {
    const p = m.pool === null ? undefined : this.pools.get(m.pool);
    if (!p || m.slot < 0) return;
    p.pool.place(m.slot, high, tr, dark, lamps.backwards, tint);
    p.pool.lightTail(m.slot, high, lamps.tail);
  }

  /** The vehicles wearing a close-up now. */
  *holders(): IterableIterator<M> {
    for (const p of this.pools.values()) for (const [, m] of p.pool.holders()) if (m) yield m;
  }

  /** Gives every place back (the fleet's buffers laid out again). */
  releaseAll(): void {
    for (const m of [...this.holders()]) this.release(m);
  }

  /** Sends each pool's frame to its mesh. */
  upload(min: Vector3, max: Vector3): void {
    for (const p of this.pools.values()) p.pool.upload(min, max);
  }

  /** `dt` s on: a pool with no place held for `CLOSE_UP_IDLE` s is let go, its mesh and buffers with it. */
  tick(dt: number): void {
    for (const [look, p] of [...this.pools]) {
      p.idle = p.pool.held ? 0 : p.idle + dt;
      if (p.idle < CLOSE_UP_IDLE) continue;
      p.pool.dispose();
      this.pools.delete(look);
      this.onLetGo(look);
    }
  }

  /** Lets every pool go (the props changed: the close-ups are new templates). */
  clear(): void {
    this.releaseAll();
    for (const [look, p] of [...this.pools]) {
      p.pool.dispose();
      this.pools.delete(look);
      this.onLetGo(look);
    }
  }
}
