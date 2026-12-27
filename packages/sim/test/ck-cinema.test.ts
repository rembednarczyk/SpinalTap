import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { CINEMA_SEAT, SIM_HZ, STAGE_CHUNK, Simulation, cinemaShowKey, stageShow, stageStop } from "../src";
import type { Entity } from "../src";
import { collect, input, run, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";
import { SEAT_PROMPT, STAND_PROMPT, TICKET_EDDIES, TICKET_PROMPT } from "../src/world/cinema-seat";

/**
 * The outdoor cinema before Centrum Kultury (ADR-0111 §4, stage 2b2): its projectionist sells a
 * ticket, the player sits in her lounger of the audience, stands up with a step or the interact
 * key, and the end of the film stands her up too. A ticket holds for its show.
 */

const DAY = 86400;
const clockAt = (day: number, hour: number, minute = 0) => ({ seconds: (day - 1) * DAY + hm(hour, minute) * 60 });

const skipTo = (sim: Simulation, minute: number) => {
  const now = Math.floor((sim.clock.seconds % DAY) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

/** On to 21:00 of the first evening with the film on. */
const toCinema = (sim: Simulation) => {
  for (let i = 0; i < 10; i++) {
    skipTo(sim, hm(21));
    if (cinemaShowKey(sim.seed, sim.clock)) return;
    skipTo(sim, hm(9));
  }
  throw new Error("no film in ten days");
};

const projectionist = (sim: Simulation): Entity => [...sim.world].find((e) => e.passerby && e.chunk === STAGE_CHUNK && e.passerby.index === 0)!;

/** The evening's film on, the square's passers-by at their places, the player by the projectionist facing it. */
const atProjector = (sim: Simulation) => {
  toCinema(sim);
  teleportPlayer(sim, { x: -120, y: 0, z: -165 }, Math.PI);
  run(sim, 2);
  run(sim, 40 * SIM_HZ);
  const at = projectionist(sim).position;
  teleportPlayer(sim, { x: at.x, y: at.y, z: at.z + 1.2 }, Math.PI);
  run(sim, 2);
};

const offSeat = (sim: Simulation) => Math.hypot(sim.player()!.position.x - CINEMA_SEAT.at.x, sim.player()!.position.z - CINEMA_SEAT.at.z);

describe("the outdoor cinema's ticket and lounger (ADR-0111 stage 2b2)", () => {
  it("keeps the player's lounger free: no passer-by of the square is ever given it", () => {
    for (let day = 1; day <= 30; day++) {
      for (const hour of [9, 15, 20, 23]) {
        for (let index = 0; index < 6; index++) expect(stageStop(5, STAGE_CHUNK, index, clockAt(day, hour))?.spot.id).not.toBe(CINEMA_SEAT.id);
      }
    }
  });

  it("sells a ticket at the projector, seats her in her lounger and holds her there until she steps off", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    expect(projectionist(sim).interactable?.prompt).toBe(TICKET_PROMPT);
    expect(sim.session.focusPrompt).toBe(TICKET_PROMPT);
    const eddies = sim.domain.wallet.eddies;
    sim.step(input({ interact: true }));
    expect(sim.domain.wallet.eddies).toBe(eddies - TICKET_EDDIES);
    expect(offSeat(sim)).toBeLessThan(0.01);
    expect(sim.player()!.activity).toBe("sit");
    // Drawn facing the picture at once, not turning to it over the step (G-2119).
    expect(sim.player()!.prevYaw).toBe(CINEMA_SEAT.yaw);
    run(sim, 2);
    expect(sim.session.focusPrompt).toBe(STAND_PROMPT);
    // Seated, she stays put: five seconds of nothing, and a look round, do not move her.
    run(sim, 5 * SIM_HZ, input({ lookYaw: 0.01 }));
    expect(offSeat(sim)).toBeLessThan(0.01);
    expect(sim.player()!.activity).toBe("sit");
    // A step stands her up and walks her off.
    run(sim, SIM_HZ, input({ moveZ: 1 }));
    expect(sim.player()!.activity).toBeUndefined();
    expect(sim.session.street2.seated).toBeUndefined();
    expect(offSeat(sim)).toBeGreaterThan(0.5);
  });

  it("sits her down out of the sprint and the crouch she bought the ticket in: she sits, she does not run", () => {
    for (const held of [{ sprint: true, moveZ: 1 }, { crouch: true }]) {
      const sim = Simulation.create({ seed: 5 });
      atProjector(sim);
      run(sim, 3, input(held));
      sim.step(input({ ...held, interact: true }));
      expect(sim.player()!.activity).toBe("sit");
      run(sim, 3 * SIM_HZ);
      expect(sim.player()!.activity).toBe("sit");
      expect(sim.player()!.posture).toMatchObject({ sprinting: false, crouched: false, aiming: false });
      expect(sim.player()!.posture!.amount).toBe(0);
    }
  });

  it("ends what she was doing on her feet: out of a pull-up she sits in her lounger and stays there (G-1976)", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    const p = sim.player()!;
    const at = { ...p.position };
    p.mantle = { from: at, to: at, duration: 60, t: 0 };
    p.roll = { t: 0.1, dir: { x: 1, z: 0 }, cooldown: 2 };
    p.landing = 1;
    sim.step(input({ interact: true }));
    expect(p.activity).toBe("sit");
    run(sim, SIM_HZ);
    expect(p.activity).toBe("sit");
    expect(offSeat(sim)).toBeLessThan(0.01);
    expect([p.mantle, p.roll, p.landing]).toEqual([undefined, undefined, undefined]);
  });

  it("sells no seat to her in the air, where sitting down would take the fall off her (G-1974)", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    const eddies = sim.domain.wallet.eddies;
    const landed = collect<{ damage: number }>(sim, "Landed");
    const p = sim.player()!;
    p.position = { ...p.position, y: p.position.y + 8 };
    for (let i = 0; i < 3 * SIM_HZ && landed.length === 0; i++) {
      expect([sim.session.street2.seated, sim.domain.wallet.eddies]).toEqual([undefined, eddies]);
      sim.step(input({ interact: true }));
    }
    expect(landed[0]!.damage).toBeGreaterThan(0);
    // On the ground again the key is heard at once.
    expect(p.activity).toBe("sit");
    expect(sim.domain.wallet.eddies).toBe(eddies - TICKET_EDDIES);
  });

  it("holds her blow and her dash while she sits, and the attack held as she stands up till she lets go (G-1973, G-1975)", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    patchDomain(sim, (d) => ({ ...d, character: { ...d.character, cyberware: { skeleton: "kitsune_tendons" } }, equipment: { ...d.equipment, active: "melee" } }));
    run(sim, SIM_HZ);
    const swings = collect(sim, "MeleeSwing");
    const dashes = collect(sim, "Dashed");
    if (sim.player()!.combatant!.holstered) sim.step(input({ toggleWeapon: true }));
    run(sim, SIM_HZ);
    expect(sim.player()!.combatant).toMatchObject({ weapon: "fists", holstered: false, drawing: 0 });
    sim.step(input({ interact: true }));
    expect(sim.player()!.activity).toBe("sit");
    run(sim, SIM_HZ, input({ fire: true, dash: true }));
    expect(offSeat(sim)).toBeLessThan(0.01);
    // A step stands her up, before the blows of that very step.
    run(sim, 30, input({ fire: true, moveZ: 1 }));
    expect(sim.session.street2.seated).toBeUndefined();
    expect([swings.length, dashes.length]).toEqual([0, 0]);
    sim.step();
    sim.step(input({ fire: true, dash: true }));
    expect([swings.length, dashes.length]).toEqual([1, 1]);
  });

  it("seats her again for free in the same show, stands her up on the interact key, and wants a new ticket the next evening", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    const eddies = sim.domain.wallet.eddies;
    sim.step(input({ interact: true }));
    run(sim, 2);
    sim.step(input({ interact: true }));
    run(sim, 2);
    expect(sim.session.street2.seated).toBeUndefined();
    expect(sim.player()!.activity).toBeUndefined();
    // Back at the projector: her ticket holds, the seat is free.
    const at = projectionist(sim).position;
    teleportPlayer(sim, { x: at.x, y: at.y, z: at.z + 1.2 }, Math.PI);
    run(sim, 2);
    expect(sim.session.focusPrompt).toBe(SEAT_PROMPT);
    sim.step(input({ interact: true }));
    expect(sim.domain.wallet.eddies).toBe(eddies - TICKET_EDDIES);
    expect(sim.player()!.activity).toBe("sit");
    // The next evening's film is another show.
    sim.step(input({ moveZ: 1 }));
    skipTo(sim, hm(9));
    atProjector(sim);
    expect(sim.session.focusPrompt).toBe(TICKET_PROMPT);
  });

  it("stands her up when the film ends: nobody keeps her in the lounger", () => {
    const sim = Simulation.create({ seed: 5 });
    atProjector(sim);
    sim.step(input({ interact: true }));
    expect(sim.player()!.activity).toBe("sit");
    skipTo(sim, hm(0, 30));
    run(sim, 2);
    expect(stageShow(sim.seed, sim.clock)).toBeNull();
    expect(sim.session.street2.seated).toBeUndefined();
    expect(sim.player()!.activity).toBeUndefined();
    expect(sim.session.focusPrompt).not.toBe(STAND_PROMPT);
  });

  it("sells no ticket to a player without the eddies for it, nor off the film", () => {
    const first = Simulation.create({ seed: 5 });
    toCinema(first);
    const snap = first.snapshot(null, "t", "");
    const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, wallet: { eddies: TICKET_EDDIES - 1 } } });
    teleportPlayer(sim, { x: -120, y: 0, z: -165 }, Math.PI);
    run(sim, 2);
    run(sim, 40 * SIM_HZ);
    expect(cinemaShowKey(sim.seed, sim.clock)).not.toBeNull();
    expect(projectionist(sim).interactable).toBeUndefined();
    // The afternoon has no film: nobody sells a ticket.
    const day = Simulation.create({ seed: 5 });
    skipTo(day, hm(15));
    teleportPlayer(day, { x: -120, y: 0, z: -165 }, Math.PI);
    run(day, 2);
    run(day, 40 * SIM_HZ);
    expect([...day.world].some((e) => e.interactable?.kind === "ticket")).toBe(false);
  });
});
