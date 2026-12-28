import type { Mesh } from "../babylon";

/**
 * The vertices of a shared mesh written since they last went to the card, as ranges, so a frame that moves one vehicle or
 * one drone sends its vertices and not the whole buffer (ADR-0079, plan `odchudzanie-miasta` stage 4). `send` writes past
 * Babylon's vertex buffers straight to the card's: they keep the arrays they were made with (written in place, so a lost
 * context comes back whole), and the mesh keeps its vertex array objects, which `updateVerticesData` throws away.
 */
export class VertexRanges {
  private ranges: { from: number; to: number }[] = [];

  /** `count` vertices from `from` were written. */
  add(from: number, count: number): void {
    const last = this.ranges.at(-1);
    if (last && last.to === from) last.to = from + count;
    else if (count > 0) this.ranges.push({ from, to: from + count });
  }

  get any(): boolean {
    return this.ranges.length > 0;
  }

  /** Nothing is owed: the buffers were laid out again, and went whole. */
  clear(): void {
    this.ranges = [];
  }

  /** What was written, in the buffer's order, ranges that touch or overlap as one. */
  merged(): readonly { readonly from: number; readonly to: number }[] {
    const out: { from: number; to: number }[] = [];
    for (const r of this.ranges.sort((a, b) => a.from - b.from)) {
      const last = out.at(-1);
      if (last && r.from <= last.to) last.to = Math.max(last.to, r.to);
      else out.push({ ...r });
    }
    return out;
  }

  /** Sends the written vertices of `mesh`'s buffers: per kind the array it was laid out with. */
  send(mesh: Mesh, kinds: Readonly<Record<string, Float32Array>>): void {
    const engine = mesh.getScene().getEngine();
    const ranges = this.merged();
    for (const [kind, data] of Object.entries(kinds)) {
      const held = mesh.getVertexBuffer(kind);
      const buffer = held?.getBuffer();
      // Numbers a vertex: three of a position, two of a UV, four of a colour.
      const size = held?.getSize() ?? 3;
      if (buffer) for (const { from, to } of ranges) engine.updateDynamicVertexBuffer(buffer, data.subarray(from * size, to * size), from * size * data.BYTES_PER_ELEMENT);
    }
    this.clear();
  }
}
