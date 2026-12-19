import { ROOM_DETAIL_SHAPES, type StreetPropItem } from "@seki/core";
import { restingPlane, surfaceY } from "./lublin/terrain";

/** How far a model's foot may stand off the paving drawn at it and still stand on it (m): a float's rounding. */
const ON_PAVING = 0.01;

/**
 * A scene's models out of doors with those of a `laid` shape that stand on the paving drawn at their foot laid on it, on
 * the plane it rests on over the surface under their footprint (`restingPlane`). Level at their foot, the paving's slope
 * or a kerb's step under them sank their far side: Grodzka's litter 14 cm, the ladder's board by W-3's quay 8.5, the
 * skid marks on Plac Litewski 7.5, the Brama's booth 6.6 on its kerb (G-1517). The rest stay as placed: on a solid, on a
 * floor of their own, hung on a wall.
 */
export const laidOnPaving = (
  items: readonly StreetPropItem[],
): StreetPropItem[] =>
  items.map((i) => {
    const half =
      i.prop === "room-detail"
        ? ROOM_DETAIL_SHAPES[i.variant]?.laid
        : undefined;
    if (!half || Math.abs(i.y - surfaceY(i.x, i.z)) > ON_PAVING) return i;
    return { ...i, y: restingPlane(i.x, i.z, i.yaw, half).y };
  });
