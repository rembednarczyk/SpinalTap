import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startStagger, startSwing } from "../src/renderer/characters";
import { worldOf } from "./arm-scene";
import { bodyJumps } from "./body-jumps";

/*
 * Her kick at a sprint on her own model with every bone shown (G-2368): the boot goes out at the height of her hips, she
 * is off the ground in it, and nothing that cuts it short, nor the feet put on the ground after every pose, throws her.
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 60_000);
afterAll(jumps.close);

const SPEED = 7;
const [WINDUP, RECOVERY] = [0.3, 0.65];
type Actor = Awaited<ReturnType<typeof jumps.actor>>;
/** Her feet where her hips are told: from her own place. */
const boots = (a: Actor) => a.rig.root.getChildTransformNodes(false, (n) => /J_Bip_._Foot/.test(n.name)).map((n) => worldOf(n).subtract(a.at));
/** She sprints, kicks, and `cut` has her at `at` seconds into it: how far the head or the hips go in a frame at the most, how high the hips come over where they were, the deepest joint. */
const kicks = async (fps: number, cut?: { readonly at: number; readonly by: (a: Actor, t: number) => object }, blow?: (a: Actor) => void) => {
  const a = await jumps.actor(true, "seki", fps);
  Object.assign(a.rig, { melee: true, aiming: true, fists: true });
  a.go(0.9, () => ({ speed: SPEED }));
  const hips = a.hips().y;
  startSwing(a.rig, 0, WINDUP, RECOVERY, { own: true, move: "kick" });
  let [far, up, low] = [0, 0, 0];
  for (let k = 1; k <= 1.3 * fps; k++) {
    const t = k / fps;
    const told = cut && t > cut.at - 1e-6 ? cut.by(a, t - cut.at) : {};
    far = Math.max(far, a.step({ speed: SPEED, ...told }));
    up = Math.max(up, a.hips().y - hips);
    low = Math.min(low, a.low());
    if (k === Math.round(WINDUP * fps)) blow?.(a);
  }
  a.leave();
  return { far, up, low };
};

