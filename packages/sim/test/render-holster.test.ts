import { describe, expect, it } from "vitest";
import type { EffectDescriptor, EntityId, RenderPort } from "@seki/core";
import { RenderSync, Simulation } from "../src";
import { streetSim } from "./helpers";

/*
 * G-1324: a rig and the FPP camera start with the weapon drawn, and heard of the holster only from
 * `WeaponToggled`. A load or a respawn (the metro's arrival) built them anew and showed her gun out
 * though she had put it away. The picture gets the weapon's state with each character it brings in.
 */

/** What the port heard, in order: the camera attached to whom, and each weapon state of whom. */
const port = () => {
  const heard: string[] = [];
  const p = {
    spawn: () => {},
    updateTransform: () => {},
    despawn: () => {},
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: (id: EntityId) => heard.push(`camera ${id}`),
    playEffect: (e: EffectDescriptor) => {
      // Taken at once by the picture (`instant`): no holstering as she steps off the train.
      if (e.kind === "weapon") heard.push(`weapon ${e.entityId} ${e.drawn ? "drawn" : "holstered"}${e.instant ? "" : " animated"}`);
    },
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, heard };
};

const loaded = (sim: Simulation): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "g1324", ""))), undefined, "off", "off");

const withHolster = (holstered: boolean): Simulation => {
  const sim = streetSim({ seed: 7 });
  sim.player()!.combatant!.holstered = holstered;
  return sim;
};

describe("G-1324: the weapon's state survives a load and a change of place in the picture", () => {
  it("put away before the save: the loaded game shows it put away, after the camera is on her", () => {
    const sim = loaded(withHolster(true));
    expect(sim.player()!.combatant!.holstered).toBe(true);
    const { p, heard } = port();
    new RenderSync(p).sync(sim.world, 1);
    const id = sim.player()!.id;
    expect(heard).toContain(`weapon ${id} holstered`);
    expect(heard.indexOf(`weapon ${id} holstered`)).toBeGreaterThan(heard.indexOf(`camera ${id}`));
  });

  it("drawn before the save: drawn after the load, also for a camera left holstered by the game before", () => {
    const sim = loaded(withHolster(false));
    const { p, heard } = port();
    new RenderSync(p).sync(sim.world, 1);
    const id = sim.player()!.id;
    expect(heard.filter((h) => h.startsWith(`weapon ${id}`))).toEqual([`weapon ${id} drawn`]);
  });

  it("put away, off the street and back (the metro's ride): put away on arrival, once", () => {
    const sim = withHolster(true);
    const { p, heard } = port();
    const sync = new RenderSync(p);
    sync.sync(sim.world, 1);
    const player = sim.player()!;
    sim.world.remove(player);
    sync.sync(sim.world, 1);
    heard.length = 0;
    sim.world.add(player);
    sync.sync(sim.world, 1);
    sync.sync(sim.world, 1);
    expect(heard.filter((h) => h.startsWith(`weapon ${player.id}`))).toEqual([`weapon ${player.id} holstered`]);
  });
});
