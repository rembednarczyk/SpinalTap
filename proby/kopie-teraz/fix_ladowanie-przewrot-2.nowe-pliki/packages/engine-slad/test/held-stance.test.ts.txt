import { describe, expect, it } from "vitest";
import { fullCrouchDrop } from "../src/renderer/character-animation";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { toesUp } from "../src/renderer/toes-up";
import { DT, type Figure, type Held, at, facing, figure, furthest, joints, tilt, toes } from "./stance-rig";

/*
 * A gun in the hands and not aimed: a guard on its round, a gunner of W-3 hiding behind its belt
 * (`w3-cover.spec.ts`). The chest stands within 45° of the front, in hiding it and the head face the
 * player over the cover, the lower foot is on the ground and the head no higher than a crouch has it.
 */

const FIGURES = [...[0, 1, 2, 3, 4].map((i) => ["man", i] as const), ...[0, 1].map((i) => ["seki", i] as const)];
const GUNS = ["pistol", "rifle"] as const;
const CHEST = 45;
/** The simulation's way in and out of cover and its crouch (ADR-0129), s. */
const [ENTER, EXIT, CROUCH] = [0.5, 0.4, 0.3];

/** A second standing with the gun not aimed. */
const held = (who: "man" | "seki", idle: number, gun: Held): Figure => {
  const f = figure(who, idle, gun, 0);
  for (let t = 0; t < 1; t += DT) f.frame(0, 0, {}, 0);
  return f;
};
/** One frame `amount` of the way in behind a low cover (null out of it), the simulation's crouch `crouch`. */
const step = (f: Figure, amount: number | null, crouch: number): void => {
  f.rig.cover = amount === null ? null : { amount, lateral: 0, low: true };
  f.frame(0, stepCover(f.rig, crouch, DT), {}, 0);
};
const hide = (f: Figure, seconds: number, look: () => void = () => undefined): void => {
  for (let t = DT; t < seconds; t += DT) {
    step(f, Math.min(1, t / ENTER), Math.min(1, t / CROUCH));
    look();
  }
};
const hips = ({ rig }: Figure): number => (at(rig, rig.legL).y + at(rig, rig.legR).y) / 2;

describe("a gun in the hands, not aimed (G-2035)", () => {
  it.each(FIGURES.flatMap(([who, i]) => GUNS.map((gun) => [who, i, gun] as const)))("%s in idle %s with a %s stands with the chest to the front and a foot on the ground", (who, i, gun) => {
    const f = held(who, i, gun);
    for (let t = 0; t < 4.2; t += DT) {
      f.frame(0, 0, {}, 0);
      expect(Math.abs(facing(f.rig, f.rig.body))).toBeLessThan(CHEST);
      expect(Math.abs(f.foot())).toBeLessThan(0.005);
    }
  });

  it("looking round over a rifle a man still turns his chest, as far as he may", () => {
    const f = held("man", 2, "rifle");
    let most = 0;
    for (let t = 0; t < 4.2; t += DT) {
      f.frame(0, 0, {}, 0);
      most = Math.max(most, facing(f.rig, f.rig.body));
    }
    expect(most).toBeGreaterThan(38);
  });

  it.each(FIGURES)("%s in idle %s crouched still is as low as the crouch, a foot on the ground", (who, i) => {
    const f = figure(who, i, "rifle", 0);
    const standing = f.rig.legL.position.y;
    for (let t = 0; t < 2.5; t += DT) f.frame(0, 1, {}, 0);
    expect(Math.abs(f.foot())).toBeLessThan(0.005);
    // The crouch leans, so the hips are a little lower than its drop; a man's were 1.3 cm higher.
    expect(hips(f) - standing).toBeLessThan(fullCrouchDrop(f.rig) - 0.005);
  });
});

