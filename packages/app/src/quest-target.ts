import { type ContractGiverId, type DomainState, type GameClock, QUEST_DEFINITIONS, type QuestTarget, type Vec3, contractGiver, contractKind, stepTarget } from "@seki/core";
import { type ActorDef, SCHEDULES, WORLD_CHUNKS, isPresent, planFor, scheduledPose } from "@seki/sim";
import { contractEntryId, shownEntryId } from "./objective";

/** What the minimap needs to mark the target of the shown step: whom, and where to look if they are not in the world. */
export interface QuestMark {
  readonly actor: string;
  readonly spot: Vec3 | null;
}

/** Who each contract giver is in the world: the key of their character (Kaito is the bar's "fixer"). */
const GIVER_ACTORS: Readonly<Record<ContractGiverId, string>> = { kaito: "fixer", hana: "hana", genzo: "genzo" };

/** Whom a delivery's package goes to: Hana, at her stall (`contract.kind.delivery`). */
const DELIVERY_RECIPIENT = "hana";

/**
 * The character the shown entry's step sends the player to: a quest step's target, the giver
 * of a cleared contract ("go back to … for your pay", G-1072), or Hana for a running delivery (the
 * package goes to her stall, G-1075: the job has no target, crate or terminal for the map to mark).
 * Another running contract has none: its targets, crate or terminal are marked on the map themselves.
 */
const entryTarget = (domain: DomainState, id: string): QuestTarget | undefined => {
  const contract = domain.contracts.active;
  if (contract && id === contractEntryId(contract)) {
    if (contract.status === "cleared") return { actor: GIVER_ACTORS[contractGiver(contract).id] };
    return contractKind(contract) === "delivery" ? { actor: DELIVERY_RECIPIENT } : undefined;
  }
  const quest = QUEST_DEFINITIONS.find((q) => q.id === id);
  const progress = quest ? domain.quests[quest.id] : undefined;
  const step = quest && progress?.status === "active" ? quest.steps[progress.stepIndex] : undefined;
  return step ? stepTarget(step, domain.flags) : undefined;
};

/**
 * The target of the step the HUD shows (`shownEntryId`, the journal's pin included), a quest's or
 * a contract's alike: none for a step that marks its own targets, or once the character is dead.
 */
export const shownQuestTarget = (domain: DomainState): QuestTarget | null => {
  const id = shownEntryId(domain);
  const target = id ? entryTarget(domain, id) : undefined;
  return target && !domain.flags.includes(`dead:${target.actor}`) ? target : null;
};

let actorsByKey: Map<string, ActorDef[]> | null = null;

/** The content's characters by key; a key may have one per place, each with its presence condition. */
const actorDefs = (key: string): readonly ActorDef[] => {
  if (!actorsByKey) {
    actorsByKey = new Map();
    for (const chunk of WORLD_CHUNKS) {
      for (const def of chunk.actors) actorsByKey.set(def.spawn.key, [...(actorsByKey.get(def.spawn.key) ?? []), def]);
    }
  }
  return actorsByKey.get(key) ?? [];
};

/**
 * Where a character should be while it is not in the world (its chunk asleep, or not there yet):
 * on its daily plan at this hour (the one its flags pick, ADR-0108), else at the spawn its presence
 * flags pick, else its first one.
 */
export const expectedSpot = (actor: string, flags: readonly string[], clock: GameClock): Vec3 | null => {
  const plan = SCHEDULES[actor];
  if (plan) return scheduledPose(planFor(plan, flags), clock).position;
  const defs = actorDefs(actor);
  return (defs.find((d) => isPresent(d.when, flags)) ?? defs[0])?.spawn.position ?? null;
};

/** The mark of the shown step for the minimap, or nothing when it sends the player to no one. */
export const questMark = (domain: DomainState): QuestMark | undefined => {
  const target = shownQuestTarget(domain);
  return target ? { actor: target.actor, spot: expectedSpot(target.actor, domain.flags, domain.clock) } : undefined;
};
