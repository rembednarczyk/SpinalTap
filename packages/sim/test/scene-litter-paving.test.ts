import { describe, expect, it } from "vitest";
import { BRAMA_DETAIL } from "../src/content/brama-detail";
import { CAR_WASH_DETAIL } from "../src/content/car-wash-detail";
import { LUBARTOWSKA_DETAIL } from "../src/content/lubartowska-detail";
import { CLUTTER_SOLIDS } from "../src/content/lublin/furniture";
import { groundY, surfaceY } from "../src/content/lublin/terrain";

/*
 * G-1479: the odds and ends only drawn (no solid, `CLUTTER_SOLIDS`) lie on the drawn paving, which stands over the
 * terrain where the street's surface lifts it (`surfaceLiftAt`), as Plac Litewski's litter (#1821); what has a solid
 * stands on the ground as the furniture does.
 */
describe("the scenes' drawn litter on the paving (G-1479)", () => {
  it.each([
    ["car-wash", CAR_WASH_DETAIL],
    ["brama", BRAMA_DETAIL],
    ["lubartowska", LUBARTOWSKA_DETAIL],
  ] as const)("%s lays each drawn piece on the paving and stands each solid one on the ground", (_name, items) => {
    const clutter = items.filter((i) => i.prop === "clutter");
    const drawn = clutter.filter((i) => !CLUTTER_SOLIDS[i.variant]);
    expect(drawn.length).toBeGreaterThanOrEqual(4);
    // The paving stands over the ground here, so a piece on the ground would sit in it.
    expect(drawn.some((i) => surfaceY(i.x, i.z) - groundY(i.x, i.z) > 0.01)).toBe(true);
    for (const i of drawn) expect(i.y, `${i.variant} at ${i.x},${i.z}`).toBeCloseTo(surfaceY(i.x, i.z), 3);
    for (const i of clutter.filter((c) => CLUTTER_SOLIDS[c.variant])) expect(i.y).toBeCloseTo(groundY(i.x, i.z), 3);
  });
});
