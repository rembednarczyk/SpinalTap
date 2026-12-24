import type { EntityId, Transform } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { armLean } from "../src/renderer/arm-room";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { setWeaponDrawn } from "../src/renderer/characters";
import { ArmClearance, type Reading } from "./arm-clearance";
import { STAND, fingerStage } from "./finger-measure";
import { serveModels } from "./game-models";

/*
 * G-2011: the hands went through the skirts and the trousers up to 12 cm deep at a walk and a run, the forearms
 * through the shirts 9 cm. Measured on the meshes, with the skirts' springs, over the whole stride, for every file
 * of the manifest and at the game's paces: 1.4 m/s a walk, 3.5 her run (a crowd's flight 3.4), 5.95 her sprint.
 */

const DT = 1 / 30;
const viewOf = (cast: string): CharacterDescriptor => (cast === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast }) as CharacterDescriptor;

/** The deepest a hand may be in the body or the clothes, and a forearm, which a loose sleeve pads (m). */
const IN = { hand: 0.0005, fore: 0.005 } as const;
/**
 * How far off the clothes a hand passes at most where it comes nearest in a stride (m): under a palm's breadth
 * (8 cm). With 9 cm (Kurosawa's hoodie at 20°, the sheets of G-2011) the arms stood off as a wrestler's.
 */
const NEAR = 0.075;

let stage: ReturnType<typeof fingerStage>;
beforeAll(() => {
  stage = fingerStage(() => 999 as EntityId);
});
afterAll(() => stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

let last = 0;
const dressed = async (cast: string) => {
  serveModels();
  const id = ++last as EntityId;
  stage.views.spawn(id, viewOf(cast), STAND);
  await stage.ready();
  const rig = stage.views.rigOf(id)!;
  const own = new Set<unknown>(rig.meshes);
  const under = (n: unknown): boolean => n === rig.root || (!!(n as { parent?: unknown })?.parent && under((n as { parent: unknown }).parent));
  const held = (n: { name: string; parent: unknown } | null): boolean => !!n && n !== (rig.root as unknown) && (/_Hand$/.test(n.name) || held(n.parent as never));
  const meshes = stage.scene.meshes.filter((m) => under(m) && !own.has(m) && m.isEnabled() && !held(m.parent as never));
  // A model back from the pool keeps the names it was made with.
  const hips = stage.scene.transformNodes.find((n) => under(n) && n.name.endsWith("J_Bip_C_Hips"))!;
  return { id, rig, arms: ArmClearance.of(meshes, hips.name.replace("J_Bip_C_Hips", "")) };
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
      const d = await dressed(cast);
      const w = stride(d, speed);
      expect(w.hand, `a hand: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `a forearm: ${w.into}`).toBeLessThan(IN.fore);
      // The left: her right carries the pistol before her.
      if (speed > 0) expect(w.near[0], "off the clothes").toBeLessThan(NEAR);
      stage.views.despawn(d.id, false);
    });
  }

  it.each(["talk", "lean"] as const)("standing and doing `%s` the hanging hands are in no skirt either", async (activity) => {
    const d = await dressed("mei");
    stage.acts.set(d.id, activity);
    expect(stride(d, 0).hand).toBeLessThan(IN.hand);
    stage.views.despawn(d.id, false);
  });

  it("Seki's right arm too with the weapon holstered; a rig without its model has its own lean again", async () => {
    const d = await dressed("seki");
    setWeaponDrawn(d.rig, false);
    for (const speed of [1.4, 5.95]) {
      const w = stride(d, speed);
      expect(w.hand, `${speed} m/s: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `${speed} m/s: ${w.into}`).toBeLessThan(IN.fore);
      expect(w.near[1]).toBeLessThan(NEAR);
    }
    stage.views.despawn(d.id, false);
    // Its own from `buildHeroine`, not her model's 0.3.
    expect(armLean(d.rig, 0)).toBe(0.07);
  });
});
