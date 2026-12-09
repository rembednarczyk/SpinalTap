/**
 * v55 -> v56 (ADR-0119 E1): every death leaves a corpse, with its `death` (cause, tick, by the
 * player). Until v56 bodies were left only by a takedown and by one shot dead while knocked out,
 * so every dead body of an older save gets the takedown's death, the player's, at tick 0: the
 * first out of the interim cap. A body knocked out (alive) gets nothing. Bodies lie in the saved
 * entities, in the heat's reinforcements and in the muggers' stray bodies. The cause is spelled
 * out: a migration describes the schema of its time.
 */
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const V56_DEATH = { cause: "takedown", tick: 0, byPlayer: true } as const;

/** An entity's state with its dead body's death; anything else as it was. */
const withDeath = (state: unknown): unknown => {
  if (!isObject(state) || !isObject(state.downed) || state.downed.dead !== true || "death" in state.downed) return state;
  return { ...state, downed: { ...state.downed, death: { ...V56_DEATH } } };
};

/** A list entry whose `state` is an entity's (a reinforcement, a stray body). */
const withStateDeath = (entry: unknown): unknown => (isObject(entry) && "state" in entry ? { ...entry, state: withDeath(entry.state) } : entry);

export const dateCorpses = (old: Json): Json => {
  const out: Json = { ...old, version: 56 };
  if (Array.isArray(old.entities)) out.entities = old.entities.map(withDeath);
  const r = old.reinforcements;
  if (isObject(r) && Array.isArray(r.people)) out.reinforcements = { ...r, people: r.people.map(withStateDeath) };
  if (Array.isArray(old.strayBodies)) out.strayBodies = old.strayBodies.map(withStateDeath);
  return out;
};
