import { describe, expect, it } from "vitest";
import { COVER } from "../../orto/src/classify.ts";
import { type Cover } from "../../orto/src/cover.ts";
import { THRESHOLDS } from "../../orto/src/thresholds.ts";
import { type GreenChunk, fillRemovedOnGreen } from "./fill-removed-on-green";

/** A 20 m square's cover: green everywhere, `at` overriding a sample. */
const cover = (at: (x: number, z: number) => number | undefined = () => undefined): Cover => {
  const n = 40;
  const cls = new Uint8Array(n * n);
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) cls[row * n + col] = at((col + 0.5) / 2, 20 - (row + 0.5) / 2) ?? COVER.green;
  return { header: { district: "test", x0: 0, z1: 20, step: 0.5, width: n, height: n, classes: [], source: "", tiles: [], thresholds: THRESHOLDS }, cls };
};
const box = (x0: number, z0: number, x1: number, z1: number) => [x0, z0, x1, z0, x1, z1, x0, z1];
const chunk = (ground: GreenChunk["ground"], buildings: GreenChunk["buildings"] = []): GreenChunk => ({ id: "c", bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, ground, buildings });
/** A lawn west of x = 8 and one east of `east`, bare between them. */
const lawns = (east: number) => [
  { surface: "grass", outline: box(0, 0, 8, 20) },
  { surface: "grass", outline: box(east, 0, 20, 20) },
];

describe("bare terrain on green between two lawns (fill-removed-on-green, G-1743)", () => {
  it("names each sample of a gap up to 3 m across a lawn, on the cover's green alone", () => {
    const found = fillRemovedOnGreen([chunk(lawns(9.5))], [cover()]);
    // Three samples across (x 8.25, 8.75, 9.25), forty along.
    expect(found).toHaveLength(120);
    expect(found[0]).toEqual({ at: "8.25,0.25", what: "c: bare on green between lawns 8.25,0.25" });
    const paved = fillRemovedOnGreen([chunk(lawns(9.5))], [cover((x, z) => (z > 10 ? COVER.paving : undefined))]);
    expect(paved).toHaveLength(60);
    // Along z too: a lawn south of z = 8 and north of z = 10.
    const north = fillRemovedOnGreen([chunk([{ surface: "grass", outline: box(0, 0, 20, 8) }, { surface: "grass", outline: box(0, 10, 20, 20) }])], [cover()]);
    expect(north).toHaveLength(160);
  });

  it("names no gap wider than 3 m, none a piece or a building covers, none by another surface or at the chunk's edge", () => {
    expect(fillRemovedOnGreen([chunk(lawns(11.5))], [cover()])).toEqual([]);
    expect(fillRemovedOnGreen([chunk([...lawns(9.5), { surface: "footway", outline: box(8, 0, 9.5, 20) }])], [cover()])).toEqual([]);
    expect(fillRemovedOnGreen([chunk(lawns(9.5), [{ x: 8, z: 0, outline: box(0, 0, 1.5, 20) }])], [cover()])).toEqual([]);
    expect(fillRemovedOnGreen([chunk([lawns(9.5)[0]!, { surface: "square", outline: box(9.5, 0, 20, 20) }])], [cover()])).toEqual([]);
    expect(fillRemovedOnGreen([chunk([{ surface: "grass", outline: box(2, 0, 20, 20) }])], [cover()])).toEqual([]);
  });
});
