import { contractPayout } from "../economy/wallet";
import { enemyScale } from "../progression/bands";
import { MIN_LEVEL } from "../progression/curve";
import { type TextRef, textRef } from "../i18n/text";
import type { RandomPort } from "../ports/random-port";
import type { FactionId, ReputationState } from "../reputation/reputation";
import type { Flags } from "../state/flags";
import { CONTRACT_KINDS, type ContractGiverId, type ContractKind, KIND_MODIFIERS } from "./kinds";
import type { ContractTally } from "./scoring";
import type { BreachDaemonId } from "../hacking/quickhacks";
import type { ContractVariation } from "../world/wave2";
import type { GameClock } from "../time/game-clock";
import { SABOTAGE, sabotageDeadlineTick, sabotageUploadSeconds } from "./sabotage";
import { SABOTAGE_LOUD, type W3StationId, chargesLeft } from "./sabotage-loud";

/**
 * Places where a contract sends Seki. Positions live in sim content. `text` is the catalog key of
 * the place (ADR-0056), for the HUD and for the ink dialogues alike.
 */
const site = <const Id extends string>(id: Id) => ({ id, text: `contract.site.${id}` as const });

export const CONTRACT_SITES = {
  // Krakowskie Przedmieście (ADR-0045).
  east_lot: site("east_lot"),
  koi_back: site("koi_back"),
  car_wash: site("car_wash"),
  south_gate: site("south_gate"),
  // Stare Miasto (ADR-0026, ADR-0045).
  kanal_bridge: site("kanal_bridge"),
  // The market in Alchemia on Krakowskie (M4, ADR-0045; under the viaduct over aleja Tysiąclecia until ADR-0063 stage 6).
  hana_stall: site("hana_stall"),
  hebi_stash: site("hebi_stash"),
  raid_north: site("raid_north"),
  raid_east: site("raid_east"),
  // Nabrzeże Bystrzycy (M4, ADR-0024, ADR-0045).
  docks_escort: site("docks_escort"),
  tessen_office: site("tessen_office"),
  quay_terminal: site("quay_terminal"),
  // W-3's hall: the calibration core in server room N (ADR-0082).
  w3_hall: site("w3_hall"),
} as const;

export type ContractSiteId = keyof typeof CONTRACT_SITES;

export const CONTRACT_SITE_IDS = Object.keys(CONTRACT_SITES) as ContractSiteId[];

/**
 * Where Kaito's elimination jobs happen: the M1 sites in their original order, then the spot
 * under the footbridge on Grodzka (ADR-0026, ADR-0045).
 */
export const ELIMINATION_SITE_IDS: readonly ContractSiteId[] = ["east_lot", "koi_back", "car_wash", "south_gate", "kanal_bridge"];

const RAID_SITE_IDS: readonly ContractSiteId[] = ["raid_north", "raid_east"];

export const isContractSiteId = (id: string): id is ContractSiteId => Object.hasOwn(CONTRACT_SITES, id);

/**
 * People who hand out contracts. Their faction's standing scales the pay. The name stays as it
 * is in every language; "go back to … for your pay" takes the giver from the catalog
 * (`contract.giver.<id>`, the genitive in Polish).
 */
export const CONTRACT_GIVERS = {
  kaito: { id: "kaito", name: "Kaito", faction: "fixers" },
  hana: { id: "hana", name: "Hana", faction: "civilians" },
  // A smuggler in the docks, part of Kaito's network: fixer standing scales his pay too.
  genzo: { id: "genzo", name: "Genzō", faction: "fixers" },
} as const satisfies Record<ContractGiverId, { id: ContractGiverId; name: string; faction: FactionId }>;

/** The giver as "go back to … for your pay" names them, a text for app and ui. */
export const giverText = (giver: ContractGiverId): TextRef => textRef(`contract.giver.${giver}`);

