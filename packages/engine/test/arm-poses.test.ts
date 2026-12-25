import { type AppearanceDescriptor, GARMENT_CATALOG } from "@seki/core";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { setWeaponDrawn, startStagger } from "../src/renderer/characters";
import { type Doing, CAST, armScene, worldOf } from "./arm-scene";

/*
 * G-2097: hurt, crouched, going aside, turning, seated, smoking, at a tablet, drinking and carrying the free arms
 * went through the skirt, the belly and the thighs up to 6 cm deep. Measured on the meshes as skinned.
 */

/** A hand may lie on the cloth (m), a forearm press its loose sleeve. */
const [HAND, FORE] = [0.005, 0.0055];
type Limits = Readonly<Record<string, readonly [hand: number, fore: number]>>;
/** What a pose takes: what it does, how long before looking, how long looking and how often. */
interface Pose {
  readonly doing: Doing;
  readonly warm: number;
  readonly frames: number;
  readonly every: number;
  readonly cast: readonly string[];
  /** What a figure does not get clear of without an ugly pose. */
  readonly but?: Limits;
}
const FILES = ["mei", "hana", "ume", "kaito", "kurosawa"] as const;
const POSES: Readonly<Record<string, Pose>> = {
  // On one knee by turns, a hand on it: it rests there on purpose.
  "hurt, standing": { doing: { with: { hurt: 1 } }, warm: 60, frames: 64, every: 8, cast: FILES, but: { kaito: [0.015, 0.03], kurosawa: [0.01, 0.04] } },
  "hurt, walking": { doing: { speed: 1.4, with: { hurt: 1 } }, warm: 60, frames: 36, every: 3, cast: FILES, but: { hana: [0.01, FORE] } },
  "crouched, walking": { doing: { speed: 1.4, with: { crouch: 1 } }, warm: 45, frames: 30, every: 3, cast: FILES },
  "going aside": { doing: { speed: 1.4, way: [-1, 0] }, warm: 45, frames: 30, every: 3, cast: FILES },
  // Hana's wide skirt swings out into the hand for some frames.
  "turning on the spot": { doing: { spin: -2.5 }, warm: 45, frames: 40, every: 4, cast: FILES, but: { hana: [0.02, FORE] } },
  // The hoodie's sleeves lie in its own front.
  seated: { doing: { activity: "sit" }, warm: 45, frames: 20, every: 10, cast: FILES, but: { kurosawa: [HAND, 0.01] } },
  smoking: { doing: { activity: "smoke" }, warm: 45, frames: 240, every: 20, cast: FILES, but: { kurosawa: [HAND, 0.01], ume: [HAND, 0.009] } },
  "at a tablet": { doing: { activity: "terminal" }, warm: 45, frames: 40, every: 20, cast: FILES },
  drinking: { doing: { activity: "drink" }, warm: 45, frames: 150, every: 10, cast: FILES },
};

const scene = armScene();
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

describe.each(Object.entries(POSES))("%s (G-2097)", (_, { doing, warm, frames, every, cast, but }) => {
  it.each(cast)("%s: no hand and no forearm in the body or the clothes", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, doing, warm);
    const seen = scene.watch(d, doing, frames, every);
    const [hand, fore] = but?.[who] ?? [HAND, FORE];
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
    }
    scene.leave(d);
  });
});

describe("arms flung out", () => {
  it.each(CAST)("%s staggered by a heavy blow: they fly out of the body, not into it (G-2092)", async (who) => {
    const d = await scene.dressed(who);
    if (who === "seki") setWeaponDrawn(d.rig, false, true);
    scene.go(d, {});
    startStagger(d.rig, 0.7);
    const start = scene.watch(d, {}, 6);
    const rest = scene.watch(d, {}, 18, 2);
    for (const seen of [start, rest])
      for (const side of [0, 1] as const) expect(seen.hand[side], seen.into[side]).toBeLessThan(who === "hana" ? 0.015 : HAND);
    // Off the hips at the blow (m), both of them.
    for (const side of [0, 1] as const) expect(start.far[side]).toBeGreaterThan(0.06);
    scene.leave(d);
  });

  it.each(["mei", "ume", "kaito", "kurosawa"])("%s jumping: the hands are further out than the shoulders, both (G-2093)", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, {}, 30);
    const seen = scene.watch(d, (i) => ({ with: { air: 7 - i * 0.667 } }), 21, 2);
    const aside = d.bones.map(({ shoulder, wrist }) => [shoulder, wrist].map((n) => Math.abs(Vector3.TransformCoordinates(worldOf(n), d.rig.body.getWorldMatrix().clone().invert()).x)));
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(0.0005);
      const [shoulder, wrist] = aside[side]!;
      expect(wrist! - shoulder!).toBeGreaterThan(0.05);
    }
    scene.leave(d);
  });
});