describe("hiding behind a low cover (ADR-0129, G-2035)", () => {
  it.each(FIGURES.flatMap(([who, i]) => GUNS.map((gun) => [who, i, gun] as const)))("%s in idle %s with a %s faces it, feet on the ground, as low as crouched", (who, i, gun) => {
    const down = figure(who, i, gun, 0);
    for (let t = 0; t < 2.5; t += DT) down.frame(0, 1, {}, 0);
    const [crouchedHead, crouchedHips] = [at(down.rig, down.rig.head).y, hips(down)];
    const f = held(who, i, gun);
    hide(f, 1.5);
    for (let t = 0; t < 2; t += DT) {
      step(f, 1, 1);
      // The rifle's hold turns the chest 11°.
      expect(Math.abs(facing(f.rig, f.rig.body) - (gun === "rifle" ? 11.5 : 0))).toBeLessThan(3);
      expect(Math.abs(facing(f.rig, f.rig.head))).toBeLessThan(3);
      expect(Math.abs(f.foot())).toBeLessThan(0.005);
      // Both shoes flat: their tips went 11 and 13 cm into the floor.
      for (const tip of toes(f.rig)) expect(Math.abs(tip.y)).toBeLessThan(0.01);
      expect(Math.abs(hips(f) - crouchedHips)).toBeLessThan(0.02);
      expect(at(f.rig, f.rig.head).y).toBeLessThan(crouchedHead);
      // Bent forward as in the clip, not upright.
      expect(tilt(f.rig)).toBeGreaterThan(20);
      expect(tilt(f.rig)).toBeLessThan(30);
    }
  });

  it("the knees point the way it faces, not aside as in the clip", () => {
    const { rig } = ((f) => (hide(f, 2), f))(held("man", 0, "rifle"));
    const knees = at(rig, rig.kneeL).add(at(rig, rig.kneeR)).subtract(at(rig, rig.legL)).subtract(at(rig, rig.legR));
    expect((Math.abs(Math.atan2(knees.x, knees.z)) * 180) / Math.PI).toBeLessThan(CHEST);
  });

  it.each(FIGURES.flatMap(([who, i]) => GUNS.map((gun) => [who, i, gun] as const)))("%s in idle %s with a %s stands up out of it facing ahead, from the crouch's height", (who, i, gun) => {
    const f = held(who, i, gun);
    hide(f, 1.5);
    const low = hips(f);
    const hold = gun === "rifle" ? 11.5 : 0;
    // The same figure had it never hidden: its idle looks round and sways as it stands.
    const free = held(who, i, gun);
    for (let t = DT; t < 1.5; t += DT) free.frame(0, 0, {}, 0);
    const stands = hips(free) - low;
    let was = joints(f.rig);
    // Up with the simulation's crouch (G-2120): its own 1.2 s had the figure on its haunches while it fired over the cover.
    for (let t = DT; t < CROUCH; t += DT) {
      const crouch = 1 - t / CROUCH;
      step(f, 1 - t / EXIT, crouch);
      free.frame(0, 0, {}, 0);
      expect(Math.abs(facing(f.rig, f.rig.body) - hold)).toBeLessThan(CHEST);
      expect(Math.abs(facing(f.rig, f.rig.head))).toBeLessThan(4 + Math.abs(facing(free.rig, free.rig.head)));
      // A foot off the ground hangs its toes down to it, not through it.
      toes(f.rig).forEach((tip, k) => {
        if (toesUp(f.rig)[k]! > -0.01) return;
        expect(tip.y).toBeGreaterThan(-0.01);
        expect(tip.y).toBeLessThan(0.05);
      });
      // As far up as the crouch is, give or take a tenth of the way and the idle's sway.
      expect(Math.abs((hips(f) - low) / stands - (1 - crouch)), `at crouch ${crouch.toFixed(2)}`).toBeLessThan(0.15);
      // The way in's last frame gives way to standing with no jump.
      const now = joints(f.rig);
      expect(furthest(now, was)).toBeLessThan(0.08);
      was = now;
    }
    step(f, 0.2, 0);
    free.frame(0, 0, {}, 0);
    expect(Math.abs(hips(f) - hips(free))).toBeLessThan(0.02);
  });

  it.each(FIGURES)("%s in idle %s: on the way in and out a foot stays on the ground and no joint jumps", (who, i) => {
    const f = held(who, i, "rifle");
    let was = joints(f.rig);
    let turned = [...toesUp(f.rig)];
    const look = (): void => {
      const now = joints(f.rig);
      expect(furthest(now, was)).toBeLessThan(0.15);
      expect(Math.abs(f.foot())).toBeLessThan(0.02);
      // The toes turn on the ankles no faster than 10° a frame.
      expect(Math.max(...toesUp(f.rig).map((a, k) => Math.abs(a - turned[k]!)))).toBeLessThan(0.175);
      turned = [...toesUp(f.rig)];
      was = now;
    };
    hide(f, 1.5, look);
    for (let t = DT; t < EXIT; t += DT) {
      step(f, 1 - t / EXIT, Math.max(0, 1 - t / CROUCH));
      look();
    }
    for (let t = 0; t < 1.5; t += DT) {
      step(f, null, 0);
      look();
    }
  });
});