export interface Contract {
  readonly id: string;
  /** Absent in saves from before M4: those are eliminations. */
  readonly kind?: ContractKind;
  readonly siteId: ContractSiteId;
  /** Gangers spawned for the job: targets, stash guards or the raiding wave. 0 for a delivery. */
  readonly targets: number;
  /** Payout agreed at acceptance (already scaled by the giver's standing). */
  readonly reward: number;
  /** "cleared": the job itself is done (targets down, package handed over, crate taken). */
  readonly status: "active" | "cleared";
  /** Delivery only: the simulation tick by which the package must reach Hana. */
  readonly deadlineTick?: number;
  /**
   * Hack only (ADR-0024): simulation ticks of connection so far, present once the hack has
   * started. The job is done at `HACK_SECONDS` worth of ticks.
   */
  readonly progress?: number;
  /** Hack only: ticks in a row the player has been away from the running terminal. */
  readonly away?: number;
  /** Hack only: daemons won on the terminal (the breach is applied once). */
  readonly breach?: readonly BreachDaemonId[];
  /**
   * Sabotage only (ADR-0082): the way chosen by deeds, "quiet" once the virus upload has begun.
   * Absent till then.
   */
  readonly route?: "quiet" | "loud";
  /** Sabotage only: the alarm went up after the virus was in, so she left seen (less pay). */
  readonly seenLeaving?: true;
  /**
   * Sabotage, the loud way (ADR-0082 stage 3b): present once the charges are taken from the
   * armoury, the stations they are planted on so far.
   */
  readonly charges?: readonly W3StationId[];
  /** Sabotage: a charge being planted, its ticks so far and Seki's health when she began (a hit starts it over). */
  readonly planting?: { readonly station: W3StationId; readonly ticks: number; readonly hp: number };
  /** Sabotage: the tick the charges go off unless she leaves the hall first (set with the last charge). */
  readonly fuseTick?: number;
  /** Sabotage: the charges went off, the line is down; out of the zone the job is done. */
  readonly detonated?: true;
  /** Sabotage: the tick the job's alarm went up (the second wave comes 60 s after). */
  readonly alarmTick?: number;
  /**
   * What changes the plan (ADR-0034), rolled at acceptance. Absent on the first contracts and
   * in saves from before wave 2: a plain job.
   */
  readonly variation?: ContractVariation;
}

export interface ContractLog {
  readonly active: Contract | null;
  readonly completed: number;
  /**
   * Debrief counters of the active contract (ADR-0029), kept beside it so the contract itself
   * (and the events that carry it) stays what was agreed. Absent or null without a contract.
   */
  readonly tally?: ContractTally | null;
  /** Ids of the observation hooks found during the active contract (ADR-0034). */
  readonly hooks?: readonly string[];
}

export const EMPTY_CONTRACTS: ContractLog = { active: null, completed: 0 };

export const contractKind = (c: Contract): ContractKind => c.kind ?? "eliminate";

/** The breached network's ICEpick (ADR-0029): while the hack job runs, every quickhack costs 1 RAM less (`hackCost`). */
export const icepickRunning = (c: Contract | null | undefined): boolean => !!c && contractKind(c) === "hack" && (c.breach ?? []).includes("icepick");

export const contractGiver = (c: Contract): (typeof CONTRACT_GIVERS)[ContractGiverId] => CONTRACT_GIVERS[CONTRACT_KINDS[contractKind(c)].giver];

/** Tag carried by every ganger of a contract; EntityKilled reports it. */
export const contractTag = (contractId: string): string => `contract:${contractId}`;

/** Raised when a contract fails. Failed ids are never reused, so their dead-target flags stay theirs. */
export const contractFailedFlag = (contractId: string): string => `contract_failed:${contractId}`;

/** Key of the crate a retrieval contract is about. */
export const contractItemKey = (contractId: string): string => `${contractId}-item`;

/** Raised when the crate of a retrieval contract has been picked up. */
export const takenFlag = (key: string): string => `taken:${key}`;

/** The NPC a protection contract is about. */
export const PROTECTEE_KEY = "oyaji";

/** Key of the defector an escort contract walks to the boat. */
export const contractEscortKey = (contractId: string): string => `${contractId}-escort`;

/** Key of the terminal a hack contract breaks into. */
export const contractTerminalKey = (contractId: string): string => `${contractId}-terminal`;

/**
 * Raised when a contract's second phase begins: the ambush of an escort, the wave of a hack.
 * Gangers waiting for it spawn then (and after a load, if it is already up).
 */
export const contractAlarmFlag = (contractId: string): string => `alarm:${contractId}`;

/** Seconds of connection a hack needs. */
export const HACK_SECONDS = 40;

/** Seconds in a row the player may leave a running hack before the connection drops. */
export const HACK_GRACE_SECONDS = 15;

export type ContractFailure = "timeout" | "protectee-killed" | "escort-killed" | "detected" | "connection-lost" | "batch-shipped";

