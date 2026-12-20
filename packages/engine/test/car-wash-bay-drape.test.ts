// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { STEAM_VENTS, surfaceY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { CAR_WASH_DETAIL } from "../../sim/src/content/car-wash-detail";
import { parseCityProps } from "../src/renderer/city-props";
import { MeshSink } from "../src/renderer/mesh-sink";
import { bakeRoomDetail } from "../src/renderer/mapcity/room-detail-models";

/*
 * G-1517: the car wash bay's floor (`rd-cw-bay`, its drain's grate, tyre tracks, foam and puddles, 7.4 x 5.2 m) over a pad
 * that bends some 10 cm across it. Laid as one plane it hung 5-12 cm over the paving on most of the bay; draped, every
 * vertex lies on the surface drawn under it. Measured on the mesh the renderer bakes: its vertices and the middles of its
 * triangles' edges, which the paving under them may not leave far below.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-myjnia-props.glb", import.meta.url))));
const BAY = ROOM_DETAIL_SHAPES.findIndex((s) => s.key === "rd-cw-bay");
const bay = CAR_WASH_DETAIL.find((i) => i.prop === "room-detail" && i.variant === BAY)!;

/** How far a draped vertex may stand off its height over the foot in the file, over the paving under it (m): a float's rounding. */
const OFF = 0.001;
/** How far a triangle's edge may bridge a dip of the paving under its middle (m): the 3 cm of a laid model's foot. */
const SPAN = 0.03;

describe("the car wash bay's floor draped over its pad (G-1517)", () => {
  it("lays every vertex of the floor on the paving under it and no edge of it far over it", () => {
    const sink = new MeshSink();
    bakeRoomDetail(sink, props, { prop: bay.prop, x: bay.x, y: bay.y, z: bay.z, yaw: bay.yaw, shape: bay.variant, scale: 1 }, "high");
    const p = sink.positions;
    // The model's vertices in its file's order (`addPropToSink`): each over the paving by its own height over the foot.
    const file = props.models.get("rd-cw-bay")!.positions;
    const over = (k: number) => p[3 * k + 1]! - surfaceY(p[3 * k]!, p[3 * k + 2]!);
    const off: string[] = [];
    for (let k = 0; k < sink.vertexCount; k++)
      if (Math.abs(over(k) - file[3 * k + 1]!) > OFF) off.push(`vertex ${k}: ${(over(k) * 100).toFixed(1)} cm over the paving, ${(file[3 * k + 1]! * 100).toFixed(1)} cm in the file`);
    expect(sink.vertexCount).toBe(file.length / 3);
    let span = 0;
    for (let t = 0; t < sink.indices.length; t += 3)
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
        const [i, j] = [sink.indices[t + a]!, sink.indices[t + b]!];
        const mid = [0, 1, 2].map((c) => (p[3 * i + c]! + p[3 * j + c]!) / 2);
        // Over the paving at its middle by more than its ends' heights over it say: the edge bridges a dip of the pad.
        span = Math.max(span, mid[1]! - surfaceY(mid[0]!, mid[2]!) - (over(i) + over(j)) / 2);
      }
    expect(sink.vertexCount).toBeGreaterThan(1000);
    expect(off).toEqual([]);
    expect(span).toBeLessThan(SPAN);
  });

  it("lets the steam rise from the paving under the bay's drain", () => {
    const vent = STEAM_VENTS.find((v) => Math.hypot(v.x - bay.x, v.z - bay.z) < 1e-6)!;
    expect(vent.y).toBeCloseTo(surfaceY(bay.x, bay.z), 5);
  });
});
