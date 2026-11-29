import { type DomainState, type RenderPort, faraHologramLit, faraKagamiAd, faraVigil } from "@seki/core";

/**
 * The hologram of St Michael's over the fara's foundations in the city (ADR-0108, "Wierni
 * hologramu"): sent to the renderer as world state (`fara-holo`), only when it changes and again
 * after the views were cleared (a new game, a load), as W-3's line (`W3MissionSync`). Dark for
 * good once the church's scan is sold or its projector handed over; Kagami's ad in its place once
 * the scan is sold; the vigil's candles before the chancel once it is kept.
 */
export class FaraHoloSync {
  private sent: string | null = null;

  constructor(private readonly render: RenderPort) {}

  reset(): void {
    this.sent = null;
  }

  frame(domain: DomainState): void {
    const lit = faraHologramLit(domain.flags);
    const kagami = faraKagamiAd(domain.flags);
    const vigil = faraVigil(domain.flags);
    const key = `${lit}:${kagami}:${vigil}`;
    if (key === this.sent) return;
    this.render.playEffect({ kind: "fara-holo", lit, kagami, vigil });
    this.sent = key;
  }
}
