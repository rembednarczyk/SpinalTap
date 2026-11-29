import { type DomainState, type RenderPort, faraHologramLit } from "@seki/core";

/**
 * The hologram of St Michael's over the fara's foundations in the city (ADR-0108, "Wierni
 * hologramu"): sent to the renderer as world state (`fara-holo`), only when it changes and again
 * after the views were cleared (a new game, a load), as W-3's line (`W3MissionSync`). Dark for
 * good once the church's scan is sold or its projector handed over.
 */
export class FaraHoloSync {
  private sent: boolean | null = null;

  constructor(private readonly render: RenderPort) {}

  reset(): void {
    this.sent = null;
  }

  frame(domain: DomainState): void {
    const lit = faraHologramLit(domain.flags);
    if (lit === this.sent) return;
    this.render.playEffect({ kind: "fara-holo", lit });
    this.sent = lit;
  }
}
