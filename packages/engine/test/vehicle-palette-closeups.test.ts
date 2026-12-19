// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { type VehicleModel, driverSeat, hoverSpec, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { type GlassKind, glbExtras, seatFaults, throughGlass } from "./vehicle-probes";

/**
 * The close-ups of ADR-0131 stage 2 on the kit's palette: the trolleybus's (`tools/city_vehicle_trolleybus_inside.py`)
 * and the civilian hovercar's (`tools/city_vehicle_cyber_cabin.py`), each its near version and an inside built by the
 * tool. Before them neither had a close-up, and behind their panes the street would see the body's paint from inside
 * once the glass is clear (stage 3b): the trolleybus's near version 481 rays of the probe, a hollow box.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));

const LOOKS: readonly { readonly look: string; readonly model: VehicleModel; readonly near: string }[] = [
  { look: "veh-trolleybus", model: "trolleybus", near: "vehicle-props.glb" },
  { look: "veh-cyber", model: "cyber-hover", near: "vehicles/veh-cyber.glb" },
];

/**
 * The near version's triangles left out of the close-up: the hovercar's chassis in its cockpit over the built floor (its
 * rails and its tub's bottom, `CHASSIS` of the tool). Her hips stood 0.1 m over the rails (verifier of 19.12, G-1557).
 */
const CUT: Readonly<Record<string, number>> = { "veh-trolleybus": 0, "veh-cyber": 45 };

const closeUp = (look: string, model: VehicleModel) => {
  const bytes = bytesOf(`vehicles/${look}-hi.glb`);
  const extras = glbExtras(bytes, `${look}-hi`);
  const panes = (extras.panes ?? []) as [number, number][];
  const [first, count] = (extras.inside ?? [0, 0]) as [number, number];
  /** Its panes, its inside (the tool's), the rest the body's (the near version's, the trolleybus's gear after them). */
  const kind = (i: number): GlassKind => (panes.some(([a, n]) => i >= a && i < a + n) ? "glass" : i >= first && i < first + count ? "inside" : "body");
  return { template: closeUpTemplate(kit, parseCityProps(bytes), `${look}-hi`, model, 0)!, panes, first, count, kind };
};

describe("the trolleybus's and the civilian hovercar's close-ups (ADR-0131 stage 2)", () => {
  it.each(LOOKS)("makes the $look's close-up of its near version and an inside after it", ({ look, near }) => {
    const { first, count, panes } = closeUp(look, look === "veh-trolleybus" ? "trolleybus" : "cyber-hover");
    const nearModel = parseCityProps(bytesOf(near)).models.get(look)!;
    expect(nearModel.closeUp).toBe(`${look}-hi`);
    // The near version's triangles first (but the hovercar's chassis in its cockpit, `CUT`), the inside's after them;
    // its panes among the near version's.
    expect(first).toBe(nearModel.indices.length / 3 - CUT[look]!);
    expect(count).toBeGreaterThan(500);
    expect(panes.length).toBeGreaterThan(0);
    expect(Math.max(...panes.map(([a, n]) => a + n))).toBeLessThanOrEqual(first);
  });

  // ADR-0131 pt 5: a plain inside, some 1000 triangles at most (its glass 85% dark on the move).
  it("keeps the trolleybus's inside within 1000 triangles", () => {
    expect(closeUp("veh-trolleybus", "trolleybus").count).toBeLessThanOrEqual(1000);
  });

  // G-1557: the seat's room as a car's, her floor 0.19 m and her cushion 0.145 m under her hips (1.0 m); the chassis'
  // rails (0.9 m) and the tub's bottom (to 0.93 m under her hips) stood through her and her cushion (0.89 m).
  it("seats the driver in the civilian hovercar: the floor under her, the cushion under her hips, nothing through her up to her chest, the roof over her head", () => {
    expect(seatFaults(closeUp("veh-cyber", "cyber-hover").template, driverSeat({ ...vehicleSpec("cyber-hover"), hips: hoverSpec("cyber-hover")!.hips }))).toEqual([]);
  });

  // ADR-0131's gate for its clear glass (stage 3b): no hole in the inside behind a pane.
  it.each(LOOKS)("shows the inside through every pane of the $look's close-up from the street, never the paint from inside", ({ look, model }) => {
    const { template, kind } = closeUp(look, model);
    expect(throughGlass(template, kind)).toEqual([]);
  });
});
