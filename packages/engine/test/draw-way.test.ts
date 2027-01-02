import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import type { CharacterRig } from "../src/renderer/character-rig";
import { type DrawWay, fallsBack, mayTakeNext, putsAwayFirst, reachesForWeapon, takeNext } from "../src/renderer/draw-reach";
import { handWay } from "../src/renderer/hand-way";
import { DT, type Shown, reacher } from "./draw-stage";

/*
 * The ways of the hand to a weapon and up with it (ADR-0132 E14j), on arms with Seki's measures: on the grip as the weapon
 * changes its place, nothing jumps from a picture to the next, and the ways are the ones the user accepted on film.
 */

/** How much less the baton points up over the raised thigh than standing, two thirds of the draw in. */
const LATER = 0.57;
const WAYS: readonly DrawWay[] = ["hip", "back", "shoulder", "belt"];
const most = (rows: readonly Shown[], of: (s: Shown) => Vector3): number => Math.max(...rows.slice(1).map((s, i) => Vector3.Distance(of(s), of(rows[i]!))));
const cm = (v: Vector3): number[] => v.asArray().map((x) => x * 100);

/** The fist, the elbow and the left wrist (cm) and where the barrel points (hundredths) at these of the 24 steps of a draw. */
const STEPS = [2, 5, 8, 11, 13, 15, 17, 19, 21, 23] as const;
const ROAD: Readonly<Record<DrawWay, readonly (readonly number[])[]>> = {
  hip: [
    [22.2, 89.9, 24.2, 20.2, 110.9, 0, 21, -98, 0, -23.6, 89.1, -3.3],
    [26.7, 88.3, 1.4, 25.9, 117.2, -11.4, 21, -98, 0, -23.6, 89.1, -3.3],
    [24.4, 93.8, -1.4, 27.4, 121.8, -14.6, 21, -98, 0, -23.6, 89.1, -3.3],
    [19.5, 98.2, -1.4, 28, 123.5, -15.1, 21, -98, 0, -23.6, 89.1, -3.3],
    [20.3, 98.4, -0.3, 28.3, 123.4, -14.7, 21, -98, 1, -23.6, 89.1, -3.3],
    [27.1, 99.7, 2.7, 28.2, 124.5, -15.5, 23, -97, 8, -23.6, 89.1, -3.3],
    [30.1, 101.7, 7.8, 25.8, 120.9, -15.5, 23, -95, 20, -23.6, 89.1, -3.3],
    [27.8, 101.5, 19, 25.2, 115.1, -8.7, 22, -91, 35, -23.6, 89.1, -3.3],
    [22.2, 98.8, 29, 22.7, 111.9, 0, 18, -82, 54, -23.6, 89.1, -3.3],
    [19, 94.3, 32.8, 18.6, 111.3, 5.6, 12, -68, 72, -23.6, 89.1, -3.3],
  ],
  back: [
    [29.6, 82.5, 7.1, 21.9, 111.6, -1, 55, -80, 22, -23.1, 89, 3.3],
    [25.7, 89.6, -9.1, 29.1, 116.6, 0.6, 55, -80, 22, -23.1, 89, 3.3],
    [8.4, 105.8, -17, 29.5, 116.9, -1.8, 55, -80, 22, -23.1, 89, 3.3],
    [-8.8, 110.8, -16, 18.8, 113.4, -11.6, 55, -80, 22, -23.1, 89, 3.3],
    [-8.9, 111.5, -16, 18.7, 113.4, -11.6, 57, -79, 21, -25, 89.4, 3.3],
    [4.8, 114, -22.4, 25.9, 113.9, -3.1, 66, -71, 25, -25, 89.4, 3.3],
    [32.5, 122.4, -18.6, 18.2, 110.5, 2, 60, -66, 45, -25, 89.4, 3.3],
    [34.3, 126.4, 12.9, 18.2, 110.5, -3.9, 27, -72, 64, -23, 91.7, 15.3],
    [5.9, 118, 23.7, 21.5, 111.4, 0.3, -25, -71, 66, -17.2, 98.3, 27],
    [-3.6, 111.6, 26.2, 18.9, 112.2, 7.6, -69, -49, 53, -20.1, 108.7, 32.9],
  ],
  shoulder: [
    [37.7, 97.9, 17.7, 29.3, 117, -3.7, -76, -65, -3, -30.9, 100.5, 23],
    [45.4, 95.8, 9.4, 31.6, 120.8, 4.7, -76, -65, -3, -30.9, 100.5, 23],
    [40.2, 118.4, -7.6, 29.8, 138.6, 13.1, -76, -65, -3, -30.9, 100.5, 23],
    [21.3, 134.6, -12.1, 26.5, 147.1, 9.9, -76, -65, -3, -30.9, 100.5, 23],
    [21.1, 137.3, -12, 27.9, 145.1, 10.7, -76, -65, -3, -30.9, 100.5, 23],
    [34, 148.1, -11.7, 31.6, 133.2, 12.2, -84, -44, -32, -30.9, 100.5, 23],
    [48.2, 143, -6.6, 30.7, 120, 6, -52, -19, -84, -30.9, 100.5, 23],
    [53.7, 126.6, 5.2, 25.9, 114, 2.3, -23, -17, -96, -30.9, 100.5, 23],
    [44.8, 109.4, 16.4, 20.6, 111.1, -0.3, -23, 14, -96, -30.9, 100.5, 23],
    [37.9, 100.3, 18.9, 23.6, 112.7, -4.3, -40, 72, -56, -30.9, 100.5, 23],
  ],
  belt: [
    [36, 98.4, 18.8, 29.7, 117.6, -3.4, -6, -100, 0, -30.9, 100.5, 23],
    [17.1, 99, 25.1, 30.2, 120.2, 9.6, -6, -100, 0, -30.9, 100.5, 23],
    [-11.5, 101, 19.3, 14.4, 114.6, 25.7, -6, -100, 0, -30.9, 100.5, 23],
    [-21.5, 96.9, 3.3, -3.9, 112.7, 24.5, -6, -100, 0, -30.9, 100.5, 23],
    [-21.8, 96.6, 4.4, -3.9, 113.2, 25.1, 0, -99, 13, -30.9, 100.5, 23],
    [-17, 98.8, 21.4, 6.6, 115.4, 29.2, 33, -62, 72, -30.9, 100.5, 23],
    [0.4, 100.6, 29.7, 20.9, 119.9, 24.8, 42, 22, 88, -30.9, 100.5, 23],
    [19.7, 102.3, 29.2, 30.5, 122.5, 12.2, 17, 83, 53, -30.9, 100.5, 23],
    [32.6, 100.8, 21.3, 32.1, 120.7, 0.3, -14, 98, 11, -30.9, 100.5, 23],
    [37.5, 99.7, 18.8, 27.7, 115.7, -4.7, -34, 93, -14, -30.9, 100.5, 23],
  ],
};

