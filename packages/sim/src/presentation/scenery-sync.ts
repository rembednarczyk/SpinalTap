import { type EntityId, type RenderPort, type Transform, SCENERY_FAR_RADIUS, SCENERY_FAR_UNLOAD_RADIUS, SCENERY_NEAR_RADIUS, SCENERY_NEAR_UNLOAD_RADIUS } from "@seki/core";
import type { Rect } from "../content/builders";
import type { SceneryItem } from "../content/lublin/city";
import { takenParked } from "../content/parked-taken";
import { SCENERY_TIERS, type SceneryCatalog, type SceneryChunk, type SceneryTier } from "./scenery-catalog";

/** Chunk × ring entries a sync makes at most in the game (ADR-0115 point 2); the first sync after a reset is not counted. */
export const SCENERY_ENTERS_PER_SYNC = 2;

/** Each ring's radius a chunk comes in at and the one it goes out past (hysteresis, ADR-0014). */
const RINGS: Readonly<Record<SceneryTier, { readonly load: number; readonly unload: number }>> = {
  far: { load: SCENERY_FAR_RADIUS, unload: SCENERY_FAR_UNLOAD_RADIUS },
  near: { load: SCENERY_NEAR_RADIUS, unload: SCENERY_NEAR_UNLOAD_RADIUS },
};

/** Horizontal distance from a point to a rectangle; 0 inside (an unbounded one: everywhere). */
const distanceTo = (x: number, z: number, r: Rect): number => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/** Whether the content round a place is in; everywhere without one. */
export type ContentIn = (at: { readonly x: number; readonly z: number }) => boolean;

/** A view of the scenery and its id. */
interface View {
  readonly item: SceneryItem;
  readonly id: EntityId;
}

/** A chunk's views of a ring: what comes in and goes out together. */
interface Slot {
  readonly chunk: SceneryChunk;
  readonly tier: SceneryTier;
  readonly key: string;
  /** The chunk's place in the table and its distance from the player, the order slots come in. */
  readonly order: number;
  readonly d: number;
}

/**
 * The scenery on a `RenderPort` round the player (ADR-0115 point 2): each sync, the chunks of the
 * catalog in each ring, with hysteresis. First the ones out: chunk by chunk in the table's order,
 * the near ring's before the far one's, the views backwards, despawned as `"unloaded"`. Then the
 * ones in: the nearest first, on a tie the table's order and the far ring before the near one, at
 * most `budget` of them, the views in their order. The first sync after a reset takes every slot
 * in, behind the loading screen, its views in the order of their ids: tile by tile, as the ids come
 * from the map's tiles (ADR-0115 commit 6); `map-city`'s blocks of barriers take theirs from a fixed
 * table in the city's order, not from the order they come in (#1349).
 * The parked cars she took (ADR-0097) stay out, and one taken while shown goes as `"removed"`. A parked car's damage
 * (a crash into it, ADR-0130 §4, kept in the session by its place) goes with its spawn and, when it grows while shown,
 * in its transform again (stage 7: its smoke, as a driving car's); a parked car is never moved otherwise.
 * Pattern: World Partition's streaming round a source (Unreal), by the chunks' bounds.
 */
export class ScenerySync {
  /** The chunk × ring slots in, by `chunk|tier`. */
  private readonly inRing = new Set<string>();
  /** The views on the port; the parked cars' among them, by their place on the map (`parkedPlace`). */
  private readonly shown = new Set<EntityId>();
  private readonly parkedShown = new Map<EntityId, string>();
  /** The parked cars on the port by their place, with what was sent of them (their damage, ADR-0130 stage 7). */
  private readonly parkedAt = new Map<string, { readonly id: EntityId; transform: Transform }>();
  /** The session's damage of the parked cars by place (`street.parkedDamage`), as given to the last sync. */
  private damage: ReadonlyMap<string, number> = new Map();
  private fresh = true;
  private flags: readonly string[] | null = null;
  private taken: ReadonlySet<string> = new Set();

  constructor(
    private readonly port: RenderPort,
    private readonly catalog: SceneryCatalog,
    private readonly budget = SCENERY_ENTERS_PER_SYNC,
  ) {}

