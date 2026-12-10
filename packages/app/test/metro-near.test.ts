import { readFileSync, writeFileSync } from "node:fs";
import { METRO_STATION_IDS } from "@seki/core";
import { CAPSULE_DOOR } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { metroNear } from "../src/presenters/metro-map";
import { metroNearTable, nearPointsFromContent } from "./fixtures/metro-near";

/*
 * What the metro's kiosk names near a station, baked (ADR-0115 B3c5c3b, the curator's W6 before B3c5c3): the table is
 * what the game's actors give over the whole city's content, so the kiosk names the same things as when it read them
 * (and the module loads without the chunks' content, `import-over-ring.test.ts`). `CITY_MAP_BAKE=write`
 * (`pnpm map:bake`) writes the table again.
 */

const TABLE = new URL("../src/metro-near.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

describe("what is near the metro's stations, baked (ADR-0115 B3c5c3b)", () => {
  it("is the table the game's actors give over the whole city's content", () => {
    const points = nearPointsFromContent();
    const text = metroNearTable(points);
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the actors and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    expect(points.filter((p) => p.kind === "contract").length).toBeGreaterThanOrEqual(3);
    expect(points.filter((p) => p.kind === "shop").length).toBeGreaterThan(3);
    if (WRITE) return;
    // The kiosk's card of every station as the actors' places give it.
    const all = [...points, { kind: "hideout" as const, label: "metro.near.hideout" as const, x: CAPSULE_DOOR.at.x, z: CAPSULE_DOOR.at.z }];
    for (const id of METRO_STATION_IDS) expect(metroNear(id), id).toEqual(metroNear(id, all));
  });
});
