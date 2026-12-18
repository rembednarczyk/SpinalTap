// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { T1_DETAIL, fumikoWindowPieces } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { parseCityProps, transformProp } from "../src/renderer/city-props";
import { pieceXform } from "../src/renderer/mapcity/market-models";

/*
 * G-1492: the bowls, chopsticks, cups and bottles of T1's models (`tools/blender/rooms/alchemia_t1.py`) lie on the counter
 * in Fumiko's hatch, the simulation's solid (`fumiko-p0.ts`, its top 1.0 m over the hall's floor). The stools stand on the
 * drawn paving, lifted over the ground; what lies on the counter goes with the counter, not with the paving.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-t1-props.glb", import.meta.url))));
const counter = fumikoWindowPieces().find((p) => p.kind === "counter")!.box;

/** The lowest point of each T1 model over the counter's footprint (a centimetre in from its edges), by its key. */
const lowestOverCounter = (): Map<string, number> => {
  const low = new Map<string, number>();
  for (const i of T1_DETAIL) {
    if (i.prop !== "room-detail") continue;
    const key = ROOM_DETAIL_SHAPES[i.variant]!.key;
    const p = { prop: i.prop, x: i.x, y: i.y, z: i.z, yaw: i.yaw, shape: i.variant, scale: 1 };
    const { positions } = transformProp(props.models.get(key)!, pieceXform(p));
    for (let v = 0; v < positions.length; v += 3) {
      const [x, y, z] = [positions[v]!, positions[v + 1]!, positions[v + 2]!];
      if (x < counter.x0 + 0.01 || x > counter.x1 - 0.01 || z < counter.z0 + 0.01 || z > counter.z1 - 0.01) continue;
      low.set(key, Math.min(low.get(key) ?? Infinity, y));
    }
  }
  return low;
};

describe("T1's things on Fumiko's counter (G-1492)", () => {
  it("lays every model's things over the counter on its top, within a centimetre", () => {
    const low = lowestOverCounter();
    expect(low.size).toBeGreaterThan(0);
    for (const [key, y] of low) expect(Math.abs(y - counter.y1), `${key}: ${((y - counter.y1) * 100).toFixed(1)} cm over the counter's top`).toBeLessThan(0.01);
  });
});
