import { type Contract, type ContractSiteId, type Vec3, contractKind } from "@seki/core";
import { CONTRACT_SITE_SPAWNS, KRAKOWSKIE_SITE_POINTS } from "./district-m0";
import { COURIER_SPOT, YARD_GAP } from "./car-wash-detail";
import { w3 } from "./tessen-w3/site";
import { CONTRACT_ITEM_SPOTS, STALL_KEEPERS, TARG_CONTRACT_SITE_SPAWNS, inShelter } from "./alchemia/market";
import { W3_ITEM_SPOTS, W3_TERMINAL_SPOTS } from "./tessen-w3/posts";
import { P2 } from "./alchemia/p2";
import { koiPoint } from "./interiors";
import { spotNear } from "./lublin/places";
import { ground } from "./lublin/terrain";
import type { ScheduleDef } from "../world/components";

/**
 * Where the parts of a contract variation stand (ADR-0034), per site. Every point is open
 * ground, off the walls (checked by test/contract-variation.test.ts):
 * - `guards`: the mark's two bodyguards (`bodyguards`), a step from the mark;
 * - `twin`: the look-alike (`twin`; with `wrong_target` the two swap places);
 * - `lookout`: the extra guard of a `lockdown`, where the site is watched from the street;
 * - `ambush`: the crew waiting by the way out (`ambush`, or the `setup` twist);
 * - `onWay`: the job's crew is on its way and turns up later (a raid, `CrewOnWay`).
 */
export interface SitePlan {
  readonly guards?: readonly [Vec3, Vec3];
  readonly twin?: Vec3;
  readonly lookout?: Vec3;
  readonly ambush?: readonly Vec3[];
  readonly onWay?: CrewOnWay;
}

/**
 * A crew on its way (ADR-0110 §2): it turns up once she has come within `radius` of `near` on its
 * floor (a trigger volume), or `limit` seconds after the acceptance if she dawdles, and then only
 * while she sees none of its spawn points (`world/crew-arrival.ts`).
 */
export interface CrewOnWay {
  readonly near: Vec3;
  readonly radius: number;
  readonly limit: number;
}

/**
 * The raids on Oyaji's shop on P3 (ADR-0093 O3) come once she is by him: within the Hebi guns'
 * 15 m of his post on his floor, which takes in the head of the escalators up to P3 (13.5 m off
 * him) and a few steps out of either core's door there. She gets there from Hana's cart in some
 * 14 s at a run's pace (`contract-raid.test.ts`); 45 s after the job is taken, three times that, a
 * margin for a stop on the way, they come anyway.
 */
const RAID_WAY: CrewOnWay = { near: STALL_KEEPERS.oyaji, radius: 15, limit: 45 };

const { east_lot: lot, koi_back: back, car_wash: wash, south_gate: gate } = KRAKOWSKIE_SITE_POINTS;

/** Just past the car wash yard's way in from Lubartowska on the car park's side, level with its middle. */
const gapAt = (): Vec3 => wash(YARD_GAP.x + 1.6, (YARD_GAP.from + YARD_GAP.to) / 2);

export const SITE_PLANS: Readonly<Partial<Record<ContractSiteId, SitePlan>>> = {
  east_lot: { guards: [lot(9, -16.2), lot(11.8, -16.3)], twin: lot(17.5, -10), lookout: lot(6, -12), ambush: [lot(5, -13), lot(4, -6), lot(5, -20)] },
  // Over 25 m from Kaito (ADR-0110 §1, G-1014): the lockdown's lookout by the bottle bank, over the yard's west (it stood under
  // the bar's wall, 20.9 m off him), the ambush's first at the gap's mouth on the way back to the deptak (it stood by the bar's wall, 19.8 m off).
  koi_back: { guards: [back(4.2, 5.2), back(2, 7.2)], twin: back(-4, 11), lookout: back(-13, 12), ambush: [back(-14, 25), back(-5, 5), back(4, -2)] },
  // On the yard's level ground beside the courier (G-754's pad): the guards and the twin stood on the slope and the footway past it before.
  car_wash: { guards: [wash(-0.4, 37.4), wash(2.4, 39)], twin: wash(7.4, 36.2), lookout: wash(2, 36.5), ambush: [wash(0, 33), wash(-1.5, 29.5), wash(4, 31)] },
  south_gate: { guards: [gate(-9.5, -35.4), gate(-11.8, -32.8)], twin: gate(-17, -31.5), lookout: gate(-3, -29), ambush: [gate(0, -24), gate(-5, -26), gate(5, -25)] },
  kanal_bridge: { guards: [spotNear(660.5, 75.5), spotNear(658, 73.5)], twin: spotNear(664, 79.5), lookout: spotNear(650, 63), ambush: [spotNear(646, 58), spotNear(668, 84), spotNear(652, 66)] },
  // In the shelter under T2 (ADR-0074 stage 5d2): the guards by the stash's cover, the lockdown's lookout on T2 by the
  // hatch. The ambush (ADR-0110 §3) by both ways back, out of sight of Hana's cart and over 25 m off it: on T2 south of
  // the hatch, looking west to the foot of the stairs up to T1 (she gets past it crouched along the shaft's north
  // side, 9 m and more off it), and in P-2's cutting by its mouth onto T2 (the setup's third further down it). Before,
  // one of it stood in P-2's corridor 9.4 m from Hana and two on T2 in her sight (G-1014). The lockdown's lookout on T2
  // south-west of the hatch, out of her sight (stage 2c): it stood north-east of it, in her sight 34.5 m off.
  hebi_stash: {
    guards: [inShelter(422.4, 89.2), inShelter(423.8, 90.4)],
    lookout: ground(442.0, 90.5),
    ambush: [ground(443.5, 87.2), { x: 417.6, y: P2.floor, z: 95.5 }, { x: 418.2, y: P2.floor, z: 91.0 }],
  },
  // The raids turn up out of her sight once she is by Oyaji (ADR-0110 §2), far enough off to be some
  // 17 s from him and her (`TARG_CONTRACT_SITE_SPAWNS`). Before, they turned up by the cores on P2
  // 6.5 and 9.5 s after the job was taken, 5 s from him, while she was still on her way (G-1014).
  // A lockdown's lookout comes with the wave, by its points and out of Hana's sight (stage 2c): before, it stood
  // in the street in her sight, north of T2 (431.5; 123) 57 m off and on Lubartowska (445; 74) 18.8 m off.
  raid_north: { lookout: { ...TARG_CONTRACT_SITE_SPAWNS.raid_north[0]!, x: 404, z: 24 }, onWay: RAID_WAY },
  raid_east: { lookout: ground(438.6, 2), onWay: RAID_WAY },
  // W-3 (ADR-0082): the pass office in the tower, the quay by the pier, the riverside path.
  tessen_office: { guards: [w3(2490, 0, 439), w3(2493, 0, 438.2)], lookout: w3(2492, 0, 432) },
  quay_terminal: { lookout: w3(2488, 0, 426), ambush: [w3(2497, 0, 424), w3(2493, 0, 420), w3(2498, 0, 433)] },
  docks_escort: { lookout: ground(2480, 384) },
};

