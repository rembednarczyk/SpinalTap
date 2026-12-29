import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Mesh, Vector3 } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/characters";
import { upperShown } from "../src/renderer/clips/upper-clips";
import { filedOf } from "../src/renderer/filed-mesh";
import { toonSourceOf } from "../src/renderer/model-library";
import { ArmClearance } from "./arm-clearance";
import { FRAME, RUN, STRIDES, WALK, WHO, inRig, unarmed } from "./arm-clip-cast";
import { type Doing, armScene } from "./arm-scene";

/*
 * The whole cast in a walk, a run and a sprint with the gait's own torso and arms (G-2110): no hand in the body but for a known fault of three. Their clothes
 * are in `arm-clip-cloth`, the way from one gait to another in `arm-clip-gaits`: one file of all three took eight minutes in CI. The arms a clip does not have
 * are told in the other `arm-*` tests.
 */

const scene = armScene();
beforeAll(() => scene.warm(), 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
/**
 * A known fault: in a walk these three put a hand into the skin for a few sixtieths of a second of a stride, this deep (m). Their rig is a man's as
 * built, so `fitUpper` tells their arms by the men's clip; it tells the others' by the women's, which keeps a man's arms further out.
 */
const INTO: Readonly<Record<string, number>> = { ganger: 0.0033, fixer: 0.0058, ripperdoc: 0.0055 };

describe("the cast by the gait's clip", () => {
  /** The deepest a hand goes into the skin (m) over two strides of each of these gaits. */
  const deepest = async (who: string, gaits: readonly (readonly [number, number])[]): Promise<number[]> => {
    const d = await unarmed(scene, who);
    // The body as its file has it: under trousers the thighs are not drawn, and a hand in them is in the body all the same.
    const body = (d.meshes as Mesh[]).filter((m) => toonSourceOf(m)?.source.part === "skin").map((m) => [m, m.getIndices()!] as const);
    for (const [m] of body) m.setIndices(filedOf(m).triangles as number[], m.getTotalVertices());
    const skin = ArmClearance.of(body.map(([m]) => m), d.bones[0].wrist.name.replace("J_Bip_L_Hand", ""));
    for (const [m, drawn] of body) m.setIndices(drawn, m.getTotalVertices());
    const into = gaits.map(([speed, stride]) => {
      scene.go(d, { speed }, 33);
      let most = 0;
      for (let i = 0; i < 2 * stride; i++) {
        scene.go(d, { speed, dt: FRAME }, 1);
        most = Math.max(most, ...skin.read().hand.map((hand) => hand.depth));
      }
      return most;
    });
    scene.leave(d);
    return into;
  };
  // Two cases a figure: the heaviest took ten seconds in CI as one.
  it.each(WHO)("%s: no hand is in the body in any sixtieth of a second of a stride of the walk", async (who) => {
    const [walk] = (await deepest(who, STRIDES.slice(0, 1))) as [number];
    const known = INTO[who];
    if (known === undefined) expect(walk).toBe(0);
    else {
      // Within a millimetre: neither worse nor mended with its line left here.
      expect(Math.abs(walk - known)).toBeLessThan(0.001);
    }
  });
  it.each(WHO)("%s: nor of the run and the sprint", async (who) => {
    expect(await deepest(who, STRIDES.slice(1))).toEqual([0, 0]);
  });
});

describe("the clip's arms, by what the figure does", () => {
  /** How far the arms are the clip's after a second of it. */
  const shown = async (doing: Doing, change: Partial<Record<keyof CharacterRig, unknown>> = {}): Promise<number> => {
    const d = await unarmed(scene, "mei");
    Object.assign(d.rig, change);
    scene.go(d, doing, 45);
    const is = upperShown(d.rig);
    scene.leave(d);
    return is;
  };
  it("are there ahead and aside, and not backwards, standing, crouched, hurt or with a gun out: those keep the arms they had", async () => {
    expect(await shown({ speed: WALK })).toBeCloseTo(1, 6);
    expect(await shown({ speed: WALK, way: [1, 0] })).toBeCloseTo(1, 6);
    expect(await shown({ speed: WALK, way: [0, -1] })).toBe(0);
    expect(await shown({})).toBe(0);
    expect(await shown({ speed: WALK, with: { hurt: 1 } })).toBe(0);
    expect(await shown({ speed: WALK, with: { crouch: 1 } as never })).toBe(0);
    expect(await shown({ speed: WALK }, { handsBusy: true })).toBe(0);
  });

  it("come back from a drawn gun and go to it with no jump", async () => {
    const d = await unarmed(scene, "kaito");
    scene.go(d, { speed: WALK }, 45);
    let was = d.bones.map((b) => inRig(d, b.wrist));
    for (const busy of [true, false])
      for (let i = 0; i < 40; i++) {
        d.rig.handsBusy = busy;
        scene.go(d, { speed: WALK, dt: FRAME }, 1);
        const now = d.bones.map((b) => inRig(d, b.wrist));
        now.forEach((p, k) => expect(Vector3.Distance(p, was[k]!), `${busy}, frame ${i}`).toBeLessThan(0.15));
        was = now;
        if (i === 39) expect(upperShown(d.rig)).toBe(busy ? 0 : 1);
      }
    scene.leave(d);
  });

  it("goes with one killed in a run in a quarter of a second: he falls with a straight back", async () => {
    const d = await scene.dressed("kurosawa");
    scene.go(d, { speed: RUN }, 60);
    const turned = (): number => 2 * Math.acos(Math.min(1, Math.abs(d.rig.chest!.rotationQuaternion!.w)));
    expect([turned() > 0.1, upperShown(d.rig)]).toEqual([true, 1]);
    const dead = { with: { unconscious: true, dead: true } } as unknown as Doing;
    scene.go(d, dead, 5);
    expect(turned()).toBeGreaterThan(0.01);
    scene.go(d, dead, 4);
    expect([turned() < 1e-3, upperShown(d.rig)]).toEqual([true, 0]);
    scene.leave(d);
  });
});
