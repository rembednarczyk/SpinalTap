import { type LootContainer, type LootLine, WEAPON_CATALOG, addContainer, bestLootRarity, expireContainers, hasFlag, isWeaponId, stashLines } from "@seki/core";
import { WORLD_STASHES } from "../content/world-map";
import { districtLevelAt } from "../world/enemy-scaling";
import { raiseFlag } from "../world/domain-ops";
import { followBodyLoot } from "../world/body-loot";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";

/** How close the player must stand to search a bag (metres). */
export const LOOT_REACH = 1.6;

/** The yaw a fallen weapon lies along: fixed by its place, so a load lays it as it lay. */
const lyingYaw = (at: LootContainer["position"]): number => (((Math.floor(at.x * 97) ^ Math.floor(at.z * 61)) & 0xff) / 256) * 2 * Math.PI;

/** The body a fallen weapon left (`weapon:<key>`), while it is in the world: the renderer takes the weapon from its hand. */
const holderOf = (ctx: SimContext, c: LootContainer): number | undefined => {
  const key = c.key.slice("weapon:".length);
  for (const e of ctx.world.with("key")) if (e.key === key && e.downed?.dead) return e.id;
  return undefined;
};

const bagEntity = (ctx: SimContext, id: number, c: LootContainer): Entity => {
  const position = { x: c.position.x, y: c.position.y, z: c.position.z };
  const best = bestLootRarity(c.lines);
  const line = c.lines[0];
  const look = c.style === "weapon" && line?.kind === "item" && isWeaponId(line.item) ? WEAPON_CATALOG[line.item].look : null;
  const holder = look ? holderOf(ctx, c) : undefined;
  const yaw = look ? lyingYaw(c.position) : 0;
  const e: Entity = {
    id,
    position,
    prevPosition: position,
    yaw,
    prevYaw: yaw,
    pitch: 0,
    view: look ? { kind: "loot", style: "weapon", look, best, ...(holder === undefined ? {} : { holder }) } : { kind: "loot", style: c.style === "takeaway" ? "takeaway" : "bag", best },
    lootBag: look ? { key: c.key, style: "weapon" } : { key: c.key },
    // A fallen weapon is picked up on the spot (ADR-0119 E3); a bag opens to be searched.
    interactable: { kind: "loot", dialogueId: c.key, prompt: look ? "prompt.weapon" : "prompt.loot", radius: LOOT_REACH },
  };
  if (c.chunk !== "") e.chunk = c.chunk;
  return e;
};

/**
 * Bags in the world follow `domain.loot` (ADR-0015): expired containers go (`LootExpired`), and
 * every container lying in a resident chunk has exactly one bag entity, spawned on load, on
 * streaming in, or when it drops. Taken-empty and expired ones lose their entity. Time runs
 * on in unloaded chunks: an expired bag never comes back. A dead enemy's loot in its body has no
 * bag (ADR-0119 E3): it follows the body, and the body gone, it is a bag (`followBodyLoot`).
 */
export const lootSystem: System = {
  name: "loot",
  run(ctx) {
    placeStashes(ctx);
    followBodyLoot(ctx);
    syncBags(ctx);
  },
};

/** The player comes this close (horizontally) before a roof stash is put in place. */
const STASH_PLACE_RADIUS = 40;

export const stashFlag = (key: string): string => `placed:${key}`;

/**
 * Roof stashes (ADR-0021) are ordinary containers that never expire, put into the domain the
 * first time the player comes near. The flag records it, so a taken stash never comes back and
 * a saved game keeps both without a schema change. A weapon or garment in one is of the level of
 * its district (ADR-0059), kept within the player's ± 2, fixed when the stash is put in place.
 */
const placeStashes = (ctx: SimContext): void => {
  const player = ctx.world.with("player").first;
  if (!player) return;
  for (const s of WORLD_STASHES) {
    if (Math.hypot(player.position.x - s.at.x, player.position.z - s.at.z) > STASH_PLACE_RADIUS) continue;
    if (hasFlag(ctx.state.domain.flags, stashFlag(s.key))) continue;
    raiseFlag(ctx, stashFlag(s.key));
    const r = addContainer(ctx.state.domain.loot, {
      key: s.key,
      position: { x: s.at.x, y: s.at.y, z: s.at.z },
      chunk: ctx.streamer.chunkIdAt(s.at),
      expiresAtTick: Number.MAX_SAFE_INTEGER,
      lines: stashLines(s.lines, districtLevelAt(ctx, s.at), ctx.state.domain.progression.level),
    });
    ctx.state.domain = { ...ctx.state.domain, loot: r.loot };
    for (const old of r.evicted) ctx.bus.emit("LootExpired", { containerKey: old.key });
  }
};

/**
 * A container placed by a job's deed that never expires, like a stash (the armoury chest of W-3's
 * loud way, ADR-0082 stage 3b): its weapons of the district's level, within the player's ± 2.
 */
export const placeChest = (ctx: SimContext, key: string, at: { x: number; y: number; z: number }, lines: readonly LootLine[]): void => {
  const r = addContainer(ctx.state.domain.loot, {
    key,
    position: { x: at.x, y: at.y, z: at.z },
    chunk: ctx.streamer.chunkIdAt(at),
    expiresAtTick: Number.MAX_SAFE_INTEGER,
    lines: stashLines(lines, districtLevelAt(ctx, at), ctx.state.domain.progression.level),
  });
  ctx.state.domain = { ...ctx.state.domain, loot: r.loot };
  for (const old of r.evicted) ctx.bus.emit("LootExpired", { containerKey: old.key });
};

export const syncBags = (ctx: SimContext): void => {
  const expiry = expireContainers(ctx.state.domain.loot, ctx.tick);
  if (expiry.expired.length > 0) {
    ctx.state.domain = { ...ctx.state.domain, loot: expiry.loot };
    for (const c of expiry.expired) ctx.bus.emit("LootExpired", { containerKey: c.key });
  }
  const containers = ctx.state.domain.loot.containers;
  const live = new Map<string, Entity>();
  for (const e of [...ctx.world.with("lootBag")]) {
    if (containers.some((c) => c.key === e.lootBag.key && c.body === undefined)) live.set(e.lootBag.key, e);
    else ctx.world.remove(e);
  }
  for (const c of containers) {
    // The loot in a body has no bag: the body is searched (ADR-0119 E3).
    if (live.has(c.key) || c.body !== undefined || (c.chunk !== "" && !ctx.streamer.isLoaded(c.chunk))) continue;
    ctx.world.add(bagEntity(ctx, ctx.streamer.takeId(), c));
  }
};