/**
 * Where a job sends the player on its site, from the job alone (G-1073): what the map marks and the
 * GPS leads to before its people and things are in the world, its site's chunk still asleep. The
 * thing to take or break into (the crate, the data, the terminal), else where the crew comes for
 * (a raid: Oyaji's stall), else the crew's first post, the point the job's chunk is picked by. None
 * for a delivery: nothing of it waits on a site.
 */
export const contractSiteSpot = (c: Contract): Vec3 | null => {
  if (contractKind(c) === "delivery") return null;
  const thing = CONTRACT_ITEM_SPOTS[c.siteId] ?? W3_ITEM_SPOTS[c.siteId] ?? W3_TERMINAL_SPOTS[c.siteId];
  return thing ?? SITE_PLANS[c.siteId]?.onWay?.near ?? CONTRACT_SITE_SPAWNS[c.siteId][0] ?? null;
};

/** Where the night drinker drinks: at the street counter by Neon Koi's door, on the deptak. */
export const BAR_SPOT: Vec3 = koiPoint(5.6, 0, 3);

/** From the mark's post (the site's first point) to the bar along the deptak, and back the same way. */
const DRINKER_WAYS: Readonly<Partial<Record<ContractSiteId, readonly [Vec3, ...Vec3[]]>>> = {
  east_lot: [lot(10.5, -15.5), ground(150, -53), ground(240, -66), ground(300, -86.5), BAR_SPOT],
  koi_back: [back(3, 6), ground(296, -112), ground(283, -108), ground(282, -88), ground(300, -89), BAR_SPOT],
  // Out of the yard by Lubartowska through the gap between its container and its barrier (`car-wash-detail.ts`), round
  // the north of OSM's three benches at (424…426; −29.8…−31.5), 2 m off them and more (G-983: straight on to Lubartowska it
  // passed them 0.1–0.9 m off and the furniture kept off its way went), down to Plac Łokietka and west along the deptak.
  car_wash: [wash(COURIER_SPOT.x, COURIER_SPOT.z), wash(2.2, 40.2), gapAt(), ground(424, -27.8), ground(428, -27.5), ground(441, -40), ground(441, -88), ground(420, -98), ground(342, -91.5), BAR_SPOT],
  // By the wreck's south-west corner first, then the deptak's line it walked from there before (ADR-0110 stage 3a): straight on to
  // (240; -66) it passed the vending machine at (180; -60) 1.1 m off, and the furniture kept off its way went.
  south_gate: [gate(-11, -34), gate(-4, -33), ground(240, -66), ground(300, -86.5), BAR_SPOT],
};

export const drinkerWay = (site: ContractSiteId): readonly [Vec3, ...Vec3[]] | undefined => DRINKER_WAYS[site];

/** The sites with a way to the bar. */
export const DRINKER_SITES = Object.keys(DRINKER_WAYS) as ContractSiteId[];

/** Off to the bar at 22:00, back on the post at 02:00 (ADR-0034, the `drinker` trait). */
export const DRINKER_FROM = 22 * 60;
export const DRINKER_TO = 2 * 60;

/** The mark's night out as a daily plan, or undefined for a site without a way to the bar. */
export const drinkerSchedule = (site: ContractSiteId, postYaw: number): ScheduleDef | undefined => {
  const way = drinkerWay(site);
  if (!way) return undefined;
  const [post, ...rest] = way;
  const back = [...way].reverse().slice(1);
  const there = rest.length > 0 ? rest : [post];
  return {
    speed: 1.6,
    stops: [
      { label: "posterunek", at: DRINKER_TO, path: [back[0] ?? post, ...back.slice(1)], yaw: postYaw },
      { label: "bar", at: DRINKER_FROM, path: [there[0] ?? post, ...there.slice(1)], yaw: Math.PI / 2 },
    ],
  };
};
