// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { type VehicleModel, VEHICLE_MODELS, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";
import { type GlassKind, openRays, seatFaults, throughGlass, windowHits } from "./vehicle-probes";

/**
 * The Kozioł GT's cabin (ADR-0131 stage 1, G-1104, G-1106): its close-up `veh-koziol-hi` (its own file since 18.12) with the
 * cabin built after the real car's plan (`tools/city_vehicle_koziol_cabin.py`), on every body that wears it, the close-up
 * stretched to each (1 to 1.41 times up). Before it 34 to 39 of 48 rays from her eye left the cabin, the van and the
 * delivery had no seat under her, the engine's copy of the door's glass stood in her window, and the street showed
 * through the cabin behind every pane.
 */

const bytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/vehicles/veh-koziol-hi.glb", import.meta.url));
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
const kitBytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/city-kit.glb", import.meta.url));
const kit = parseCityKit(kitBytes.buffer.slice(kitBytes.byteOffset, kitBytes.byteOffset + kitBytes.byteLength) as ArrayBuffer);
const props = parseCityProps(buffer);
const KEY = "veh-koziol-hi";
const hi = props.models.get(KEY)!;
const BODIES = VEHICLE_MODELS.filter((m) => VEHICLE_VARIANTS[m].some((v) => v.key === "veh-koziol"));
const template = (body: VehicleModel) => closeUpTemplate(kit, props, KEY, body, 0)!;
const seatIn = (body: VehicleModel) => driverSeat(vehicleSpec(body));

/** Its panes (the bake's, together since ADR-0131 stage 3a: [first triangle, count]), and the cabin's parts: on the skin's strip of their cells under the source's 1024 texels. */
const panes: [number, number][] = hi.glass ? [[hi.glass[0] / 3, hi.glass[1] / 3]] : [];
const uvs = template("hatchback");
const kind = (i: number): GlassKind => {
  if (panes.some(([a, n]) => i >= a && i < a + n)) return "glass";
  return [0, 1, 2].some((c) => uvs.uvs[uvs.indices[i * 3 + c]! * 2 + 1]! > 1024 / 1152 - 1e-4) ? "inside" : "body";
};

describe("the Kozioł GT's cabin (ADR-0131 stage 1)", () => {
  it("is worn by the hatchback, the sedan, the taxi, the van and the delivery, within 12 thousand triangles", () => {
    expect(BODIES).toEqual(["sedan", "hatchback", "taxi", "van", "delivery"]);
    expect(hi.indices.length / 3).toBeLessThanOrEqual(12000);
    // The windscreen, the side windows, the driver's door's and the rear window: some 380 triangles, all over the belt.
    expect(panes.reduce((s, [, n]) => s + n, 0)).toBeGreaterThan(300);
  });

  // G-1104: the engine's copy of the door (`solidDoor`) put its window's glass 6 cm in, a black slab from the seat.
  it("lines its own door, so that her window is clear from the seat (the engine adds no inside)", () => {
    expect(hi.doorLined).toBe(true);
    expect(template("hatchback").door!.count).toBe(hi.door![1]);
    // On the delivery's body (the close-up 1.41 times up) her eye is at the window's foot: its card's top in the way.
    for (const body of BODIES.filter((b) => b !== "delivery")) expect(windowHits(template(body), seatIn(body)), body).toEqual([]);
  });

  // G-1557 (the user's decision of 18.12): the floor 0.13 m and the cushion 0.19 m on its own body, under her feet and
  // her hips as the driving pose's heel 17.5 cm under her hips wants them. Before it the floor where the source's was
  // (0.21 m), short of the probe's 15 cm under her hips (0.18 m) on every body (G-1106).
  it("seats the driver on each body but the delivery's: the floor under her, the cushion under her hips, the roof over her head (G-1557)", () => {
    for (const body of BODIES.filter((b) => b !== "delivery")) expect(seatFaults(template(body), seatIn(body)), body).toEqual([]);
    // The delivery's body stretches the close-up 1.42 times up, her hips staying at 0.33 m: its floor 0.185 m, its cushion
    // 0.27 m (on main 0.30 m both, no cushion over the floor).
    const at = ["0,0", "0.1,0", "-0.1,0", "0,0.15", "0,-0.15"];
    expect(seatFaults(template("delivery"), seatIn("delivery"))).toEqual(at.flatMap((p) => [`floor at ${p}: 0.18`, `room at ${p}: ${p === "0,0.15" ? 0.28 : 0.27}`]));
  });

  // The verifier's of 18.12: the cushion 0.22 m with its front's whole lift stood 0.253-0.273 m round her hips on the
  // sedan's and the taxi's bodies (the close-up stretched up 1.1 and 1.124 times, her hips staying at 0.33 m), over the
  // probe's 8 cm under them: a fault of room main has not. Lying on the floor (its top 0.19-0.199 m on its own body)
  // nothing stands there; the van and the delivery stretch the floor itself over it, as on main.
  it("leaves room over the cushion round her hips on the sedan, the hatchback and the taxi", () => {
    for (const body of ["sedan", "hatchback", "taxi"] as const) {
      expect(seatFaults(template(body), seatIn(body)).filter((f) => !f.startsWith("floor")), body).toEqual([]);
    }
  });

  it("closes its cabin round her eye on each body: down all round and up, a face turned to her", () => {
    for (const body of BODIES.filter((b) => b !== "hatchback")) expect(openRays(template(body), seatIn(body)), body).toEqual([]);
    // On its own body her eye (0.95 m) looks 25 degrees down out through her door's window (its foot 0.72 m): the
    // street through the glass, as from a low sports car, not a hole.
    expect(openRays(template("hatchback"), seatIn("hatchback"))).toEqual(["300/-25"]);
  });

  // ADR-0131's gate for its clear glass (stage 3b): no hole in the cabin behind a pane.
  it.each(BODIES)("shows the cabin through every pane from the street on the %s's body, never the paint from inside", (body) => {
    expect(throughGlass(template(body), kind)).toEqual([]);
  });
});
