import { describe, expect, it } from "vitest";
import { HEAT_REPORT_COOLDOWN, HEAT_SEARCH_SECONDS, NO_HEAT, POLICE_SHOT_HEAT, POLICE_SHOT_RADIUS, policeShot, reportCrime } from "../src";

/* A shot of hers at Tessen's patrol car or near it (ADR-0116 §5 point 5, stage 6): `policeShot` in `core/crime`. */

const at = { x: 3, y: 0, z: -4 };

describe("Tessen's patrol car hears her shot (ADR-0116 stage 6)", () => {
  it("heard within 30 m: heat 1 with Tessen hunting and contact where she is, with no crime", () => {
    expect([POLICE_SHOT_RADIUS, POLICE_SHOT_HEAT]).toEqual([30, 1]);
    const heat = policeShot(NO_HEAT, at);
    expect(heat).toEqual({ level: 1, faction: "tessen", searching: false, lastKnown: at, searchLeft: HEAT_SEARCH_SECONDS[1], cooldown: HEAT_REPORT_COOLDOWN });
    expect(heat.lastKnown).not.toBe(at);
  });

  it("Tessen already hunting her: contact where she is, the search over, the level kept", () => {
    const hunt = { ...reportCrime(NO_HEAT, "murder", "tessen", { x: 0, y: 0, z: 0 }), searching: true, searchLeft: 3 };
    expect(policeShot(hunt, at)).toMatchObject({ level: 2, faction: "tessen", searching: false, lastKnown: at, searchLeft: HEAT_SEARCH_SECONDS[2] });
  });

  it("another security hunting her: its hunt stays its own", () => {
    const hebi = reportCrime(NO_HEAT, "gunfire", "hebi", { x: 0, y: 0, z: 0 });
    expect(policeShot(hebi, at)).toBe(hebi);
  });
});
