import { hm } from "@seki/core";
import { type StageAct, stageShow } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { feedCkStage } from "../src/presenters/ck-stage-feed";

/** What is on before Centrum Kultury goes to its view each frame (ADR-0111 stage 3a): the programme's acts at the game's clock. */

const DAY = 86400;
const at = (day: number, hour: number) => ({ seed: 11, clock: { seconds: (day - 1) * DAY + hm(hour, 0) * 60 } });

const fed = (sim: ReturnType<typeof at>): readonly StageAct[] | null => {
  let got: readonly StageAct[] | null | undefined;
  feedCkStage({ set: (acts) => void (got = acts) }, sim);
  return got!;
};

describe("the feed of the square before Centrum Kultury (ADR-0111 stage 3a)", () => {
  it("hands the view the programme's acts by the clock: the cinema in its evenings, nothing at night", () => {
    let cinema = 0;
    for (let day = 1; day <= 20; day++) {
      for (const hour of [9, 15, 21]) expect(fed(at(day, hour))).toEqual(stageShow(11, at(day, hour).clock)!.acts);
      if (fed(at(day, 21))!.includes("cinema")) cinema++;
      expect(fed(at(day, 15))!.includes("cinema")).toBe(false);
      // The day's first hours have nothing on: no film, no stage light.
      expect(fed(at(day, 3))).toBeNull();
      expect(fed(at(day, 7))).toBeNull();
    }
    expect(cinema).toBeGreaterThan(0);
    expect(cinema).toBeLessThan(20);
  });
});
