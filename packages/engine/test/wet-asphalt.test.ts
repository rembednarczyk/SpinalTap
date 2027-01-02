import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type BaseTexture, Scene } from "../src/babylon";
import { QUALITY_TIERS, WET_PRESETS, qualityTier } from "../src/npr/quality";
import { ToonMaterials } from "../src/npr/toon-material";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { PROBE_MIN_INTERVAL, ProbeSchedule, WetProbe } from "../src/renderer/wet-probe";
import { nullRenderer } from "./fixtures/null-renderer";

describe("wet asphalt tiers (ADR-0036)", () => {
  it("keep only strips on low, a probe on medium, the same 128 probe on high (user, 14.11) and no SSR anywhere", () => {
    expect(QUALITY_TIERS.low.wetProbe).toBeNull();
    expect(QUALITY_TIERS.medium.wetProbe).toBe(128);
    expect(QUALITY_TIERS.high.wetProbe).toBe(128);
    expect(qualityTier(undefined)).toBe(QUALITY_TIERS.high);
    // Medium keeps the line art (it is the look) and drops the costly extras.
    expect(QUALITY_TIERS.medium.lineArt).toBe(true);
    expect(QUALITY_TIERS.medium.shadowMap).toBeLessThan(QUALITY_TIERS.high.shadowMap);
    expect(QUALITY_TIERS.medium.splashes).toBe(false);
  });

  it("compile the probe only into the wet presets, and only when there is a probe", () => {
    const scene = new Scene(new NullEngine());
    const plain = new ToonMaterials(scene);
    plain.get("asphalt");
    expect(plain.reflectiveCount).toBe(0);
    const materials = new ToonMaterials(scene);
    materials.setEnvironment({ uniqueId: 1 } as unknown as BaseTexture, WET_PRESETS);
    const asphalt = materials.get("asphalt");
    const concrete = materials.get("concrete");
    materials.get("dressing");
    expect(asphalt.options.defines).toContain("ENV_REFLECT");
    expect(asphalt.options.samplers).toContain("envSampler");
    expect(concrete.options.defines).not.toContain("ENV_REFLECT");
    expect(materials.reflectiveCount).toBe(2);
    expect(TOON_FRAGMENT).toContain("uniform samplerCube envSampler");
  });
});

describe("probe schedule", () => {
  it("renders on start, on a new district and when something changed, at most once a second", () => {
    const s = new ProbeSchedule();
    expect(s.update(0.016)).toBe(true);
    expect(s.update(0.016)).toBe(false);
    s.setDistrict("targ");
    expect(s.update(0.1)).toBe(false);
    expect(s.update(PROBE_MIN_INTERVAL)).toBe(true);
    s.setDistrict("targ");
    expect(s.update(5)).toBe(false);
    s.invalidate();
    s.invalidate();
    expect(s.update(0.016)).toBe(true);
    expect(s.update(5)).toBe(false);
    s.setDistrict(null);
    expect(s.update(5)).toBe(false);
  });
});

describe("wet probe settling (G-114)", () => {
  it("stays pending while the schedule holds back a render, so a perf sample waits it out", () => {
    const probe = new WetProbe(new Scene(new NullEngine()), 16, () => []);
    const eye = { x: 0, z: 0 };
    expect(probe.pending).toBe(true);
    probe.update(0.016, eye);
    expect(probe.pending).toBe(false);
    // The city changed 0.3 s after the last render: the next one waits out the interval.
    probe.update(0.3, eye);
    probe.schedule.invalidate();
    for (let i = 0; i < 6; i++) {
      expect(probe.pending).toBe(true);
      probe.update(0.1, eye);
    }
    const renders = probe.renderCount;
    probe.update(0.2, eye);
    expect(probe.renderCount).toBe(renders + 1);
    expect(probe.pending).toBe(false);
    probe.update(5, eye);
    expect(probe.renderCount).toBe(renders + 1);
  });

  it("says that the last update rendered it, through each piece of a city that comes in one a frame (ADR-0142 C4)", () => {
    const probe = new WetProbe(new Scene(new NullEngine()), 16, () => []), frame = (changed: boolean) => {
      if (changed) probe.schedule.invalidate();
      probe.update(PROBE_MIN_INTERVAL, { x: 0, z: 0 });
      return probe.rendered;
    };
    expect(probe.rendered).toBe(false);
    expect([frame(true), frame(true), frame(false), frame(true), frame(false)]).toEqual([true, true, false, true, false]);
  });

  it("counts the frame that rendered it as not settled in the game's renderer, and the next, with nothing new, as settled (ADR-0142 C4)", () => {
    const r = nullRenderer({}, { quality: "medium" }), { wet, shadow } = r as unknown as { wet: { invalidate(): void; rendered: boolean }; shadow: object };
    // The moon shadow is settled by the scene's own render, which a test without a browser does not make.
    Object.defineProperty(shadow, "settled", { get: () => true });
    const frame = (): boolean => {
      r.frame(PROBE_MIN_INTERVAL);
      return wet.rendered;
    };
    for (let i = 0; i < 5; i++) frame();
    expect([wet.rendered, r.stats.citySettled]).toEqual([false, true]);
    wet.invalidate();
    const renders = r.stats.wetProbeRenders!;
    expect([frame(), r.stats.citySettled, r.stats.wetProbeRenders]).toEqual([true, false, renders + 1]);
    expect([frame(), r.stats.citySettled, r.stats.wetProbeRenders]).toEqual([false, true, renders + 1]);
  });
});
