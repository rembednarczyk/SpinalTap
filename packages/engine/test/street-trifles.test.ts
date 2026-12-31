// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityProps, swatchAt } from "../src/renderer/city-props";
import { DRESS_FLAG, MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { cafeGarden } from "../src/renderer/mapcity/prop-civic";
import { bakeRoomDetail } from "../src/renderer/mapcity/room-detail-models";
import { luma } from "./facade2077-mesh";

/** The small things of the model street that shone and are no lamps (ADR-0143 F3): the café's fence, the gas bottle by RAMEN, Ume's bag. */

describe("a café garden's fence", () => {
  const cloth = (shape: number) => {
    const s = cafeGarden(shape);
    const v = Array.from({ length: s.vertexCount }, (_, i) => ({ p: s.positions.slice(i * 3, i * 3 + 3), c: s.colors.slice(i * 4, i * 4 + 3) })).filter(({ p }) => Math.abs(p[2]! - 1.52) < 0.0101 && Math.abs(Math.abs(p[0]!) - 1.95) < 1e-6);
    return { v, y: v.map(({ p }) => p[1]!), z: v.map(({ p }) => p[2]!) };
  };

  it("has a cloth from under the paving up, before the deck's lit edge, so its foot is one straight line", () => {
    for (const shape of [0, 1, 2]) {
      const { v, y, z } = cloth(shape);
      expect(v.length).toBe(24);
      expect([Math.min(...y), Math.max(...y)]).toEqual([expect.closeTo(-0.025, 6), expect.closeTo(0.525, 6)]);
      // The deck ends at 1.5 m.
      expect(Math.min(...z)).toBeGreaterThan(1.505);
    }
  });

  it("is red, green, or a grey olive under the cream parasol, no brighter than a third", () => {
    const [red, green, olive] = [0, 1, 2].map((s) => cloth(s).v[0]!.c) as [number[], number[], number[]];
    for (const [c, hex] of [[red, "#b8242f"], [green, "#1d6f43"], [olive, "#4a4538"]] as const) hexColor(hex).slice(0, 3).forEach((x, k) => expect(c[k]).toBeCloseTo(x, 6));
    expect(luma(olive)).toBeLessThan(0.3);
    expect(luma(hexColor("#e9e1cf"))).toBeGreaterThan(0.8);
    // A shape the table has not is the first one's.
    expect(cloth(7).v[0]!.c).toEqual(red);
  });
});

describe("the things by the shops' doors", () => {
  const read = (district: string) => {
    const file = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/room-detail-${district}-props.glb`, import.meta.url));
    return parseCityProps(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  };
  const props = read("deptak");
  const drawn = (key: string, from = props) => {
    const s = new MeshSink();
    bakeRoomDetail(s, from, { prop: "room-detail", x: 0, y: 0, z: 0, yaw: 0, shape: ROOM_DETAIL_SHAPES.findIndex((q) => q.key === key), scale: 1 }, "high");
    return Array.from({ length: s.vertexCount }, (_, i) => s.colors.slice(i * 4, i * 4 + 4));
  };
  const swatches = (key: string, from = props): Set<string> => {
    const { uvs } = from.models.get(key)!;
    return new Set(Array.from({ length: uvs.length / 2 }, (_, i) => from.swatches[swatchAt(from, uvs[i * 2]!, uvs[i * 2 + 1]!)]!.name));
  };

  it("RAMEN's gas bottle wears a matt red lacquer and no neon's light, no other shape's brick does", () => {
    expect(swatches("rd-dp-ramen").has("neon-red")).toBe(false);
    expect(swatches("rd-dp-ramen").has("brick")).toBe(true);
    const red = hexColor("#a8302a", DRESS_FLAG.solid);
    const same = (c: readonly number[]): boolean => c.every((x, k) => Math.abs(x - red[k]!) < 1e-6);
    expect(drawn("rd-dp-ramen").filter(same).length).toBeGreaterThan(50);
    // The brick of the metro's works is brick.
    const works = read("trasa");
    const bricks = ROOM_DETAIL_SHAPES.filter((q) => works.models.has(q.key) && swatches(q.key, works).has("brick"));
    expect(bricks.length).toBeGreaterThan(0);
    for (const q of bricks) expect(drawn(q.key, works).filter(same)).toEqual([]);
  });

  it("Ume's bag is of plain cloth, not of a lit window's white", () => {
    expect(swatches("rd-dp-ume").has("win-white")).toBe(false);
    expect(swatches("rd-dp-ume").has("trim-light")).toBe(true);
  });
});
