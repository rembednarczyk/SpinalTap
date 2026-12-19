// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { type VehicleModel, VEHICLE_MODELS, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { VEHICLE_VARIANTS } from "../src/renderer/vehicle-variants";
import { type GlassKind, glbExtras, openRays, seatFaults, throughGlass, windowHits } from "./vehicle-probes";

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

/** Its panes (the bake's runs of triangles), and the cabin's parts: on the skin's strip of their cells under the source's 1024 texels. */
const panes = (glbExtras(buffer, KEY).panes ?? []) as [number, number][];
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

  // The floor where the source's was (0.21 m on its own body): the heroine's pose of the user's seat of 3.12 (her hips
  // 0.33 m, her feet 0.32 m up at the pedals) wants it 0.2-0.215 m under her (`car-seat-model.test.ts`); lowered to
  // 0.11 m her feet hung 0.2 m over it. The probe's 15 cm under her hips (0.18 m) is short of it on every body, as on
  // main (G-1106 stays open for it), the cushion lying on it.
  it("seats the driver on each body: the floor as on main, the cushion under her hips on her own body, the roof over her head", () => {
    const hatchback = seatFaults(template("hatchback"), seatIn("hatchback"));
    expect(hatchback).toEqual(["0,0", "0.1,0", "-0.1,0", "0,0.15", "0,-0.15"].map((at) => `floor at ${at}: 0.21`));
    for (const body of BODIES) {
      const faults = seatFaults(template(body), seatIn(body));
      expect(faults.filter((f) => f.startsWith("roof")), body).toEqual([]);
      expect(faults.filter((f) => f.startsWith("floor")).length, body).toBe(5);
    }
  });

  // The verifier's of 18.12: the cushion 0.22 m with its front's whole lift stood 0.253-0.273 m round her hips on the
  // sedan's and the taxi's bodies (the close-up stretched up 1.1 and 1.124 times, her hips staying at 0.33 m), over the
  // probe's 8 cm under them: a fault of room main has not. Lying on the floor (its top 0.213-0.222 m on its own body)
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
