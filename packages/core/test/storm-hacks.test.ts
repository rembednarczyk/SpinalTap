import { describe, expect, it } from "vitest";
import { QUICKHACKS, QUICKHACK_IDS, STORM_HACK_RAM, WEATHER_IDS, hackCost, stormJamsHacks, typicalWeather } from "../src";

describe("the storm jams the hacks (ADR-0112, fourth effect)", () => {
  it("only the storm jams them, the rain and the fog do not", () => {
    expect(WEATHER_IDS.filter((id) => stormJamsHacks(typicalWeather(id)))).toEqual(["storm"]);
  });

  it("a storm puts a RAM on every quickhack, the ICEpick takes it back off", () => {
    for (const id of QUICKHACK_IDS) {
      expect(hackCost(id, false, true)).toBe(QUICKHACKS[id].ram + STORM_HACK_RAM);
      expect(hackCost(id, true, true)).toBe(QUICKHACKS[id].ram);
      expect(hackCost(id, false)).toBe(QUICKHACKS[id].ram);
    }
  });
});
