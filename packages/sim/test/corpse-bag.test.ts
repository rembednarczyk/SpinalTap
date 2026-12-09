import { describe, expect, it } from "vitest";
import { CARRY_PROMPT } from "../src";
import { input, teleportPlayer } from "./helpers";
import { besideHer, expectCorpse, gangerAt, kills, plac, withSmg } from "./corpse-scenes";

/*
 * ADR-0119 E1: an enemy's corpse lies on and its bag stays on the ground until stage E3, so the two
 * must not share a spot: a bag under the body loses every tie to it ("Pick up"), and the bag could
 * not be searched without carrying the body off. Past the body as she saw it die, as the bag of one
 * knocked out lies (G-918): from her side the body's key, round it the bag's.
 */

const FIRE = input({ fire: true, lookPitch: 0 });

describe("a dead enemy's bag beside its corpse (ADR-0119 E1)", () => {
  it("lies 0.8 m past the body as she saw it die: from her side Pick up, past it Search", () => {
    const sim = plac(withSmg);
    sim.step();
    const g = gangerAt(sim, 4300, besideHer(sim, 0, 5));
    const killed = kills(sim);
    for (let i = 0; i < 60 && sim.world.has(g); i++) sim.step(FIRE);
    const body = expectCorpse(sim, g, "shot", killed).position;
    const bag = sim.domain.loot.containers.find((c) => c.key === `loot:${g.key}`)!.position;
    expect(bag.x).toBeCloseTo(body.x, 5);
    expect(bag.z - body.z).toBeCloseTo(0.8, 5);

    teleportPlayer(sim, { ...body, z: body.z - 1 });
    sim.step();
    expect(sim.session.focusPrompt).toBe(CARRY_PROMPT);

    teleportPlayer(sim, { ...bag, z: bag.z + 1 });
    sim.step();
    expect(sim.session.focusPrompt).toBe("prompt.loot");
  });
});