/** Everything a contract generator may look at besides the random stream. */
export interface ContractContext {
  readonly log: ContractLog;
  readonly reputation: ReputationState;
  readonly flags: Flags;
  /** Current simulation tick and the tick rate, for deadlines. */
  readonly tick: number;
  readonly ticksPerSecond: number;
  /** The day clock, for a deadline at an hour (the sabotage's 06:00). Without it the day starts at 00:00. */
  readonly clock?: GameClock;
  /**
   * The level of a job of `kind` at `site` (ADR-0059): that of an enemy in the site's district,
   * which the sim knows from its bands, or of the giver's district for a kind that fights nobody
   * at its site (a delivery to Hana's stall is Kaito's job). Without it every job is of level 1.
   */
  readonly levelAt?: (site: ContractSiteId, kind: ContractKind) => number;
}

const nextContractId = (log: ContractLog, flags: Flags): string =>
  `c${log.completed + flags.filter((f) => f.startsWith("contract_failed:")).length + 1}`;

/**
 * The crew of a job grows with its level (ADR-0059), in place of the old one more man every three
 * jobs done: one more every CONTRACT_LEVELS_PER_TARGET levels (the user's decision of 6.11), so a
 * job of level 1 to 4 sends its template's crew, one of level 5 one more, of 10 two more and so on.
 * Each template's own limit (4, or 5 for the bigger docks crews) caps it. First guesses for stage 8.
 */
export const CONTRACT_CREW_LEVEL = 0;
export const CONTRACT_LEVELS_PER_TARGET = 5;

/** Men a job of `level` sends on top of its template's: none up to level 4, 1 to 9, 2 to 14, and so on. */
export const contractExperience = (level: number): number => Math.max(0, Math.floor((Math.round(level) - CONTRACT_CREW_LEVEL) / CONTRACT_LEVELS_PER_TARGET));

/**
 * The pay of a job of `level`: the template's rates are those of level 1 (ADR-0018, ADR-0024)
 * and grow as an enemy's health does (+4% a level), then the giver's standing scales it.
 */
export const contractPay = (base: number, level: number, reputation: number): number => contractPayout(base * enemyScale(level), reputation);

/**
 * Procedural elimination job from Kaito (M1). Consumes exactly two random numbers. A job of a
 * higher level (its site's district, ADR-0059) sends more targets and pays more; standing with
 * the fixer scales the payout.
 */
export const generateContract = (log: ContractLog, rng: RandomPort, fixerReputation: number, levelAt?: (site: ContractSiteId) => number): Contract => {
  const site = ELIMINATION_SITE_IDS[Math.floor(rng.next() * ELIMINATION_SITE_IDS.length)] ?? "east_lot";
  const level = levelAt?.(site) ?? MIN_LEVEL;
  const targets = Math.min(4, 2 + Math.floor(rng.next() * 2) + contractExperience(level));
  return {
    id: `c${log.completed + 1}`,
    siteId: site,
    targets,
    reward: contractPay(250 + targets * 125, level, fixerReputation),
    status: "active",
  };
};

/** Delivery time limits in seconds. The sprint from Kaito to Hana takes about 25 s, a walk about 40 s. */
export const DELIVERY_LIMITS = [50, 65, 80] as const;

/** Pay for a delivery: the tighter the limit, the more it pays. */
export const deliveryBase = (limitSeconds: number): number => 200 + (90 - limitSeconds) * 5;

/** Base pay of the docks jobs before the per-guard part (ADR-0024 balance table). */
const DOCKS_BASE = { escort: 320, infiltrate: 380, hack: 340 } as const;

/** A crew of 2 or 3 (3 or 4 for `bigger`) by one random number, more at a higher level, at most 4 (5). */
const crewOf = (r: number, level: number, bigger: boolean): number => Math.min(bigger ? 5 : 4, (bigger ? 3 : 2) + Math.floor(r * 2) + contractExperience(level));

/**
 * A contract of the given kind. Each generator consumes a fixed amount of randomness:
 * elimination two numbers (site, targets), delivery one (time limit), retrieval one (guards),
 * protection two (approach, wave size), and each docks job one (guards or wave size). The crew
 * and the pay come from the job's level (`levelAt`, ADR-0059), the pay also from the giver's standing.
 */
