// @ts-expect-error The engine is typed for the browser; the test reads the manifest and writes the lifts.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
// @ts-expect-error The engine is typed for the browser; the test reads the manifest and writes the lifts.
import { fileURLToPath } from "node:url";
import { MELEE_KNOCKDOWN } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { startStagger } from "../src/renderer/characters";
import { noteHit } from "../src/renderer/clips/death-clips";
import { LYING_LIFTS } from "../src/renderer/clips/lying-lift.generated";
import { hipsAt } from "../src/renderer/clips/ground";
import { LYING_WAYS, type LyingWay, raiseLying, wearLying } from "../src/renderer/clips/lying-lift";
import { animateKnockout } from "../src/renderer/knockout-pose";
import { toesUp } from "../src/renderer/toes-up";
import { armScene } from "./arm-scene";
import { RISES, type Rise, lowest, rising } from "./skin-low";
import { figure } from "./stance-rig";

/*
 * G-2193: a figure lying dead or knocked out has its skin on the ground: on its face the chest, the thighs and the hands
 * went 5 to 7 cm into it, knocked out the boots 10, down from a knockdown the back 12, and the thin ones hung 8 over it.
 * Told on the skinned meshes, but for what hangs by springs of its own (the skirts, the sleeves, the hair).
 * `LYING_LIFT=write` measures every figure of the manifest and writes `lying-lift.generated.ts`.
 */

const env = (globalThis as unknown as { process: { env: Readonly<Record<string, string | undefined>> } }).process.env;
const s = armScene();
beforeAll(s.warm, 20_000);

type Dressed = Awaited<ReturnType<typeof s.dressed>>;
/** The ways of the lifts one lies still in; in the others it is getting up. */
type Lying = Exclude<LyingWay, Rise>;
const LIES = LYING_WAYS.filter((way): way is Lying => !(RISES as readonly string[]).includes(way));
const HITS = { front: [0.3, false], back: [-0.3, false], head: [0.3, true], headBack: [-0.3, true], side: [0, false], crouch: [-0.3, false], crouchFront: [0.3, false] } as const;
/** `cast` lying `way`, once it is still. */
const lying = async (cast: string, way: Lying): Promise<Dressed> => {
  const d = await s.dressed(cast);
  const crouched = way === "crouch" || way === "crouchFront";
  s.go(d, crouched ? { with: { crouch: 1 } } : {}, crouched ? 30 : 10);
  if (way === "down") {
    startStagger(d.rig, MELEE_KNOCKDOWN);
    s.go(d, {}, 45);
  } else if (way !== "prone") {
    const { x, z } = d.rig.root.position;
    const [ahead, head] = HITS[way];
    noteHit(d.rig, { x: way === "side" ? x + 0.3 : x, y: head ? 1.6 : 1.2, z: z + ahead }, head);
  }
  s.go(d, { with: { unconscious: true, ...(way === "prone" ? {} : { dead: true }) } }, way === "prone" || way === "down" || way === "crouch" ? 80 : way === "headBack" ? 230 : 115);
  return d;
};

