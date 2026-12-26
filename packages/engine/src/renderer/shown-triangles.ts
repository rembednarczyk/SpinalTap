import type { Mesh } from "../babylon";

/**
 * The triangles a shared mesh draws now: only those of the parts shown, so a parked car out of the draw distance costs none
 * in the geometry buffer, the picture or the glow (ADR-0079, plan `odchudzanie-miasta` B1). They used to be folded into a point
 * and drawn all the same: 1.65 of the parked cars' 1.654 million, in each of the three.
 *
 * The list goes past Babylon's index buffer straight to the card's, as `VertexRanges` does with vertices: the mesh keeps its
 * sub-mesh with its programs and its vertex array objects, which `setIndices` throws away. Babylon keeps the array the
 * buffer was made with, written in place, so a lost context comes back whole.
 */
export class ShownTriangles {
  /** What is shown is not what the list holds: it is to be written again. */
  due = true;
  private list = new Uint32Array(0);
  private count = 0;
  /** The array on the mesh now, and the vertices it was laid out for. */
  private laid: Uint32Array | null = null;
  private vertices = 0;

  /** The mesh's buffers were laid out again, for `vertices` of them. */
  relay(vertices: number): void {
    this.vertices = vertices;
    this.laid = null;
    this.due = true;
  }

  /** The list written so far is dropped. */
  begin(): void {
    this.count = 0;
  }

  /** A part's triangles, its vertices from `offset` of the buffers on. */
  add(indices: ArrayLike<number>, offset: number): void {
    const end = this.count + indices.length;
    if (end > this.list.length) {
      const wider = new Uint32Array(end * 2);
      wider.set(this.list.subarray(0, this.count));
      this.list = wider;
    }
    for (let i = 0; i < indices.length; i++) this.list[this.count + i] = (indices[i] as number) + offset;
    this.count = end;
  }

  /** Whether any triangle is on the list. */
  get any(): boolean {
    return this.count > 0;
  }

  /** The list goes to the card, and `mesh` draws it from now on. */
  send(mesh: Mesh): void {
    this.due = false;
    if (this.count === 0) return;
    if (this.laid !== this.list) {
      this.laid = this.list;
      mesh.setIndices(this.list, this.vertices, true);
    } else mesh.getScene().getEngine().updateDynamicIndexBuffer(mesh.geometry!.getIndexBuffer()!, this.list.subarray(0, this.count));
    mesh.subMeshes[0]!.indexCount = this.count;
  }
}
