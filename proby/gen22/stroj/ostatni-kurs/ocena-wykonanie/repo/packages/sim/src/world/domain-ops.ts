import {
  LOOT_LIFETIME_SECONDS,
  type LootContainer,
  type LootLine,
  addContainer,
  addStack,
  bestLootRarity,
  type ContractFailure,
  type FactionId,
  type MemoryId,
  MEMORY_CATALOG,
  type ProgressEvent,
  QUEST_DEFINITIONS,
  type PayDeduction,
  type ReputationCause,
  type RewardItem,
  type WeaponId,
  grantWeapon,
  questPay,
  changeReputation,
  contractFailedFlag,
  contractKind,
  contractPayout,
  credit,
  currentStep,
  freshTally,
  progressFlag,
  hasFlag,
  hasMemory,
  jobKeyItems,
  removeKeyItem,
  reputationEffects,
  setFlag,
  unlockMemory,
} from "@seki/core";
import type { SimContext } from "./context";
import { giverOfContract, phoneFromFixer } from "./street";

/** Domain mutations shared by systems and command handling. Each one emits its own event. */
export const raiseFlag = (ctx: SimContext, flag: string): void => {
  if (hasFlag(ctx.state.domain.flags, flag)) return;
  ctx.state.domain = { ...ctx.state.domain, flags: setFlag(ctx.state.domain.flags, flag) };
  ctx.state.flagsDirty = true;
};

/** Takes a flag down again (the variation's presence flags, ADR-0034). */
export const lowerFlag = (ctx: SimContext, flag: string): void => {
  if (!hasFlag(ctx.state.domain.flags, flag)) return;
  ctx.state.domain = { ...ctx.state.domain, flags: ctx.state.domain.flags.filter((f) => f !== flag) };
  ctx.state.flagsDirty = true;
};

/** Raises the step-scoped flag of `event` for the current step of every active quest. */
export const raiseProgress = (ctx: SimContext, event: ProgressEvent): void => {
  for (const quest of QUEST_DEFINITIONS) {
    const step = currentStep(ctx.state.domain.quests, quest);
    if (step) raiseFlag(ctx, progressFlag(event, step.id));
  }
};

export const grantEddies = (ctx: SimContext, base: number): void => {
  const amount = contractPayout(base, ctx.state.domain.reputation.fixers);
  const r = credit(ctx.state.domain.wallet, amount);
  if (!r.ok) return;
  ctx.state.domain = { ...ctx.state.domain, wallet: r.wallet };
  ctx.bus.emit("EddiesChanged", { balance: r.wallet.eddies, delta: amount });
};

export const adjustReputation = (ctx: SimContext, faction: FactionId, delta: number): void => {
  const before = ctx.state.domain.reputation[faction];
  const reputation = changeReputation(ctx.state.domain.reputation, faction, delta);
  ctx.state.domain = { ...ctx.state.domain, reputation };
  ctx.bus.emit("ReputationChanged", { faction, value: reputation[faction], delta: reputation[faction] - before });
};

/** Applies every faction's reaction to something the player did, in the order the rule table lists them. */
export const applyReputationCause = (ctx: SimContext, cause: ReputationCause): void => {
  for (const { faction, delta } of reputationEffects(cause, ctx.state.domain.reputation)) adjustReputation(ctx, faction, delta);
};

export const grantMemory = (ctx: SimContext, id: MemoryId): void => {
  if (hasMemory(ctx.state.domain.character, id)) return;
  ctx.state.domain = { ...ctx.state.domain, character: unlockMemory(ctx.state.domain.character, id) };
  const m = MEMORY_CATALOG[id];
  ctx.bus.emit("MemoryUnlocked", { memoryId: id, title: m.title, description: m.description });
};

/**
 * Puts stackable items of a reward in the bag (a street scene's, a quest's: ADR-0034, ADR-0108),
 * each as far as it fits; what does not fit is not paid.
 */
export const grantItems = (ctx: SimContext, items: readonly RewardItem[]): void => {
  for (const { item, qty } of items) {
    const d = ctx.state.domain;
    const r = addStack(d.inventory, d.equipment, item, qty);
    if (r.added <= 0) continue;
    ctx.state.domain = { ...d, inventory: r.inventory };
    ctx.bus.emit("ItemAdded", { ref: { stack: item }, defId: item, qty: r.added, source: "quest" });
  }
};

/**
 * A weapon handed over by a quest (ADR-0108, the first pistol): into its empty slot or the bag,
 * with its rounds (`grantWeapon`). The piece is reported as any reward's (`ItemAdded`), equipped as
 * by a command (`ItemEquipped`), and `flag` goes up only when it was handed over.
 */
