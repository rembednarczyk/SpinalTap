import { describe, expect, it } from "vitest";
import { RendererStats, type RendererStatsDeps } from "../src/renderer/renderer-stats";

/** The parts `citySettled` reads: the map's cells, the wet probe, the metro and the moon shadow. */
const stats = (shadowSettled: boolean, mapSettled = true, wet: { pending: boolean; rendered: boolean } | null = null, riding = false): RendererStats =>
  new RendererStats({ map: { current: { waiting: mapSettled ? 0 : 3 } }, wet, metro: { active: riding }, shadow: { settled: shadowSettled } } as unknown as RendererStatsDeps);

describe("renderer stats", () => {
  it("the city is settled for a sample only once the moon shadow keeps its statics, drawn (#553)", () => {
    expect(stats(true).citySettled).toBe(true);
    expect(stats(false).citySettled).toBe(false);
    expect(stats(true, false).citySettled).toBe(false);
  });

  it("nor in a frame that rendered the wet probe: what came in had it render, and the next piece of the scenery may come (ADR-0142 C4)", () => {
    const of = (pending: boolean, rendered: boolean, riding = false) => stats(true, true, { pending, rendered }, riding).citySettled;
    expect([of(false, false), of(true, false), of(false, true)]).toEqual([true, false, false]);
    // On the metro the probe never renders, so its last state holds nothing up.
    expect([of(true, false, true), of(false, true, true)]).toEqual([true, true]);
  });
});
