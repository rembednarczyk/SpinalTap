import { type AppearanceDescriptor, GARMENT_CATALOG } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/characters";
import { upperShown } from "../src/renderer/clips/upper-clips";
import { ArmClearance } from "./arm-clearance";
import { type Doing, CAST, armScene, worldOf } from "./arm-scene";
import { pressedIn } from "./dented";
import { ownArms } from "./own-arms";

/* What the hands carry (G-1399) and what the figure has put on (G-2098), against its arms and legs. */

/** A hand may lie on the cloth (m), a forearm press its loose sleeve. */
const [HAND, FORE] = [0.005, 0.0055];

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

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

describe("the arms of a carrier (G-1399)", () => {
  it.each(["mei", "hana", "kaito"])("%s: the fingers point ahead and a little down along the crate, the elbows down, not out", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "carry_box" }, 60);
    const into = d.rig.root.computeWorldMatrix(true).clone().invert();
    for (const [side, { shoulder, elbow, wrist, knuckle }] of d.bones.entries()) {
      const [s, e, w, k] = [shoulder, elbow, wrist, knuckle].map((n) => Vector3.TransformCoordinates(worldOf(n), into)) as [Vector3, Vector3, Vector3, Vector3];
      const down = (Math.atan2(w.y - k.y, k.z - w.z) * 180) / Math.PI;
      expect(down).toBeGreaterThan(8);
      expect(down).toBeLessThan(35);
      const out = (side === 0 ? s.x - e.x : e.x - s.x) / Vector3.Distance(s, e);
      expect(out).toBeGreaterThan(0.15);
      expect(out).toBeLessThan(0.53);
    }
    scene.leave(d);
  });

  // Ume's back is bent: her shoulders are 7 cm further ahead than the rig's.
  it.each(["ume", "mei", "kaito"])("%s: the crate is as far from the shoulders and the hands as low on it, a bent back or a straight one", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "carry_box" }, 60);
    const node = scene.stage.scene.transformNodes.find((n) => n.name.endsWith("-crate") && !n.isDisposed())!;
    const from = Vector3.Center(worldOf(d.bones[0].shoulder), worldOf(d.bones[1].shoulder));
    const away = Vector3.Distance(worldOf(node), from) / node.scaling.x;
    expect(away).toBeGreaterThan(0.41);
    expect(away).toBeLessThan(0.44);
    const into = node.computeWorldMatrix(true).clone().invert();
    for (const { knuckle } of d.bones) {
      const { y } = Vector3.TransformCoordinates(worldOf(knuckle), into);
      expect(y).toBeGreaterThan(-0.06);
      expect(y).toBeLessThan(-0.025);
    }
    scene.leave(d);
  });

  it.each(["mei", "kaito"])("%s: the arm with the bag swings some half as far as the free one", async (who) => {
    const d = await scene.dressed(who);
    const doing: Doing = { activity: "carry_bag", speed: 1.3 };
    scene.go(d, doing, 60);
    const at: [number[], number[]] = [[], []];
    for (let i = 0; i < 40; i++) {
      scene.go(d, doing, 1);
      const into = d.rig.root.computeWorldMatrix(true).clone().invert();
      d.bones.forEach(({ wrist }, side) => at[side as 0 | 1].push(Vector3.TransformCoordinates(worldOf(wrist), into).z));
    }
    const [free, laden] = at.map((z) => Math.max(...z) - Math.min(...z)) as [number, number];
    expect(laden).toBeLessThan(free * 0.7);
    expect(laden).toBeGreaterThan(free * 0.3);
    scene.leave(d);
  });
});

