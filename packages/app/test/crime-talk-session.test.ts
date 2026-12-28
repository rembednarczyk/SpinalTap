import { type MicroEventKind, CRIME_GETAWAY_SECONDS, SECONDS_PER_HOUR, STREET_CRIME_SLOT_HOURS, crimeSlot } from "@seki/core";
import { SIM_HZ, nextCrime } from "@seki/sim";
import { GETAWAY_LEAVE_SECONDS } from "../../sim/src/world/crime-scenes";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, frame, setup, steps, teleport } from "./story-helpers";

/*
 * G-2154: the gang's offer at a street crime was still on screen when the crime was over (the drone away), and taking it did
 * nothing. The talk now ends with the crime: the panel goes, the player has the game back, and the crime's own message
 * says it is too late.
 */

/** A game with the offer of a crime of `kind` on screen, asked for with the key. */
const offered = (kind: MicroEventKind) => {
  /** What the pointer was told last: true once the player holds the camera again. */
  const pointer = { locked: null as boolean | null };
  const t = setup(undefined, undefined, undefined, (wants) => void (pointer.locked = wants));
  const { session, ui } = t;
  session.newGame();
  session.sim.enqueue({ type: "set-flag", flag: "met_fixer" });
  steps(session, 1);
  const { clock } = session.sim.domain;
  const { slot, crime } = nextCrime(session.sim.seed, crimeSlot(clock), (c) => c.kind === kind && c.district === "kanal")!;
  const minutes = Math.ceil((slot * STREET_CRIME_SLOT_HOURS * SECONDS_PER_HOUR - clock.seconds) / 60) + 1;
  if (minutes > 1) session.sim.enqueue({ type: "wait", minutes });
  steps(session, 1);
  teleport(session, crime.at.x, crime.at.z - 30);
  steps(session, 1);
  const run = session.sim.session.street2.micro!;
  expect(run.crime.id).toBe(crime.id);
  const lead = [...session.sim.world].find((e) => e.id === run.attackers[0])!;
  const [dx, dz] = [lead.position.x - crime.at.x, lead.position.z - crime.at.z];
  const d = Math.hypot(dx, dz);
  teleport(session, lead.position.x + (dx / d) * 1.2, lead.position.z + (dz / d) * 1.2, Math.atan2(-dx, -dz));
  steps(session, 1);
  const ink = session.narrative.saveState();
  steps(session, 1, frame({ interact: true }));
  expect(ui.getState().dialogue?.choices).toHaveLength(2);
  /** The thieves' drone is away on the next step. */
  const gone = (): void => {
    const { street2 } = session.sim.session;
    street2.micro = { ...street2.micro!, since: session.sim.tick - (CRIME_GETAWAY_SECONDS.droneTheft + GETAWAY_LEAVE_SECONDS) * SIM_HZ };
  };
  return { ...t, ink, gone, pointer, titles: () => ui.getState().toasts.map((x) => x.title) };
};
let g: ReturnType<typeof offered>;

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => void (g = offered("droneTheft")));

describe("the gang's offer on screen when its crime ends (G-2154)", () => {
  it("closes, gives the game back and says it is too late; the ink forgets a talk that came to nothing", () => {
    const { session, ui } = g;
    const { eddies } = session.sim.domain.wallet;
    expect(session.inControl).toBe(false);
    expect(g.pointer.locked).toBe(false);
    g.gone();
    steps(session, 1);
    expect(ui.getState().dialogue).toBeNull();
    expect(session.inControl).toBe(true);
    expect(g.pointer.locked).toBe(true);
    expect(g.titles()).toContain("Too late");
    expect(JSON.parse(session.narrative.saveState())).toEqual(JSON.parse(g.ink));
    // A pick that was on its way is of no talk any more.
    session.intents.choose(0);
    steps(session, 2);
    expect(ui.getState().dialogue).toBeNull();
    expect(session.sim.domain.wallet.eddies).toBe(eddies);
  });

  it("with the job taken closes with the pay, and stays up till then", () => {
    const { session, ui } = g;
    const { eddies } = session.sim.domain.wallet;
    session.intents.choose(0);
    steps(session, 2);
    expect(ui.getState().dialogue).not.toBeNull();
    g.gone();
    steps(session, 1);
    expect(ui.getState().dialogue).toBeNull();
    expect(session.inControl).toBe(true);
    expect(g.titles()).toContain("Job done for Hebi");
    expect(session.sim.domain.wallet.eddies).toBeGreaterThan(eddies);
  });

  it("another talk stays on screen when a crime ends", () => {
    const { session, ui } = g;
    session.sim.session.talkingTo = -22 as never;
    g.gone();
    steps(session, 1);
    expect(g.titles()).toContain("Too late");
    expect(ui.getState().dialogue).not.toBeNull();
    expect(session.inControl).toBe(false);
  });
});
