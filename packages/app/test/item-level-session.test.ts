import { describe, expect, it } from "vitest";
import { type AudioPort, type Vec3, EMPTY_INPUT, INITIAL_PROGRESSION, type InputFrame, type RenderPort, SHOPS, hasItemLevel, shopTerms, stockEntry, stockPrice, xpForLevel } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MIGRATIONS, MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { beforeKeeper, ground } from "@seki/sim";
import { GameSession } from "../src/game-session";
import { pastBag, pickShopLine } from "./story-helpers";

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
const audio: AudioPort = { play() {}, stopAll() {} };

const frame = (p: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...p });

const steps = (s: GameSession, n: number, input: InputFrame = EMPTY_INPUT) => {
  for (let i = 0; i < n; i++) s.step(input);
  s.render(0);
};

const teleport = (s: GameSession, x: number, z: number, y?: number) => {
  const p = s.sim.player()!;
  p.position = { ...ground(x, z), ...(y === undefined ? {} : { y }) };
  p.prevPosition = p.position;
};

/** A new game whose player is at `level` (through a save, as a load would bring it). */
const atLevel = async (level: number) => {
  const ui = createUiStore();
  const persistence = new SavePersistence(new MemorySaveStore());
  const session = new GameSession({ render, audio, persistence, ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27, 21, 0) });
  session.newGame();
  steps(session, 1);
  const snap = session.saves.snapshot();
  const progression = { ...INITIAL_PROGRESSION, xp: xpForLevel(level), level, unspent: { attribute: level - 1, perk: level - 1 } };
  await persistence.save("slot-1", { ...snap, domain: { ...snap.domain, progression, wallet: { eddies: 9000 } } });
  expect(await session.saves.loadAsync("slot-1")).toBe(true);
  return { session, ui };
};