export const grantQuestWeapon = (ctx: SimContext, weapon: WeaponId, loaded: number, rounds: number, flag?: string): void => {
  const d = ctx.state.domain;
  const r = grantWeapon(d, weapon, loaded, rounds);
  ctx.state.domain = { ...d, inventory: r.inventory, equipment: r.equipment, ammo: r.ammo };
  if (!r.item) return;
  ctx.bus.emit("ItemAdded", { ref: { uid: r.item.uid }, defId: r.item.def, qty: 1, source: "quest" });
  if (r.slot) ctx.bus.emit("ItemEquipped", { uid: r.item.uid, slot: r.slot, replaced: null });
  if (flag) raiseFlag(ctx, flag);
};

/**
 * A quest step's pay with its summary card (ADR-0108): the rate after the fixers' standing, less
 * what the giver keeps back, into the wallet, then `QuestDebrief` for the card.
 */
export const payQuest = (ctx: SimContext, questId: string, title: string, amount: number, deductions: readonly PayDeduction[]): void => {
  const d = ctx.state.domain;
  const pay = questPay(amount, deductions, d.reputation.fixers, d.flags);
  const r = credit(d.wallet, pay.paid);
  if (r.ok && pay.paid > 0) {
    ctx.state.domain = { ...d, wallet: r.wallet };
    ctx.bus.emit("EddiesChanged", { balance: r.wallet.eddies, delta: pay.paid });
  }
  ctx.bus.emit("QuestDebrief", { questId, title, ...pay });
};

/** The tick a bag dropped now is gone at (`LOOT_LIFETIME_SECONDS`). */
export const lootExpiry = (ctx: SimContext): number => ctx.tick + Math.round(LOOT_LIFETIME_SECONDS / ctx.dt);

/**
 * Puts a container into the domain (the loot system spawns its bag) and reports it. In a body
 * (`body`, its key, ADR-0119 E3): no bag, the body is searched; the loot system follows it.
 */
export const dropLoot = (
  ctx: SimContext,
  key: string,
  at: { x: number; y: number; z: number },
  lines: readonly LootLine[],
  style?: LootContainer["style"],
  body?: string,
): void => {
  const container: LootContainer = {
    key,
    position: { x: at.x, y: at.y, z: at.z },
    chunk: ctx.streamer.chunkIdAt(at),
    expiresAtTick: lootExpiry(ctx),
    lines,
    ...(style ? { style } : {}),
    ...(body === undefined ? {} : { body }),
  };
  const r = addContainer(ctx.state.domain.loot, container);
  ctx.state.domain = { ...ctx.state.domain, loot: r.loot };
  for (const old of r.evicted) ctx.bus.emit("LootExpired", { containerKey: old.key });
  ctx.bus.emit("LootDropped", { containerKey: key, at: container.position, best: bestLootRarity(lines) });
};

/** Marks the running contract's job as done (status "cleared"); the giver pays on the next talk. */
export const clearContract = (ctx: SimContext): void => {
  const contract = ctx.state.domain.contracts.active;
  if (contract?.status !== "active") return;
  const cleared = { ...contract, status: "cleared" as const };
  const log = ctx.state.domain.contracts;
  // The clock of the `swift` badge stops here (ADR-0029).
  ctx.state.domain = { ...ctx.state.domain, contracts: { ...log, active: cleared, tally: { ...(log.tally ?? freshTally(ctx.tick)), clearedTick: ctx.tick } } };
  ctx.bus.emit("ContractCleared", { contract: cleared });
};

/** The story items a job handed over (W-3's pendrive) go back with it, used or not. */
export const takeBackJobItems = (ctx: SimContext, kind: string): void => {
  const items = jobKeyItems(kind);
  if (items.length === 0) return;
  ctx.state.domain = { ...ctx.state.domain, inventory: items.reduce(removeKeyItem, ctx.state.domain.inventory) };
};

/**
 * Drops the running contract without pay. Its id is marked failed and never reused, so the
 * dead flags of its gangers cannot leak into a later contract.
 */
export const failContract = (ctx: SimContext, reason: ContractFailure): void => {
  const contract = ctx.state.domain.contracts.active;
  if (!contract) return;
  ctx.state.domain = { ...ctx.state.domain, contracts: { active: null, completed: ctx.state.domain.contracts.completed } };
  raiseFlag(ctx, contractFailedFlag(contract.id));
  takeBackJobItems(ctx, contractKind(contract));
  applyReputationCause(ctx, { type: "contract-failed", kind: contractKind(contract) });
  ctx.bus.emit("ContractFailed", { contract, reason });
  // The batch gone at 06:00 with no alarm up (G-912): Tessen does not know it was her.
  const unnoticed = reason === "batch-shipped" && contract.alarmTick === undefined;
  phoneFromFixer(ctx, giverOfContract(contract), unnoticed ? "failed_shipped" : "failed");
};