describe("carrying (G-1399)", () => {
  /** How far off the bones of the legs a load is at least (m): a bag beside the calf, some 4 cm thick from its bone, a crate over the thighs. */
  const LEG = { bag: 0.04, crate: 0.08 } as const;
  /** The load's node, and how near its box comes to a leg from the hip down to the ankle. */
  const load = (d: Awaited<ReturnType<typeof scene.dressed>>) => {
    const node = scene.stage.scene.transformNodes.find((n) => /-(bag|crate)$/.test(n.name) && !n.isDisposed())!;
    const box = node.getChildMeshes().reduce((all, m) => {
      const { minimum, maximum } = m.getBoundingInfo().boundingBox;
      const [lo, hi] = [minimum, maximum].map((v) => v.multiply(m.scaling).add(m.position));
      return { lo: Vector3.Minimize(all.lo, lo!), hi: Vector3.Maximize(all.hi, hi!) };
    }, { lo: new Vector3(9, 9, 9), hi: new Vector3(-9, -9, -9) });
    worldOf(node);
    const into = node.computeWorldMatrix(true).clone().invert();
    let near = Infinity;
    for (const leg of d.legs)
      for (const [from, to] of [[leg[0]!, leg[1]!], [leg[1]!, leg[2]!]] as const)
        for (let k = 0; k <= 10; k++) {
          const p = Vector3.TransformCoordinates(Vector3.Lerp(worldOf(from), worldOf(to), k / 10), into);
          near = Math.min(near, Vector3.Distance(p, Vector3.Clamp(p, box.lo, box.hi)));
        }
    return { node, near };
  };
  const handsOf = (d: Awaited<ReturnType<typeof scene.dressed>>): Vector3[] => d.bones.map(({ knuckle }) => worldOf(knuckle));

  it.each(CAST)("%s: the bag hangs in the right hand beside the leg, standing and walking", async (who) => {
    const d = await scene.dressed(who);
    for (const speed of [0, 1.3]) {
      const doing: Doing = { activity: "carry_bag", speed };
      scene.go(d, doing);
      for (let i = 0; i < 10; i++) {
        const seen = scene.watch(d, doing, 4, 4);
        for (const side of [0, 1] as const) expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
        const { node, near } = load(d);
        expect(near).toBeGreaterThan(LEG.bag);
        // Its handle in the fingers, and the whole of it upright.
        expect(Vector3.Distance(handsOf(d)[1]!, node.getAbsolutePosition())).toBeLessThan(0.05);
        expect(Vector3.TransformNormal(Vector3.Up(), node.getWorldMatrix()).normalize().y).toBeGreaterThan(0.999);
      }
    }
    scene.leave(d);
  });

  it.each(CAST)("%s: the crate is level between the hands, over the legs, standing and walking", async (who) => {
    const d = await scene.dressed(who);
    for (const speed of [0, 1.3]) {
      const doing: Doing = { activity: "carry_box", speed };
      scene.go(d, doing);
      for (let i = 0; i < 10; i++) {
        const seen = scene.watch(d, doing, 4, 4);
        for (const side of [0, 1] as const) expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
        const { node, near } = load(d);
        const hands = handsOf(d).map((h) => Vector3.TransformCoordinates(h, node.getWorldMatrix().clone().invert()));
        expect(near).toBeGreaterThan(LEG.crate);
        expect(Vector3.TransformNormal(Vector3.Up(), node.getWorldMatrix()).normalize().y).toBeGreaterThan(0.999);
        // On its sides, one as high as the other.
        expect(Math.abs(hands[0]!.y - hands[1]!.y)).toBeLessThan(0.03);
        for (const [side, h] of hands.entries()) expect(Math.abs(h.x * (side === 0 ? -1 : 1) - 0.21)).toBeLessThan(0.05);
      }
    }
    scene.leave(d);
  });
});

describe("a jacket put on in the game (G-2098)", () => {
  const JACKETS = Object.entries(GARMENT_CATALOG).filter(([, g]) => g.slot === "torso");
  const wear = async (d: Awaited<ReturnType<typeof scene.dressed>>, torso: AppearanceDescriptor["garments"]["torso"] | undefined): Promise<void> => {
    scene.stage.views.setAppearance(d.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: torso ? { torso } : {}, implants: [] });
    for (let i = 0; i < 200; i++) await new Promise((ok) => setTimeout(ok, 0));
  };
  it.each(JACKETS)("`%s`: her arms make room for it, and come back when it is off", async (id, { look }) => {
    const bare = await scene.dressed("seki");
    const without = bare.rig.armsOut;
    await wear(bare, look);
    const d = scene.look(bare);
    setWeaponDrawn(d.rig, false, true);
    for (const speed of [1.4, 5.95]) {
      scene.go(d, { speed }, 60);
      const seen = scene.watch(d, { speed }, 24, 3);
      for (const side of [0, 1] as const) {
        expect(seen.hand[side], seen.into[side]).toBeLessThan(0.0005);
        expect(seen.fore[side], seen.into[side]).toBeLessThan(FORE);
      }
    }
    await wear(d, undefined);
    expect(d.rig.armsOut.room).toBe(without.room);
    scene.leave(d);
  });
});

describe("from the phone into a walk (G-2096)", () => {
  /** The most a wrist goes in a frame (m): some 2 cm in a walk, 8 in a jog. It jumped 19 to 25. */
  const JUMP = 0.04;
  it.each(["mei", "seki", "kurosawa"])("%s: the hand comes down by the body in one move", async (who) => {
    const d = await scene.dressed(who);
    if (who === "seki") setWeaponDrawn(d.rig, false, true);
    const call: Doing = { activity: "phone" };
    scene.go(d, call);
    const seen = scene.watch(d, (i) => (i < 5 ? call : { speed: 1.4 }), 70, 3);
    for (const side of [0, 1] as const) {
      expect(seen.jump[side]).toBeLessThan(JUMP);
      expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(FORE);
    }
    // It is down in the end.
    expect(scene.watch(d, { speed: 1.4 }, 30, 3).mean[1]).toBeLessThan(0.05);
    scene.leave(d);
  });
});
