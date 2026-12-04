import { type StreetPropItem, roomDetailShape } from "@seki/core";
import { groundY } from "./lublin/terrain";
import { streetPropsNear } from "./street-props";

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
/** The Wyszyński monument on the square (the import's `monument`). */
export const KATEDRALNY_MONUMENT = pieceAt("monument", 656.5, -227.2);
/** The Executioner's Stone under the Trinitarian Tower (OSM `Głaz Katowski-Kamień Nieszczęścia`, the import's `granite-block`). */
export const GLAZ_KATOWSKI = pieceAt("granite-block", 582.7, -135);

const before = (p: StreetPropItem, d: number) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d });
const beside = (p: StreetPropItem, d: number) => ({ x: p.x + Math.cos(p.yaw) * d, z: p.z - Math.sin(p.yaw) * d });
const model = (key: string, at: { x: number; z: number }, yaw: number): StreetPropItem => ({ prop: "room-detail", x: at.x, y: groundY(at.x, at.z), z: at.z, yaw, variant: roomDetailShape(key) });

/**
 * The candles 1 m before the monument, facing as it faces; the terminal 1.5 m beside the stone. Each only where
 * the import has its anchor (the props' generator rebuilds the table it reads under its own test, G-745).
 */
export const KATEDRALNY_DETAIL: readonly StreetPropItem[] = [
  ...(KATEDRALNY_MONUMENT ? [model("rd-kat-candles", before(KATEDRALNY_MONUMENT, 1.0), KATEDRALNY_MONUMENT.yaw)] : []),
  // Its screen to the square, away from the tower's wall the stone faces.
  ...(GLAZ_KATOWSKI ? [model("rd-kat-terminal", beside(GLAZ_KATOWSKI, 1.5), GLAZ_KATOWSKI.yaw + Math.PI)] : []),
];
