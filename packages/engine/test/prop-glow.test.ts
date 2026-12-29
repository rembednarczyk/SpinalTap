import type { EntityId, Transform, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import type { AbstractMesh } from "../src/babylon";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { isKoiSign } from "../src/renderer/koi-sign";
import type { PropDescriptor } from "../src/renderer/prop-views";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";

/** What of the props is in the glow layer: the signs, the lamps, the bags and Neon Koi's carp. */

const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
const koi = GAME_PROPS.find((p) => p.view.kind === "neon" && isKoiSign(p.view))!;
const sign = koi.view as Extract<ViewDescriptor, { kind: "neon" }>;
const at = (p: { x: number; y: number; z: number }): Transform => ({ position: { ...p }, yaw: 0, pitch: 0, speed: 0 });

const world = (look: RendererOptions["look"] | null = FULL) => {
  const r = nullRenderer(look ? { look } : {});
  const { stage } = r as unknown as { stage: Stage };
  // The layer keeps the numbers of its meshes, of the ones that are gone too.
  const listed = (): readonly number[] => (stage.glow as unknown as { _thinEffectLayer: { _includedOnlyMeshes: number[] } })._thinEffectLayer._includedOnlyMeshes;
  const glows = (name: string): boolean => listed().includes((stage.scene.getMeshByName(name) as AbstractMesh).uniqueId);
  return { r, stage, listed, glows };
};

describe("the glow layer's list", () => {
  const PROPS: readonly [string, PropDescriptor][] = [
    ["Neon Koi's sign and its carp", sign],
    ["a plate", { ...sign, label: "KLINIKA" }],
    ["a lamp", { kind: "lamp", color: "#ffd9a0" }],
    ["a bag", { kind: "loot", style: "bag", best: null }],
  ];

  it.each(PROPS)("is as long after five new games as after the first: %s", (_, view) => {
    const { r, listed } = world();
    const bare = listed().length;
    // An empty list would have the layer draw every mesh: the pooled beams are always in it.
    expect(bare).toBeGreaterThan(0);
    const long = Array.from({ length: 5 }, () => {
      r.spawn(7 as EntityId, view, at(koi.center));
      const there = listed().length;
      r.clear();
      return [there - bare, listed().length - bare];
    });
    expect(long[0]![0]).toBeGreaterThan(0);
    expect(long).toEqual(Array.from({ length: 5 }, () => [long[0]![0], 0]));
  });
});
