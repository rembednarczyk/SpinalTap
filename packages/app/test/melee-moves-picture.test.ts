import type { AudioPort, EntityId, RenderPort } from "@seki/core";
import { type Entity, RenderSync, SIM_DT, gangerEntity } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Vector3 } from "../../engine/src/babylon";
import type { CameraRig } from "../../engine/src/camera/camera-rig";
import { fistsInView } from "../../engine/src/camera/view-fists";
import { kickInView } from "../../engine/src/camera/view-kick";
import type { BabylonRenderer } from "../../engine/src/renderer/babylon-renderer";
import type { CharacterRig } from "../../engine/src/renderer/character-rig";
import type { BodyFrame } from "../../engine/src/renderer/clips/body-sample";
import { BODY_CLIPS } from "../../engine/src/renderer/clips/body-clips.generated";
import { fightFrame, impactOf } from "../../engine/src/renderer/clips/fist-clips";
import { MOVE_IMPACT, dodgeFrame } from "../../engine/src/renderer/clips/move-clips";
import { nullRenderer } from "../../engine/test/fixtures/null-renderer";
import { input, streetSim, teleportPlayer } from "../../sim/test/helpers";
import { presentCombat } from "../src/presenters/combat";
import { presenterContext } from "../src/presenters/context";

/*
 * Each move plays its own clip on the way the game takes (ADR-0125 4b2a): the simulation's own blow, its event over the
 * bus, the game's presenter, the renderer's effect and the figure's pose, her view in first person with it. The clip is
 * told by the pose itself, the nearest of all the blows' at their impact, so a kick posed as the hook fails.
 */

interface Parts {
  readonly characters: { rigOf(id: EntityId): CharacterRig | null };
  readonly rig: CameraRig;
}
let renderer: BabylonRenderer;
const parts = (): Parts => renderer as unknown as Parts;
beforeAll(() => {
  renderer = nullRenderer();
});
afterAll(() => (renderer as unknown as { stage: { dispose(): void } }).stage.dispose());

type Held = Parameters<typeof input>[0];
const ticks = (seconds: number) => Math.round(seconds / SIM_DT);

/** Her on the street with bare fists, nobody armed about, played through the presenter into the renderer. */
const game = () => {
  const sim = streetSim({ seed: 5 });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const sync = new RenderSync(renderer as unknown as RenderPort);
  const hooks = { playerId: () => sim.player()?.id ?? null } as unknown as Parameters<typeof presenterContext>[4];
  const offs = presentCombat(presenterContext(sim.bus, renderer, { play: () => {} } as unknown as AudioPort, createUiStore(), hooks));
  const step = (n: number, held: Held = {}): void => {
    for (let i = 0; i < n; i++) {
      sim.step(input(held));
      sync.sync(sim.world, 1, undefined, sim.domain);
      renderer.frame(SIM_DT);
    }
  };
  step(1, { weaponSlot: 3 });
  step(50);
  const p = sim.player()!;
  teleportPlayer(sim, p.position, 0);
  p.health = { current: 10_000, max: 10_000 };
  step(1);
  const end = (): void => {
    for (const off of offs) off();
    for (const e of [...sim.world.with("view")]) renderer.despawn(e.id, "unloaded");
  };
  return { sim, p, step, end, rig: (id = p.id) => parts().characters.rigOf(id)! };
};

/** The left leg's and both arms' ways in the figure's frame, as posed. */
const waysOf = (r: CharacterRig): Vector3[] => {
  r.root.computeWorldMatrix(true);
  const back = r.root.getWorldMatrix().clone().invert();
  return [r.legL, r.kneeL, r.armL, r.elbowL, r.armR, r.elbowR].map((n) => Vector3.TransformNormal(Vector3.TransformNormal(new Vector3(0, -1, 0), n.computeWorldMatrix(true)), back).normalize());
};
/** The same of a clip's frame. */
const waysIn = (f: BodyFrame): Vector3[] => {
  const leg = (i: number) => new Vector3(f.legs[i * 3]!, f.legs[i * 3 + 1]!, f.legs[i * 3 + 2]!);
  const arm = (i: number) => new Vector3(f.arms[i]!, f.arms[i + 1]!, f.arms[i + 2]!).applyRotationQuaternion(f.chest);
  return [leg(1).subtract(leg(0)), leg(2).subtract(leg(1)), arm(0), arm(3), arm(9), arm(12)].map((v) => v.normalize());
};
/** Every blow of the fists at its impact. */
const BLOWS: Readonly<Record<string, () => BodyFrame>> = {
  punch: () => fightFrame(BODY_CLIPS.punch, impactOf(BODY_CLIPS.punch), false),
  punchCross: () => fightFrame(BODY_CLIPS.punchCross, impactOf(BODY_CLIPS.punchCross), false),
  uppercut: () => fightFrame(BODY_CLIPS.uppercut, MOVE_IMPACT.uppercut, false, 0),
  kickKnee: () => fightFrame(BODY_CLIPS.kickKnee, MOVE_IMPACT.kickKnee, false, 0),
  kickRound: () => fightFrame(BODY_CLIPS.kickRound, MOVE_IMPACT.kickRound, false, 0),
  kickFlying: () => fightFrame(BODY_CLIPS.kickFlying, MOVE_IMPACT.kickFlying, false, 0),
};
/** The blow whose impact the figure's pose is nearest to; `parts` of the ways count (a gunner's arms keep the gun). */
const clipOf = (r: CharacterRig, count = 6): string => {
  const ways = waysOf(r).slice(0, count);
  const off = (name: string) => waysIn(BLOWS[name]!()).slice(0, count).reduce((sum, v, i) => sum + Vector3.Distance(v, ways[i]!), 0);
  return Object.keys(BLOWS).reduce((a, b) => (off(b) < off(a) ? b : a));
};
/** Steps till the blow of `e` lands (its windup over). */
const toBlow = (g: ReturnType<typeof game>, e: Entity, held: Held): void => {
  for (let i = 0; i < 120 && e.melee!.phase !== "windup"; i++) g.step(1, held);
  for (let i = 0; i < 60 && e.melee!.phase === "windup"; i++) g.step(1, held);
  expect(e.melee!.phase).toBe("recovery");
};