export const generateContractOfKind = (kind: ContractKind, ctx: ContractContext, rng: RandomPort): Contract => {
  const id = nextContractId(ctx.log, ctx.flags);
  const giverRep = ctx.reputation[CONTRACT_GIVERS[CONTRACT_KINDS[kind].giver].faction];
  const levelAt = (site: ContractSiteId): number => ctx.levelAt?.(site, kind) ?? MIN_LEVEL;
  const job = (siteId: ContractSiteId, r: number, bigger: boolean, base: number, perTarget: number): Contract => {
    const level = levelAt(siteId);
    const targets = crewOf(r, level, bigger);
    return { id, kind, siteId, targets, reward: contractPay(base + targets * perTarget, level, giverRep), status: "active" };
  };
  switch (kind) {
    case "eliminate":
      return { ...generateContract(ctx.log, rng, giverRep, levelAt), id };
    case "delivery": {
      const limit = DELIVERY_LIMITS[Math.floor(rng.next() * DELIVERY_LIMITS.length)] ?? DELIVERY_LIMITS[1];
      return {
        id,
        kind,
        siteId: "hana_stall",
        targets: 0,
        reward: contractPay(deliveryBase(limit), levelAt("hana_stall"), giverRep),
        status: "active",
        deadlineTick: ctx.tick + limit * ctx.ticksPerSecond,
      };
    }
    case "retrieve":
      return job("hebi_stash", rng.next(), false, 250, 110);
    case "protect": {
      const site = RAID_SITE_IDS[Math.floor(rng.next() * RAID_SITE_IDS.length)] ?? "raid_north";
      return job(site, rng.next(), false, 300, 125);
    }
    // The docks (ADR-0024): corporate guards in armour, so a man there is worth more than a Hebi.
    case "escort":
      return job("docks_escort", rng.next(), false, DOCKS_BASE.escort, 130);
    case "infiltrate":
      return job("tessen_office", rng.next(), true, DOCKS_BASE.infiltrate, 80);
    case "hack":
      return job("quay_terminal", rng.next(), true, DOCKS_BASE.hack, 120);
    // W-3 (ADR-0082): one job and no roll; the batch ships at the next 06:00 at least 6 hours away.
    case "sabotage":
      return {
        id,
        kind,
        siteId: "w3_hall",
        targets: SABOTAGE.crew,
        reward: contractPay(SABOTAGE.quietReward, levelAt("w3_hall"), giverRep),
        status: "active",
        deadlineTick: sabotageDeadlineTick(ctx.tick, ctx.clock ?? { seconds: 0 }, ctx.ticksPerSecond),
      };
  }
};

/**
 * The kinds the docks giver hands out, in the order his dialogue offers them. The escort is
 * retired with the docks' container yard (ADR-0082): it comes back with the boats.
 */
export const DOCKS_CONTRACT_KINDS: readonly ContractKind[] = ["infiltrate", "hack"];

/**
 * Whole seconds left (never negative): until a delivery deadline, or of a running hack's
 * connection. Null for jobs without a clock.
 */
export const contractSecondsLeft = (c: Contract, tick: number, ticksPerSecond: number): number | null => {
  // The loud way (ADR-0082 stage 3b): the fuse's clock once it runs, none after the blast.
  if (c.route === "loud") {
    const end = c.detonated ? undefined : (c.fuseTick ?? c.deadlineTick);
    return end === undefined ? null : Math.max(0, Math.ceil((end - tick) / ticksPerSecond));
  }
  if (c.progress !== undefined) return Math.max(0, Math.ceil((contractKind(c) === "sabotage" ? sabotageUploadSeconds(c) : HACK_SECONDS) - c.progress / ticksPerSecond));
  return c.deadlineTick === undefined ? null : Math.max(0, Math.ceil((c.deadlineTick - tick) / ticksPerSecond));
};

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Does the job end with a crew waiting by the way back (an `ambush`, or the `setup` twist)? Once
 * the job is done the objective says someone waits (ADR-0110 §3, telegraphing); who, only the
 * `ambush`'s brief tells, the setup's stays a surprise. Here, not by `hasModifier`: `variation.ts`
 * imports this file.
 */
export const endsInAmbush = (c: Contract): boolean =>
  // Only a kind that can roll an ambush has its points at every site (protect, escort and infiltrate do not):
  // a setup there plans nobody, so the objective must not say someone waits.
  KIND_MODIFIERS[contractKind(c)].includes("ambush") && ((c.variation?.modifiers.includes("ambush") ?? false) || c.variation?.twist === "setup");

