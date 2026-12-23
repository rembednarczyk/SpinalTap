import { ACT_THREE_EPILOGUE, seenFlag } from "@seki/core";
import type { GameSession } from "../src/game-session";
import type { PanelId } from "../src/panels";
import type { ContractDebriefVm } from "@seki/ui";

/** Puts a panel up as the game does, for the tests that go through every panel of the registry (H10). */
export const openPanel = (session: GameSession, panel: PanelId): void => {
  const c = session["c"];
  const by: Record<PanelId, () => void> = {
    dialogue: () => c.dialogue.open("fixer"),
    shop: () => c.shop.open("clinic", "mori"),
    loot: () => c.loot.open("bag"),
    character: () => c.character.openCharacterScreen("inventory"),
    phone: () => c.phone.openPhone(),
    breach: () => c.hack.openBreach("terminal"),
    metro: () => c.metro.open("doki", false),
    ride: () => session.bus.emit("MetroDeparted", { from: "doki", to: "kanal", seconds: 30 }),
    wait: () => c.wait.openWait(),
    endScreen: () => {
      session.sim.enqueue({ type: "set-flag", flag: seenFlag(ACT_THREE_EPILOGUE) });
      session.sim.applyPendingCommands();
      c.endScreen.showIfDue();
    },
  };
  by[panel]();
};

/** The card of a paid job, as the HUD puts it up. */
export const JOB_CARD: ContractDebriefVm = { contractId: "c1", title: "Sabotaż", fixer: "Kaito", badges: [], rank: "B", reward: 600, bonus: 0, styleBonus: 0, seconds: 95 };

/** The bag `openPanel` searches has something in it: an emptied one closes with the next frame. */
export const fillBag = (session: GameSession): void => {
  const { sim } = session;
  const { loot } = sim.domain;
  const bag = { key: "bag", position: sim.player()!.position, chunk: "", expiresAtTick: 1e9, lines: [{ kind: "stack", item: "medkit", qty: 1 }] } as const;
  sim["holder"].domain = { ...sim.domain, loot: { ...loot, containers: [...loot.containers, bag] } };
};
