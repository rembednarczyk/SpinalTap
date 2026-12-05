import { it } from "vitest";
import { METRO_STATION_IDS, WEATHER_IDS, createDomainState, metroRideSeconds, sceneMatches } from "@seki/core";
import { METRO_SCENES } from "@seki/narrative";
import { metroRideFacts } from "../src/controllers/metro-scenes";

it("counts", () => {
  const out: string[] = [];
  for (const a of METRO_STATION_IDS)
    for (const b of METRO_STATION_IDS) {
      if (a === b) continue;
      const s = metroRideSeconds(a, b);
      let min = 99;
      let max = 0;
      for (let hour = 0; hour < 24; hour++)
        for (const w of WEATHER_IDS) {
          const facts = metroRideFacts({ ...createDomainState(), clock: { seconds: hour * 3600 } }, a, b, s, w);
          const n = METRO_SCENES.filter((r) => r.minRide <= s && sceneMatches(r.when, facts)).length;
          min = Math.min(min, n);
          max = Math.max(max, n);
        }
      out.push(`${a}>${b} ${s}s min ${min} max ${max}`);
    }
  console.log(out.join("\n"));
});