describe("the hand on its way to a weapon and back (ADR-0132 E14j)", () => {
  it.each(WAYS)("%s: on the grip, 4 cm at most, in the picture where the weapon changes its place", (way) => {
    const { up, down } = reacher(way).both();
    const taken = up.findIndex((s) => s.drawn >= 0.5);
    const left = down.findIndex((s) => s.drawn < 0.5);
    for (const s of [up[taken]!, down[left - 1]!]) {
      expect(Vector3.Distance(s.fist, s.stowedGrip)).toBeLessThan(0.04);
      expect(Vector3.Distance(s.at, up[0]!.at)).toBeLessThan(0.005);
    }
  });

  it.each(WAYS)("%s: nothing jumps, and the weapon goes with the hand", (way) => {
    const { up, down } = reacher(way).both();
    for (const rows of [up, down]) {
      expect(most(rows, (s) => s.fist)).toBeLessThan(0.19);
      expect(most(rows, (s) => s.elbow)).toBeLessThan(0.14);
      expect(most(rows, (s) => s.at)).toBeLessThan(0.18);
      for (const s of rows) if (s.drawn >= 0.5) expect(Vector3.Distance(s.fist, s.grip)).toBeLessThan(0.04);
    }
  });

  it("is the same way back", () => {
    for (const way of WAYS) {
      const { up, down } = reacher(way).both();
      down.slice(0, -1).forEach((s, i) => expect(Vector3.Distance(s.fist, up[23 - i]!.fist), `${way} ${s.drawn}`).toBeLessThan(0.002));
    }
  });

  it.each(WAYS)("%s: goes the way accepted on film, within half a centimetre", (way) => {
    const { up } = reacher(way).both();
    STEPS.forEach((step, k) => {
      const { fist, elbow, barrel, left } = up[step]!;
      [...cm(fist), ...cm(elbow), ...cm(barrel), ...cm(left)].forEach((x, j) => {
        const was = ROAD[way][k]![j]!;
        expect(Math.abs(x - was), `step ${step}, number ${j}: ${x.toFixed(1)}, was ${was}`).toBeLessThan(j >= 6 && j < 9 ? 1.5 : 0.5);
      });
    });
  });

  it("the shoulder and the chest go along for the baton alone, most on the grip, and are back with it in hand", () => {
    for (const way of ["hip", "back", "shoulder"] as const) for (const s of reacher(way).both().up) expect([s.out, s.chest]).toEqual([null, 0]);
    const { up } = reacher("belt").both();
    expect(up[12]!.chest).toBeCloseTo(0.34, 2);
    expect(up[12]!.out!.slide.asArray()).toEqual([-0.035, -0.035, 0.055].map((x) => expect.closeTo(x, 3)));
    expect(2 * Math.acos(up[12]!.out!.turn.w)).toBeCloseTo(0.8, 2);
    expect(up[12]!.out!.turn.y).toBeLessThan(0);
    for (const s of [up[1]!, up[23]!]) {
      expect(s.chest).toBeLessThan(0.02);
      expect(s.out?.slide.length() ?? 0).toBeLessThan(0.005);
    }
  });

  it("over a raised thigh the baton comes up higher and turns later, and standing it does not", () => {
    const standing = reacher("belt").both().up;
    const crouch = reacher("belt");
    crouch.raise(0.8);
    const { up } = crouch.both();
    const higher = (i: number): number => up[i]!.fist.y - standing[i]!.fist.y;
    // On the grip the hand is where the weapon is.
    expect(Math.abs(higher(12))).toBeLessThan(0.002);
    expect(higher(15)).toBeGreaterThan(0.05);
    expect(higher(15)).toBeLessThan(0.09);
    expect(higher(9)).toBeGreaterThan(0.03);
    expect(Math.abs(higher(22))).toBeLessThan(0.01);
    const later = standing[16]!.barrel.y - up[16]!.barrel.y;
    expect(later).toBeGreaterThan(LATER - 0.06);
    expect(later).toBeLessThan(LATER + 0.06);
    const back = reacher("belt");
    back.raise(-0.8);
    expect(back.both().up[15]!.fist.equalsWithEpsilon(standing[15]!.fist, 1e-4)).toBe(true);
  });
});

