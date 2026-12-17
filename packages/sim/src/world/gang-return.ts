import { type GameClock, GANG_RULES, SECONDS_PER_HOUR, TERRITORIES, type TerritoryId, dawnsBetween } from "@seki/core";
import { lazy } from "../content/lazy";
import { GAME_ACTORS } from "../content/street-props";
import { actorChunkOf } from "../content/world-map";
import { deadFlag, lootedFlag } from "../systems/death-system";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { lowerFlag } from "./domain-ops";

/*
 * The gangs come back (ADR-0119 §8, stage E6; the user's answer 4 of 6.12). A member of a gang's
 * territory (ADR-0091, `ai.territory`) the player killed keeps its `dead:<key>` only for a while: it
 * is lowered once she is in another district with the member's chunk asleep, or after she waited an
 * hour of game time or past a dawn. The member then comes as any keyed character does, with its
 * chunk or its condition (`syncPresence`): built new from its template, so with full health, no
 * memory of the fight and, at its next death, the same loot again (its stream is `loot:<key>`); G-918's mark goes with the flag.
 * Nobody else comes back: the contracts' people (`contractTag`), the quests' and the side jobs' are
 * not in the territories' groups, so their flags stay. Flags alone, so the save keeps its schema.
 */

/** A territory's member of the content: its key, its territory, the chunk it comes with. */
interface Member {
  readonly territory: TerritoryId;
  readonly chunk: string;
}

/** The members of the territories by key: the groups of ADR-0091 stage 4 and the Rynek's patrols (ADR-0048). */
export const territoryMembers = lazy(
  (): ReadonlyMap<string, Member> =>
    new Map(GAME_ACTORS.flatMap((a) => (a.kind === "ganger" && a.territory && a.spawn.tag === null ? [[a.spawn.key, { territory: a.territory, chunk: actorChunkOf(a) }] as const] : []))),
);

const DEAD = "dead:";

/** The killed members of the flags, in the flags' order. */
const killedMembers = (ctx: SimContext): [string, Member][] => {
  let out: [string, Member][] | null = null;
  for (const f of ctx.state.domain.flags) {
    if (!f.startsWith(DEAD)) continue;
    const m = territoryMembers().get(f.slice(DEAD.length));
    if (m) (out ??= []).push([f.slice(DEAD.length), m]);
  }
  return out ?? [];
};

/** Those of `killed` whose body is gone: one still about (lying, carried, hidden) holds its key until it goes. */
const bodiesGone = (ctx: SimContext, killed: readonly [string, Member][]): [string, Member][] => {
  if (killed.length === 0) return [];
  const about = new Set<string>();
  for (const e of ctx.world) if (e.key) about.add(e.key);
  return killed.filter(([key]) => !about.has(key));
};

const bringBack = (ctx: SimContext, key: string): void => {
  lowerFlag(ctx, deadFlag(key));
  lowerFlag(ctx, lootedFlag(key));
};

/** Every step: the killed members of a district she is not in, their chunk asleep, come back. */
export const returnMembersAway = (ctx: SimContext, player: Entity | null): void => {
  if (!player) return;
  const killed = killedMembers(ctx);
  if (killed.length === 0) return;
  const here = ctx.streamer.districtAt(player.position);
  const away = killed.filter(([, m]) => TERRITORIES[m.territory].district !== here && !ctx.streamer.isLoaded(m.chunk));
  for (const [key] of bodiesGone(ctx, away)) bringBack(ctx, key);
};

/** Did a wait from `from` to `to` last long enough to bring the gangs back: an hour, or past a dawn? */
export const longWait = (from: GameClock, to: GameClock): boolean =>
  to.seconds - from.seconds >= GANG_RULES.returnWaitHours * SECONDS_PER_HOUR || dawnsBetween(from, to) > 0;

/** After a wait (`wait`, `TimeSkipped`) of the threshold: every killed member whose body is gone comes back. */
export const returnMembersAfterWait = (ctx: SimContext, from: GameClock, to: GameClock): void => {
  if (!longWait(from, to)) return;
  for (const [key] of bodiesGone(ctx, killedMembers(ctx))) bringBack(ctx, key);
};
