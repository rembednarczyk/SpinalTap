// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";
import { type GlassKind, glbExtras, throughGlass, underRays } from "./vehicle-probes";

/**
 * ADR-0131 point 5, "a hole the stage does not mend" (the orchestrator's decision of 20.12): behind the clear panes of
 * the 930, the 240K and the Merc (Tessen's patrol car) the street saw the paint from inside and the street through the
 * body (the source's cabins have no headliner, no rear bulkhead, open dashboards): the probe `throughGlass` found 499
 * rays on the 930 on the sedan's body, 499 on the hatchback's, 74 on the 240K, 360 on the Merc. The bake closes them
 * dark (`tools/city_vehicle_glass_plates.py`, `extras.plates`, last in the index buffer): a face met from behind gets
 * its lining, a ray through a crack a plate out of the driver's sight; no hole left on any body that wears them. The Kozioł GT's, the civilian
 * hovercar's and the trolleybus's cabins are closed without plates (`vehicle-koziol-cabin.test.ts`,
 * `vehicle-palette-closeups.test.ts`). The 930's body first loses the triangles no one sees, from the street or from
 * a seat (`tools/city_vehicle_glass_hidden.py`, `extras.slim`): its plates out of her sight would take it over its 12
 * thousand triangles.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));

const PLATED = ["veh-porsche", "veh-datsun", "veh-tessen"];
const UNPLATED = ["veh-koziol", "veh-cyber", "veh-trolleybus"];
/** Every body that wears a look (the hovers' too). */
const BODIES = Object.keys(VEHICLE_VARIANTS) as VehicleModel[];
const CASES = PLATED.flatMap((look) => BODIES.filter((m) => VEHICLE_VARIANTS[m].some((v) => v.key === look)).map((model) => ({ look, model })));

type Range = { readonly first: number; readonly count: number };
const extrasOf = (look: string) => glbExtras(bytesOf(`vehicles/${look}-hi.glb`), `${look}-hi`);

describe("the plates behind the close-ups' clear panes (ADR-0131 point 5)", () => {
  it("plates the 930 on the sedan's and the hatchback's bodies, the 240K and the Merc; the other three looks not", () => {
    expect(CASES.map((c) => `${c.look}/${c.model}`)).toEqual(["veh-porsche/sedan", "veh-porsche/hatchback", "veh-datsun/datsun", "veh-tessen/tessen-hover"]);
    for (const look of UNPLATED) expect(extrasOf(look).plates, look).toBeUndefined();
  });

  it.each(PLATED)("puts the %s's plates last, after its panes, within its 12 thousand triangles", (look) => {
    const hi = parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)).models.get(`${look}-hi`)!;
    const plates = extrasOf(look).plates as Range;
    const glass = extrasOf(look).glass as Range;
    expect(plates.count).toBeGreaterThan(0);
    expect(plates.first).toBe(glass.first + glass.count);
    expect(plates.first + plates.count).toBe(hi.indices.length);
    expect(hi.indices.length / 3).toBeLessThanOrEqual(12000);
  });

  // The gate of ADR-0131 for its clear glass, at its strictest: every face but the panes and the plates is the body
  // (the source's cabins are not told from their shells), so a face met from behind is a hole.
  it.each(CASES)("shows a face, never a hole, behind every pane of the $look on the $model's body", ({ look, model }) => {
    const t = closeUpTemplate(kit, parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)), `${look}-hi`, model, 0)!;
    const [first, count] = t.glass!.range;
    // None without the plates: then the probe counts the holes they close.
    const plates = (extrasOf(look).plates ?? { first: 0, count: 0 }) as Range;
    const n = parseCityProps(bytesOf(`vehicles/${look}-hi.glb`)).models.get(`${look}-hi`)!.indices.length / 3;
    const kind = (i: number): GlassKind => {
      if (i * 3 >= first && i * 3 < first + count) return "glass";
      // The plates, and what the engine adds after the model's own (the inside of the Merc's other door).
      return (i * 3 >= plates.first && i * 3 < plates.first + plates.count) || i >= n ? "inside" : "body";
    };
    expect(throughGlass(t, kind)).toEqual([]);
  });

  // 20.12, the 930 slimmed (`tools/city_vehicle_glass_hidden.py`): the triangles no one sees go, but an overturned or
  // rolled car shows its underside (G-1158). Its floor taken from under it let the street through. Its source's own
  // underside meets 52 rays from below at a face turned away (the arches' and the sills' insides), none through.
  it.each(["sedan", "hatchback"] as const)("keeps the 930's underside on the %s's body: no ray from under it or low beside it through", (model) => {
    const bytes = bytesOf("vehicles/veh-porsche-hi.glb");
    const t = closeUpTemplate(kit, parseCityProps(bytes), "veh-porsche-hi", model, 0)!;
    const [first, count] = t.glass!.range;
    const found = underRays(t, (i) => (i * 3 >= first && i * 3 < first + count ? "glass" : "body"));
    expect(found.filter((f) => f.endsWith("through"))).toEqual([]);
    expect(found.length).toBeLessThanOrEqual(52);
  });
});
