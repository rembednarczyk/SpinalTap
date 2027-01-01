import { M0_TARGET_KEY, type TerritoryId, type Vec3, downFlag } from "@seki/core";
import type { ActivityPlan } from "../world/activity-types";
import type { ActorDef, Presence } from "./builders";
import { spotNear } from "./lublin/places";

/*
 * The gangs' groups in the city (ADR-0091 stage 4): each territory's members stand in a ring
 * round its core, facing in, and smoke, phone and talk. The cores are on the pavements and yards
 * of the real places of the ADR's §1 table (measured 18.11: off the carriageway, out of the
 * buildings, a free ring of 1.5 m round each). The Rynek's members are the street patrols of
 * ADR-0048 (kanal-patrols.ts); the lookout under Alchemia's Arkady stays a lookout.
 */

interface Group {
  readonly territory: TerritoryId;
  readonly core: { readonly x: number; readonly z: number };
  readonly members: number;
  /** Which of them (from 0) is a Hebi thug, who fights with bare fists (ADR-0125 4b2b2); none without it. */
  readonly thug?: number;
  readonly when?: Presence;
  /** A member (from 0) who stands this much nearer the core than the ring (m), out of a delivery van's way (G-2305). */
  readonly nearer?: { readonly member: number; readonly by: number };
}

/** The car wash's yard is M0's: the gang comes back there once the prologue's courier is dead or held down (13.12). */
const AFTER_PROLOGUE: Presence = { any: [`dead:${M0_TARGET_KEY}`, downFlag(M0_TARGET_KEY)] };

export const TERRITORY_GROUPS: readonly Group[] = [
  { territory: "car-wash-yard", core: { x: 405, z: -25 }, members: 3, thug: 1, when: AFTER_PROLOGUE },
  { territory: "alchemia-arcades", core: { x: 449.5, z: 105.9 }, members: 3 },
  { territory: "kapucynska-alley", core: { x: 153.1, z: -132 }, members: 2 },
  { territory: "grodzka-bridge", core: { x: 650, z: 70 }, members: 3, nearer: { member: 1, by: 0.2 } },
  { territory: "panasa-lane", core: { x: 715, z: 100 }, members: 2 },
  { territory: "bus-station", core: { x: 801.4, z: 386.4 }, members: 3, thug: 1 },
  { territory: "bazaar-halls", core: { x: 660, z: 380 }, members: 3 },
  // At the east end of the Targ na Ruskiej's stalls, which it takes its cut from, 100 m and more off the
  // installation "Getto – drut kolczasty" (ADR-0091 §1; it stood 34 m from it) and 40 m off the market's crime.
  { territory: "ruska-market", core: { x: 830, z: 521 }, members: 3 },
  // By the tenements west of Lubartowska's end at the crossing, 54 m off the Evangelical church (14 m from it
  // before) and 100 m off the place of memory: the whole crossing east of x 532 lies within 50 m of one of them.
  { territory: "lubartowska", core: { x: 528, z: 346 }, members: 2 },
];

/** How far from the core a member stands (m). */
const RING = 1.4;

const memberKey = (t: TerritoryId, i: number): string => `hebi-${t}-${i + 1}`;

/** A member's place on the ring, facing in: both read the walls on first use (`spotNear`, ADR-0115 B3b3b). */
const memberAt = (g: Group, i: number): { readonly at: Vec3; readonly yaw: number } => {
  const a = (i / g.members) * 2 * Math.PI;
  const r = RING - (g.nearer?.member === i ? g.nearer.by : 0);
  const at = spotNear(g.core.x + Math.sin(a) * r, g.core.z + Math.cos(a) * r);
  return {
    at,
    get yaw() {
      return Math.atan2(g.core.x - at.x, g.core.z - at.z);
    },
  };
};

export const TERRITORY_ACTORS: readonly ActorDef[] = TERRITORY_GROUPS.flatMap((g) =>
  Array.from({ length: g.members }, (_, i): ActorDef => {
    const m = memberAt(g, i);
    const spawn = {
      key: memberKey(g.territory, i),
      position: m.at,
      get yaw() {
        return m.yaw;
      },
      tag: null,
    };
    return { kind: "ganger", spawn, territory: g.territory, ...(i === g.thug ? { enemy: "hebi_thug" } : {}), ...(g.when ? { when: g.when } : {}) };
  }),
);

/** What they do where they stand: a smoke, the phone, a word with the others, in turns of their own. */
const PLANS: readonly ActivityPlan[] = [
  { cycle: ["smoke", "talk", "phone"], minutes: 12 },
  { cycle: ["phone", "smoke", "talk"], minutes: 15 },
  { cycle: ["talk", "phone", "smoke"], minutes: 18 },
];

export const TERRITORY_ACTIVITIES: Readonly<Record<string, ActivityPlan>> = Object.fromEntries(
  TERRITORY_GROUPS.flatMap((g) => Array.from({ length: g.members }, (_, i) => [memberKey(g.territory, i), PLANS[i % PLANS.length]!] as const)),
);