  /**
   * Brings the port's scenery to the rings round `focus` (the player; none: no change) and the flags' parked cars;
   * `damage`: the session's damage of the parked cars by place (ADR-0130 §4), for their smoke; `contentIn`: with map tiles
   * missing, the chunks there are, the others left for when theirs come (G-2166).
   */
  sync(focus: { readonly x: number; readonly z: number } | null, flags: readonly string[] | undefined, damage?: ReadonlyMap<string, number>, contentIn?: ContentIn): void {
    this.readFlags(flags);
    if (damage) this.damage = damage;
    if (this.damage.size > 0) this.damage.forEach(this.sendDamage);
    if (!focus) return;
    const exits: Slot[] = [];
    const enters: Slot[] = [];
    this.catalog.chunks().forEach((chunk, order) => {
      const d = distanceTo(focus.x, focus.z, chunk.bounds);
      const out: Slot[] = [];
      const lacks = contentIn && !contentIn({ x: (chunk.bounds.minX + chunk.bounds.maxX) / 2, z: (chunk.bounds.minZ + chunk.bounds.maxZ) / 2 });
      for (const tier of SCENERY_TIERS) {
        const key = `${chunk.id}|${tier}`;
        const isIn = this.inRing.has(key);
        const want = d <= (isIn ? RINGS[tier].unload : RINGS[tier].load);
        if (isIn !== want && (isIn || !lacks)) (isIn ? out : enters).push({ chunk, tier, key, order, d });
      }
      exits.push(...out.reverse());
    });
    for (const s of exits) this.exit(s);
    enters.sort((a, b) => a.d - b.d || a.order - b.order || SCENERY_TIERS.indexOf(a.tier) - SCENERY_TIERS.indexOf(b.tier));
    if (this.fresh) this.enterAll(enters);
    else for (const s of enters.slice(0, this.budget)) this.enter(s);
    this.fresh = false;
  }

  /** The slots in now, by `chunk|tier` (for the tests). */
  slots(): readonly string[] {
    return [...this.inRing];
  }

  /** Forgets the port's scenery (it was cleared): the next sync takes every slot round the player in. */
  reset(): void {
    this.inRing.clear();
    this.shown.clear();
    this.parkedShown.clear();
    this.parkedAt.clear();
    this.damage = new Map();
    this.fresh = true;
    this.flags = null;
    this.taken = new Set();
  }

  /** A slot's views with their ids, in their order. */
  private views(s: Slot): View[] {
    return this.catalog.itemsOf(s.chunk.id, s.tier).map((item, i) => ({ item, id: this.catalog.viewId(s.chunk.id, s.tier, i) }));
  }

  /** Every slot in at once, the views of all in the order of their ids. */
  private enterAll(slots: readonly Slot[]): void {
    for (const s of slots) this.inRing.add(s.key);
    const views = slots.flatMap((s) => this.views(s)).sort((a, b) => a.id - b.id);
    this.spawn(views);
  }

  private enter(s: Slot): void {
    this.inRing.add(s.key);
    this.spawn(this.views(s));
  }

  private spawn(views: readonly View[]): void {
    for (const { item, id } of views) {
      if (item.parked !== undefined && this.taken.has(item.parked)) continue;
      const damage = item.parked === undefined ? 0 : (this.damage.get(item.parked) ?? 0);
      const transform: Transform = { position: item.at, yaw: item.yaw ?? 0, pitch: 0, speed: 0, ...(damage > 0 ? { damage } : {}) };
      this.port.spawn(id, item.view, transform);
      this.shown.add(id);
      if (item.parked === undefined) continue;
      this.parkedShown.set(id, item.parked);
      this.parkedAt.set(item.parked, { id, transform });
    }
  }

  /** A parked car's damage (a callback of `Map.forEach`): sent in its transform when it is shown and the damage changed since. */
  private readonly sendDamage = (damage: number, place: string): void => {
    const shown = this.parkedAt.get(place);
    if (!shown || damage === (shown.transform.damage ?? 0)) return;
    shown.transform = { ...shown.transform, damage };
    this.port.updateTransform(shown.id, shown.transform);
  };

  private exit(s: Slot): void {
    this.inRing.delete(s.key);
    for (const { id } of this.views(s).reverse()) {
      if (!this.shown.delete(id)) continue;
      this.forgetParked(id);
      this.port.despawn(id, "unloaded");
    }
  }

  /** A parked car off the port. */
  private forgetParked(id: EntityId): void {
    const place = this.parkedShown.get(id);
    if (place === undefined) return;
    this.parkedShown.delete(id);
    this.parkedAt.delete(place);
  }

  /** The parked cars she took since the flags were read last (ADR-0097) go, in the order of their ids. */
  private readFlags(flags: readonly string[] | undefined): void {
    if (!flags || flags === this.flags) return;
    this.flags = flags;
    this.taken = takenParked(flags);
    if (this.taken.size === 0) return;
    for (const [id, parked] of [...this.parkedShown].sort((a, b) => a[0] - b[0])) {
      if (!this.taken.has(parked)) continue;
      this.forgetParked(id);
      this.shown.delete(id);
      this.port.despawn(id, "removed");
    }
  }
}
