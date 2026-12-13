import type { Rect } from "../content/builders";
import type { ChunkIndex } from "./chunk-index";
import { DECK_HEADROOM, byFlightIn } from "./deck";
import { MaxPyramid } from "./ground-max";
import type { GroundChunks } from "./ground-plan";

/**
 * The highest ground of a `GroundField` in a box (ADR-0120 D1, `GroundField.bound`), its own part of the field (ADR-0031):
 * the chunks meeting the box, each one's terrain's maxima (`MaxPyramid`, made on the first ask of its chunk) and its decks.
 */
export class GroundBound {
  /** Each chunk's terrain's maxima, made on its first ask; null for a chunk without terrain. */
  private readonly pyramids: (MaxPyramid | null | undefined)[] = [];
  /** The chunks an ask reads, kept between asks (it allocates nothing). */
  private readonly near: number[] = [];

  constructor(
    private readonly index: ChunkIndex,
    private readonly chunks: GroundChunks,
    private readonly hasTerrain: boolean,
  ) {}

  /**
   * The highest ground in the box [x0, x1] x [z0, z1] for feet reaching up to `reach` or less: at least the field's
   * `heightAt(x, z, r)` for every point of the box and every r <= `reach`; loose, never low. The terrain's by each
   * chunk's maxima, a bridge's deck or a flight of steps by its highest end where its box meets the box and
   * `heightAt` may take it from that reach (a deck with headroom over the terrain is overhead above it). A vault's
   * floor lies under the terrain over it (`VAULT_COVER` under it at least). A box not held whole by the chunks (a
   * point's ground the nearest chunk's) has no bound: Infinity. A field without terrain is the street plane, 0.
   * With `need` (`CarGround.highestIn`'s), a chunk's terrain reaching it is given at once: the bound is no lower,
   * held whole by the chunks or not.
   */
  highestIn(x0: number, z0: number, x1: number, z1: number, reach = Infinity, need = Infinity): number {
    if (!this.hasTerrain) return 0;
    const box: Rect = { minX: x0, maxX: x1, minZ: z0, maxZ: z1 };
    const near = this.index.overlapping(box, this.near);
    let terrain = -Infinity;
    for (const i of near) {
      const grid = this.chunks.at(i)?.terrain;
      const pyramid = (this.pyramids[i] ??= grid ? new MaxPyramid(grid) : null);
      terrain = Math.max(terrain, pyramid ? pyramid.highestIn(box) : 0);
      if (terrain >= need) return terrain;
    }
    if (!this.index.covers(box, near)) return Infinity;
    let top = terrain;
    for (const i of near) {
      const decks = this.chunks.decksOf(i);
      if (!decks) continue;
      // By a flight hung off a bridge a deck has no room under it (`groundOver`): ground from any reach. Read
      // once a deck meets the box.
      let roomless: boolean | undefined;
      for (const d of decks) {
        const b = d.box;
        if (b.minX > x1 || b.maxX < x0 || b.minZ > z1 || b.maxZ < z0) continue;
        roomless ??= byFlightIn(this.chunks.flightsOf(i), x0, z0, x1, z1);
        const high = Math.max(d.ya, d.yb);
        top = Math.max(top, roomless || d.flight === true ? high : Math.min(high, Math.max(reach, terrain + DECK_HEADROOM)));
      }
    }
    return top;
  }
}
