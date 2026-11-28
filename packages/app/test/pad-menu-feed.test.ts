import { describe, expect, it } from "vitest";
import { createPadAimFeed, feedPadMenu } from "../src/pad-menu-feed";

/** The pad's menu keys on their way to the UI (ADR-0107). */

const target = (state: { inControl: boolean; paused: boolean }) => {
  const log: string[] = [];
  return {
    log,
    t: { inControl: () => state.inControl, paused: () => state.paused, pause: () => log.push("pause"), resume: () => log.push("resume"), press: (key: string, code: string) => log.push(`${key}/${code}`) },
  };
};

describe("the pad's menu keys (ADR-0107)", () => {
  it("reach the UI as keyboard keys while a menu or a conversation is up", () => {
    const { log, t } = target({ inControl: false, paused: false });
    feedPadMenu(["down", "confirm", "back", "nextTab", "prevTab"], t);
    expect(log).toEqual(["ArrowDown/ArrowDown", "Enter/Enter", "Escape/Escape", "]/BracketRight", "[/BracketLeft"]);
  });

  it("stay with the game while the player plays; Start pauses, and resumes from the pause", () => {
    const playing = target({ inControl: true, paused: false });
    feedPadMenu(["confirm", "down", "start"], playing.t);
    expect(playing.log).toEqual(["pause"]);
    const paused = target({ inControl: false, paused: true });
    feedPadMenu(["start"], paused.t);
    expect(paused.log).toEqual(["resume"]);
  });

  it("hands the stick's angle to the wheel only in a conversation, once per real turn and once at rest", () => {
    const sent: (number | null)[] = [];
    const feed = createPadAimFeed((a) => sent.push(a));
    feed(false, 40);
    feed(true, 40);
    feed(true, 41.5);
    feed(true, 60);
    feed(true, null);
    feed(true, null);
    feed(false, 30);
    expect(sent).toEqual([40, 60, null]);
  });
});
