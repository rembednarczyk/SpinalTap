import { describe, expect, it } from "vitest";
import { type DomainState, type EffectDescriptor, FAITHFUL, type RenderPort, createDomainState } from "@seki/core";
import { FaraHoloSync } from "../src/presenters/fara-holo";

const recorder = () => {
  const sent: EffectDescriptor[] = [];
  const render = { playEffect: (e: EffectDescriptor) => sent.push(e) } as unknown as RenderPort;
  return { sent, render };
};

const withFlags = (flags: readonly string[]): DomainState => ({ ...createDomainState(), flags });

describe("the fara's hologram in the city (ADR-0108, Wierni hologramu)", () => {
  it("goes to the renderer once, dark for good once the scan is sold (Kagami's ad in its place) or the projector handed over, and again after a load", () => {
    const { sent, render } = recorder();
    const sync = new FaraHoloSync(render);
    sync.frame(withFlags([]));
    sync.frame(withFlags([FAITHFUL.warrant]));
    expect(sent).toEqual([{ kind: "fara-holo", lit: true, kagami: false, vigil: false }]);
    sync.frame(withFlags([FAITHFUL.sold]));
    expect(sent.at(-1)).toEqual({ kind: "fara-holo", lit: false, kagami: true, vigil: false });
    sync.frame(withFlags([FAITHFUL.sold]));
    expect(sent).toHaveLength(2);
    // The views cleared (a new game, a load): sent again from the flags.
    sync.reset();
    sync.frame(withFlags([FAITHFUL.planHand]));
    expect(sent).toEqual([{ kind: "fara-holo", lit: true, kagami: false, vigil: false }, { kind: "fara-holo", lit: false, kagami: true, vigil: false }, { kind: "fara-holo", lit: false, kagami: false, vigil: false }]);
    const kept = recorder();
    new FaraHoloSync(kept.render).frame(withFlags([FAITHFUL.planKeep, FAITHFUL.kept]));
    // Kept: it stays on, and the vigil's candles burn.
    expect(kept.sent).toEqual([{ kind: "fara-holo", lit: true, kagami: false, vigil: true }]);
  });
});
