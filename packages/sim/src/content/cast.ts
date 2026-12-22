import type { CastKey } from "@seki/core";
import { fnv1a } from "../rng/derive-random";

/**
 * Who plays whom (ADR-0076): the spawn key of a character placed by content (`ActorDef.spawn.key`,
 * the `npcKey` of a street scene) and the named character of the story it is. The renderer picks
 * the model by the name; spawn keys without one are the background, seen by `look` alone.
 */
export const CAST_OF_SPAWN: Readonly<Record<string, CastKey>> = {
  // Kaito's spawn key is his role: the fixer of Neon Koi.
  fixer: "kaito",
  mori: "mori",
  ume: "ume",
  hana: "hana",
  genzo: "genzo",
  ren: "ren",
  kurosawa: "kurosawa",
  // Act III on the Castle (ADR-0095): Kurosawa again, by the Trinity Chapel.
  "kurosawa-castle": "kurosawa",
  // The archivist of Kagami by the Chapel's core (ADR-0095): a role, no name, but always the same woman.
  archivist: "archivist",
  fumiko: "fumiko",
  kenta: "kenta",
  goro: "goro",
  oyaji: "oyaji",
  sachiko: "sachiko",
  tetsu: "tetsu",
  hideo: "hideo",
  mei: "mei",
  // The street scenes' people (`EncounterDef.npcKey`).
  "enc-sabu": "sabu",
  "enc-hina": "hina",
  "enc-takumi": "takumi",
  "enc-shiro": "shiro",
  "enc-tomo": "tomo",
  "enc-nobu": "nobu",
  "enc-koji": "koji",
  "enc-daigo": "daigo",
  "enc-riko": "riko",
  "enc-kiku": "kiku",
  "enc-akane": "akane",
  "enc-salaryman": "salaryman",
  "enc-gull-guard": "gull-guard",
  // Neon Koi (ADR-0038).
  "koi-barman": "barman",
  "koi-regular-1": "koi-regular-1",
  "koi-regular-2": "koi-regular-2",
  // The side job "Wierni hologramu" (ADR-0108): the sexton and the kid of Plac po Farze, Kurosawa on Zamkowa.
  setsuko: "setsuko",
  nao: "nao",
  "kurosawa-zamkowa": "kurosawa",
};

/**
 * The people of the story without a name (ADR-0076 stage 2): a role and a look of their own. Every
 * other one is named, and its corpse stays (ADR-0119 E5, `ActorDef.corpse: "keep"`).
 */
export const UNNAMED_CAST: ReadonlySet<CastKey> = new Set<CastKey>(["barman", "koi-regular-1", "koi-regular-2", "salaryman", "gull-guard", "archivist"]);

/** Is the character a spawn key plays (or a street scene's `npcKey`) one with a name in the story? */
export const isNamedCast = (key: string): boolean => {
  const cast = castViewOf(key, key).cast;
  return cast !== undefined && !UNNAMED_CAST.has(cast);
};

/** The defector of every escort job is Mika (`contractEscortKey`: the contract's id and "-escort"). */
const ESCORT_SUFFIX = "-escort";

/** Is the key an escort job's defector's (Mika, `contractEscortKey`)? */
export const isEscortKey = (key: string): boolean => key.endsWith(ESCORT_SUFFIX);

/**
 * The view fields that pick a character's model: its name, if it is one of the story, and the
 * seed of its look, a hash of `seed` (its spawn key, or a passer-by's chunk and index). Fixed by
 * the key, so a loaded game shows the same people; it is no state of the simulation.
 */
export const castViewOf = (key: string | undefined, seed: string): { readonly cast?: CastKey; readonly look: number } => {
  const cast = key ? (CAST_OF_SPAWN[key] ?? (isEscortKey(key) ? "mika" : undefined)) : undefined;
  return cast ? { cast, look: fnv1a(seed) } : { look: fnv1a(seed) };
};
