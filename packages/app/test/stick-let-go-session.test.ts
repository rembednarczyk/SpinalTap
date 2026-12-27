import { afterAll, beforeAll, expect, it } from "vitest";
import { shapeStick } from "../../engine/src/input/keymap";
import { went } from "../../engine/test/stance-rig";
import { type Held, closeRenderer, game, openRenderer } from "./melee-stage";

/*
 * A gamepad's stick let go over a few frames, the whole way (G-2070): the simulation goes as fast as the stick says in
 * each step, so its last bit of speed is less than any change of gait, and her ankle jumped 43 to 51 cm there.
 */

beforeAll(() => {
  openRenderer();
  // The first game takes as long to come up as all the starts of a case after it.
  game().end();
}, 20_000);
afterAll(closeRenderer);

/** The furthest a joint may go in a frame (m). */
const JUMP = 0.15;

it.each([["sprint", true, 4], ["sprint", true, 8], ["run", false, 3], ["run", false, 5]] as const)("her %s let go comes to a stand without a jump (sprint %s, %s frames)", (_, sprint, frames) => {
  const stick: Held[] = Array.from({ length: frames }, (_, k) => ({ moveZ: shapeStick(0, 1 - (k + 1) / frames, 0.12).y, sprint }));
  for (const more of [0, 6, 18, 30]) {
    const g = game();
    g.step(70 + more, { moveZ: 1, sprint });
    expect(Math.hypot(g.p.velocity!.x, g.p.velocity!.z)).toBeGreaterThan(sprint ? 5 : 3);
    went({ rig: g.rig(), frame: () => undefined, foot: () => 0 }, frames + 30, (k) => g.step(1, stick[k] ?? {}), (k, w) => {
      expect(Math.max(w.head, w.legs), `after ${70 + more} frames, frame ${k}`).toBeLessThan(JUMP);
      if (k > frames + 26) expect(Math.max(w.head, w.legs), `after ${70 + more} frames, frame ${k}`).toBeLessThan(0.02);
    });
    g.end();
  }
});

it("a jab thrown as her crouched walk stops goes over from the walk (G-2071): her ankle jumped half a metre in its first frame", () => {
  for (const more of [0, 9, 18, 27]) {
    const g = game();
    g.step(70 + more, { moveZ: 1, crouch: true });
    expect(Math.hypot(g.p.velocity!.x, g.p.velocity!.z)).toBeGreaterThan(1.5);
    went({ rig: g.rig(), frame: () => undefined, foot: () => 0 }, 24, (k) => g.step(1, { crouch: true, fire: k === 0 }), (k, w) => {
      if (k === 0) expect(g.rig().swing).not.toBeNull();
      expect(w.legs, `after ${70 + more} frames, frame ${k}`).toBeLessThan(0.235);
      expect(w.head, `after ${70 + more} frames, frame ${k}`).toBeLessThan(JUMP);
    });
    g.end();
  }
});
