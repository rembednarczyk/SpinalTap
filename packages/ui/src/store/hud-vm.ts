import type { ContractVariationVm } from "./wave2-vm";
import type { AwarenessState, BreachDaemonId, ContractBadge, ContractRank, HackTargetKind, HeatLevel, PhonePriority, QuickhackId } from "@seki/core";

/**
 * View models of wave 1 (ADR-0028): phone, contract debrief, heat and detection, scanner and
 * quickhacks, the breach minigame, combat feedback and the accessibility settings. The app fills
 * them from domain events; the UI only reads them.
 */

// ---- phone ----

export interface PhoneLineVm {
  readonly speaker: string | null;
  readonly text: string;
}

export interface PhoneMessageVm {
  readonly id: number;
  /** Contact id from the event (`kaito`, `hana`...). */
  readonly from: string;
  /** Display name of the contact. */
  readonly contact: string;
  readonly kind: "text" | "call";
  readonly priority: PhonePriority;
  /** The ink knot rendered by the app. */
  readonly lines: readonly PhoneLineVm[];
  /** Game time it came in, "HH:MM". */
  readonly time: string;
}

/** All messages of one contact, newest last. */
export interface PhoneThreadVm {
  readonly contact: string;
  readonly from: string;
  readonly messages: readonly PhoneMessageVm[];
  readonly unread: number;
}

export interface PhoneVm {
  /** Threads with the latest message first. */
  readonly threads: readonly PhoneThreadVm[];
  readonly unread: number;
}

export const EMPTY_PHONE: PhoneVm = { threads: [], unread: 0 };

/**
 * What the phone shows on top of the HUD right now: a holocall (story, interrupts) or a short
 * notification (contract and info messages, one at a time, only when it is quiet).
 */
export interface PhoneNoticeVm {
  readonly message: PhoneMessageVm;
  readonly holocall: boolean;
}

// ---- contracts ----

export interface DebriefBadgeVm {
  readonly id: ContractBadge;
  readonly earned: boolean;
  /** The fixer pays extra for it. */
  readonly style: boolean;
}

export interface DebriefDeductionVm {
  /** Catalog key of the line (ADR-0056), e.g. an item's name. */
  readonly label: string;
  readonly amount: number;
}

export interface ContractDebriefVm {
  readonly contractId: string;
  readonly title: string;
  /** The fixer who paid, e.g. "Kaito". */
  readonly fixer: string | null;
  readonly badges: readonly DebriefBadgeVm[];
  /** Null on a story job's card (a quest step's pay, ADR-0108): no rank, badges, bonuses or time. */
  readonly rank: ContractRank | null;
  readonly reward: number;
  readonly bonus: number;
  readonly styleBonus: number;
  readonly seconds: number | null;
  /** What the giver kept back (the first pistol), each a catalog key and the amount; the total is net of them. */
  readonly deductions?: readonly DebriefDeductionVm[];
  /** What reached the wallet when the giver says so (a story job's pay never goes below zero); the card's total. */
  readonly paid?: number;
  /** The contract's variation when the simulation reports one (ADR-0032). */
  readonly variation?: ContractVariationVm;
}

/** The running contract's optional condition, next to the objective. */
export interface ContractBonusVm {
  /** Catalog key of the condition (ADR-0056). */
  readonly label: string;
  readonly badge: ContractBadge;
  readonly bonus: number;
  readonly kept: boolean;
}

// ---- heat and detection ----

export interface HeatVm {
  readonly level: HeatLevel;
  /** The security lost sight of the player and looks around the last known position. */
  readonly searching: boolean;
  /** Only a few seconds of the search are left: the stars blink before the level drops. */
  readonly ending: boolean;
}

export const NO_HEAT: HeatVm = { level: 0, searching: false, ending: false };

/** One observer around the crosshair: where it is and how full its suspicion is. */
export interface DetectionVm {
  readonly id: number;
  /** Radians on screen: 0 straight ahead (up), positive to the right. */
  readonly angle: number;
  /** 0..1. */
  readonly level: number;
  readonly state: Exclude<AwarenessState, "unaware">;
}

export interface MapPointVm {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

/** Where the security searches for her (ADR-0116 stage 6d): a circle round the last known position, world metres. */
export interface SearchAreaVm {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

// ---- scanner and quickhacks ----

export interface ScanTargetVm {
  readonly id: number;
  readonly kind: HackTargetKind;
  readonly name: string;
  /** Faction or owner, null when nobody claims it. */
  readonly faction: string | null;
  /** A passer-by's short profile (Watch Dogs 2 style), null for devices. */
  readonly profile: readonly string[] | null;
  /** The target is hostile (threat token) or not. */
  readonly hostile: boolean;
  /** An enemy's level (ADR-0059, stages 5 and 7: its district band and the player's level); absent for anyone else. */
  readonly level?: number;
}

export interface RamVm {
  readonly current: number;
  readonly max: number;
  /** The breached network's ICEpick runs (ADR-0029): every quickhack costs 1 RAM less (G-374). */
  readonly icepick?: boolean;
  /** A storm jams the uplink (ADR-0112): every quickhack costs 1 RAM more. */
  readonly storm?: boolean;
}

export interface UploadVm {
  /** Bumped per upload so the bar restarts. */
  readonly seq: number;
  readonly hackId: QuickhackId;
  readonly seconds: number;
}

export interface ScanNoteVm {
  readonly seq: number;
  readonly tone: "ok" | "fail" | "traced";
  readonly text: string;
}

/** A terminal breach in progress (the UI plays it). */
export interface BreachVm {
  readonly terminalKey: string;
  /** Daemons on offer, 1..3. */
  readonly daemons: readonly BreachDaemonId[];
}

// ---- combat feedback ----

export type HitKind = "hit" | "crit" | "kill";

export type DamageNumbersMode = "off" | "hit" | "total";

export interface DamageNumberVm {
  readonly id: number;
  readonly amount: number;
  readonly critical: boolean;
  /** Bumped when a total grows, so the number pops again. */
  readonly rev: number;
}

// ---- accessibility ----

export type ColorblindMode = "off" | "protan" | "deutan" | "tritan";

/** HUD scale range of the settings. */
export const HUD_SCALE_RANGE: readonly [number, number] = [0.8, 1.4];
/** Subtitle text size relative to the default, on its own (gap audit, accessibility). */
export const SUBTITLE_SCALE_RANGE: readonly [number, number] = [0.8, 1.6];
/** Pace of the lines of a conversation (ADR-0124 E3, user 19.12): 0.75x slower, 1.5x faster. */
export const LINE_PACE_RANGE: readonly [number, number] = [0.75, 1.5];