describe("the skin of one lying is on the ground (G-2193)", () => {
  it.each(["mori", "ripperdoc", "tetsu", "kaito", "kurosawa", "hana", "hina", "mei", "ume", "ganger", "fixer"].flatMap((cast) => LIES.map((way) => [cast, way] as const)))("%s, %s", async (cast, way) => {
    const d = await lying(cast, way);
    const { low, rest, trunk, boot, of } = lowest(d);
    expect(rest, `into it, ${of}`).toBeGreaterThan(-0.03);
    // Mori's dead on his back has it deeper (ADR-0132 E7): his file has the elbow bent by 26 degrees at rest, the other men's by 3. Until G-2254 (let so by the user, 29.12).
    expect(low, `the left hand into it, ${of}`).toBeGreaterThan(cast === "mori" && way === "back" ? -0.07 : -0.03);
    expect(low, "over it").toBeLessThan(0.03);
    // Not held up by its hands or its boots.
    expect(trunk, "the trunk over it").toBeLessThan(0.05);
    // Knocked out, the boot of the leg that lies straighter is down along the ground, not stood on its toes over it.
    if (way === "prone") expect(boot, "the left boot over it").toBeLessThan(0.035);
    s.leave(d);
  });

  it.runIf(env.LYING_LIFT === "write")("writes the lifts", async () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(new URL("../../app/public/models/manifest.json", import.meta.url)), "utf8")) as { cast: object };
    const rows: string[] = [];
    for (const cast of ["heroine", "ganger", "fixer", "ripperdoc", ...Object.keys(manifest.cast)]) {
      const lifts: number[] = [];
      for (const [i, way] of LIES.entries()) {
        const d = await lying(cast === "heroine" ? "seki" : cast, way);
        const { low: l, trunk: t, of } = lowest(d);
        const [low, trunk] = [Math.round(l * 1000), Math.round(t * 1000)];
        if (env.LYING_LOG) appendFileSync(env.LYING_LOG, `${cast} ${way} ${low} ${trunk} ${of}\n`);
        s.leave(d);
        lifts.push((LYING_LIFTS[cast]?.[i] ?? 0) + (low < -25 ? Math.max(0, Math.min(-20 - low, 30 - trunk)) : trunk > 30 ? -Math.max(0, Math.min(low + 20, trunk - 30)) : 0));
      }
      for (const way of RISES) {
        const had = LYING_LIFTS[cast]?.[LYING_WAYS.indexOf(way)] ?? 0;
        const { rest, all } = await rising(s, cast === "heroine" ? "seki" : cast, way, 1);
        const low = Math.round(Math.min(rest, all) * 1000);
        if (env.LYING_LOG) appendFileSync(env.LYING_LOG, `${cast} ${way} ${low}\n`);
        lifts.push(low < -45 || low > -35 ? Math.max(0, had - 40 - low) : had);
      }
      rows.push(`  ${/^\w+$/.test(cast) ? cast : JSON.stringify(cast)}: [${lifts.join(", ")}],`);
    }
    const head = "/** Millimetres each figure of the manifest is raised lying each of `LYING_WAYS`: written by `LYING_LIFT=write pnpm exec vitest run packages/engine/test/lying-skin.test.ts`. */";
    writeFileSync(fileURLToPath(new URL("../src/renderer/clips/lying-lift.generated.ts", import.meta.url)), `${head}\nexport const LYING_LIFTS: Readonly<Record<string, readonly number[]>> = {\n${rows.join("\n")}\n};\n`);
  }, 600_000);
});

describe("how far one is raised (G-2193)", () => {
  it("not at all on his feet, half way at two fifths of his standing hips, all of it lying", () => {
    const { rig } = figure("man", 0, "nothing", 0.1);
    wearLying(rig, "genzo");
    const whole = LYING_LIFTS.genzo![LYING_WAYS.indexOf("back")]! / 1000;
    const raised = (hips: number, w?: number): number => {
      rig.body.position.y += hips * rig.legL.position.y - hipsAt(rig);
      const { y } = rig.body.position;
      raiseLying(rig, "back", w);
      return (rig.body.position.y - y) / whole;
    };
    expect(raised(0.56)).toBe(0);
    expect(raised(0.4)).toBeCloseTo(0.5, 3);
    expect(raised(0.24)).toBeCloseTo(1, 6);
    expect(raised(0.24, 0.5)).toBeCloseTo(0.5, 6);
  });

  it("picked up knocked out he is let go of as she swings him up: boots and height as he hangs", () => {
    const hung = (who: string): readonly [boots: number, height: number][] => {
      const { rig, frame } = figure("man", 0, "nothing", 0.1);
      wearLying(rig, who);
      const step = (up: boolean): void => {
        frame();
        animateKnockout(rig, 1 / 60, true, up ? { x: 0.2, y: 1.45, z: 0 } : null);
      };
      for (let i = 0; i < 90; i++) step(false);
      return Array.from({ length: 40 }, () => (step(true), [toesUp(rig)[0], rig.body.position.y]));
    };
    const [none, genzo] = [hung("nobody"), hung("genzo")];
    expect(genzo[0]![0]).toBeLessThan(-0.9);
    genzo.slice(1).forEach(([boots], i) => expect(boots).toBeGreaterThanOrEqual(genzo[i]![0]));
    expect(genzo.at(-1)![0]).toBeCloseTo(0, 6);
    expect(genzo.at(-1)![1]).toBeCloseTo(none.at(-1)![1], 6);
  });
});
