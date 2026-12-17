import { SAVE_SCHEMA_VERSION, START_CLOCK, progressionFromXp, streetCrimesAt } from "@seki/core";
import { moveMarketToAlchemia } from "./market-move";
import { levelAlchemiaT2, moveHebiStash, raiseAlchemiaPavilion, rebuildAlchemia } from "./alchemia-rebuild";
import { digAlchemiaParking } from "./alchemia-parking";
import { startActThree } from "./act3-story";
import { dateCorpses } from "./corpse-death";
import { placeParkedFlags } from "./parked-taken-places";
import { rebuildDocksAsW3 } from "./w3-site";
import { compensatingShards, retroactiveXp, withV28Level } from "./progression-migration";

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Migration n upgrades a version-n payload to version n+1. Every schema change bumps
 * SAVE_SCHEMA_VERSION and adds an entry here; old saves are walked forward step by step.
 */
export const MIGRATIONS: Readonly<Record<number, (old: Json) => Json>> = {
  // v1 (pre-release prototype): currency was "credits", no camera preference,
  // no saved RNG state and no AI alert flags.
  1: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const wallet = isObject(domain.wallet) ? domain.wallet : {};
    const entities = Array.isArray(old.entities) ? old.entities : [];
    return {
      ...old,
      version: 2,
      rngState: typeof old.rngState === "number" ? old.rngState : old.seed,
      entities: entities.map((e: unknown) => (isObject(e) ? { alerted: false, ...e } : e)),
      domain: {
        ...domain,
        wallet: { eddies: typeof wallet.credits === "number" ? wallet.credits : (wallet.eddies ?? 0) },
        preferences: isObject(domain.preferences) ? domain.preferences : { cameraMode: "FPP" },
      },
    };
  },
  // v2 (M0): no inventory, fixer contracts or ability state. Old saves get the M1 starter kit.
  2: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    return {
      ...old,
      version: 3,
      domain: {
        ...domain,
        inventory: isObject(domain.inventory) ? domain.inventory : { medkit: 1 },
        contracts: isObject(domain.contracts) ? domain.contracts : { active: null, completed: 0 },
        ability: isObject(domain.ability) ? domain.ability : { activeTime: 0, cooldown: 0 },
      },
    };
  },
  // v3 (M1): Doktor Mori's clinic was counted as a civilian. M2 makes it its own faction,
  // starting neutral; the other standings carry over unchanged.
  3: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const reputation = isObject(domain.reputation) ? domain.reputation : {};
    return {
      ...old,
      version: 4,
      domain: {
        ...domain,
        reputation: { ...reputation, clinic: typeof reputation.clinic === "number" ? reputation.clinic : 0 },
      },
    };
  },
  // v4 (M2): no main-thread story state. A save that already finished the first contract
  // starts act I ("Echo") at its first step, as a live game would on completing it.
  4: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const quests = isObject(domain.quests) ? domain.quests : {};
    // Ids are spelled out: a migration describes the schema of its time, not today's content.
    const first = quests.m0_first_contract;
    const startEcho = isObject(first) && first.status === "completed" && !("m3_echo" in quests);
    return {
      ...old,
      version: 5,
      domain: {
        ...domain,
        quests: startEcho ? { ...quests, m3_echo: { status: "active", stepIndex: 0 } } : quests,
        story: isObject(domain.story) ? domain.story : { choices: {}, ending: null },
      },
    };
  },
  // v5 (M3): one district, no world streaming. An empty chunk list is valid: the simulation
  // loads whatever lies around the saved player position, which before v6 is always Shinsekai 7.
  5: (old) => ({
    ...old,
    version: 6,
    streaming: isObject(old.streaming) ? old.streaming : { loadedChunks: [] },
  }),
  // v6 (M2 streaming): no day clock. Before v7 every game started at 21:00 and the clock would
  // have advanced one game second per 60 Hz tick, so the saved tick tells the time it was.
  6: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const tick = typeof old.tick === "number" && Number.isInteger(old.tick) && old.tick >= 0 ? old.tick : 0;
    return {
      ...old,
      version: 7,
      domain: { ...domain, clock: isObject(domain.clock) ? domain.clock : { seconds: 21 * 3600 + tick } },
    };
  },
  // v7 -> v8 (ADR-0015): the medkit counter becomes the slot inventory, and every save gets
  // the starter weapon and clothes, worn, plus 48 rounds of 9 mm and no loot lying around.
  7: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const inv = isObject(domain.inventory) ? domain.inventory : {};
    // Ids and numbers are spelled out: a migration describes the schema of its time.
    const upgraded = "stacks" in inv;
    const medkits = typeof inv.medkit === "number" && Number.isInteger(inv.medkit) && inv.medkit > 0 ? inv.medkit : 0;
    return {
      ...old,
      version: 8,
      domain: {
        ...domain,
        inventory: upgraded
          ? inv
          : {
              stacks: medkits > 0 ? { medkit: medkits } : {},
              items: [
                { uid: "i1", def: "unity9", rarity: "common", loaded: 12, mods: {} },
                { uid: "i2", def: "seki_jacket", rarity: "common", condition: 100 },
                { uid: "i3", def: "cargo_pants", rarity: "common", condition: 100 },
              ],
              keyItems: [],
              capacity: 24,
              nextUid: 4,
            },
        equipment: isObject(domain.equipment)
          ? domain.equipment
          : { primary: null, secondary: "i1", melee: null, head: null, torso: "i2", legs: "i3", active: "secondary" },
        ammo: isObject(domain.ammo) ? domain.ammo : { "9mm": 48 },
        loot: isObject(domain.loot) ? domain.loot : { containers: [], dropSeq: 0 },
      },
    };
  },
  // v8 -> v9 (ADR-0023, act II "Lustro"): Kagami Biotech becomes a faction, starting neutral; the
  // story gets an act-II ending; the act-I ending is also kept as a flag (`ending:aya`), and a
  // save that already finished act I starts act II at its first step, as a live game would.
  8: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const reputation = isObject(domain.reputation) ? domain.reputation : {};
    const story = isObject(domain.story) ? domain.story : { choices: {}, ending: null };
    const quests = isObject(domain.quests) ? domain.quests : {};
    const flags = Array.isArray(domain.flags) ? domain.flags.filter((f): f is string => typeof f === "string") : [];
    // Ids are spelled out: a migration describes the schema of its time, not today's content.
    const ending = typeof story.ending === "string" ? story.ending : null;
    const endingFlag = ending ? `ending:${ending}` : null;
    const echo = quests.m3_echo;
    const startMirror = isObject(echo) && echo.status === "completed" && !("m3_lustro" in quests);
    return {
      ...old,
      version: 9,
      domain: {
        ...domain,
        reputation: { ...reputation, kagami: typeof reputation.kagami === "number" ? reputation.kagami : 0 },
        story: { ...story, act2Ending: "act2Ending" in story ? story.act2Ending : null },
        quests: startMirror ? { ...quests, m3_lustro: { status: "active", stepIndex: 0 } } : quests,
        flags: endingFlag && !flags.includes(endingFlag) ? [...flags, endingFlag].sort() : flags,
      },
    };
  },
  // v9 -> v10 (ADR-0024): the docks bring Tessen's security as a faction, starting neutral.
  // Nothing before v10 could touch it; the other standings carry over unchanged.
  9: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const reputation = isObject(domain.reputation) ? domain.reputation : {};
    return {
      ...old,
      version: 10,
      domain: { ...domain, reputation: { ...reputation, tessen: typeof reputation.tessen === "number" ? reputation.tessen : 0 } },
    };
  },
  // v10 -> v11 (ADR-0029): no heat, a full starting cyberdeck with nothing uploading, and a
  // running contract starts its debrief counters at the save's tick (nothing seen, nothing lost).
  10: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const contracts = isObject(domain.contracts) ? domain.contracts : { active: null, completed: 0 };
    const active = isObject(contracts.active) ? contracts.active : null;
    const tick = typeof old.tick === "number" && Number.isInteger(old.tick) && old.tick >= 0 ? old.tick : 0;
    // Numbers are spelled out: a migration describes the schema of its time (BASE_RAM was 8).
    const tally = { startTick: tick, detected: false, alarm: false, extraKills: 0, damaged: false, hacked: false, bonusLost: false };
    return {
      ...old,
      version: 11,
      domain: {
        ...domain,
        heat: isObject(domain.heat) ? domain.heat : { level: 0, faction: null, searching: false, lastKnown: null, searchLeft: 0, cooldown: 0 },
        netrun: isObject(domain.netrun) ? domain.netrun : { ram: 8, upload: null },
        contracts: active && !isObject(contracts.tally) ? { ...contracts, tally } : contracts,
      },
    };
  },
  // v11 -> v12 (ADR-0034): nobody was on the metro and no street encounter had played. A running
  // contract stays plain (no variation) with no hooks found: both are optional fields.
  11: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    return {
      ...old,
      version: 12,
      domain: {
        ...domain,
        metro: isObject(domain.metro) ? domain.metro : { ride: null },
        encounters: isObject(domain.encounters) ? domain.encounters : { used: [], nights: {} },
      },
    };
  },
  // v12 -> v13 (ADR-0033): no buffs running, no capacity shard used yet, and no disguise seen
  // through. The role itself follows the worn torso garment on the first step (a Hebi jacket
  // worn in an old save becomes a disguise then).
  12: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    return {
      ...old,
      version: 13,
      domain: {
        ...domain,
        buffs: Array.isArray(domain.buffs) ? domain.buffs : [],
        capacityShards: typeof domain.capacityShards === "number" ? domain.capacityShards : 0,
        disguise: isObject(domain.disguise) ? domain.disguise : { role: null, blown: false },
      },
    };
  },
  // v13 -> v14 (ADR-0038): every door was shut. Kaito and Mori moved indoors: the street spots an
  // old save remembers for them are dropped, so they stand where the content puts them now.
  13: (old) => {
    const entities = Array.isArray(old.entities) ? old.entities : [];
    return {
      ...old,
      version: 14,
      entities: entities.filter((e: unknown) => !(isObject(e) && (e.key === "fixer" || e.key === "mori"))),
      doors: Array.isArray(old.doors) ? old.doors : [],
    };
  },
  // v14 -> v15 (ADR-0045): the city moved to Lublin, so no position of an older save means
  // anything any more. The player wakes on the chair in Mori's clinic on Krakowskie
  // Przedmieście, as in a new game; everyone else stands where the content puts them (the dead
  // stay dead by their flags); every door is shut and the chunks load round the player. Bags
  // lying in the old streets are put down in the clinic with what is in them; stashes not yet
  // emptied are placed again where the new content has them, full. The heat's last known
  // position goes with the old map. A metro ride goes on: it arrives at the new station.
  14: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const flags = Array.isArray(domain.flags) ? domain.flags : [];
    const loot = isObject(domain.loot) ? domain.loot : { containers: [], dropSeq: 0 };
    const containers = Array.isArray(loot.containers) ? loot.containers : [];
    // Numbers are spelled out: a migration describes the world of its time. Since 17.12 a new game starts on the
    // clinic's floor by the mattress she wakes on (`CLINIC_WAKE_SPOT`, facing Mori), no more on the chair (319.6, -0.05, -64.86).
    const chair = { x: 321.3, y: -0.5, z: -65.01 };
    const isStash = (c: unknown) => isObject(c) && typeof c.key === "string" && c.key.startsWith("stash:");
    const stashes = new Set(containers.filter(isStash).map((c: unknown) => (c as { key: string }).key));
    const bags = containers.filter((c: unknown) => isObject(c) && !isStash(c));
    const entities = Array.isArray(old.entities) ? old.entities : [];
    const player = entities.find((e: unknown) => isObject(e) && e.key === "player");
    return {
      ...old,
      version: 15,
      entities: isObject(player) ? [{ ...player, position: chair, yaw: 0, pitch: 0, alerted: false }] : [],
      streaming: { loadedChunks: [] },
      doors: [],
      domain: {
        ...domain,
        flags: flags.filter((f: unknown) => !(typeof f === "string" && f.startsWith("placed:") && stashes.has(f.slice("placed:".length)))),
        loot: {
          ...loot,
          // In a row along the clinic's floor, 0.6 m apart, east of the chair.
          containers: bags.map((c: Record<string, unknown>, i: number) => ({ ...c, position: { x: 320.4 + (i % 6) * 0.6, y: -0.5, z: -67.2 - Math.floor(i / 6) * 0.6 }, chunk: "krakowskie-2-0" })),
        },
        heat: { level: 0, faction: null, searching: false, lastKnown: null, searchLeft: 0, cooldown: 0 },
      },
    };
  },
  // v15 -> v16 (G-034): Kaito waits at the Neon Koi counter from the start. Before the first
  // conversation he stood by the chair in the clinic; that spot is dropped, so he stands where
  // the content puts him now. Afterwards he was at the bar already and stays as saved.
  15: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const met = Array.isArray(domain.flags) && domain.flags.includes("met_fixer");
    const entities = Array.isArray(old.entities) ? old.entities : [];
    return { ...old, version: 16, entities: met ? entities : entities.filter((e: unknown) => !(isObject(e) && e.key === "fixer")) };
  },
  // v16 -> v17 (ADR-0059): character progression. The XP is counted back from the quests and
  // contracts the save finished; the level follows the curve, every point it gave is still to
  // spend and the attributes start at 3. The cyberware pool now grows with the level; where
  // that is smaller than the old pool from finished contracts, capacity shards make up the
  // difference, so no implant worn or kept in the bag stops fitting.
  16: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const progression = progressionFromXp(retroactiveXp(domain));
    const contracts = isObject(domain.contracts) ? domain.contracts : {};
    const completed = Number.isInteger(contracts.completed) ? Math.max(0, contracts.completed as number) : 0;
    const shards = Number.isInteger(domain.capacityShards) ? Math.max(0, domain.capacityShards as number) : 0;
    const capacityShards = shards + compensatingShards(completed, shards, progression.level);
    return { ...old, version: 17, domain: { ...domain, progression, ...(isObject(old.domain) ? { capacityShards } : {}) } };
  },
  // v17 -> v18 (ADR-0066): the difficulty profile. A save from before it was played on what is
  // now "normal" (all ones), spelled out like every migration's content.
  17: (old) => {
    const domain = isObject(old.domain) ? old.domain : {};
    const normal = { damageTaken: 1, npcAccuracy: 1, awareness: 1, reinforce: 1, npcHealth: 1, snipeTell: 1 };
    return { ...old, version: 18, domain: { ...domain, difficulty: normal } };
  },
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
  // v65 -> v66: ADR-0119 E4's (PR #1796, bodies stowed for good); its step replaces this one when it lands.
  65: (old) => ({ ...old, version: 66 }),
  // v66 -> v67 (ADR-0125 etap 3c): a woken body's getting up (`rising`), optional: an older save's woken stand.
  66: (old) => ({ ...old, version: 67 }),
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
