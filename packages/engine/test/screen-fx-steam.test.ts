import { beforeEach, describe, expect, it, vi } from "vitest";
import { TODAY_LOOK } from "../src/npr/city-look";
import { FLUE_TOP } from "../src/renderer/mapcity/facade2077/story";
import { ScreenFx, type ScreenFxDeps } from "../src/renderer/screen-fx";
import type { SteamVent } from "../src/renderer/steam-vents";

/**
 * The vents a renderer steams (ADR-0143, P3a-2): what `ScreenFx` hands on of the city's look, without a graphics card, so
 * that the ramen's flue steams with the fronts of 2077 on and never in the player's game. All it builds before and beside
 * the vents is a stand-in here.
 */

const handed = vi.hoisted((): { vents: readonly SteamVent[] | null } => ({ vents: null }));
const stand = vi.hoisted(() => () => class {});
vi.mock("../src/renderer/steam-vents", () => ({
  SteamVents: class {
    constructor(_scene: unknown, vents: readonly SteamVent[]) {
      handed.vents = vents;
    }
  },
}));
vi.mock("../src/npr/grading", () => ({ Grading: stand() }));
vi.mock("../src/npr/msaa", () => ({ applyMsaa: () => {} }));
vi.mock("../src/effects/gameplay-post", () => ({ GameplayPost: stand() }));
vi.mock("../src/effects/effects", () => ({ Effects: stand() }));
vi.mock("../src/effects/explosion-fx", () => ({ ExplosionFx: stand() }));
vi.mock("../src/effects/muzzle-fx", () => ({ MuzzleFx: stand() }));
vi.mock("../src/effects/trail-meshes", () => ({ TrailMeshes: stand() }));
vi.mock("../src/effects/rain", () => ({ createRain: () => null }));
vi.mock("../src/renderer/atmosphere", () => ({ createSplashes: () => null }));
vi.mock("../src/renderer/lasers", () => ({ Lasers: stand() }));
vi.mock("../src/renderer/muzzle-source", () => ({ MuzzleSource: stand() }));

const vents = (facades: boolean, reference = false): readonly SteamVent[] | null => {
  handed.vents = null;
  vi.spyOn(ScreenFx.prototype as unknown as { applyLook: () => void }, "applyLook").mockImplementation(() => {});
  new ScreenFx({
    stage: { scene: {}, glow: null, engine: { getCaps: () => ({ maxMSAASamples: 1 }) }, options: { reference } },
    camera: { camera: { _postProcesses: [] } },
    materials: { cityLook: { ...TODAY_LOOK, facades } },
  } as unknown as ScreenFxDeps);
  return handed.vents;
};

describe("the vents of the screen's effects (ADR-0143, P3a-2)", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("steam over the ramen's flue with the fronts of 2077 on, and not in the player's game", () => {
    const [off, on] = [vents(false)!, vents(true)!];
    expect(off.length).toBeGreaterThan(3);
    expect(off.some((v) => v.at === FLUE_TOP)).toBe(false);
    expect(on.filter((v) => v.at === FLUE_TOP)).toHaveLength(1);
    expect(on.length).toBe(off.length + 1);
  });

  it("are none in the reference picture", () => {
    expect(vents(true, true)).toBeNull();
  });
});
