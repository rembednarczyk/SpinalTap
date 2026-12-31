import { ROOM_DETAIL_SHAPES, type RoomDetailShape } from "@seki/core";
import { laidPlane, onDrawnPaving, surfaceY } from "@seki/sim";
import type { RenderQuality } from "../../npr/quality";
import { type CityProps, type PropXform, addPropToSink } from "../city-props";
import type { MeshSink } from "../mesh-sink";
import { pieceXform } from "./market-models";
import type { WorldProp } from "./prop-batch";

/**
 * A room-detail model's place: level at its foot, or a laid cloth (`laid`, G-1507) sheared onto the plane it rests on over
 * the surface drawn under its footprint, every point of it lifted by that plane's rise from its foot, so its uphill edge is not sunk.
 * A laid shape on a floor of its own (a puddle in a car park under the street) stands level there (`laidPlane`, G-1517).
 */
export const roomDetailXform = (p: WorldProp, shape: RoomDetailShape): PropXform => {
  const xf = pieceXform(p);
  const plane = shape.laid ? laidPlane(p.x, p.y, p.z, p.yaw, shape.laid) : null;
  if (!plane) return xf;
  const { gx, gz } = plane;
  const [a, b, c] = xf.axes.map((v) => ({ x: v.x, y: v.y + gx * v.x + gz * v.z, z: v.z }));
  return { origin: xf.origin, axes: [a!, b!, c!] };
};

/**
 * The rooms' detail of ADR-0098 at its place: a piece of kind `room-detail` is the model of
 * `room-detail-props.glb` its shape names (`ROOM_DETAIL_SHAPES`), built by Blender after the room's card
 * (`docs/pomieszczenia/`), baked into the street furniture's block mesh like the other props: vertices,
 * not draw calls. Nothing before the file loads; the room's solids (the simulation's blocks) stay
 * without a view. On every quality the furniture of a room, what a walker meets; its small detail (`fine`) not on
 * the phones, as the fine decals and most clutter (W-3's budget on a phone, `npr-perf`).
 */
export const bakeRoomDetail = (sink: MeshSink, props: CityProps | null, p: WorldProp, quality: RenderQuality): void => {
  const shape = ROOM_DETAIL_SHAPES[p.shape];
  if (!shape || (quality === "low" && shape.fine)) return;
  const model = props ? props.models.get(quality === "low" && shape.lod ? shape.lod : shape.key) : undefined;
  if (!model) return;
  const base = sink.vertexCount;
  addPropToSink(sink, props!, model, roomDetailXform(p, shape));
  if (shape.draped && onDrawnPaving(p.x, p.y, p.z)) drape(sink, base, p.y);
};

/** A draped floor's vertices from `base` on (`draped`, G-1517): each on the surface drawn under it, by its height over the foot at `foot`. */
const drape = (sink: MeshSink, base: number, foot: number): void => {
  const at = sink.positions;
  for (let k = 3 * base; k < at.length; k += 3) at[k + 1] = at[k + 1]! - foot + surfaceY(at[k]!, at[k + 2]!);
};
