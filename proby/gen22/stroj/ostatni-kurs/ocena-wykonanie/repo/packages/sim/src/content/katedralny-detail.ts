import { type StreetPropItem, roomDetailShape } from "@seki/core";
import { surfaceY } from "./lublin/terrain";
import { streetPropsNear } from "./street-props";
import { lazy, lazyArray } from "./lazy";
import { laidOnPaving } from "./laid-detail";

/*
 * Plac Katedralny after its card (`docs/lokacje/plac-katedralny.md`, ADR-0102 point 5). Pattern: environmental
 * storytelling (Smith and Worch, GDC 2010). The second faction of the square is the parish (no Hebi here): the LED grave
 * candles, flowers and intention cards at the Wyszyński monument's foot, before it as it faces; the AR legend terminal
 * by the Executioner's Stone under the tower (Blender, `tools/blender/rooms/plac_katedralny.py`).
 * Drawn only.
 */

/** The first piece of the chunks within a metre of (x, z) that is a `prop` within a metre of it. */
const pieceAt = (prop: StreetPropItem["prop"], x: number, z: number): StreetPropItem | undefined =>
  streetPropsNear({ minX: x, maxX: x, minZ: z, maxZ: z }, 1).find((i) => i.prop === prop && Math.abs(i.x - x) < 1 && Math.abs(i.z - z) < 1);
/**
 * The Wyszyński monument on the square (the import's `monument`), found on the first call (ADR-0115 B3b3b2c): the
 * map's furniture of the chunks round it.
 */
export const katedralnyMonument = lazy(() => pieceAt("monument", 656.5, -227.2));
/** The Executioner's Stone under the Trinitarian Tower (OSM `Głaz Katowski-Kamień Nieszczęścia`, the import's `granite-block`), as the monument. */
export const glazKatowski = lazy(() => pieceAt("granite-block", 582.7, -135));

const before = (p: StreetPropItem, d: number) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d });
const beside = (p: StreetPropItem, d: number) => ({ x: p.x + Math.cos(p.yaw) * d, z: p.z - Math.sin(p.yaw) * d });
/** Both only drawn, no solid under them: on the drawn paving over the ground, where the candles and the terminal's foot sat (G-1492). */
const model = (key: string, at: { x: number; z: number }, yaw: number): StreetPropItem => ({ prop: "room-detail", x: at.x, y: surfaceY(at.x, at.z), z: at.z, yaw, variant: roomDetailShape(key) });

/**
 * The candles 1 m before the monument, facing as it faces; the terminal 1.5 m beside the stone. Each only where
 * the import has its anchor (the props' generator rebuilds the table it reads under its own test, G-745).
 */
export const KATEDRALNY_DETAIL: readonly StreetPropItem[] = lazyArray(() => {
  const [monument, stone] = [katedralnyMonument(), glazKatowski()];
  return laidOnPaving([
    ...(monument ? [model("rd-kat-candles", before(monument, 1.0), monument.yaw)] : []),
    // Its screen to the square, away from the tower's wall the stone faces.
    ...(stone ? [model("rd-kat-terminal", beside(stone, 1.5), stone.yaw + Math.PI)] : []),
  ]);
});
