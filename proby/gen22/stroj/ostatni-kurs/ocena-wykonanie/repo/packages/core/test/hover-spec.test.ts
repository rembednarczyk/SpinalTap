import { describe, expect, it } from "vitest";
import { KOZIOL_SPEC, TESSEN_HOVER, VEHICLE_MODELS, VEHICLE_SIZE, bodySpec, hoverRest, hoverSpec, propulsionOf, vehicleSpec } from "../src";

/** Tessen's patrol car as data (ADR-0116 §1-2): its body the drawing's, its repulsors the ADR's numbers. */
describe("the patrol car's spec (ADR-0116)", () => {
  const s = TESSEN_HOVER;
  const r = s.repulsors;

  it("rides on repulsors; every street body on wheels, its body its car's spec", () => {
    expect(propulsionOf("tessen-hover")).toBe("hover");
    expect(hoverSpec("tessen-hover")).toBe(TESSEN_HOVER);
    expect(bodySpec("tessen-hover")).toBe(TESSEN_HOVER);
    for (const m of VEHICLE_MODELS) {
      expect(propulsionOf(m)).toBe("wheels");
      expect(hoverSpec(m)).toBeNull();
      expect(bodySpec(m)).toEqual(vehicleSpec(m));
    }
    // Not a street body: no traffic's draw, no save's car before its look and its taking (stages 2-3).
    expect(VEHICLE_MODELS).not.toContain("tessen-hover");
  });

  it("is the Merc at 4.60 m: its box the body's size over its pods, its roof 1.88 m over the road at its hover", () => {
    const size = VEHICLE_SIZE["tessen-hover"];
    expect(s.half.x * 2).toBeCloseTo(size.width, 6);
    expect(s.half.z * 2).toBeCloseTo(size.length, 6);
    expect(r.hover + s.half.y * 2).toBeCloseTo(size.height, 6);
    // Pods 2.63 m apart along it (the AMG GT's wheelbase) and 1.54 m across, at the box's floor.
    expect(r.pods).toHaveLength(4);
    expect(r.pods[0]!.z - r.pods[2]!.z).toBeCloseTo(2.63, 6);
    expect(r.pods[1]!.x - r.pods[0]!.x).toBeCloseTo(1.54, 6);
    for (const p of r.pods) expect(p.y).toBeCloseTo(-s.comHeight, 6);
    expect(hoverRest(s)).toBeCloseTo(r.hover + s.comHeight, 6);
  });

  it("springs at 1.2 Hz and 0.6 of critical: some 22.7 kN/m and 3.6 kN·s/m a pod, softer than a car's wheel", () => {
    const k = (s.mass * (2 * Math.PI * r.frequency) ** 2) / 4;
    const c = (2 * r.damping * Math.sqrt(k * 4 * s.mass)) / 4;
    expect(k / 1000).toBeCloseTo(22.7, 1);
    expect(c / 1000).toBeCloseTo(3.6, 1);
    expect(k).toBeLessThan(KOZIOL_SPEC.suspension.spring[0]);
    expect(r.idle).toBeLessThan(r.hover);
    expect(r.floor).toBeLessThan(r.idle);
  });

  it("has the power for some 210 km/h against its drag, and its thrust under it", () => {
    // Top speed where the power meets the drag: ½ρ·Cd·A·v³ + linear·m·v² = P.
    const drag = (v: number) => 0.5 * 1.2 * s.drag.area * v ** 3 + s.drag.linear * s.mass * v * v;
    let v = 0;
    while (drag(v) < s.thrust.power) v += 0.1;
    expect(v * 3.6).toBeGreaterThan(190);
    expect(v * 3.6).toBeLessThan(220);
  });
});