describe("her kick at a sprint (G-2368)", () => {
  it("the boot is out before her at the height of her hips as the blow lands, both off the ground", async () => {
    const { far, up, low } = await kicks(60, undefined, (a) => {
      const [hips, feet] = [a.hips(), boots(a)];
      const out = feet.reduce((x, y) => (y.z > x.z ? y : x));
      expect(out.z - hips.z).toBeGreaterThan(0.75);
      expect(Math.abs(out.y - hips.y)).toBeLessThan(0.3);
      for (const f of feet) expect(f.y).toBeGreaterThan(0.25);
    });
    // The feet do not take the hop back from the hips.
    expect(up).toBeGreaterThan(0.15);
    expect(up).toBeLessThan(0.35);
    expect(far).toBeLessThan(0.12);
    expect(low).toBeGreaterThan(-0.02);
  });

  it.each([
    ["hit", 60, 0.17, 0.3, (a: Actor, t: number) => (t < 1e-3 && startStagger(a.rig, 0.35), {})],
    ["hit", 30, 0.29, 0.3, (a: Actor, t: number) => (t < 1e-3 && startStagger(a.rig, 0.35), {})],
    ["dodging", 60, 0.14, 0.2, (a: Actor, t: number) => ((a.rig.swing = null), t < 0.88 ? { speed: 3.3, crouch: Math.min(1, t / 0.12), moves: { roll: t } } : {})],
    ["stopped", 60, 0.14, 0.2, () => ({ speed: 0 })],
  ] as const)("%s in the middle of it, %i frames a second, she comes down out of the hop and is not thrown", async (_, fps, most, at, by) => {
    const { far, low } = await kicks(fps, { at, by });
    expect(far).toBeLessThan(most);
    expect(low).toBeGreaterThan(-0.03);
  });

  it.each([["sprinting on", SPEED, 0.235], ["stopped for it", 0, 0.19]] as const)("%s, no knee or foot is thrown into it, wherever in her stride it begins", async (_, speed, most) => {
    for (let phase = 0; phase < 42; phase += 6) {
      const a = await jumps.actor(true, "seki", 60);
      Object.assign(a.rig, { melee: true, aiming: true, fists: true });
      a.go(0.9 + phase / 60, () => ({ speed: SPEED }));
      const joints = a.rig.root.getChildTransformNodes(false, (n) => /J_Bip_._(Foot|LowerLeg)/.test(n.name));
      const at = () => joints.map((n) => worldOf(n).subtract(a.at));
      expect(joints).toHaveLength(4);
      startSwing(a.rig, 0, WINDUP, RECOVERY, { own: true, move: "kick" });
      let was = at();
      for (let k = 1; k <= 40; k++) {
        a.step({ speed });
        const now = at();
        for (const [i, p] of now.entries()) expect(p.subtract(was[i]!).length(), `${joints[i]!.name}, phase ${phase}, frame ${k}`).toBeLessThan(most);
        was = now;
      }
      a.leave();
    }
  });

  /** Her head and hips, frame by frame, `told` how she moves; she kicks in frame `at`. */
  const goes = async (frames: number, told: (t: number) => { readonly speed: number }, at = -1, move: "kick" | "heavy" = "kick") => {
    const a = await jumps.actor(true, "seki", 60);
    Object.assign(a.rig, { melee: true, aiming: true, fists: true });
    a.go(0.9, () => ({ speed: SPEED }));
    const [hips, far]: number[][] = [[], []];
    for (let k = 1; k <= frames; k++) {
      if (k === at) startSwing(a.rig, 0, WINDUP, RECOVERY, { own: true, move });
      far!.push(a.step(told(k / 60)));
      hips!.push(a.hips().y);
    }
    a.leave();
    return { hips: hips!, far: Math.max(...far!) };
  };
  const roll = (t: number) => (t < 0.88 ? { speed: 3.3, crouch: Math.min(1, t / 0.12), moves: { roll: t } } : { speed: SPEED });

  it.each([6, 14, 24])("a heavy blow begun in frame %i of a dodge's roll waits for her to come up, and does not throw her (G-2371)", async (at) => {
    expect((await goes(90, roll, at, "heavy")).far).toBeLessThan(0.3);
  });

  it("her boot stays out while she is off the ground, and comes back only as she lands", async () => {
    const a = await jumps.actor(true, "seki", 60);
    Object.assign(a.rig, { melee: true, aiming: true, fists: true });
    a.go(0.9, () => ({ speed: SPEED }));
    startSwing(a.rig, 0, WINDUP, RECOVERY, { own: true, move: "kick" });
    const out: number[] = [];
    for (let k = 1; k <= 36; k++) {
      a.step({ speed: SPEED });
      out.push(Math.max(...boots(a).map((f) => f.z)) - a.hips().z);
    }
    a.leave();
    // From just before the blow to a tenth and a half after it; under her again as she runs on.
    for (let k = 14; k <= 27; k++) expect(out[k - 1], `frame ${k}`).toBeGreaterThan(0.65);
    expect(Math.min(...out.slice(32))).toBeLessThan(0.1);
  });

  it("begun in a dodge's roll it waits for her to come up: the roll's clip has all of her (G-2371)", async () => {
    const [late, early, rolled] = [await goes(90, roll, 21), await goes(90, roll, 5), await goes(90, roll)];
    expect(late.far).toBeLessThan(0.2);
    // Her hips go the roll's way, close over the ground: no hop in it.
    for (let k = 14; k < 34; k++) expect(Math.abs(early.hips[k]! - rolled.hips[k]!), `frame ${k}`).toBeLessThan(0.08);
  });

  it("over, she runs on with her hips after her feet again", async () => {
    const run = () => ({ speed: SPEED });
    const [kicked, ran] = [await goes(132, run, 1), await goes(132, run)];
    for (let k = 90; k < 132; k++) expect(Math.abs(kicked.hips[k]! - ran.hips[k]!), `frame ${k}`).toBeLessThan(0.03);
  });
});