describe("item level in play (ADR-0059, stage 4)", () => {
  it("Oyaji sells a gun of the player's level for the price the counter quotes", async () => {
    const { session, ui } = await atLevel(10);
    const oyaji = () => [...session.sim.world].find((e) => e.key === "oyaji");
    teleport(session, STALLS.x, STALLS.z, STALLS.y);
    steps(session, 2);
    teleport(session, byOyaji(oyaji()!.position).x, byOyaji(oyaji()!.position).z, byOyaji(oyaji()!.position).y);
    steps(session, 1);
    steps(session, 1, frame({ interact: true }));
    pickShopLine(session, ui);
    expect(ui.getState()).toMatchObject({ shopOpen: true, shopId: "oyaji", level: 10 });
    const terms = shopTerms(session.sim.domain.reputation[SHOPS.oyaji.owner]);
    const price = stockPrice(stockEntry("oyaji", "oni44")!, terms, 10);
    expect(price).toBeGreaterThan(stockPrice(stockEntry("oyaji", "oni44")!, terms, 1));
    const before = session.sim.domain.wallet.eddies;
    session.intents.buyItem("oni44");
    steps(session, 1);
    const gun = session.sim.domain.inventory.items.find((i) => i.def === "oni44")!;
    expect(gun).toMatchObject({ rarity: "common", level: 10 });
    expect(session.sim.domain.wallet.eddies).toBe(before - price);
    // The counter's view of the bag carries the level for the sale price.
    expect(ui.getState().trade.items.find((i) => i.key === gun.uid)).toMatchObject({ level: 10 });
  });

  it("an enemy's bag holds pieces in the player's band, and they keep their level in the bag", async () => {
    const { session } = await atLevel(14);
    const guard = [...session.sim.world].find((e) => e.key === "guard")!;
    // Krakowskie's band (1-8, ADR-0059 stage 5) keeps the guard at 8: its pieces of 7..9 come up to 12.
    expect(guard.enemy?.level).toBe(8);
    guard.enemy = { ...guard.enemy!, type: "hebi_enforcer" };
    guard.health = { ...guard.health!, current: 0 };
    steps(session, 1);
    const bag = session.sim.domain.loot.containers.find((c) => c.key === "loot:guard")!;
    const pieces = bag.lines.filter((l) => l.kind === "item" && hasItemLevel(l.item));
    expect(pieces.length).toBeGreaterThan(0);
    for (const l of pieces) expect(l.kind === "item" && l.level).toBe(12);
    teleport(session, ...pastBag(session, "guard"));
    steps(session, 1, frame({ interact: true }));
    session.intents.takeLoot("all");
    steps(session, 2);
    const shotgun = session.sim.domain.inventory.items.find((i) => i.def === "raijin12")!;
    const line = pieces.find((l) => l.kind === "item" && l.item === "raijin12")!;
    expect(line.kind === "item" && shotgun.level === line.level && shotgun.rarity === line.rarity).toBe(true);
  });

  it("a run saved as v28 migrates to the snapshot the game writes today", async () => {
    const { session } = await atLevel(1);
    steps(session, 30);
    const now = session.saves.snapshot();
    const strip = <T extends object>(p: T): T => {
      const { level: _l, traits: _t, ...rest } = p as T & { level?: number; traits?: unknown };
      return rest as T;
    };
    const v28 = {
      ...now,
      version: 28,
      domain: {
        ...now.domain,
        inventory: { ...now.domain.inventory, items: now.domain.inventory.items.map(strip) },
        loot: { ...now.domain.loot, containers: now.domain.loot.containers.map((c) => ({ ...c, lines: c.lines.map(strip) })) },
      },
    };
    // Through v29 to v48, today (ADR-0063 stage 6 and ADR-0074 stages 1 to 4: the market's moves change nothing of a
    // save made elsewhere; ADR-0059 stage 6: a run with no fight has an empty style and no bad luck, as the
    // migration gives; the cyberdeck's grades after stage 6: a run without a deck has none; G-625 and G-643: no chase;
    // ADR-0082 stage 1: the docks rebuilt as W-3 change nothing of a save made off them; stage 3: no sabotage running;
    // G-883: the migration to v41 changes only the version; stage 3b: no loud way, v42; G-901: no threat saved, v43;
    // G-913: no step onto a ladder's rungs, v44; ADR-0089 stage 3: no gunner's burst, v45; stage 4: no attack token, v46; stage 5: the Normal profile's pressure 1, v47; ADR-0091 stage 2: every gang calm, v48; stage 5: the street's board of the clock with nothing done, v49; ADR-0074 stage 5d2: nobody at the stash's old ground, v50; ADR-0095: act III not started, no ending, v51; ADR-0097: no car of hers, v52; no damage, v53; ADR-0108 stage 1: no plan in force saved, the flags' one, v54; ADR-0116 stage 3: no patrol car of hers, v55; ADR-0119 E1: no corpse, v56; G-1158: no car of hers lying or turning, v57; G-978: no parked car taken by its index, v58; ADR-0116 stage 5b: no unit of Tessen's on a call, v59; stage 5b2: no crew at a door, v60; ADR-0119 E3: no fallen weapon, v61; E3 part 2: no loot in a body, v62; ADR-0066 stage 3: the Normal profile's parry window 1, v63; ADR-0126: no dodge roll, v64; ADR-0119 E3 part 4: no takeaway bag, v65; E4: no hidden body, v66; ADR-0125 stage 3c: nobody getting up, v67; ADR-0089 stage 7a: no gunner in cover, v68; ADR-0125 4b1: no heavy blow, kick or sidestep under way, v69; G-1391: no unit of Tessen's on a call, so nobody's seat, v70).
    const through = [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69].reduce((save, v) => MIGRATIONS[v]!(save), JSON.parse(JSON.stringify(v28)) as Record<string, unknown>);
    expect(JSON.stringify(through)).toBe(JSON.stringify(now));
  });
});
