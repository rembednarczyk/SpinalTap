// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { PLAC_ZAMKOWY_DETAIL, PLAC_ZAMKOWY_STALLS, surfaceY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { distanceToPiece, turnLocal } from "../../sim/src/content/lublin/furniture";
import { type PropXform, parseCityProps, transformProp } from "../src/renderer/city-props";
import { roomDetailXform } from "../src/renderer/mapcity/room-detail-models";

/*
 * G-1503, G-1507: before each of Plac Zamkowy's stalls a blanket of goods 1.6 x 1 m (`tools/blender/rooms/plac_zamkowy.py`)
 * lies on the drawn paving, which stands 4 to 9 cm over the ground and slopes with the square up to some 20 cm/m under
 * it. Measured on the model as the renderer places it: the paving under its cloth's corners and middle, its foot before
 * its stall's counter, its geometry off the stall's solid.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-zamkowy-props.glb", import.meta.url))));

/** The blanket's middle before its stall, along the stall's +z (m): the model's `BLANKET_Z` in `plac_zamkowy.py`. */
const BLANKET_Z = 1.75;
/** How deep the paving may stand over the cloth's underside anywhere under it (m): less than the cloth (1.2 cm). */
const SINK = 0.01;
/**
 * How high the cloth's middle may hang over the paving (m): a paving's edge under it, drawn 8 cm over the ground, and no
 * more (stall 753.0,279.5 bridges one 7.6 cm deep; elsewhere at most 4.6 cm, mostly under 1.5 cm).
 */
const HANG = 0.08;
/** The steepest paving a blanket is laid on (rise per metre over its corners); past it a stall goes without one. */
const STEEPEST = 0.3;

const BLANKET = ROOM_DETAIL_SHAPES.findIndex((s) => s.key === "rd-pz-blanket");
const model = props.models.get("rd-pz-blanket")!;
const at = (xf: PropXform, p: { x: number; y: number; z: number }) => {
  const [a, b, c] = xf.axes;
  return { x: xf.origin.x + a.x * p.x + b.x * p.y + c.x * p.z, y: xf.origin.y + a.y * p.x + b.y * p.y + c.y * p.z, z: xf.origin.z + a.z * p.x + b.z * p.y + c.z * p.z };
};
/** The cloth's underside in the model's frame: the bottom of its widest box (the butts round it lie off it, past 0.85 m). */
const cloth = (() => {
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let v = 0; v < model.positions.length; v += 3) {
    const [x, y, z] = [model.positions[v]!, model.positions[v + 1]!, model.positions[v + 2]!];
    if (Math.abs(y) > 1e-4 || Math.abs(x) > 0.85) continue;
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minZ = Math.min(box.minZ, z);
    box.maxZ = Math.max(box.maxZ, z);
  }
  return box;
})();

const blankets = PLAC_ZAMKOWY_DETAIL.filter((i) => i.prop === "room-detail" && i.variant === BLANKET).map((i) => ({
  i,
  xf: roomDetailXform({ prop: i.prop, x: i.x, y: i.y, z: i.z, yaw: i.yaw, shape: i.variant, scale: 1 }, ROOM_DETAIL_SHAPES[BLANKET]!),
}));
const cm = (m: number) => (m * 100).toFixed(1);

describe("Plac Zamkowy's blankets of goods on the drawn paving (G-1503, G-1507)", () => {
  it("leaves the paving under no part of a blanket's cloth over it, nor the cloth's middle hanging", () => {
    expect(cloth.maxX - cloth.minX).toBeCloseTo(1.6, 2);
    const off = blankets.flatMap(({ i, xf }) => {
      const under = (u: number, w: number) => {
        const p = at(xf, { x: cloth.minX + (cloth.maxX - cloth.minX) * u, y: 0, z: cloth.minZ + (cloth.maxZ - cloth.minZ) * w });
        return surfaceY(p.x, p.z) - p.y;
      };
      const corners = [under(0, 0), under(1, 0), under(0, 1), under(1, 1)];
      let sunk = -Infinity;
      for (let u = 0; u <= 16; u++) for (let w = 0; w <= 10; w++) sunk = Math.max(sunk, under(u / 16, w / 10));
      const hang = -under(0.5, 0.5);
      return sunk > SINK || hang > HANG ? [`${i.x.toFixed(1)},${i.z.toFixed(1)}: paving ${cm(sunk)} cm over it at most, ${corners.map(cm).join(", ")} at its corners, its middle ${cm(hang)} cm over it`] : [];
    });
    expect(off).toEqual([]);
  });

  it("lays a blanket before every stall's counter, off its solid, but on paving too steep for one", () => {
    const wrong = PLAC_ZAMKOWY_STALLS.flatMap((s) => {
      const d = turnLocal(s.yaw, 0, BLANKET_Z);
      const foot = { x: s.x + d.x, z: s.z + d.z };
      const mine = blankets.filter(({ i }) => Math.hypot(i.x - foot.x, i.z - foot.z) < 0.01 && Math.abs(i.yaw - s.yaw) < 1e-6);
      const ys = [-1, 1].flatMap((u) => [-1, 1].map((w) => turnLocal(s.yaw, 0.8 * u, BLANKET_Z + 0.5 * w))).map((p) => surfaceY(s.x + p.x, s.z + p.z));
      const steep = Math.hypot((ys[2]! + ys[3]! - ys[0]! - ys[1]!) / 3.2, (ys[1]! + ys[3]! - ys[0]! - ys[2]!) / 2) > STEEPEST;
      if (mine.length !== (steep ? 0 : 1)) return [`stall ${s.x.toFixed(1)},${s.z.toFixed(1)}: ${mine.length} blankets ${BLANKET_Z} m before it${steep ? " on paving too steep" : ""}`];
      if (steep) return [];
      const { positions } = transformProp(model, mine[0]!.xf);
      const near = PLAC_ZAMKOWY_STALLS.filter((t) => Math.hypot(t.x - foot.x, t.z - foot.z) < 6);
      let closest = Infinity;
      for (let v = 0; v < positions.length; v += 3) for (const t of near) closest = Math.min(closest, distanceToPiece(t, positions[v]!, positions[v + 2]!));
      return closest <= 0.05 ? [`stall ${s.x.toFixed(1)},${s.z.toFixed(1)}: its blanket ${cm(closest)} cm off a stall's solid`] : [];
    });
    expect(blankets.length).toBeGreaterThanOrEqual(PLAC_ZAMKOWY_STALLS.length - 1);
    expect(wrong).toEqual([]);
  });
});
