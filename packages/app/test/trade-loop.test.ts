import { describe, expect, it } from "vitest";
import { type AudioCue, type AudioPort, type Vec3, EMPTY_INPUT, type InputFrame, type LootLine, type RenderPort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { beforeKeeper, ground } from "@seki/sim";
import { GameSession } from "../src/game-session";
import { giveKaitoPistol, pickShopLine } from "./story-helpers";

/** In the food hall a few metres before Oyaji's counter (ADR-0074; on P3 since ADR-0093 O3), on its floor. */
const STALLS = beforeKeeper("oyaji", 2.4);
/**
 * Where to stand to talk to Oyaji: before his counter in the food hall on P3, level with him (ADR-0093
 * O3), by day at it and at night behind his grille by its south end (until O3 on T1 by his back door).
 */
const byOyaji = (p: Vec3): Vec3 => ({ x: beforeKeeper("oyaji").x + 0.3, y: p.y, z: p.z });

const render: RenderPort = {
  spawn() {},
  updateTransform() {},
  despawn() {},
  clear() {},
  setCameraMode() {},
  attachCamera() {},
  playEffect() {},
  setAppearance() {},
};

class FakeAudio implements AudioPort {
  cues: AudioCue[] = [];
  play(c: AudioCue) {
    this.cues.push(c);
  }
  stopAll() {}
}

const setup = () => {
  const ui = createUiStore();
  const audio = new FakeAudio();
  const persistence = new SavePersistence(new MemorySaveStore());
  const session = new GameSession({ render, audio, persistence, ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27, 21, 0) });
  session.newGame();
  // Kaito's pistol in hand, as a new game had it before the decision of 5.12.
  giveKaitoPistol(session);
  return { session, ui, audio, persistence };
};

const frame = (p: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...p });

const steps = (s: GameSession, n: number, input: InputFrame = EMPTY_INPUT) => {
  for (let i = 0; i < n; i++) s.step(input);
  s.render(0);
};

const teleport = (s: GameSession, x: number, z: number, yaw = 0, pitch = 0, y?: number) => {
  const p = s.sim.player()!;
  p.position = { ...ground(x, z), ...(y === undefined ? {} : { y }) };
  p.prevPosition = p.position;
  p.yaw = yaw;
  p.pitch = pitch;
};

const shootGuard = (s: GameSession) => {
  for (let i = 0; i < 3000; i++) {
    const guard = [...s.sim.world].find((e) => e.key === "guard");
    if (!guard?.health) return; // dead: its corpse lies on (ADR-0119)
    guard.position = ground(300, -79);
    guard.prevPosition = guard.position;
    teleport(s, 300, -83, 0, 0.08);
    s.step(frame({ fire: true }));
  }
  throw new Error("the guard survived");
};

/** What this test's guard carried: scrap, an uncommon SMG and a grip stabiliser. */
const BAG: readonly LootLine[] = [
  { kind: "eddies", qty: 20 },
  { kind: "stack", item: "scrap", qty: 4 },
  { kind: "item", item: "hebi_smg", rarity: "uncommon", qty: 1 },
  { kind: "item", item: "steady_grip", rarity: "common", qty: 1 },
];

