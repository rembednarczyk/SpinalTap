import { SAVE_SCHEMA_VERSION, START_CLOCK, streetCrimesAt } from "@seki/core";
import { EARLY_MIGRATIONS } from "./migrations-early";
import { moveMarketToAlchemia } from "./market-move";
import { levelAlchemiaT2, moveHebiStash, raiseAlchemiaPavilion, rebuildAlchemia } from "./alchemia-rebuild";
import { digAlchemiaParking } from "./alchemia-parking";
import { startActThree } from "./act3-story";
import { dateCorpses } from "./corpse-death";
import { placeParkedFlags } from "./parked-taken-places";
import { stowHiddenBodies } from "./stowed-bodies";
import { rebuildDocksAsW3 } from "./w3-site";
import { withV28Level } from "./progression-migration";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Migration n upgrades a version-n payload to version n+1. Every schema change bumps
 * SAVE_SCHEMA_VERSION and adds an entry here; old saves are walked forward step by step.
 */
export const MIGRATIONS: Readonly<Record<number, (old: Json) => Json>> = {
  ...EARLY_MIGRATIONS,
  // v18 -> v19 (ADR-0065, stage 3): bodies are saved (`downed` of an entity, optional). An older
  // save has none: whoever was knocked out in it was saved as awake and wakes up so, and the
  // dead of a takedown had vanished. Nothing to change but the version.
  18: (old) => ({ ...old, version: 19 }),
  // v19 -> v20 (G-171): a difficulty profile asked for in a fight is saved while it waits for the
  // fight's end (optional). An older save has none waiting: what was asked was lost already.
  19: (old) => ({ ...old, version: 20 }),
  // v20 -> v21 (G-174): a guard's suspicion is saved while it builds up (optional). An older save
  // has every guard calm, as it loaded before.
  20: (old) => ({ ...old, version: 21 }),
  // v21 -> v22 (G-178): the contract ended with its people still in the world is saved (optional).
  // An older save has none: its guards were gone on loading, as they are now.
  21: (old) => ({ ...old, version: 22 }),
  // v22 -> v23 (G-179): the heat's reinforcements are saved (optional). An older save has none:
  // its reinforcements were gone on loading, and still are.
  22: (old) => ({ ...old, version: 23 }),
  // v23 -> v24 (G-188): an AI pinned in the world while its chunk sleeps is marked with its time
  // outside every loaded chunk (`away`, optional). An older save has none marked: its pinned AIs
  // load by their alert, as before.
  23: (old) => ({ ...old, version: 24 }),
  // v24 -> v25 (G-185): an NPC's gun mid-fight and a sniper's state are saved (optional). An older
  // save has every NPC's gun loaded and at rest and every sniper idle, as it loaded before.
  24: (old) => ({ ...old, version: 25 }),
  // v25 -> v26 (G-202): each of the heat's reinforcements is saved with the tick it came in at,
  // which tells it from one of another heat with the same `n` (the XP for a quickhack on it is
  // paid once). An older save's came in no later than it was saved: they are given the save's
  // tick, those who come in after the load a later one. None of them paid XP before.
  25: (old) => {
    const r = old.reinforcements;
    if (!isObject(r) || !Array.isArray(r.people)) return { ...old, version: 26 };
    const since = Number.isInteger(old.tick) ? Math.max(0, old.tick as number) : 0;
    const people = r.people.map((p: unknown) => (isObject(p) ? { ...p, since } : p));
    return { ...old, version: 26, reinforcements: { ...r, people } };
  },
  // v26 -> v27 (G-208): a walking NPC's stuck check is saved (`walk`, optional). An older save has
  // none: every NPC starts a new stretch of its walk on loading, as it did before.
  26: (old) => ({ ...old, version: 27 }),
  // v27 -> v28 (G-233): the bodies of a won mugging's muggers are saved (`strayBodies`, optional).
  // An older save has none: they were gone on loading, and still are.
  27: (old) => ({ ...old, version: 28 }),
  // v28 -> v29 (ADR-0059, stage 4): every weapon and garment has a level, in the bag and in the
  // loot bags. An older save's pieces get the level of their tier (`V28_LEVEL_OF_TIER`); there
  // were no epic or legendary ones, so no traits either.
  28: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const progression = isObject(domain.progression) ? domain.progression : {};
    const player = Number.isInteger(progression.level) ? (progression.level as number) : 1;
    const inventory = isObject(domain.inventory) ? domain.inventory : null;
    const loot = isObject(domain.loot) ? domain.loot : null;
    const items = inventory && Array.isArray(inventory.items) ? { inventory: { ...inventory, items: inventory.items.map((i) => withV28Level(i, "def", player)) } } : {};
    const containers =
      loot && Array.isArray(loot.containers)
        ? {
            loot: {
              ...loot,
              containers: loot.containers.map((c) => (isObject(c) && Array.isArray(c.lines) ? { ...c, lines: c.lines.map((l) => withV28Level(l, "item", player)) } : c)),
            },
          }
        : {};
    return { ...old, version: 29, domain: { ...domain, ...items, ...containers } };
  },
  // v29 -> v30 (ADR-0063 stage 6): the market on Aleja Tysiąclecia is gone and its people are in
  // Alchemia. A save made in it wakes on the avenue; its people and stashes go to their new places.
  29: moveMarketToAlchemia,
  // v30 -> v31 (ADR-0059, stage 6): the progression keeps the player's style and her bad luck. An
  // older save has fought no fight the loot remembers and had no bad luck yet.
  30: (old) => {
    const domain = isObject(old.domain) ? old.domain : null;
    if (!domain || !isObject(domain.progression)) return { ...old, version: 31 };
    return { ...old, version: 31, domain: { ...domain, progression: { ...domain.progression, style: [], unlucky: 0 } } };
  },
  // v31 -> v32 (decision of 6.11 after ADR-0059 stage 6): an installed cyberdeck keeps its tier and
  // level (`character.implantGrades`, optional). An older save had no cyberdeck, so nothing changes.
  31: (old) => ({ ...old, version: 32 }),
  // v32 -> v33 (ADR-0074 stage 1): Alchemia rebuilt by the investor's plan. A save made in the old
  // hall, its stalls, lift or terrace wakes on T1 in front of the food hall; the market's people
  // come back at their new places, the roof stash goes by Ren on the green roof.
  32: rebuildAlchemia,
  // v33 -> v34 (ADR-0074 stage 2): T2 levelled before the rebuilt Arkady where the Hebi hollow was. A
  // save made in the hollow or on the ground the square changed wakes on T2; the overpass bag goes
  // before the Arkady's arches, the bags on the square onto T2, the lookout back under the arches.
  33: levelAlchemiaT2,
  // v34 -> v35 (ADR-0074 stage 3): the triangular pavilion raised on the corner of Bajkowskiego and
  // Lubartowska. The Hebi bag by Ren goes onto its roof and Ren's state is dropped (he comes back
  // there from the content); a save made on its ground wakes by the foot of its ladder.
  34: raiseAlchemiaPavilion,
  // v35 -> v36 (ADR-0074 stage 4): P-1 dug under the car park, its ramp's trench and its stair core's
  // house on it. A save made on that ground wakes on the car park by the ramp's top, its bags with
  // her; Sachiko's state is dropped (she comes back behind her counter turned to the door from P-1).
  35: digAlchemiaParking,
  // v36 -> v37 (G-625): a chasing ganger keeps the goal of its wide way round a long barrier
  // (`walk.chase`, optional). An older save has none: it plans one on its first step, if it needs it.
  36: (old) => ({ ...old, version: 37 }),
  // v37 -> v38 (G-643): a chasing ganger keeps the next wide way being made for it (`walk.chaseNext`,
  // optional). An older save has none: it walks the one it has, or starts one on its first step.
  37: (old) => ({ ...old, version: 38 }),
  // v38 -> v39 (ADR-0082 stage 1): the docks rebuilt as Tessen's sector W-3. A save made on that
  // ground wakes on the public strip by the metro, the bodies and bags left there with her; the
  // docks' people come back from the content; a running escort is called off without a penalty.
  38: rebuildDocksAsW3,
  // v39 -> v40 (ADR-0082 stage 3): the sabotage of W-3, a contract with its way (`route`) and its
  // way out seen (`seenLeaving`), both optional. An older save runs no sabotage: nothing changes.
  39: (old) => ({ ...old, version: 40 }),
  // v40 -> v41 (G-883): what a fight leaves between two steps, optional: velocities, blows in
  // progress and the player's stance. An older save loads everyone at rest, as it did.
  40: (old) => ({ ...old, version: 41 }),
  // v41 -> v42 (ADR-0082 stage 3b): W-3's loud way, the contract's charges, the one being planted,
  // the fuse, the blast and the alarm's tick, all optional. A v41 save has a sabotage on the
  // quiet way at most; one loaded with the alarm up before the virus is in turns loud on its
  // first step (onAlarm in sabotage-system.ts), as a v42 game would.
  41: (old) => ({ ...old, version: 42 }),
  // v42 -> v43 (G-901): the last shot at the player, optional. A v42 save has none and loads as
  // before, the street taking her next shot as if nobody had fired at her.
  42: (old) => ({ ...old, version: 43 }),
  // v43 -> v44 (G-913): the player's step onto a ladder's rungs under way, optional. A v43 save
  // made in it loads hanging where she was, as before.
  43: (old) => ({ ...old, version: 44 }),
  // v44 -> v45 (ADR-0089 stage 3): a gunner's burst and sidestep, optional. A v44 save has none:
  // its gunners start a burst whole and stand a moment before their first sidestep.
  44: (old) => ({ ...old, version: 45 }),
  // v45 -> v46 (ADR-0089 stage 4): a gunner's attack token, optional. A v45 save has none: its
  // gunners take the tokens again in the first step after the load.
  45: (old) => ({ ...old, version: 46 }),
  // v46 -> v47 (ADR-0089 stage 5): the difficulty's `npcPressure`. A profile that is one of the
  // presets gets its preset's (Story 0.6, Hard 1.5: a Hard game stays Hard), any other 1, the
  // pressure every game had before; the profile waiting for a fight's end too.
  46: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const pending = isObject(old.pendingDifficulty) ? { pendingDifficulty: withPressure(old.pendingDifficulty) } : {};
    const difficulty = isObject(domain.difficulty) ? { difficulty: withPressure(domain.difficulty) } : {};
    return { ...old, version: 47, ...pending, domain: { ...domain, ...difficulty } };
  },
  // v47 -> v48 (ADR-0091 stage 2): the gangs' standings per district. A v47 save has none: every
  // gang is calm everywhere, with no grudge, as the city was before.
  47: (old) => ({ ...old, version: 48, domain: { ...(isObject(old.domain) ? old.domain : {}), gangStandings: {} } }),
  // v48 -> v49 (ADR-0091 stage 5): the street's crimes. A v48 save gets the board of its clock with
  // nothing done, the day's count at 0 and nothing followed.
  48: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const clock = isObject(domain.clock) && typeof domain.clock.seconds === "number" ? { seconds: domain.clock.seconds } : START_CLOCK;
    return { ...old, version: 49, domain: { ...domain, streetCrimes: streetCrimesAt(clock) } };
  },
  // v49 -> v50 (ADR-0074 stage 5d2): Hebi's stash into the shelter under T2 (`alchemia-rebuild.ts`).
  49: moveHebiStash,
  // v50 -> v51 (ADR-0095): act III's ending in the story, "Źródło" started after act II (`act3-story.ts`).
  50: startActThree,
  // v51 -> v52 (ADR-0097): the player's cars, optional: an older save has none, she loads on foot.
  51: (old) => ({ ...old, version: 52 }),
  // v52 -> v53 (ADR-0097 §5): a car's damage, optional: an older save's cars are whole.
  52: (old) => ({ ...old, version: 53 }),
  // v53 -> v54 (ADR-0108 stage 1): the daily plan in force, optional: an older save's characters take the flags' plan.
  53: (old) => ({ ...old, version: 54 }),
  // v54 -> v55 (ADR-0116 stage 3): Tessen's patrol car among her cars, its repulsors, air brake and
  // locator optional. An older save has none: only the version changes.
  54: (old) => ({ ...old, version: 55 }),
  // v55 -> v56 (ADR-0119 E1): every death leaves a corpse with its `death`; an older save's dead
  // bodies (a takedown's, one shot while knocked out) get the takedown's, the player's, at tick 0.
  55: dateCorpses,
  // v56 -> v57 (G-1158): an overturned car's seconds lying and its turn back onto its wheels, both
  // optional. An older save's cars have neither (none lying, none turning): only the version changes.
  56: (old) => ({ ...old, version: 57 }),
  // v57 -> v58 (G-978, ADR-0115): a taken parked car's flag by its place; an index flag gets the place
  // of a frozen table, or is dropped when the index named different cars (`parked-taken-places.ts`).
  57: placeParkedFlags,
  // v58 -> v59 (ADR-0116 stage 5b, G-1211): Tessen's calls and its units on them, optional. An older
  // save has none out (a unit on a call was not saved, its patrol back on its beat): its list is empty,
  // which the save writes as no `police` at all, so only the version changes.
  58: (old) => ({ ...old, version: 59 }),
  // v59 -> v60 (ADR-0116 stage 5b2): a patrol car's crew at its doors in the clips, optional. An older
  // save has none in a clip (its crew got out and in at once): written as no `acts`, so only the version changes.
  59: (old) => ({ ...old, version: 60 }),
  // v60 -> v61 (ADR-0119 E3): a fallen weapon's container (`style` "weapon"); an older save has none.
  60: (old) => ({ ...old, version: 61 }),
  // v61 -> v62 (ADR-0119 E3, part 2): a dead enemy's loot in its body (`body`); an older save's lies
  // as bags on the ground, so only the version changes.
  61: (old) => ({ ...old, version: 62 }),
  // v62 -> v63 (ADR-0066 stage 3): the difficulty's `parryWindow`. A profile that is one of the
  // presets gets its preset's (Story 1.5, Hard 0.8), any other 1, the window every game had before;
  // the profile waiting for a fight's end too.
  62: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const pending = isObject(old.pendingDifficulty) ? { pendingDifficulty: withParry(old.pendingDifficulty) } : {};
    const difficulty = isObject(domain.difficulty) ? { difficulty: withParry(domain.difficulty) } : {};
    return { ...old, version: 63, ...pending, domain: { ...domain, ...difficulty } };
  },
  // v63 -> v64 (ADR-0126): the player's dodge roll and its cooldown in her stance, optional. An older
  // save has none, so only the version changes.
  63: (old) => ({ ...old, version: 64 }),
  // v64 -> v65 (ADR-0119 E3, part 4): the takeaway bag of a body cleared away (`style` "takeaway"); an
  // older save's lies as an ordinary bag, so only the version changes.
  64: (old) => ({ ...old, version: 65 }),
  // v65 -> v66 (ADR-0119 E4): hidden bodies leave the world, their spots taken for good by flags.
  65: stowHiddenBodies,
  // v66 -> v67 (ADR-0125 etap 3c): a woken body's getting up (`rising`), optional: an older save's woken stand.
  66: (old) => ({ ...old, version: 67 }),
  // v67 -> v68 (ADR-0089 stage 7a): a gunner's fight from cover (`tactic.cover`), optional: an older save's gunners fight in the open.
  67: (old) => ({ ...old, version: 68 }),
  // v68 -> v69 (ADR-0125 4b1): a heavy blow or a kick under way, the attack button's hold and the
  // sidestep dodge, optional: an older save has none of them under way.
  68: (old) => ({ ...old, version: 69 }),
  // v69 -> v70 (G-1391, G-1295): who sits in Tessen's cars on calls and how far up their doors are (`seats`, `doors` of
  // `police.units[]`), optional: an older save's are told on loading by who of a crew is out or at a door (`police-save.ts`).
  69: (old) => ({ ...old, version: 70 }),
};

