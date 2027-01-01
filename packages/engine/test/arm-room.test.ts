import type { EntityId, Transform } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { armLean } from "../src/renderer/arm-room";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { setWeaponDrawn } from "../src/renderer/characters";
import { givesAlways } from "../src/renderer/upper-fit";
import { pressedIn } from "./dented";
import { ArmClearance, type Reading } from "./arm-clearance";
import { STAND, fingerStage } from "./finger-measure";
import { serveModels } from "./game-models";
import { ownArms } from "./own-arms";

/*
 * G-2011: the hands went through the skirts and the trousers up to 12 cm deep at a walk and a run, the forearms
 * through the shirts 9 cm. Measured on the meshes, with the skirts' springs, over the whole stride, for every file
 * of the manifest and at the game's paces: 1.4 m/s a walk, 3.5 her run (a crowd's flight 3.4), 5.95 her sprint.
 */

const DT = 1 / 30;
const viewOf = (cast: string): CharacterDescriptor =>
  (cast === "seki" ? { kind: "heroine" } : cast === "ganger" ? { kind: "enemy" } : { kind: "npc", preset: "civilian", cast }) as CharacterDescriptor;

/** The deepest a hand may be in the body or the clothes, and a forearm, which a loose sleeve pads (m). */
const IN = { hand: 0.0005, fore: 0.005 } as const;
/**
 * How far off the clothes a hand passes at most where it comes nearest in a stride (m): two fingers' breadth, at a
 * jog; the walk is held closer in `arm-close.test.ts` (G-2104). Before the arms went by the stride it was 7.5 cm,
 * as at a sprint, where the bent arms' hands pass over the hips.
 */
const NEAR = 0.045;
const NEAR_SPRINT = 0.075;
const near = (speed: number): number => (speed > 5 ? NEAR_SPRINT : NEAR);

/** As much for an arm at rest. */
const STILL = 0.035;
/** Ume's stoop has her hands before her skirt, not beside it. */
const STILL_STOOP = 0.075;
const still = (cast: string): number => (cast === "ume" ? STILL_STOOP : STILL);
/** Two figures at different points of the sway: their ids are its seed. */
const SEEDS = [1, 27] as const;
/** How far off the clothes the hand is at most at the holster, where the pistol changes places (m): the grip stands out from the hip some 5 cm. */
const HOLSTER = 0.1;

