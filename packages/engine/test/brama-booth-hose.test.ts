// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BRAMA_DETAIL } from "../../sim/src/content/brama-detail";
import { FOOD_STALL, distanceToPiece, furniturePrisms } from "../../sim/src/content/lublin/furniture";
import { streetPropsNear } from "../../sim/src/content/street-props";
import { parseCityProps } from "../src/renderer/city-props";
import { MeshSink } from "../src/renderer/mesh-sink";
import { bakeRoomDetail } from "../src/renderer/mapcity/room-detail-models";

/*
 * G-1517: the zapiekanki booth's side on the Brama's forecourt (`rd-bk-booth`: the gas bottle, its regulator and hose, the
 * crate, the bin) went 0.95 m out in front of the booth, off the carriageway past its kerb; its hose, drawn into the booth
 * where it stood, ended 0.65 m off it in the air. Measured on the model as the renderer bakes it: the hose's end in the
 * side of the booth's counter.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-brama-props.glb", import.meta.url))));
const SHAPE = ROOM_DETAIL_SHAPES.findIndex((s) => s.key === "rd-bk-booth");
const model = BRAMA_DETAIL.find((i) => i.prop === "room-detail" && i.variant === SHAPE)!;
const booth = streetPropsNear({ minX: model.x - 3, maxX: model.x + 3, minZ: model.z - 3, maxZ: model.z + 3 }).find((i) => i.prop === "food-stall")!;

/** How far off the counter's side the hose may end (m): its own radius, 1.2 cm. */
const REACH = 0.012;
/** The counter's side under its top, over the booth's foot (m): the hose goes in there, not over the top. */
const [LOW, HIGH] = [0.15, FOOD_STALL.counter.top];

describe("the zapiekanki booth's gas on the Brama's forecourt (G-1517)", () => {
  it("runs the bottle's hose into the side of the booth's counter", () => {
    const sink = new MeshSink();
    bakeRoomDetail(sink, props, { prop: model.prop, x: model.x, y: model.y, z: model.z, yaw: model.yaw, shape: model.variant, scale: 1 }, "high");
    const counter = [furniturePrisms(booth)[0]!];
    const p = sink.positions;
    let closest = Infinity;
    for (let k = 0; k < sink.vertexCount; k++) {
      const y = p[3 * k + 1]! - booth.y;
      if (y > LOW && y < HIGH) closest = Math.min(closest, distanceToPiece(booth, p[3 * k]!, p[3 * k + 2]!, counter));
    }
    expect(sink.vertexCount).toBeGreaterThan(500);
    expect(closest).toBeLessThanOrEqual(REACH);
  });
});
