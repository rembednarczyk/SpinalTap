import {
  DISGUISE_FACTION,
  FACTIONS,
  QUICKHACK_IDS,
  isBuffId,
  isFactionId,
  SAVE_SCHEMA_VERSION,
  type SaveSnapshot,
  isCyberwareId,
  isGradedImplant,
  isRarity,
  MAX_ITEM_LEVEL,
  MIN_ITEM_LEVEL,
  isMemoryId,
  isEndingId,
  isActThreeEndingId,
  isActTwoEndingId,
  isStoryChoiceId,
  isStoryOption,
  isDifficultyProfile,
} from "@seki/core";
import { findItemsError } from "./validate-items";
import { findContractError, findContractOnSiteError, findFormerContractsError } from "./validate-contract";
import { findContractWave2Error, findEncountersError, findGangStandingsError, findMetroError, findStreetCrimesError } from "./validate-wave2";
import { findProgressionError } from "./validate-progression";
import { findEntityError, findReinforcementsError, findStrayBodiesError } from "./validate-entities";
import { findCarsError } from "./validate-cars";
import { findPoliceError } from "./validate-police";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isVec = (v: unknown): boolean => isObject(v) && isNum(v.x) && isNum(v.y) && isNum(v.z);

/** Returns a description of the first problem found, or null when the payload is a valid current-version snapshot. */
export const findSchemaError = (s: Json): string | null => {
  if (s.version !== SAVE_SCHEMA_VERSION) return "wrong version";
  if (!isNum(s.seed) || !isNum(s.rngState) || !isNum(s.tick)) return "seed/rngState/tick";
  if (!Array.isArray(s.entities)) return "entities";
  for (const e of s.entities) {
    const error = findEntityError(e, s.tick);
    if (error) return error;
  }
  const reinforcementsError = findReinforcementsError(s.reinforcements, s.tick);
  if (reinforcementsError) return reinforcementsError;
  const strayError = findStrayBodiesError(s.strayBodies, s.tick);
  if (strayError) return strayError;
  // ADR-0097 (v52): the player's cars.
  const carsError = findCarsError(s.cars);
  if (carsError) return carsError;
  // ADR-0116 stage 5b (v59): Tessen's calls and its units on them.
  const policeError = findPoliceError(s.police);
  if (policeError) return policeError;
  const st = s.streaming;
  if (!isObject(st) || !Array.isArray(st.loadedChunks) || !st.loadedChunks.every((c) => typeof c === "string")) return "streaming";
  // ADR-0038: leaves of resident doors that are moving or about to close.
  if (!Array.isArray(s.doors) || !s.doors.every((x) => isObject(x) && typeof x.key === "string" && isNum(x.open) && isNum(x.idle))) return "doors";
  // G-171: a profile waiting for the end of a fight, when there is one, is a valid one.
  if (s.pendingDifficulty !== undefined && !isDifficultyProfile(s.pendingDifficulty)) return "pending difficulty";
  // G-901: the last shot at the player is of no later tick than the save's.
  const lt = s.lastThreat;
  if (lt !== undefined && !(isObject(lt) && Number.isInteger(lt.tick) && (lt.tick as number) <= s.tick && (lt.source === undefined || typeof lt.source === "string"))) return "last threat";
  // G-178: a job over whose people are still in the world is a whole contract, as a running one.
  if (s.endedContract !== undefined && findContractOnSiteError(s.endedContract)) return "ended contract";
  // None twice, and none the job in the log or the ended one.
  const taken = [isObject(s.domain) && isObject(s.domain.contracts) ? s.domain.contracts.active : null, isObject(s.endedContract) ? s.endedContract.contract : null];
  if (s.formerContracts !== undefined && findFormerContractsError(s.formerContracts, taken)) return "former contracts";
  const d = s.domain;
  if (!isObject(d)) return "domain";
  const c = d.character;
  if (!isObject(c) || !(c.alias === null || typeof c.alias === "string")) return "character";
  if (!Array.isArray(c.memories) || !c.memories.every((m) => typeof m === "string" && isMemoryId(m))) return "memories";
  if (!isObject(c.cyberware) || !Object.values(c.cyberware).every((id) => typeof id === "string" && isCyberwareId(id))) return "cyberware";
  if (c.implantGrades !== undefined && findImplantGradesError(c.cyberware, c.implantGrades)) return "implant grades";
  if (!isObject(d.wallet) || !Number.isInteger(d.wallet.eddies) || (d.wallet.eddies as number) < 0) return "wallet";
  if (!isObject(d.reputation) || !Object.keys(FACTIONS).every((f) => isNum((d.reputation as Json)[f]))) return "reputation";
  if (!isObject(d.quests)) return "quests";
  for (const q of Object.values(d.quests)) {
    if (!isObject(q)) return "quest progress";
    if (q.status === "active" ? !Number.isInteger(q.stepIndex) : q.status !== "completed") return "quest progress";
  }
  if (!Array.isArray(d.flags) || !d.flags.every((f) => typeof f === "string")) return "flags";
  if (!isObject(d.preferences) || (d.preferences.cameraMode !== "FPP" && d.preferences.cameraMode !== "TPP")) return "preferences";
  if (d.preferences.trackedQuest !== undefined && typeof d.preferences.trackedQuest !== "string") return "preferences";
  const itemsError = findItemsError(d);
  if (itemsError) return itemsError;
  const contracts = d.contracts;
  if (!isObject(contracts) || !Number.isInteger(contracts.completed) || (contracts.completed as number) < 0) return "contracts";
  const activeError = contracts.active === null ? null : findContractError(contracts.active);
  if (activeError) return activeError;
  if (contracts.tally !== undefined && contracts.tally !== null && findTallyError(contracts.tally)) return "contract tally";
  const heatError = findHeatError(d.heat) ?? findNetrunError(d.netrun);
  if (heatError) return heatError;
  const wave2Error = findContractWave2Error(contracts) ?? findMetroError(d.metro) ?? findEncountersError(d.encounters) ?? findGangStandingsError(d.gangStandings) ?? findStreetCrimesError(d.streetCrimes);
  if (wave2Error) return wave2Error;
  if (!isObject(d.ability) || !isNum(d.ability.activeTime) || !isNum(d.ability.cooldown)) return "ability";
  const bodyError = findBodyError(d) ?? findProgressionError(d.progression);
  if (bodyError) return bodyError;
  // ADR-0066: every multiplier of the difficulty, in range.
  if (!isDifficultyProfile(d.difficulty)) return "difficulty";
  const story = d.story;
  if (!isObject(story) || !isObject(story.choices)) return "story";
  for (const [choice, option] of Object.entries(story.choices)) {
    if (!isStoryChoiceId(choice) || typeof option !== "string" || !isStoryOption(choice, option)) return "story choices";
  }
  if (!(story.ending === null || (typeof story.ending === "string" && isEndingId(story.ending)))) return "story ending";
  if (!(story.act2Ending === null || (typeof story.act2Ending === "string" && isActTwoEndingId(story.act2Ending)))) return "story ending";
  if (!(story.act3Ending === null || (typeof story.act3Ending === "string" && isActThreeEndingId(story.act3Ending)))) return "story ending";
  const clock = d.clock;
  if (!isObject(clock) || !Number.isInteger(clock.seconds) || (clock.seconds as number) < 0) return "clock";
  if (!(s.narrative === null || typeof s.narrative === "string")) return "narrative";
  if (!isObject(s.meta) || typeof s.meta.label !== "string" || typeof s.meta.objective !== "string") return "meta";
  return null;
};

