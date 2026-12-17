import { type Contract, type DomainState, type ItemInstance } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GENZO_SPOT, type Simulation, ground } from "../src";
import { warningOf } from "../src/systems/police-armed";
import { armedSim, byKey, standInFront, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";
import { record } from "./strike-helpers";

/*
 * The weapon warning of ADR-0116 stage 8d1 in a building of Tessen on a contract (G-1442): the data from the Tessen
 * office of W-3 (seed 8), she in Tessen's uniform with the pistol in hand, 8 m in front of the door guard. While her
 * disguise holds he sees a colleague and his meter fills (a drawn weapon is a forbidden act, ADR-0033); his warning
 * then would give him away before the stealth AI found her out. He warns only once his meter has seen through her.
 */

const toGenzo = (sim: Simulation): void => {
  teleportPlayer(sim, ground(GENZO_SPOT.x + 0.4, GENZO_SPOT.z - 2), 0);
  sim.step();
};

const uniform = (d: DomainState): DomainState => {
  const piece: ItemInstance = { uid: "i9", def: "tessen_uniform", rarity: "common", condition: 100 };
  const inventory = { ...d.inventory, items: [...d.inventory.items, piece], nextUid: d.inventory.nextUid + 1 };
  return { ...d, inventory, equipment: { ...d.equipment, torso: "i9" } };
};

/** The office job taken, she in uniform with the pistol in hand before its door guard; Tessen at `tessen`. */
const inTheOffice = (tessen: number) => {
  const sim = armedSim({ seed: 8, crowd: "off", traffic: "off" });
  toGenzo(sim);
  sim.enqueue({ type: "accept-contract", kind: "infiltrate" });
  sim.step();
  const c = sim.domain.contracts.active as Contract;
  expect(c).toMatchObject({ kind: "infiltrate", siteId: "tessen_office" });
  patchDomain(sim, (d) => uniform({ ...d, reputation: { ...d.reputation, tessen } }));
  const door = byKey(sim, `${c.id}-g1`)!;
  standInFront(sim, door, 8);
  const warnings = record(sim, "PoliceWarning");
  sim.step();
  expect(sim.domain.disguise).toEqual({ role: "tessen_guard", blown: false });
  return { sim, door, warnings };
};

/**
 * Steps while her disguise holds (his meter below full), at most `n`, each with no warning given yet; the steps taken. The
 * step his meter fills in is the last: from then on he has found her out.
 */
const whileUnseen = (sim: Simulation, door: { ai?: { suspicion?: number } }, warnings: readonly unknown[], n = 600): number => {
  let i = 0;
  for (; i < n && !sim.domain.disguise.blown; i++) {
    sim.step();
    if (sim.domain.disguise.blown) break;
    expect(door.ai?.suspicion ?? 0).toBeLessThan(1);
    expect(warnings).toEqual([]);
  }
  return i;
};

describe("the weapon warning on a contract in Tessen's building (G-1442)", () => {
  it("Tessen friendly: no warning while his meter fills; seen through, he warns", () => {
    const { sim, door, warnings } = inTheOffice(20);
    expect(whileUnseen(sim, door, warnings)).toBeGreaterThan(5);
    expect(sim.domain.disguise.blown).toBe(true);
    for (let i = 0; i < 30 && !warningOf(sim.domain.flags); i++) sim.step();
    expect(warnings).toEqual([expect.objectContaining({ by: door.id, warning: "weapon" })]);
  });

  it("Tessen neutral: no warning before his meter fills, and after it he fights, he does not warn", () => {
    const { sim, door, warnings } = inTheOffice(0);
    expect(whileUnseen(sim, door, warnings)).toBeGreaterThan(5);
    expect(sim.domain.disguise.blown).toBe(true);
    for (let i = 0; i < 240; i++) sim.step();
    expect(door.ai?.alerted).toBe(true);
    expect(warnings).toEqual([]);
  });
});
