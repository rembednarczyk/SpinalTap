import { describe, expect, it } from "vitest";
import { HEAT_REPORT_COOLDOWN, HEAT_SEARCH_SECONDS, NO_HEAT, patrolReaction, reportCrime, tickHeat, wantedSighting } from "../src";

/* Tessen's patrol seeing the player (ADR-0116 §5 point 2, stage 4): `wantedSighting` in `core/crime`. */

const at = { x: 3, y: 0, z: -4 };

describe("a patrol of Tessen sees her (ADR-0116 stage 4)", () => {
  it("reacts by Tessen's standing: hostile (≤ −50) wants her, wary (−11..−49) follows, the rest let her be", () => {
    expect([-100, -50].map(patrolReaction)).toEqual(["wanted", "wanted"]);
    expect([-49, -30, -11].map(patrolReaction)).toEqual(["follow", "follow", "follow"]);
    expect([-10, 0, 10, 49, 100].map(patrolReaction)).toEqual(["none", "none", "none", "none", "none"]);
  });

  it("hostile: heat 1 with Tessen hunting and contact where she is, with no crime", () => {
    const heat = wantedSighting(NO_HEAT, -50, at);
    expect(heat).toEqual({ level: 1, faction: "tessen", searching: false, lastKnown: at, searchLeft: HEAT_SEARCH_SECONDS[1], cooldown: HEAT_REPORT_COOLDOWN });
    // Its own copy of where she was.
    expect(heat.lastKnown).not.toBe(at);
  });

  it("wary and neutral: no heat", () => {
    expect(wantedSighting(NO_HEAT, -49, at)).toBe(NO_HEAT);
    expect(wantedSighting(NO_HEAT, -11, at)).toBe(NO_HEAT);
    expect(wantedSighting(NO_HEAT, 0, at)).toBe(NO_HEAT);
    expect(wantedSighting(NO_HEAT, 60, at)).toBe(NO_HEAT);
  });

  it("with the heat already up nothing changes, whoever hunts her; gone again, the next sighting brings it back", () => {
    const hebi = reportCrime(NO_HEAT, "murder", "hebi", { x: 0, y: 0, z: 0 });
    expect(wantedSighting(hebi, -80, at)).toBe(hebi);
    const searching = { ...wantedSighting(NO_HEAT, -80, at), searching: true };
    expect(wantedSighting(searching, -80, at)).toBe(searching);
    // Out of sight for the level's search the heat is gone, and a patrol seeing her again wants her again.
    const gone = tickHeat(searching, HEAT_SEARCH_SECONDS[1] + 0.1);
    expect(gone).toBe(NO_HEAT);
    expect(wantedSighting(gone, -80, at).level).toBe(1);
  });
});