/** The v46 presets' six multipliers and the pressure each gets in v47 (ADR-0089 stage 5), spelled out. */
const V46_PRESSURES: readonly (readonly [Readonly<Record<string, number>>, number])[] = [
  [{ damageTaken: 0.5, npcAccuracy: 0.6, awareness: 0.6, reinforce: 0.5, npcHealth: 0.8, snipeTell: 1.6 }, 0.6],
  [{ damageTaken: 1.4, npcAccuracy: 1.25, awareness: 1.3, reinforce: 1.5, npcHealth: 1.2, snipeTell: 0.8 }, 1.5],
];

/** A v46 difficulty profile with its v47 `npcPressure`: its preset's, else 1. */
const withPressure = (p: Json): Json => {
  const preset = V46_PRESSURES.find(([fields]) => Object.entries(fields).every(([k, v]) => p[k] === v));
  return { ...p, npcPressure: preset?.[1] ?? 1 };
};

/** The v62 presets' seven multipliers and the parry window each gets in v63 (ADR-0066 stage 3), spelled out. */
const V62_PARRY: readonly (readonly [Readonly<Record<string, number>>, number])[] = [
  [{ damageTaken: 0.5, npcAccuracy: 0.6, awareness: 0.6, reinforce: 0.5, npcHealth: 0.8, snipeTell: 1.6, npcPressure: 0.6 }, 1.5],
  [{ damageTaken: 1.4, npcAccuracy: 1.25, awareness: 1.3, reinforce: 1.5, npcHealth: 1.2, snipeTell: 0.8, npcPressure: 1.5 }, 0.8],
];

/** A v62 difficulty profile with its v63 `parryWindow`: its preset's, else 1. */
const withParry = (p: Json): Json => {
  const preset = V62_PARRY.find(([fields]) => Object.entries(fields).every(([k, v]) => p[k] === v));
  return { ...p, parryWindow: preset?.[1] ?? 1 };
};

export class MigrationError extends Error {}

export const migrate = (payload: Json): Json => {
  let current = payload;
  let version = current.version;
  if (typeof version !== "number" || !Number.isInteger(version)) throw new MigrationError("missing schema version");
  if (version > SAVE_SCHEMA_VERSION) throw new MigrationError(`save is from a newer version (${version})`);
  while (version < SAVE_SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new MigrationError(`no migration from version ${version}`);
    current = step(current);
    version = current.version;
    if (typeof version !== "number") throw new MigrationError("migration produced no version");
  }
  return current;
};
