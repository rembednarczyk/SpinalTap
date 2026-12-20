import { CINEMA_SEAT, STAGE } from "@seki/sim";
import { describe, expect, it } from "vitest";
import type { Scene } from "../src/babylon";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import type { CharacterActivities } from "../src/renderer/character-activities";
import { loungerPlaces } from "../src/renderer/ck-stage/ck-stage-plan";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * The audience of the cinema before Centrum Kultury sits down while the eye is still far (the chunk loads from about
 * 257 m, the loungers are made at 200 m): through the whole `BabylonRenderer`, once the loungers are made and out (while
 * the film is on, G-1830) whoever sits on one drops the stool it brought; one sitting just past a lounger's reach (0.5 m) keeps it (ADR-0111 stage 3a).
 */

const at = (x: number, z: number) => ({ position: { x, y: CINEMA_SEAT.at.y, z }, yaw: 0, pitch: 0, speed: 0 });

const stoolsOf = (renderer: BabylonRenderer): string[] =>
  (renderer as unknown as { stage: { scene: Scene } }).stage.scene.transformNodes.filter((n) => n.name.endsWith("-stool")).map((n) => n.name);

const frames = (renderer: BabylonRenderer, n: number): void => {
  for (let i = 0; i < n; i++) renderer.frame(1 / 60);
};

describe("a lounger made after the audience sat down (ADR-0111 stage 3a)", () => {
  it("takes the stool from under who sits within 0.5 m of it, not from who sits just past", () => {
    const [a, b] = loungerPlaces();
    const renderer = nullRenderer();
    renderer.spawn(1, { kind: "npc", preset: "civilian" }, at(a!.x + 0.49, a!.z));
    renderer.spawn(2, { kind: "npc", preset: "civilian" }, at(b!.x + 0.51, b!.z));
    renderer.attachCamera(1);
    for (const id of [1, 2]) renderer.setActivity(id, "sit");
    frames(renderer, 30);
    expect(renderer.ckStage.debug.built).toBe(false);
    expect(stoolsOf(renderer)).toHaveLength(2);
    // Made by day, the loungers are not out (G-1830): the stools stay until the film starts.
    renderer.ckStage.set(["buskers"]);
    renderer.ckStage.frame({ x: STAGE.x, z: STAGE.z }, 1 / 60, true);
    frames(renderer, 30);
    expect(renderer.ckStage.debug.built).toBe(true);
    expect(stoolsOf(renderer)).toHaveLength(2);
    renderer.ckStage.set(["cinema"]);
    renderer.ckStage.frame({ x: STAGE.x, z: STAGE.z }, 1 / 60, true);
    frames(renderer, 30);
    expect(stoolsOf(renderer)).toHaveLength(1);
    expect(stoolsOf(renderer)[0]).toMatch(/2-stool$/);
    // Still sitting, on the lounger now.
    expect((renderer as unknown as { activities: CharacterActivities }).activities.activityOf(1)).toBe("sit");
  });
});
