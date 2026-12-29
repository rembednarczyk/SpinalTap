import type { Transform } from "@seki/core";
import { type Mesh, VertexBuffer } from "../babylon";
import { ShownTriangles } from "./shown-triangles";
import { writeTailLevel } from "./tail-lamps";
import { foldVertices } from "./vehicle-closeups";
import type { Pair } from "./vehicle-fleet-templates";
import { VertexRanges } from "./vertex-ranges";
import { VertexRoom } from "./vertex-room";

/** A car as the shared buffers hold it. */
export interface Laid {
  readonly transform: Transform;
  pair: Pair | null;
  /** First vertex of its near geometry in the shared buffers, the far one follows it; null without a place in them (out of reach). */
  offset: number | null;
  /** What was drawn last frame; a parked car is written only when this changes. */
  shown: "high" | "near" | "far" | "none";
  /** Its rear lamps' glass level in the colours of its near and far geometry (ADR-0134 stage 2): 1 as built. */
  tail: number;
}

/**
 * A fleet is laid out with room for so many more of its largest, or for this share of what it holds when that is more
 * (G-2148): one that comes into reach is written into it. The share is for a walk from an open place into a street parked
 * full (58 to 77 cars in reach, G-2042).
 */
export const SPARE = { cars: 8, share: 0.5 } as const;

/** Where the camera is (ground plane). */
export interface Eye {
  readonly x: number;
  readonly z: number;
}

/** Whether a car is near enough to be drawn: only those have a place in the buffers (G-2042). */
const inReach = ({ transform: { position: p } }: Laid, eye: Eye, reach: number): boolean => Math.hypot(p.x - eye.x, p.z - eye.z) <= reach;

const sizeOf = (p: Pair): number => p.near.vertexCount + p.far.vertexCount;

/** The vertices of a car's near or far version, laid out from `offset`: the first and how many. */
export const placeOf = (offset: number, pair: Pair, shown: "near" | "far"): readonly [number, number] =>
  shown === "near" ? [offset, pair.near.vertexCount] : [offset + pair.near.vertexCount, pair.far.vertexCount];

/**
 * The buffers of a fleet's shared mesh: every car near enough to be drawn a place in them, its near and its far geometry
 * (the whole city's 680 held some 200 MB, G-2042). A car that comes takes a free place and one that goes gives its back
 * (G-2148: all were laid out again each time, 0.3 to 1 s of one frame); they are laid out anew only when their looks change
 * or no place is left.
 */
export class FleetBuffers {
  positions = new Float32Array(0);
  normals = new Float32Array(0);
  /** The colours: their alpha on the rear lamps' glass is how bright it glows (ADR-0134 stage 2). */
  private colors = new Float32Array(0);
  private uvs = new Float32Array(0);
  private readonly room = new VertexRoom();
  /**
   * Written and not yet sent: the vertices (a parked car that turns near or far sends its own, not the 650 others', ADR-0079),
   * the colours, the UVs of those that came, and the triangles of the versions shown (the folded ones cost none, ADR-0079 B1).
   */
  readonly owed = { vertices: new VertexRanges(), colors: new VertexRanges(), uvs: new VertexRanges(), triangles: new ShownTriangles() };