describe("each move plays its own clip, from the simulation to the figure (ADR-0125 4b2a)", () => {
  it("her kick at a sprint, off the ground and her heavy blow, in the figure and in first person", () => {
    const g = game();
    const view = () => (parts().rig.meleeView as unknown as { swing: Parameters<typeof kickInView>[0] }).swing;
    const sprint = { sprint: true, moveZ: 1 };
    g.step(20, sprint);
    g.step(1, { ...sprint, fire: true });
    toBlow(g, g.p, sprint);
    expect(g.p.melee!.move).toBe("kick");
    expect(clipOf(g.rig())).toBe("kickKnee");
    const knee = kickInView(view())!;
    g.step(70);
    expect(view()).toBeNull();
    expect(kickInView(view())).toBeNull();

    g.step(1, { jump: true });
    g.step(5);
    g.step(1, { fire: true });
    toBlow(g, g.p, {});
    expect(clipOf(g.rig())).toBe("kickFlying");
    // The straight leg of the flying kick in her view, not the bent knee.
    const flying = kickInView(view())!;
    expect(Vector3.Dot(flying.thigh.along, flying.shin.along)).toBeGreaterThan(0.93);
    expect(Vector3.Dot(knee.thigh.along, knee.shin.along)).toBeLessThan(-0.3);
    g.step(70);

    for (let i = 0; i < 90 && g.p.melee!.move !== "heavy"; i++) g.step(1, { fire: true });
    toBlow(g, g.p, {});
    expect(clipOf(g.rig())).toBe("uppercut");
    // Up under the chin in her view, not the hook across.
    const at = Vector3.Zero();
    expect(fistsInView(at, 0, view()).right.fore.y).toBeGreaterThan(0.6);
    g.end();
  });

  it("a jab stays the jab, the combo's finisher the cross", () => {
    const g = game();
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      g.step(1, { fire: true });
      toBlow(g, g.p, {});
      seen.push(clipOf(g.rig()));
      for (let k = 0; k < 60 && g.p.melee!.phase !== "idle"; k++) g.step(1);
    }
    expect(seen.map((s) => s === "punch" || s === "punchCross")).toEqual([true, true, true]);
    expect(seen[2]).toBe("punchCross");
    g.end();
  });

  it.each([
    ["a thug", "hebi_thug", 6],
    ["a gunner out of rounds", "hebi_ganger", 2],
  ] as const)("%s kicks her guard with the roundhouse", (_, enemy, count) => {
    const g = game();
    g.step(20, { aim: true });
    const at = { x: g.p.position.x, y: g.p.position.y, z: g.p.position.z + 1 };
    const e = gangerEntity(4000, { key: "brawl", position: at, yaw: Math.PI }, null, 10_000, g.p.chunk ?? "", undefined, enemy);
    e.ai!.alerted = true;
    // Drawn before its first blow: a swing begun in the step it comes in has no figure to play on.
    e.combatant!.cooldown = 1;
    g.sim.world.add(e);
    g.step(3, { aim: true });
    e.combatant!.cooldown = 0;
    if (enemy === "hebi_ganger") e.combatant!.loaded = 0;
    toBlow(g, e, { aim: true });
    expect(e.melee!.move).toBe("kick");
    expect(clipOf(g.rig(e.id), count)).toBe("kickRound");
    g.step(ticks(0.8));
    g.end();
  });

  it("her dodge plays “Dodging” to its side, as long as the simulation steps her", () => {
    for (const side of [1, -1] as const) {
      const g = game();
      g.step(20, { aim: true });
      g.step(1, { aim: true, jump: true, moveX: side });
      expect(g.p.dodge).toBeDefined();
      const guard = waysOf(g.rig());
      g.step(ticks(0.17), { aim: true, moveX: side });
      const off = (s: 1 | -1) => waysIn(dodgeFrame(g.p.dodge!.t, s)).reduce((sum, v, i) => sum + Vector3.Distance(v, waysOf(g.rig())[i]!), 0);
      expect(off(side)).toBeLessThan(0.3);
      expect(off(side)).toBeLessThan(off(-side as 1 | -1));
      g.step(ticks(0.8), { aim: true });
      // She is drawn where the simulation has her.
      expect(Math.hypot(g.rig().root.position.x - g.p.position.x, g.rig().root.position.z - g.p.position.z)).toBeLessThan(0.01);
      // The step over, she stands in the guard she left (it sways as she breathes).
      for (const [i, v] of waysOf(g.rig()).entries()) expect(Vector3.Distance(v, guard[i]!)).toBeLessThan(0.3);
      g.end();
    }
  });
});