/**
 * What to do next, for the HUD and the journal, as a key with parameters (ADR-0056): the site and
 * the giver are texts of their own, the clock a string. `secondsLeft` adds the delivery clock.
 */
export const contractObjective = (c: Contract, secondsLeft: number | null = null): TextRef => {
  if (c.status === "cleared") {
    // Someone waits by the way back (ADR-0110 §3): said once it is there, not who.
    const key = endsInAmbush(c) ? "contract.objective.clearedAmbush" : "contract.objective.cleared";
    return textRef(key, { note: textRef(contractClearedNote(c)), giver: giverText(contractGiver(c).id) });
  }
  const site = textRef(CONTRACT_SITES[c.siteId].text);
  const targets = c.targets;
  const timed: Readonly<Record<string, string>> = secondsLeft === null ? {} : { time: clock(secondsLeft) };
  switch (contractKind(c)) {
    case "eliminate":
      return textRef("contract.objective.eliminate", { targets, site });
    case "delivery":
      return textRef(secondsLeft === null ? "contract.objective.delivery" : "contract.objective.deliveryTimed", { site, ...timed });
    case "retrieve":
      return textRef("contract.objective.retrieve", { targets, site });
    case "protect":
      return textRef("contract.objective.protect", { targets, site });
    case "escort":
      return textRef("contract.objective.escort", { targets, site });
    case "infiltrate":
      return textRef("contract.objective.infiltrate", { targets, site });
    case "hack":
      if (c.progress === undefined) return textRef("contract.objective.hack", { seconds: HACK_SECONDS, site });
      return textRef(secondsLeft === null ? "contract.objective.hackHolding" : "contract.objective.hackHoldingTimed", { site, ...timed });
    case "sabotage":
      return sabotageObjective(c, site, secondsLeft);
  }
};

/**
 * The sabotage's step (ADR-0082): reach the core before the batch ships (the clock to 06:00), the
 * upload (its own clock), out of the zone unseen once the clock has run down.
 */
const sabotageObjective = (c: Contract, site: TextRef, secondsLeft: number | null): TextRef => {
  if (c.route === "loud") return loudObjective(c, secondsLeft);
  const step = c.progress === undefined ? "sabotage" : "sabotageUpload";
  if (c.progress !== undefined && secondsLeft === 0) return textRef("contract.objective.sabotageLeave");
  if (secondsLeft === null) return textRef(`contract.objective.${step}`, { site });
  return textRef(`contract.objective.${step}Timed`, { site, time: clock(secondsLeft) });
};

/**
 * The loud way's step (ADR-0082 stage 3b): the server rooms cut off, the charges from the armoury,
 * planted on the line (so many of three), the fuse's clock, away from W-3 after the blast. The
 * contract's site is the quiet way's core in server room N, so each step names its own place
 * (G-906): the charges' case in armoury S, then the line's stations in the hall.
 */
const loudObjective = (c: Contract, secondsLeft: number | null): TextRef => {
  if (c.detonated) return textRef("contract.objective.sabotageEscape");
  if (c.fuseTick !== undefined) return textRef("contract.objective.sabotageFuse", { time: clock(secondsLeft ?? 0) });
  const timed: Readonly<Record<string, string>> = secondsLeft === null ? {} : { time: clock(secondsLeft) };
  const suffix = secondsLeft === null ? "" : "Timed";
  if (!c.charges) return textRef(`contract.objective.sabotageCutOff${suffix}`, { site: textRef("contract.site.w3_armoury"), ...timed });
  const site = textRef("contract.site.w3_stations");
  return textRef(`contract.objective.sabotagePlant${suffix}`, { site, planted: SABOTAGE_LOUD.charges - chargesLeft(c), needed: SABOTAGE_LOUD.charges, ...timed });
};

/** Catalog key of the short note for the moment the job itself is done. */
export const contractClearedNote = (c: Contract): string => `contract.cleared.${contractKind(c)}`;

/**
 * Catalog key of why a contract fell through, as the HUD says it. A missed deadline of a varied
 * job (ADR-0034) is not about a package.
 */
export const contractFailureNote = (reason: ContractFailure, kind: ContractKind = "delivery"): string =>
  reason === "timeout" && kind !== "delivery" ? "contract.failure.deadline" : `contract.failure.${reason}`;