  /** Lays out the buffers anew for those of `cars` within `reach` of `eye`, on the mesh `meshOf` gives; not asked for with nothing to lay out. */
  lay(cars: readonly Laid[], eye: Eye, reach: number, meshOf: () => Mesh): void {
    this.owed.vertices.clear();
    this.owed.colors.clear();
    this.owed.uvs.clear();
    let used = 0;
    let largest = 0;
    let count = 0;
    for (const m of cars) {
      m.offset = null;
      m.shown = "none";
      if (!m.pair || !inReach(m, eye, reach)) continue;
      m.offset = used;
      used += sizeOf(m.pair);
      largest = Math.max(largest, sizeOf(m.pair));
      count++;
    }
    const spare = Math.max(SPARE.cars, Math.ceil(count * SPARE.share)) * largest;
    const total = used + spare;
    this.room.reset(used, spare);
    this.owed.triangles.relay(total);
    if (total === 0) return;
    this.positions = new Float32Array(total * 3);
    this.normals = new Float32Array(total * 3);
    this.uvs = new Float32Array(total * 2);
    this.colors = new Float32Array(total * 4);
    for (const m of cars) this.write(m);
    const mesh = meshOf();
    mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, this.uvs, true, 2);
    mesh.setVerticesData(VertexBuffer.ColorKind, this.colors, true, 4);
  }

  /**
   * Gives the cars that came within `reach` of `eye` places among the others; false when there is none for one (then all are
   * to be laid out). A car that went out of it keeps its own till another needs it, so one on the edge is not written each time.
   */
  seat(cars: ReadonlyMap<unknown, Laid>, eye: Eye, reach: number): boolean {
    for (const m of cars.values()) {
      if (m.offset !== null || !inReach(m, eye, reach) || this.fit(m)) continue;
      for (const far of cars.values()) {
        if (inReach(far, eye, reach)) continue;
        this.leave(far);
        far.shown = "none";
      }
      if (!this.fit(m)) return false;
    }
    return true;
  }

  /** Gives a car that came a place among the others; false where none is left for it. One without a look waits for it without a place. */
  private fit(m: Laid): boolean {
    if (!m.pair) return true;
    const count = sizeOf(m.pair);
    const at = this.room.take(count);
    if (at === null) return false;
    m.offset = at;
    this.write(m);
    for (const owed of [this.owed.vertices, this.owed.colors, this.owed.uvs]) owed.add(at, count);
    return true;
  }

  /** A car goes: its place is free and its triangles are no longer drawn. */
  leave(m: Laid): void {
    if (!m.pair || m.offset === null) return;
    this.room.give(m.offset, sizeOf(m.pair));
    m.offset = null;
    this.owed.triangles.due = true;
  }

  /** Its version drawn last frame is folded away. */
  fold(m: Laid): void {
    if (!m.pair || m.offset === null || (m.shown !== "near" && m.shown !== "far")) return;
    const [at, count] = placeOf(m.offset, m.pair, m.shown);
    foldVertices(this.positions, at, count, m.transform.position);
    this.owed.vertices.add(at, count);
  }

  /** Writes a car's rear lamps' glass `level` into the colours of its near and far geometry when it changed. */
  lightTail(m: Laid, level: number): void {
    if (m.tail === level || !m.pair || m.offset === null) return;
    m.tail = level;
    const { near } = m.pair;
    writeTailLevel(this.colors, m.offset, near.tail, level);
    writeTailLevel(this.colors, m.offset + near.vertexCount, m.pair.far.tail, level);
    this.owed.colors.add(m.offset, sizeOf(m.pair));
  }

  /** The triangles of the versions the cars show go to the card, in the cars' order, when they changed; whether there are any. */
  sendTriangles(cars: Iterable<Laid>, mesh: Mesh): boolean {
    const { triangles } = this.owed;
    if (triangles.due) {
      triangles.begin();
      for (const { pair, shown, offset } of cars) if (pair && offset !== null && (shown === "near" || shown === "far")) triangles.add(pair[shown].indices, placeOf(offset, pair, shown)[0]);
      triangles.send(mesh);
    }
    return triangles.any;
  }

  /** What was written goes to the card. */
  send(mesh: Mesh): void {
    const { vertices, colors, uvs } = this.owed;
    vertices.send(mesh, { [VertexBuffer.PositionKind]: this.positions, [VertexBuffer.NormalKind]: this.normals });
    colors.send(mesh, { [VertexBuffer.ColorKind]: this.colors });
    uvs.send(mesh, { [VertexBuffer.UVKind]: this.uvs });
  }

  /** A car's geometry into its place, folded into a point till it is shown. */
  private write(m: Laid): void {
    if (!m.pair || m.offset === null) return;
    let at = m.offset;
    m.tail = 1;
    for (const t of [m.pair.near, m.pair.far]) {
      this.uvs.set(t.uvs, at * 2);
      this.colors.set(t.colors, at * 4);
      foldVertices(this.positions, at, t.vertexCount, m.transform.position);
      at += t.vertexCount;
    }
  }
}
