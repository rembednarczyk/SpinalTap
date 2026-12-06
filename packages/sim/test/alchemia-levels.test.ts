import { describe, expect, it } from "vitest";
import { P1_RAMP, P1_STAIR, p1RampTopOfGround, p1StairTopOfGround } from "../src/content/alchemia/parking";
import { PLAZA_TOP, plazaTopOfGround } from "../src/content/alchemia/front-plaza";

/*
 * Alchemia's levels taken off the map's ground, kept as numbers of the plan (ADR-0115 B3b3b2b): read at the import of
 * the front's storeys, nav, green and the crowd's modules, they would read the terrain there, and with it the chunks
 * 720 m round Alchemia. The plan's numbers are the ground's: a change of the terrain under them fails here, and the
 * number is changed with it (as `tables:check` holds the map's tables to their data).
 */
describe("Alchemia's levels as numbers of the plan, equal to the map's ground (ADR-0115 B3b3b2b)", () => {
  it("keeps the ramp's top, the stair house's floor and the square's podium at the ground's levels, to the bit", () => {
    expect([P1_RAMP.yTop, P1_STAIR.top, PLAZA_TOP]).toEqual([p1RampTopOfGround(), p1StairTopOfGround(), plazaTopOfGround()]);
  });
});
