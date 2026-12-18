// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { PLAC_ZAMKOWY_DETAIL, PLAC_ZAMKOWY_STALLS, surfaceY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { distanceToPiece } from "../../sim/src/content/lublin/furniture";
import { parseCityProps, transformProp } from "../src/renderer/city-props";
import { pieceXform } from "../src/renderer/mapcity/market-models";

/*
 * G-1503: Plac Zamkowy's stalls stand on the ground with their solids, as the map's furniture does; the blanket of goods
 * each spreads before its counter (`tools/blender/rooms/plac_zamkowy.py`) lies on the ground off that solid, where the
 * drawn paving stands 4 to 30 cm over the ground. Whatever of the scene's models lies on the ground off the stalls'
 * solids is a model laid on the paving, its foot on the drawn surface (`surfaceY`), not one standing with its stall.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-zamkowy-props.glb", import.meta.url))));

/** How high over a model's foot its geometry still lies on the ground (the blanket's goods, a butt, a cup's foot). */
const ON_GROUND = 0.03;
/** How far a laid model's foot may be off the middle of what it lays on the ground (m). */
const MIDDLE = 0.3;

/** The scene's models with geometry on the ground off every stall's solid (more than 5 cm off its footprint), and that geometry's middle. */
const onGroundOffStalls = () =>
  PLAC_ZAMKOWY_DETAIL.filter((i) => i.prop === "room-detail").flatMap((i) => {
    const key = ROOM_DETAIL_SHAPES[i.variant]!.key;
    const { positions } = transformProp(props.models.get(key)!, pieceXform({ prop: i.prop, x: i.x, y: i.y, z: i.z, yaw: i.yaw, shape: i.variant, scale: 1 }));
    const near = PLAC_ZAMKOWY_STALLS.filter((s) => Math.hypot(s.x - i.x, s.z - i.z) < 6);
    const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (let v = 0; v < positions.length; v += 3) {
      const [x, y, z] = [positions[v]!, positions[v + 1]!, positions[v + 2]!];
      if (y >= i.y + ON_GROUND || near.some((s) => distanceToPiece(s, x, z) <= 0.05)) continue;
      box.minX = Math.min(box.minX, x);
      box.maxX = Math.max(box.maxX, x);
      box.minZ = Math.min(box.minZ, z);
      box.maxZ = Math.max(box.maxZ, z);
    }
    return box.minX > box.maxX ? [] : [{ key, i, mid: { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 } }];
  });

describe("Plac Zamkowy's blankets of goods on the drawn paving (G-1503)", () => {
  it("lays every model with geometry on the ground before a stall on the drawn paving at that geometry's middle", () => {
    const models = onGroundOffStalls();
    expect(models.length).toBeGreaterThanOrEqual(PLAC_ZAMKOWY_STALLS.length);
    const off = models
      .filter(({ i, mid }) => Math.hypot(mid.x - i.x, mid.z - i.z) > MIDDLE || Math.abs(i.y - surfaceY(i.x, i.z)) >= 0.005)
      .map(({ key, i, mid }) => `${key} at ${i.x.toFixed(2)},${i.z.toFixed(2)}: its ground ${Math.hypot(mid.x - i.x, mid.z - i.z).toFixed(2)} m off, ${((surfaceY(mid.x, mid.z) - i.y) * 100).toFixed(1)} cm under the paving there`);
    expect(off).toEqual([]);
  });
});
