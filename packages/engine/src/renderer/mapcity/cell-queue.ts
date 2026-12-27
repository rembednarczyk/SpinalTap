import type { CellBuilder } from "./cell-builder";
import { type Cell, releaseCell } from "./map-cells";
import type { NameRows } from "./name-rows";
import { type P2, distanceToBox } from "./polygon";

export interface CellQueueDeps {
  readonly cells: Map<string, Cell>;
  readonly builder: CellBuilder;
  readonly names: NameRows;
  /** Milliseconds for the cells' slice of a frame. */
  readonly now: () => number;
}

/** A cell key with its cell, as `MapCity.flush` finds them due. */
export type DueCell = [string, Cell];

/**
 * The cells due to build again, all at once or nearest first in a slice of the frame (ADR-0115
 * commit 5). Split out of `MapCity` (ADR-0031): the facade decides when, this decides in what order
 * and how much.
 */
export class CellQueue {
  /** Cells left to build after the last flush, for later frames. */
  pending = 0;
  /** Of them, those the last flush left beyond its reach (`within`): the game builds them, the loading screen does not wait. */
  later = 0;

  constructor(private readonly deps: CellQueueDeps) {}

  /** Every cell due at once. Every row of the names atlas is given back before any is taken again (#1349): the names chosen always fit. */
  all(due: readonly DueCell[]): void {
    for (const [key, cell] of due) {
      this.deps.builder.releaseNames(cell);
      if (cell.dirty) this.release(key, cell);
    }
    for (const [key, cell] of due) this.build(key, cell);
    this.pending = 0;
    this.later = 0;
  }

  /**
   * Behind the loading screen (ADR-0115 B1): every cell due within `reach` of `focus` at once, as
   * `all` does, and none beyond. Those wait for the game's slices (`nearest`), with their meshes and
   * without the rows of the names atlas for names they may no longer take, as in `nearest`. With a
   * finite `slice` (a fixed camera that moves, G-1538) those within come nearest first in it, as in
   * the game. Whether any mesh changed: a frame with only cells beyond due changes nothing (the wet probe stays).
   */
  within(due: readonly DueCell[], focus: P2, reach: number, slice = Infinity): boolean {
    const near: DueCell[] = [];
    const beyond: DueCell[] = [];
    for (const d of due) (distanceToBox(focus.x, focus.z, d[1].bounds) <= reach ? near : beyond).push(d);
    const released = this.letGoOfNames(beyond);
    if (Number.isFinite(slice)) this.nearest(near, focus, slice);
    else this.all(near);
    this.pending += beyond.length;
    this.later = beyond.length;
    return released || near.length > 0;
  }

  /**
   * The cells due nearest `focus` first (time slicing, as `StreetProps` bakes its blocks), for `slice`
   * ms. A cell left for later keeps its meshes, so the picture never has holes, but the rows of the
   * names atlas it holds for names it may no longer take go back now, with its signs till it builds:
   * so the names chosen always fit (#1349), whichever cells wait.
   */
  nearest(due: DueCell[], focus: P2, slice: number): void {
    const { builder, now } = this.deps;
    this.letGoOfNames(due);
    const d = new Map(due.map(([key, cell]) => [key, distanceToBox(focus.x, focus.z, cell.bounds)]));
    due.sort((a, b) => d.get(a[0])! - d.get(b[0])!);
    const start = now();
    let built = 0;
    for (const [key, cell] of due) {
      if (built > 0 && now() - start >= slice) break;
      builder.releaseNames(cell);
      if (cell.dirty) this.release(key, cell);
      this.build(key, cell);
      built++;
    }
    this.pending = due.length - built;
    this.later = 0;
  }

  /** Cells that may wait give back the rows they hold for names they may no longer take, with their signs till they build (#1349); whether any did. */
  private letGoOfNames(due: readonly DueCell[]): boolean {
    const { builder, names } = this.deps;
    let released = false;
    for (const [, cell] of due) {
      if (!builder.releaseNames(cell, (n) => !names.allows(n))) continue;
      cell.signs?.dispose(false, false);
      cell.signs = null;
      released = true;
    }
    return released;
  }

  /** A cell to build again lets go of its meshes; one left with nothing goes. */
  private release(key: string, cell: Cell): void {
    releaseCell(cell);
    if (cell.buildings.size > 0 || cell.grounds.size > 0) return;
    this.deps.cells.delete(key);
    this.deps.builder.forgetNeon(key);
  }

  /** A cell whose plaques' names changed builds its signs alone, from its frames. */
  private build(key: string, cell: Cell): void {
    if (!cell.dirty) this.deps.builder.signs(cell);
    else if (this.deps.cells.has(key)) this.deps.builder.cell(cell);
    cell.dirty = false;
  }
}
