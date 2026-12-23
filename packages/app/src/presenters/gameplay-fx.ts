import type { DomainEvents, EntityId, EventBus } from "@seki/core";
import type { BabylonRenderer } from "@seki/engine";

/** Where the effects over the whole frame are drawn: the renderer's `effects`. */
export type GameplayFxSink = Pick<BabylonRenderer["effects"], "gameplayFx" | "setScanFocus">;

/**
 * The simulation's events drawn over the whole frame: hits on the player, quickhack uploads and the scanner's focus
 * (ADR-0030), the dash and the reflection (ADR-0036). The scanner itself follows the store in the render loop. What
 * lasts goes through the render port, which a load hands it back to: the metro car (`MetroController`), the glow of the
 * heat (`HudSync.reset`, G-1520).
 */
export const bindGameplayFx = (bus: EventBus<DomainEvents>, effects: GameplayFxSink, playerId: () => EntityId | undefined): void => {
  bus.on("DamageDealt", (e) => {
    if (e.targetId === playerId()) effects.gameplayFx({ kind: "player-hurt", amount: e.amount });
  });
  bus.on("QuickhackStarted", () => effects.gameplayFx({ kind: "quickhack", phase: "started" }));
  bus.on("QuickhackApplied", () => effects.gameplayFx({ kind: "quickhack", phase: "applied" }));
  bus.on("ScanFocusChanged", (e) => effects.setScanFocus(e.targetId, e.kind));
  bus.on("Dashed", (e) => effects.gameplayFx({ kind: "dash", entityId: e.entityId, at: e.at, air: e.air }));
  bus.on("ProjectileReflected", (e) => effects.gameplayFx({ kind: "reflect", defenderId: e.defenderId, at: e.at, to: e.to }));
};
