/**
 * The free places of a shared mesh's buffers, as ranges of vertices (a free list, first fit by size): one that leaves gives
 * its place back, one that comes takes the tightest it fits in, and those that stay are not touched (G-2148).
 */
export class VertexRoom {
  /** In the buffers' order, no two touching. */
  private free: { from: number; to: number }[] = [];

  /** All of it anew: `count` free vertices from `from`. */
  reset(from: number, count: number): void {
    this.free = count > 0 ? [{ from, to: from + count }] : [];
  }

  /** The first vertex of a place for `count` of them, taken now; null where none is wide enough. */
  take(count: number): number | null {
    let best: { from: number; to: number } | null = null;
    for (const r of this.free) if (r.to - r.from >= count && (!best || r.to - r.from < best.to - best.from)) best = r;
    if (!best) return null;
    const at = best.from;
    best.from += count;
    if (best.from === best.to) this.free.splice(this.free.indexOf(best), 1);
    return at;
  }

  /** The place of `count` vertices from `at` is free again, one with the free ones beside it. */
  give(at: number, count: number): void {
    if (count <= 0) return;
    const next = this.free.findIndex((r) => r.from > at);
    const i = next < 0 ? this.free.length : next;
    const [before, after] = [this.free[i - 1], this.free[i]];
    const from = before?.to === at ? before.from : at;
    const to = after?.from === at + count ? after.to : at + count;
    this.free.splice(before?.to === at ? i - 1 : i, (before?.to === at ? 1 : 0) + (after?.from === at + count ? 1 : 0), { from, to });
  }
}
