import { describe, expect, it } from "vitest";
import { type Car, type CarScene, R, besideCar } from "./push-player-scene";
import { press } from "./strike-helpers";

/*
 * Where she gets out of a car hemmed in (ADR-0136 stage 1): never into another car (G-1088), and out by its
 * front, its rear or past the car beside it when both its sides are shut (G-1972).
 */

/** She at the wheel of the first car presses the key and is out, or not; where she stands then in its frame. */
const getOut = (s: CarScene): { lat: number; fwd: number } | null => {
  s.sim.session.driving = s.car.id;
  s.sim.step();
  s.sim.step(press({ interact: true }));
  for (let i = 0; i < 300 && s.sim.session.carAct; i++) s.sim.step();
  return s.sim.session.driving === null ? s.local(s.sim.player()!.position) : null;
};
/** Another car's side `gap` metres off the first one's side (-1 its left). */
const beside = (s: CarScene, side: number, gap: number): Car => s.add(side * (2 * s.half.x + gap), 0);

describe("getting out of a car beside her others (G-1088)", () => {
  it("on the other side when another car of hers shuts the driver's, by the door when it leaves room for her", () => {
    // The spot is 0.7 m off the side, her body 0.38 m round it.
    const shut = besideCar();
    beside(shut, -1, 0.7 + R - 0.06);
    expect(getOut(shut)!.lat).toBeGreaterThan(shut.half.x + R);
    const open = besideCar();
    beside(open, -1, 0.7 + R + 0.06);
    expect(getOut(open)!.lat).toBeLessThan(-(open.half.x + R));
  });
});
