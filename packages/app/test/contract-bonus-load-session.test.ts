import { beforeAll, describe, expect, it } from "vitest";
import { CONTRACT_BONUS, type Contract } from "@seki/core";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1955: the job's bonus comes from ContractBonusChanged, sent when the job is taken and when the
 * bonus is lost. A game loaded in the middle of the job shows it as the domain has it, kept or lost.
 */

const onJob = (kind: "hack" | "delivery") => {
  const t = setup();
  t.session.newGame();
  t.session.sim.enqueue({ type: "accept-contract", kind });
  steps(t.session, 2);
  return t;
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the contract's bonus after a load (G-1955)", () => {
  it.each(["hack", "delivery"] as const)("shows the %s job's own bonus, as before the save", (kind) => {
    const { session, ui } = onJob(kind);
    const before = ui.getState().contractBonus;
    expect(before).toEqual({ ...CONTRACT_BONUS[kind], kept: true });
    session.restore(session.saves.snapshot(), false);
    expect(ui.getState().contractBonus).toEqual(before);
  });

  it("shows a bonus lost before the save as lost, and one lost after the load", () => {
    const { session, ui } = onJob("hack");
    const snap = session.saves.snapshot();
    const { contracts } = snap.domain;
    const tally = { ...contracts.tally!, alarm: true, bonusLost: true };
    session.restore({ ...snap, domain: { ...snap.domain, contracts: { ...contracts, tally } } }, false);
    expect(ui.getState().contractBonus).toEqual({ ...CONTRACT_BONUS.hack, kept: false });
    session.restore({ ...snap, domain: { ...snap.domain, contracts: { ...contracts, tally: { ...tally, bonusLost: false } } } }, false);
    expect(ui.getState().contractBonus?.kept).toBe(true);
    steps(session, 1);
    expect(ui.getState().contractBonus?.kept).toBe(false);
  });

  it("takes a job without its kind or counters, from an old save, and shows nothing without a job", () => {
    const { session, ui } = onJob("hack");
    const snap = session.saves.snapshot();
    const { kind: _kind, ...old } = snap.domain.contracts.active!;
    const { tally: _tally, ...log } = snap.domain.contracts;
    session.restore({ ...snap, domain: { ...snap.domain, contracts: { ...log, active: old as Contract } } }, false);
    expect(ui.getState().contractBonus).toEqual({ ...CONTRACT_BONUS.eliminate, kept: true });
    session.restore({ ...snap, domain: { ...snap.domain, contracts: { ...log, active: null } } }, false);
    expect(ui.getState().contractBonus).toBeNull();
    session.restore(snap, false);
    session.newGame();
    expect(ui.getState().contractBonus).toBeNull();
  });
});
