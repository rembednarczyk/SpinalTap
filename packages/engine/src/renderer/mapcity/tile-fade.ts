import { type Mesh, MeshClass, VertexBuffer } from "../../babylon";
import { setDither } from "../../npr/body-dither";

/** How long a tile's new level takes to come in, and then the old one to go (s). */
export const FADE_S = 0.3;

/** A range of a block's baked indices. */
export type IndexRange = readonly [number, number];

/** The indices of `ranges` one after the other. */
export const indicesOf = (indices: Uint16Array | Uint32Array, ranges: readonly IndexRange[]): Uint16Array | Uint32Array => {
  const count = ranges.reduce((n, [a, b]) => n + b - a, 0);
  const out = indices instanceof Uint16Array ? new Uint16Array(count) : new Uint32Array(count);
  let at = 0;
  for (const [a, b] of ranges) {
    out.set(indices.subarray(a, b), at);
    at += b - a;
  }
  return out;
};

/**
 * The levels of a block's tiles changing without a jump (ADR-0143 P3g-2, the user's order of 31.12): the new level comes
 * in over the old as a halftone of dots (`body-dither.ts`), then the old one goes from under it the same way, so the crown
 * has no hole between them. Both are drawn by a second mesh on the block's own vertices, one draw call more for the
 * `FADE_S` each takes, none the rest of the time; the block's mesh gets its new indices once, in between.
 */
export class TileFade {
  private mesh: Mesh | null = null;
  private time = 0;
  /** What goes once the new level is in; null while that one goes. */
  private then: { readonly old: readonly IndexRange[]; readonly swap: () => void } | null = null;

  constructor(
    private readonly block: Mesh,
    private readonly indices: Uint16Array | Uint32Array,
  ) {}

  get running(): boolean {
    return this.time > 0;
  }

  /** `now` comes in over what the block's mesh draws; `swap` then gives that mesh its new levels, and `old` goes. */
  start(old: readonly IndexRange[], now: readonly IndexRange[], swap: () => void): void {
    this.then = { old, swap };
    this.show(now, 1);
  }

  /** Goes on by `dt` s. */
  update(dt: number): void {
    if (!this.running) return;
    this.time -= dt;
    const { mesh, then } = this;
    if (this.time > 0) {
      const share = this.time / FADE_S;
      setDither(mesh!, then ? share : 1 - share);
      return;
    }
    if (then) {
      this.then = null;
      then.swap();
      this.show(then.old, 0);
    } else this.end();
  }

  /** At once at the new levels. */
  end(): void {
    const { then } = this;
    this.then = null;
    this.time = 0;
    this.mesh?.setEnabled(false);
    then?.swap();
  }

  private show(ranges: readonly IndexRange[], dither: number): void {
    const mesh = (this.mesh ??= this.make());
    mesh.setIndices(indicesOf(this.indices, ranges), this.block.getTotalVertices());
    setDither(mesh, dither);
    mesh.setEnabled(true);
    this.time = FADE_S;
  }

  /** A mesh on the block's own vertex buffers; it goes with the block's. */
  private make(): Mesh {
    const { block } = this;
    const mesh = new MeshClass(`${block.name}-fade`, block.getScene());
    for (const kind of block.getVerticesDataKinds()) {
      const b = block.getVertexBuffer(kind)!;
      // The wrapper of the same buffer, which it does not own: the block's mesh frees it.
      mesh.setVerticesBuffer(new VertexBuffer(block.getEngine(), b.getWrapperBuffer(), kind, { updatable: false, stride: b.byteStride, offset: b.byteOffset, size: b.getSize(), type: b.type, normalized: b.normalized, useBytes: true, takeBufferOwnership: false }), false);
    }
    mesh.setBoundingInfo(block.getBoundingInfo());
    mesh.material = block.material;
    mesh.isPickable = false;
    mesh.parent = block;
    mesh.freezeWorldMatrix();
    return mesh;
  }
}