let stage: ReturnType<typeof fingerStage>;
beforeAll(() => {
  stage = fingerStage(() => 999 as EntityId);
});
afterAll(() => stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

/** `cast` in its model, by an id of its own choosing: the id seeds the clips and the sway, so a test measures the same whatever ran before it. */
const dressed = async (cast: string, seed: number = SEEDS[0]) => {
  serveModels();
  const id = seed as EntityId;
  // One a failed test left.
  stage.views.despawn(id, false);
  stage.views.spawn(id, viewOf(cast), STAND);
  await stage.ready();
  const rig = stage.views.rigOf(id)!;
  const own = new Set<unknown>(rig.meshes);
  const under = (n: unknown): boolean => n === rig.root || (!!(n as { parent?: unknown })?.parent && under((n as { parent: unknown }).parent));
  // What it carries is no obstacle to the hand: Ume's cane stands in hers.
  const held = (n: { name: string; parent: unknown } | null): boolean => !!n && n !== (rig.root as unknown) && (/_Hand$/.test(n.name) || held(n.parent as never));
  const meshes = stage.scene.meshes.filter((m) => under(m) && !own.has(m) && m.isEnabled() && !held(m.parent as never) && !m.name.endsWith("-cane"));
  // A model back from the pool keeps the names it was made with.
  const hips = stage.scene.transformNodes.find((n) => under(n) && n.name.endsWith("J_Bip_C_Hips"))!;
  return { id, rig, arms: ArmClearance.of(meshes, hips.name.replace("J_Bip_C_Hips", ""), undefined, givesAlways(rig) && pressedIn) };
};

interface Worst {
  hand: number;
  fore: number;
  into: string;
  /** The nearest each hand comes. */
  near: [number, number];
}
/** The worst of the readings over a stride and more at `speed`, or of a while standing. */
const stride = ({ id, arms }: Awaited<ReturnType<typeof dressed>>, speed: number, readings = 11): Worst => {
  const out: Worst = { hand: 0, fore: 0, into: "", near: [Infinity, Infinity] };
  // Every reading at another place of the stride (`gaitOf`: 4 + 1.9 v radians a second).
  const every = speed === 0 ? 11 : 1 + Math.floor((2 * Math.PI) / ((4 + 1.9 * speed) * DT) / readings);
  let z = 0;
  for (let i = 0; i < 45 + readings * every; i++) {
    z += speed * DT;
    stage.cam.set(0, 1.6, z - 4);
    stage.views.move(id, { ...STAND, position: { x: 0, y: 0, z }, speed } as Transform);
    stage.views.update(DT);
    if (i < 45 || (i - 45) % every > 0) continue;
    const r = arms.read();
    const worse = (part: "hand" | "fore", x: Reading): void => {
      if (x.depth > out[part]) [out[part], out.into] = [x.depth, `${x.of} into ${x.into}`];
    };
    for (const side of [0, 1] as const) {
      worse("hand", r.hand[side]);
      worse("fore", r.fore[side]);
      out.near[side] = Math.min(out.near[side], r.hand[side].gap);
    }
  }
  return out;
};

/** A figure of each file, a child and an old one in a long skirt. */
const CAST = [
  ["seki", "seki.vrm, the pistol drawn"],
  ["mei", "civilian.vrm"],
  ["hina", "civilian.vrm, a child"],
  ["hana", "mori.vrm"],
  ["ume", "base-female.vrm, a long skirt"],
  ["tetsu", "ganger.vrm"],
  ["kaito", "kaito.vrm"],
  ["kurosawa", "kurosawa.vrm, a hoodie"],
] as const;

describe("the free arms clear the body and the clothes (G-2011)", () => {
  for (const [cast, file] of CAST) {
    it.each(cast === "seki" ? [0, 1.4, 3.5, 5.95] : [0, 1.4, 3.5])(`${cast} (${file}) at %s m/s: the hands in nothing over a stride, the forearms in no more than the cloth gives, and not far off`, async (speed) => {
      const d = ownArms(await dressed(cast));
      const w = stride(d, speed);
      expect(w.hand, `a hand: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `a forearm: ${w.into}`).toBeLessThan(IN.fore);
      // Of hers the left alone: her right carries the pistol before her.
      if (speed > 0) for (const side of cast === "seki" ? ([0] as const) : ([0, 1] as const)) expect(w.near[side], "off the clothes").toBeLessThan(near(speed));
      stage.views.despawn(d.id, false);
    });
  }

  // A skirt, trousers and a hoodie; `talk` and `sell` a run of gestures, `lean` one clip.
  describe.each(["mei", "tetsu", "kurosawa"] as const)("%s doing what has a clip", (cast) => {
    it.each(["talk", "lean", "sell"] as const)("`%s`: the hanging hands are in no clothes either, and not far off", async (activity) => {
      const d = await dressed(cast, SEEDS[1]);
      stage.acts.set(d.id, activity);
      const w = stride(d, 0);
      expect(w.hand, `a hand: ${w.into}`).toBeLessThan(IN.hand);
      for (const side of [0, 1] as const) expect(w.near[side], "off the clothes").toBeLessThan(still(cast));
      stage.views.despawn(d.id, false);
    });
  });

  // The passengers of the tram, the queues, the porters: `idle` has no clip of its own, its hands hung 7 to 23 cm in the body.
  describe.each(SEEDS)("the figure of id %s", (seed) => {
    it.each(CAST)("%s (%s) doing `idle`: the hands and the forearms clear of the body, and not far off", async (cast) => {
      const d = await dressed(cast, seed);
      if (cast === "seki") setWeaponDrawn(d.rig, false);
      stage.acts.set(d.id, "idle");
      const w = stride(d, 0);
      expect(w.hand, `a hand: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `a forearm: ${w.into}`).toBeLessThan(IN.fore);
      for (const side of [0, 1] as const) expect(w.near[side], "off the clothes").toBeLessThan(still(cast));
      stage.views.despawn(d.id, false);
    });
  });

  it("Seki's right arm too with the weapon holstered; a rig without its model has its own lean again", async () => {
    const d = ownArms(await dressed("seki"));
    setWeaponDrawn(d.rig, false);
    for (const speed of [1.4, 5.95]) {
      const w = stride(d, speed);
      expect(w.hand, `${speed} m/s: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `${speed} m/s: ${w.into}`).toBeLessThan(IN.fore);
      expect(w.near[1]).toBeLessThan(near(speed));
    }
    stage.views.despawn(d.id, false);
    // Its own from `buildHeroine`, not her model's 0.3.
    expect(armLean(d.rig, 0)).toBe(0.07);
  });

  it("Seki jumping with the pistol out carries it over the thigh that leads, not through it", async () => {
    const d = await dressed("seki");
    for (const air of [3, 0, -4]) {
      for (let i = 0; i < 20; i++) {
        stage.views.move(d.id, { ...STAND, air } as Transform);
        stage.views.update(DT);
      }
      const { hand, fore } = d.arms.read();
      expect(hand[1].depth, `${air} m/s up: ${hand[1].into}`).toBeLessThan(IN.hand);
      expect(fore[1].depth, `${air} m/s up: ${fore[1].into}`).toBeLessThan(IN.fore);
      // Low before her, not up as if she aimed.
      expect(d.rig.armR.rotation.x, `${air} m/s up`).toBeGreaterThan(-1);
    }
    stage.views.despawn(d.id, false);
  });

  // The hand went for the holster through the skirt and the belly, 11 cm deep, the forearm 10 cm.
  describe.each(["seki", "ganger"] as const)("%s drawing the pistol and putting it back", (cast) => {
    it.each([0, 1.4, 3.5])("at %s m/s: the arm goes round the hip to the holster, in every frame of the move", async (speed) => {
      const d = await dressed(cast);
      setWeaponDrawn(d.rig, false);
      let z = 0;
      const frame = (): void => {
        z += speed * DT;
        stage.cam.set(0, 1.6, z - 4);
        stage.views.move(d.id, { ...STAND, position: { x: 0, y: 0, z }, speed } as Transform);
        stage.views.update(DT);
      };
      for (let i = 0; i < 45; i++) frame();
      const seen: number[] = [];
      for (const drawn of [true, false]) {
        setWeaponDrawn(d.rig, drawn);
        // The move takes 0.4 s; as long again of the pose it ends in.
        for (let i = 0; i < 20; i++) {
          frame();
          seen.push(d.rig.drawn);
          const { hand, fore } = d.arms.read();
          const when = `${drawn ? "drawing" : "putting back"}, ${d.rig.drawn.toFixed(2)} drawn`;
          expect(hand[1].depth, `the hand, ${when}: ${hand[1].of} into ${hand[1].into}`).toBeLessThan(IN.hand);
          expect(fore[1].depth, `the forearm, ${when}: ${fore[1].of} into ${fore[1].into}`).toBeLessThan(IN.fore);
          if (Math.abs(d.rig.drawn - 0.5) < 0.1) expect(hand[1].gap, `off the clothes, ${when}`).toBeLessThan(HOLSTER);
        }
      }
      // Both ways, through the middle, where the pistol changes places.
      expect(seen.filter((x) => x > 0.3 && x < 0.7).length).toBeGreaterThanOrEqual(6);
      expect([Math.max(...seen), seen.at(-1)]).toEqual([1, 0]);
      stage.views.despawn(d.id, false);
    });
  });
});
