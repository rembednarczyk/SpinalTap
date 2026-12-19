import { describe, expect, it } from "vitest";
import { inBuilding as importedIn, nearestWall as importedWall } from "../../../packages/sim/src/content/lublin/places";
import { KOI_SITE } from "../../../packages/sim/src/content/lublin/sites";
import { GAME_PROPS } from "../../../packages/sim/src/content/street-props";
import { DRAWN_WALLS, inBuilding } from "./drawn-walls";
import { neonsOffWall } from "./neon-off-wall";

describe("the walls as the game draws them (G-191)", () => {
  it("takes a room's front where the game straightens it, not where the import has it", () => {
    // Neon Koi's front: the import's runs from z -93.6 to -94.4, the game's straight at -94 (the building south of it).
    expect(importedIn(312, KOI_SITE.front + 0.08)).toBe(true);
    expect(inBuilding(312, KOI_SITE.front + 0.08)).toBe(false);
    expect(inBuilding(312, KOI_SITE.front - 0.05)).toBe(true);
    // Away from the rooms both are one.
    for (const [x, z] of [[468, 124.2], [545, -74], [300, -60]] as const) expect(inBuilding(x, z)).toBe(importedIn(x, z));
  });

  it("finds the neons on the rooms' fronts on their walls, which the import's outline puts half in the building", () => {
    const fronts = GAME_PROPS.filter((p) => p.view.kind === "neon" && (p.view.label === "NEON KOI" || p.view.label === "KLINIKA"));
    expect(fronts).toHaveLength(2);
    expect(neonsOffWall(fronts, { inBuilding: importedIn, nearestWall: importedWall })).toHaveLength(2);
    expect(neonsOffWall(fronts, DRAWN_WALLS)).toEqual([]);
  });
});