describe("trade loop: loot, Oyaji's stall, a mod, the clinic (E10, E11)", () => {
  it("sells the loot at the stall, buys a mod there and has the found implant fitted at Mori's", async () => {
    const { session, ui, audio, persistence } = setup();
    shootGuard(session);
    steps(session, 1);
    // The bag's contents are random; this run gives it known ones through a save, as a load would.
    const snap = session.saves.snapshot();
    const containers = snap.domain.loot.containers.map((c) => (c.key === "loot:guard" ? { ...c, lines: BAG } : c));
    await persistence.save("slot-1", { ...snap, domain: { ...snap.domain, loot: { ...snap.domain.loot, containers } } });
    expect(await session.saves.loadAsync("slot-1")).toBe(true);

    const bag = session.sim.domain.loot.containers.find((c) => c.key === "loot:guard")!;
    teleport(session, bag.position.x, bag.position.z + 1); // past the bag: its body lies on her side (ADR-0119 E1)
    steps(session, 1);
    steps(session, 1, frame({ interact: true }));
    expect(ui.getState().loot?.lines).toHaveLength(BAG.length);
    session.intents.takeLoot("all");
    steps(session, 2);
    expect(audio.cues).toContain("loot-pickup");
    const smg = session.sim.domain.inventory.items.find((i) => i.def === "hebi_smg")!;
    const grip = session.sim.domain.inventory.items.find((i) => i.def === "steady_grip")!;
    const afterLoot = session.sim.domain.wallet.eddies;

    // 21:00: Oyaji is still at his stall on the market.
    const oyaji = () => [...session.sim.world].find((e) => e.key === "oyaji");
    teleport(session, STALLS.x, STALLS.z, 0, 0, STALLS.y);
    steps(session, 2);
    expect(oyaji()).toBeDefined();
    teleport(session, byOyaji(oyaji()!.position).x, byOyaji(oyaji()!.position).z, 0, 0, byOyaji(oyaji()!.position).y);
    steps(session, 1);
    expect(ui.getState().prompt).toBe("Oyaji's stall");
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(ui.getState()).toMatchObject({ shopOpen: true, shopId: "oyaji" });
    expect(ui.getState().trade.items.map((i) => i.defId)).toEqual(expect.arrayContaining(["scrap", "hebi_smg", "steady_grip"]));

    session.intents.sellItem({ stack: "scrap" }, 4);
    session.intents.sellItem({ uid: smg.uid }, 1);
    steps(session, 1);
    expect(session.sim.domain.wallet.eddies).toBe(afterLoot + 48 + 280);
    expect(ui.getState().trade.items.some((i) => i.defId === "hebi_smg")).toBe(false);
    expect(audio.cues.filter((c) => c === "sell")).toHaveLength(2);
    expect(ui.getState().toasts.some((t) => t.title === "Sold: Hebi SMG")).toBe(true);
    expect(ui.getState().toasts.some((t) => t.text === "Transfer")).toBe(false);

    session.intents.buyItem("holo_sight");
    // The stall does not fit implants.
    session.intents.installCyberwareItem(grip.uid);
    steps(session, 1);
    expect(session.sim.domain.inventory.items.some((i) => i.def === "holo_sight")).toBe(true);
    expect(session.sim.domain.character.cyberware.arms).toBeUndefined();
    const afterStall = session.sim.domain.wallet.eddies;
    expect(afterStall).toBe(afterLoot + 48 + 280 - 300);

    // A word with Oyaji, then back to the street.
    session.intents.talkToShopkeeper();
    expect(ui.getState().shopOpen).toBe(false);
    expect(ui.getState().dialogue?.lines[0]?.speaker).toBe("Oyaji");
    session.intents.closeDialogue();
    steps(session, 2);
    expect(session.inControl).toBe(true);

    // Mori fits the stabiliser from the bag for a quarter of its value.
    teleport(session, 300, -83);
    steps(session, 2);
    const mori = [...session.sim.world].find((e) => e.key === "mori")!;
    teleport(session, mori.position.x + 1.5, mori.position.z, -Math.PI / 2);
    steps(session, 1);
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(ui.getState()).toMatchObject({ shopOpen: true, shopId: "clinic" });
    expect(ui.getState().trade.items.some((i) => i.defId === "steady_grip")).toBe(true);
    session.intents.sellItem({ stack: "medkit" }, 1);
    session.intents.installCyberwareItem(grip.uid);
    steps(session, 1);
    expect(session.sim.domain.character.cyberware.arms).toBe("steady_grip");
    expect(session.sim.domain.wallet.eddies).toBe(afterStall - 125);
    expect(session.sim.domain.inventory.items.some((i) => i.def === "steady_grip")).toBe(false);
    expect(ui.getState().toasts.some((t) => t.title === "Mori shakes his head")).toBe(true);
    expect(ui.getState().toasts.some((t) => t.title === "Implanted: Grip stabiliser")).toBe(true);
    session.intents.closeShop();
    steps(session, 1);
    expect(session.inControl).toBe(true);
  });

  it("after 22:00 Oyaji's stall is shut and he only talks", () => {
    const { session, ui } = setup();
    session.sim.enqueue({ type: "wait", minutes: 61 });
    teleport(session, STALLS.x, STALLS.z, 0, 0, STALLS.y);
    steps(session, 2);
    const oyaji = [...session.sim.world].find((e) => e.key === "oyaji")!;
    teleport(session, byOyaji(oyaji.position).x, byOyaji(oyaji.position).z, 0, 0, byOyaji(oyaji.position).y);
    steps(session, 2);
    // He steps back from the counter at 22:00 and sits behind his grille (ADR-0093 O3): there by now.
    steps(session, 60 * 30);
    teleport(session, byOyaji(oyaji.position).x, byOyaji(oyaji.position).z, 0, 0, byOyaji(oyaji.position).y);
    steps(session, 2);
    expect(ui.getState().prompt).toMatch(/closed/);
    steps(session, 1, frame({ interact: true }));
    expect(ui.getState().shopOpen).toBe(false);
    expect(ui.getState().dialogue?.lines.map((l) => l.text).join(" ")).toContain("Zamknięte");
    // Trade intents do nothing without an open counter.
    session.intents.sellItem({ stack: "medkit" }, 1);
    session.intents.upgradeBackpack();
    session.intents.repairItem("i2", 0);
    session.intents.removeCyberware("optics");
    steps(session, 1);
    expect(session.sim.domain.inventory.stacks.medkit).toBe(1);
    expect(session.sim.domain.character.cyberware.optics).toBe("hitomi_optics_mk1");
  });
});
