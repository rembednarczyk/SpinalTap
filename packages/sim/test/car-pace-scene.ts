import { SCAN_TIME_SCALE, type DomainState, type InputFrame } from "@seki/core";
import type { SimContext, Simulation } from "../src";
import { input } from "./helpers";

/*
 * The world's paces for the tests of the cars' time (ADR-0136 stage 4a, G-1863): its own, slowed by the scanner held and by
 * the overdrive (ADR-0010).
 */

export type Slow = "none" | "scanner" | "overdrive";
/** The world's seconds in one of hers. */
export const PACE: Readonly<Record<Slow, number>> = { none: 1, scanner: SCAN_TIME_SCALE, overdrive: 0.3 };
/** Her input under `slow`. */
export const frame = (slow: Slow, over: Partial<InputFrame> = {}): InputFrame => input({ scan: slow === "scanner", ...over });

/** The overdrive running for the next 20 s (`slow` that), her nerves fitted with it. */
export const slowed = (sim: Simulation, slow: Slow): void => {
  if (slow !== "overdrive") return;
  const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
  const { character } = holder.domain;
  holder.domain = { ...holder.domain, ability: { activeTime: 20, cooldown: 0 }, character: { ...character, cyberware: { ...character.cyberware, nervous: "kairos_overclock" } } };
};

export const ctxOf = (sim: Simulation, over: Partial<InputFrame> = {}): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context(input(over));