describe("a draw that something cuts short (ADR-0132 E14j)", () => {
  /** Eight frames from `drawn` on with the arm taken, the draw going on or back by `step` a frame. */
  const taken = (way: DrawWay, take: (rig: ReturnType<typeof reacher>["rig"]) => void, step = 1 / 24) => {
    const r = reacher(way);
    for (let i = 0; i <= 14; i++) r.frame(i / 24);
    const rows = [r.frame(15 / 24)];
    take(r.rig);
    for (let i = 1; i <= 16; i++) rows.push(r.frame(Math.min(0.999, Math.max(0, 15 / 24 + i * step))));
    return { r, rows };
  };

  it.each(WAYS)("%s: struck, the arm goes over to the stagger and the weapon with it, without a jump, in a quarter of a second", (way) => {
    const { rows } = taken(way, (rig) => void (rig.stagger = 1));
    expect(most(rows, (s) => s.fist)).toBeLessThan(0.12);
    expect(most(rows, (s) => s.at)).toBeLessThan(0.16);
    const own = reacher(way).frame(1);
    expect(Vector3.Distance(rows[8]!.fist, own.fist)).toBeGreaterThan(0.015);
    expect(Vector3.Distance(rows[14]!.fist, own.fist)).toBeLessThan(0.005);
  });

  it("a baton struck with just out of its loop turns in the fist a fifth of a second after the hand sets off: sooner, it went through the thigh", () => {
    const r = reacher("belt");
    for (let i = 0; i <= 13; i++) r.frame(i / 24);
    const out = r.frame(13 / 24).inHand;
    r.rig.stagger = 1;
    const turned = Array.from({ length: 14 }, (_, i) => Math.acos(Math.min(1, Vector3.Dot(r.frame(Math.min(0.999, (14 + i) / 24)).inHand, out))));
    expect(turned[3]!).toBeLessThan(0.02);
    expect(turned[6]!).toBeGreaterThan(0.2);
    expect(turned[6]!).toBeLessThan(0.5);
    expect(turned[13]!).toBeGreaterThan(1.3);
  });

  it("another weapon taken on the way: the hand goes on from where it is, and is on that one's way a tenth of a second later", () => {
    const r = reacher("hip");
    for (let i = 24; i >= 8; i--) r.frame(i / 24);
    const last = r.frame(8 / 24);
    takeNext(r.rig);
    r.takes("belt");
    const rows = [last, ...Array.from({ length: 10 }, () => r.frame(8 / 24))];
    expect(most(rows, (s) => s.fist)).toBeLessThan(0.15);
    const own = reacher("belt").frame(8 / 24).fist;
    expect(Vector3.Distance(rows[4]!.fist, own)).toBeGreaterThan(0.03);
    expect(Vector3.Distance(rows[7]!.fist, own)).toBeLessThan(0.005);
  });

  it("puts one away for another only with the arm its own, the weapon out and no hurry; takes the next with the hand off the first", () => {
    const { rig } = reacher("hip");
    const states: readonly [Partial<CharacterRig>, boolean][] = [[{}, true], [{ drawn: 0.5 }, true], [{ drawn: 0.49 }, false], [{ drawTarget: false }, false], [{ snapDraw: true }, false], [{ handsBusy: true }, false], [{ stagger: 0.1 }, false], [{ knockout: 0.1 }, false], [{ climbBlend: 0.015 }, true], [{ climbBlend: 0.025 }, false], [{ dying: 0 }, false]];
    for (const [is, may] of states) {
      const was = { drawn: 1, drawTarget: true, snapDraw: false, handsBusy: false, stagger: 0, knockout: 0, climbBlend: 0, dying: null };
      expect(putsAwayFirst(Object.assign(rig, was, is)), JSON.stringify(is)).toBe(may);
    }
    const next: readonly [Partial<CharacterRig>, boolean][] = [[{}, false], [{ drawn: 0.35 }, false], [{ drawn: 0.33 }, true], [{ aimHold: 0.1 }, true], [{ snapDraw: true }, true], [{ drawTarget: false }, true], [{ stagger: 0.1 }, true]];
    for (const [is, may] of next) {
      const was = { drawn: 0.8, aimHold: 0, drawTarget: true, snapDraw: false, handsBusy: false, stagger: 0, knockout: 0, climbBlend: 0, dying: null };
      expect(mayTakeNext(Object.assign(rig, was, is)), JSON.stringify(is)).toBe(may);
    }
  });

  it("one killed on the way takes the shoulder and the chest back as it falls, in a quarter of a second", () => {
    const r = reacher("belt");
    for (let i = 0; i <= 12; i++) r.frame(i / 24);
    expect(fallsBack(r.rig, DT)).toBeNull();
    r.rig.dying = 0;
    expect(reachesForWeapon(r.rig, DT)).toBe(false);
    const left = Array.from({ length: 16 }, () => fallsBack(r.rig, DT));
    expect(left[0]!.chest).toBeGreaterThan(0.32);
    expect(left[6]!.chest).toBeGreaterThan(0.1);
    expect(left[6]!.chest).toBeLessThan(0.24);
    expect(left[6]!.shoulder!.slide.length()).toBeLessThan(left[0]!.shoulder!.slide.length() * 0.7);
    expect(left[14]).toBeNull();
  });

  it("on a ladder the weapon goes back to its place first, and the figure is told so", () => {
    const { r, rows } = taken("back", (rig) => void (rig.climbBlend = 0.9), -1 / 24);
    expect(most(rows.slice(0, 4), (s) => s.at)).toBeLessThan(0.16);
    const again = reacher("back");
    for (let i = 0; i <= 15; i++) again.frame(i / 24);
    expect(handWay(again.rig).reaching).toBe("way");
    again.rig.climbBlend = 0.9;
    again.frame(14 / 24);
    expect(handWay(again.rig).reaching).toBe("back");
    again.frame(11 / 24);
    expect(handWay(again.rig).reaching).toBeUndefined();
    expect(r.rig.drawn).toBe(0);
  });
});
