// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { ROOM_DETAIL_SHAPES } from "@seki/core";
import { PLAC_ZAMKOWY_DETAIL, PLAC_ZAMKOWY_STALLS, surfaceY } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { distanceToPiece, turnLocal } from "../../sim/src/content/lublin/furniture";
import { type PropXform, parseCityProps, transformProp } from "../src/renderer/city-props";
import { MeshSink } from "../src/renderer/mesh-sink";
import { bakeRoomDetail, roomDetailXform } from "../src/renderer/mapcity/room-detail-models";

/*
 * G-1503, G-1507: before each of Plac Zamkowy's stalls a blanket of goods 1.6 x 1 m (`tools/blender/rooms/plac_zamkowy.py`)
 * lies on the drawn paving, which stands 4 to 9 cm over the ground and slopes with the square up to some 20 cm/m under
 * it. Measured on the model as the renderer places it: the paving under its cloth a centimetre apart, its foot before
 * its stall's counter, its geometry off the stall's solid. The butts and the cup round it (`rd-pz-butts`, G-1517) lie on
 * the paving each where it fell, draped: in the blanket's model they hung 7.5-8.5 cm over it where its cloth bridges a
 * paving's edge.
 */

const glb = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const props = parseCityProps(glb((readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/room-detail-zamkowy-props.glb", import.meta.url))));

/** The blanket's middle before its stall, along the stall's +z (m): the model's `BLANKET_Z` in `plac_zamkowy.py`. */
const BLANKET_Z = 1.75;
/**
 * How deep the paving may stand over the cloth's underside anywhere under it (m): the cloth laid on its corners gives by
 * 6 mm between them (`CLOTH_GIVE` of `plac-zamkowy-detail`), half of it (1.2 cm), and its plane's reading misses a
 * millimetre (stall 759.8,204.4: 7 mm).
 */
const SINK = 0.008;
/**
 * How high the cloth's underside may hang over the paving anywhere under it (m): where it bridges a paving's edge drawn
 * 8-9 cm over the ground, 8.6 cm at most (stalls 756.6,291.0 and 762.8,239.3; 752.4,281.1 8.2 cm; elsewhere at most
 * 2.7 cm, mostly under 1.5 cm), and 2 mm over it.
 */
const HANG = 0.0876;
/** The grid the cloth's underside is read on, its 1.6 x 1 m a centimetre apart. */
const GRID = { u: 160, w: 100 } as const;
/** The steepest paving a blanket is laid on (rise per metre over its corners); past it a stall goes without one. */
const STEEPEST = 0.3;
/** How far a butt's vertex may stand off its height over the foot in the file, over the paving under it, and a cloth's corner in the paving (m): a float's rounding. */
const OFF = 0.001;

const BLANKET = ROOM_DETAIL_SHAPES.findIndex((s) => s.key === "rd-pz-blanket");
const model = props.models.get("rd-pz-blanket")!;
const at = (xf: PropXform, p: { x: number; y: number; z: number }) => {
  const [a, b, c] = xf.axes;
  return { x: xf.origin.x + a.x * p.x + b.x * p.y + c.x * p.z, y: xf.origin.y + a.y * p.x + b.y * p.y + c.y * p.z, z: xf.origin.z + a.z * p.x + b.z * p.y + c.z * p.z };
};
/** The cloth's underside in the model's frame: the bottom of its widest box. */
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

/** The vertices of the cloth's underside in the model's frame. */
const underside = Array.from({ length: model.positions.length / 3 }, (_, v) => ({ x: model.positions[3 * v]!, y: model.positions[3 * v + 1]!, z: model.positions[3 * v + 2]! })).filter(
  (p) => Math.abs(p.y) <= 1e-4 && Math.abs(p.x) <= 0.85,
);

const blankets = PLAC_ZAMKOWY_DETAIL.filter((i) => i.prop === "room-detail" && i.variant === BLANKET).map((i) => ({
  i,
  xf: roomDetailXform({ prop: i.prop, x: i.x, y: i.y, z: i.z, yaw: i.yaw, shape: i.variant, scale: 1 }, ROOM_DETAIL_SHAPES[BLANKET]!),
}));
const cm = (m: number) => (m * 100).toFixed(1);
const BUTTS = ROOM_DETAIL_SHAPES.findIndex((s) => s.key === "rd-pz-butts");
const butts = PLAC_ZAMKOWY_DETAIL.filter((i) => i.prop === "room-detail" && i.variant === BUTTS);

describe("Plac Zamkowy's blankets of goods on the drawn paving (G-1503, G-1507)", () => {
  it("leaves the paving under no part of a blanket's cloth over it, nor the cloth's middle or corners hanging", () => {
    expect(cloth.maxX - cloth.minX).toBeCloseTo(1.6, 2);
    expect(underside.length).toBeGreaterThanOrEqual(4);
    expect(underside.every((p) => [cloth.minX, cloth.maxX].includes(p.x) && [cloth.minZ, cloth.maxZ].includes(p.z))).toBe(true);
    const off = blankets.flatMap(({ i, xf }) => {
      const under = (u: number, w: number) => {
        const p = at(xf, { x: cloth.minX + (cloth.maxX - cloth.minX) * u, y: 0, z: cloth.minZ + (cloth.maxZ - cloth.minZ) * w });
        return surfaceY(p.x, p.z) - p.y;
      };
      const corners = [under(0, 0), under(1, 0), under(0, 1), under(1, 1)];
      // Both read on one grid, a centimetre apart: the cloth is flat, the paving's edge it bridges is a step between its
      // vertices, and a vertex of the cloth's underside in the file is a corner of it.
      let [sunk, hang] = [-Infinity, -Infinity];
      for (let u = 0; u <= GRID.u; u++)
        for (let w = 0; w <= GRID.w; w++) {
          const d = under(u / GRID.u, w / GRID.w);
          [sunk, hang] = [Math.max(sunk, d), Math.max(hang, -d)];
        }
      // Its corners on the paving, as its vertices: the paving in it between them only.
      return sunk > SINK || hang > HANG || Math.max(...corners) > OFF ? [`${i.x.toFixed(1)},${i.z.toFixed(1)}: paving ${cm(sunk)} cm over it at most, ${corners.map(cm).join(", ")} at its corners, the cloth ${cm(hang)} cm over it at most`] : [];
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

  it("lays the butts and the cup round every blanket on the paving, each by its own height over it, off the stalls (G-1517)", () => {
    const file = props.models.get("rd-pz-butts")!.positions;
    const wrong = blankets.flatMap(({ i: b }) => {
      const mine = butts.filter((i) => Math.hypot(i.x - b.x, i.z - b.z) < 0.01 && Math.abs(i.yaw - b.yaw) < 1e-6);
      if (mine.length !== 1) return [`blanket ${b.x.toFixed(1)},${b.z.toFixed(1)}: ${mine.length} models of butts round it`];
      const i = mine[0]!;
      const sink = new MeshSink();
      bakeRoomDetail(sink, props, { prop: i.prop, x: i.x, y: i.y, z: i.z, yaw: i.yaw, shape: i.variant, scale: 1 }, "high");
      const p = sink.positions;
      if (sink.vertexCount !== file.length / 3) return [`blanket ${b.x.toFixed(1)},${b.z.toFixed(1)}: ${sink.vertexCount} vertices of butts baked`];
      let [off, closest] = [0, Infinity];
      const near = PLAC_ZAMKOWY_STALLS.filter((t) => Math.hypot(t.x - i.x, t.z - i.z) < 6);
      for (let k = 0; k < sink.vertexCount; k++) {
        const over = p[3 * k + 1]! - surfaceY(p[3 * k]!, p[3 * k + 2]!);
        off = Math.max(off, Math.abs(over - file[3 * k + 1]!));
        for (const t of near) closest = Math.min(closest, distanceToPiece(t, p[3 * k]!, p[3 * k + 2]!));
      }
      return off > OFF || closest <= 0.05 ? [`blanket ${b.x.toFixed(1)},${b.z.toFixed(1)}: a butt ${cm(off)} cm off its height over the paving, ${cm(closest)} cm off a stall's solid`] : [];
    });
    expect(butts.length).toBe(blankets.length);
    expect(wrong).toEqual([]);
  });
});