describe("a crate put down on the way", () => {
  it.each(["hana", "kurosawa"])("%s: the arms let go of it at once, and in one move", async (who) => {
    const d = ownArms(await scene.dressed(who));
    scene.go(d, { activity: "carry_box" }, 60);
    scene.go(d, { speed: 1.4 }, 1);
    // Hana's wrists went 51 and 59 mm in a frame, and 74 with no easing at all.
    if (who === "hana") for (const jump of scene.watch(d, { speed: 1.4 }, 8, 4).jump) expect(jump).toBeLessThan(0.065);
    else scene.go(d, { speed: 1.4 }, 8);
    scene.go(d, { speed: 1.4 }, 8);
    // Off the hoodie 32 mm and 41 on average; 78 and 86 when they were slow to hang.
    for (const mean of scene.watch(d, { speed: 1.4 }, 32, 1).mean) expect(mean).toBeLessThan(0.055);
    scene.leave(d);
  });
});

describe("a crate put down at a walk", () => {
  it.each(["hana", "kurosawa"])("%s: the arms go over to the gait's clip, and no wrist goes 15 cm in a sixtieth of a second (G-2110)", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "carry_box", speed: 1.3 }, 60);
    expect(upperShown(d.rig)).toBe(0);
    for (const jump of scene.watch(d, { speed: 1.3, dt: 1 / 60 }, 40, 40).jump) expect(jump).toBeLessThan(0.15);
    expect(upperShown(d.rig)).toBe(1);
    scene.leave(d);
  });
});

describe("a jacket put on in the game (G-2098)", () => {
  const JACKETS = Object.entries(GARMENT_CATALOG).filter(([, g]) => g.slot === "torso");
  const wear = async (d: Awaited<ReturnType<typeof scene.dressed>>, torso: AppearanceDescriptor["garments"]["torso"] | undefined): Promise<void> => {
    scene.stage.views.setAppearance(d.id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: torso ? { torso } : {}, implants: [] });
    for (let i = 0; i < 200; i++) await new Promise((ok) => setTimeout(ok, 0));
  };
  /** A figure with it on, unarmed. */
  const inJacket = async (who: string, look: AppearanceDescriptor["garments"]["torso"]) => {
    const bare = await scene.dressed(who);
    await wear(bare, look);
    const d = scene.look(bare);
    setWeaponDrawn(d.rig, false, true);
    return d;
  };
  /*
   * In a walk and a run the arms are the gait's clip's and the jacket gives way to them (G-2110). What is left is its own
   * cuff in its own hem: 10 mm at most, on a ganger. Stiff, his hand went 81 mm into it.
   */
  it.each([...JACKETS.map(([id, { look }]) => ["seki", id, look] as const), ["ganger", "hebi_jacket", GARMENT_CATALOG.hebi_jacket.look] as const])("%s in `%s`: the clip's arms are out of it as it gives way", async (who, _, look) => {
    const d = await inJacket(who, look);
    const arms = ArmClearance.of(d.meshes, d.bones[0].wrist.name.replace("J_Bip_L_Hand", ""), undefined, pressedIn);
    // Its elbow in its own side by 7 mm for a few frames, over her wider shoulders (ADR-0132 E8s).
    const techwear = d.meshes.some((m) => m.name.includes("jacket-techwear"));
    for (const speed of [1.4, 3.5, 5.5]) {
      scene.go(d, { speed }, 45);
      expect(upperShown(d.rig)).toBe(1);
      for (let i = 0; i < 4; i++) {
        scene.go(d, { speed }, 6);
        const { hand, fore } = arms.read();
        for (const side of [0, 1] as const) {
          expect(hand[side].depth, `${speed} m/s, ${hand[side].of} into ${hand[side].into}`).toBeLessThan(0.012);
          expect(fore[side].depth, `${speed} m/s, ${fore[side].of} into ${fore[side].into}`).toBeLessThan(who === "seki" && techwear ? 0.0075 : FORE);
        }
      }
    }
    scene.leave(d);
  });

  // As it goes backwards or beside a drawn pistol: the arms without a clip.
  it.each(JACKETS)("`%s`: her own arms make room for it, and come back when it is off", async (id, { look }) => {
    const bare = await scene.dressed("seki");
    const without = bare.rig.armsOut;
    await wear(bare, look);
    const d = ownArms(scene.look(bare));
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