/** The contract's debrief counters (ADR-0029). */
const findTallyError = (t: unknown): string | null => {
  if (!isObject(t) || !Number.isInteger(t.startTick) || (t.clearedTick !== undefined && !Number.isInteger(t.clearedTick))) return "tally";
  if (!Number.isInteger(t.extraKills) || (t.extraKills as number) < 0) return "tally";
  for (const flag of ["detected", "alarm", "damaged", "hacked", "bonusLost"] as const) if (typeof t[flag] !== "boolean") return "tally";
  return null;
};

/** Grades of installed implants (v32): only a graded implant (the cyberdeck) in its slot, a known tier and a level 1..30. */
const findImplantGradesError = (cyberware: Json, grades: unknown): string | null => {
  if (!isObject(grades)) return "implant grades";
  for (const [slot, g] of Object.entries(grades)) {
    const id = cyberware[slot];
    if (typeof id !== "string" || !isCyberwareId(id) || !isGradedImplant(id)) return "implant grades";
    if (!isObject(g) || !isRarity(g.rarity) || !Number.isInteger(g.level) || (g.level as number) < MIN_ITEM_LEVEL || (g.level as number) > MAX_ITEM_LEVEL) return "implant grades";
  }
  return null;
};

/** Heat (ADR-0029): level 0..3, the hunting faction, the search. */
const findHeatError = (h: unknown): string | null => {
  if (!isObject(h) || !Number.isInteger(h.level) || (h.level as number) < 0 || (h.level as number) > 3) return "heat";
  if (!(h.faction === null || (typeof h.faction === "string" && isFactionId(h.faction)))) return "heat";
  if (typeof h.searching !== "boolean" || !(h.lastKnown === null || isVec(h.lastKnown)) || !isNum(h.searchLeft) || !isNum(h.cooldown)) return "heat";
  return null;
};

/** The cyberdeck (ADR-0029): RAM and the upload in progress. */
const findNetrunError = (n: unknown): string | null => {
  if (!isObject(n) || !isNum(n.ram) || n.ram < 0) return "netrun";
  const u = n.upload;
  if (u === null) return null;
  if (!isObject(u) || typeof u.hackId !== "string" || !(QUICKHACK_IDS as readonly string[]).includes(u.hackId)) return "netrun upload";
  if (typeof u.target !== "string" || !isNum(u.left) || !isNum(u.ram)) return "netrun upload";
  return null;
};

/** Buffs, capacity shards and the disguise (ADR-0033). */
const findBodyError = (d: Json): string | null => {
  if (!Array.isArray(d.buffs) || !d.buffs.every((b) => isObject(b) && isBuffId(b.id) && isNum(b.left) && b.left > 0)) return "buffs";
  if (new Set(d.buffs.map((b: Json) => b.id)).size !== d.buffs.length) return "buffs";
  if (!Number.isInteger(d.capacityShards) || (d.capacityShards as number) < 0) return "capacity shards";
  const g = d.disguise;
  if (!isObject(g) || typeof g.blown !== "boolean" || !(g.role === null || (typeof g.role === "string" && Object.hasOwn(DISGUISE_FACTION, g.role)))) return "disguise";
  return null;
};

export const isSaveSnapshot = (s: Json): s is Json & SaveSnapshot => findSchemaError(s) === null;
