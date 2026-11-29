import { CONTRACT_KINDS, type ContractKind, type ContractSiteId, DOCKS_CONTRACT_KINDS, type Vec3, sightOf } from "../../../packages/core/src";
import { Simulation } from "../../../packages/sim/src/simulation";
import { CONTRACT_SITE_SPAWNS, FIXER_SPAWN, contractSpawnYaw } from "../../../packages/sim/src/content/district-m0";
import { CONTRACT_ITEM_SPOTS, HANA_SPOT } from "../../../packages/sim/src/content/alchemia/market";
import { GENZO_SPOT, W3_CONTRACT_POSTS, W3_ITEM_SPOTS } from "../../../packages/sim/src/content/tessen-w3";
import { SITE_PLANS } from "../../../packages/sim/src/content/contract-plans";
import { WORLD_NAV } from "../../../packages/sim/src/content/world-map";
import { groundOf } from "../../../packages/sim/src/world/ground";
import { clearSight } from "../../../packages/sim/src/world/hitscan";
import { STEP_HEIGHT } from "../../../packages/sim/src/systems/movement-system";
import { FAR, NEAR_WINDOW, fieldFor, inMask } from "../../../packages/sim/src/systems/ai/nav-field";
import { type Raster, STEPS, cellCentre, cellIndex } from "../../../packages/sim/src/systems/ai/nav-raster";
import { SAME_FLOOR, deckReach, floorOf } from "../../../packages/sim/src/systems/ai/straight-walk";
import { type Approach, type CrewPoint, type Giver, type SiteFight, type WalkGrid, type Watcher, approach, approachFindings, seenFromGiver, spawnsInSight } from "./contract-sites";

/**
 * The contract sites of the city measured in the simulation's own world (ADR-0110, `contract-sites.ts`):
 * one simulation, its chunks loaded round each giver and each site in turn (the streamer's, as the
 * player walking there), its static solids and terrain for sight (`clearSight`) and its walk
 * raster (`fieldFor`, the steering's near window) for the ways. Measured once a process.
 */

type Finding = { readonly at: string; readonly what: string };

/** The kind of job each site is for (`generateContractOfKind`); its giver from the kind. */
const SITE_KIND: Readonly<Record<ContractSiteId, ContractKind>> = {
  east_lot: "eliminate",
  koi_back: "eliminate",
  car_wash: "eliminate",
  south_gate: "eliminate",
  kanal_bridge: "eliminate",
  hana_stall: "delivery",
  hebi_stash: "retrieve",
  raid_north: "protect",
  raid_east: "protect",
  docks_escort: "escort",
  tessen_office: "infiltrate",
  quay_terminal: "hack",
  w3_hall: "sabotage",
};

const GIVER_AT = { kaito: FIXER_SPAWN.position, hana: HANA_SPOT, genzo: GENZO_SPOT } as const;

/** Rule 4's sites: a crew standing guard over a goal. Not the raids and the escort's ambush (they come at someone), the hack's wave (at the alarm) nor W-3's hall (patrols, its quiet way of ADR-0082). */
const GUARDED: readonly ContractKind[] = ["eliminate", "retrieve", "infiltrate"];

/** A kill is done from this far off the crew's centre (the audit's probe: a shot, a throw). */
const SHOT = 6;
/** A crate or the data is taken from this far across the plan and this far up or down (its pickup's reach, `interaction-system.ts`). */
const PICKUP = 1.8;
const PICKUP_Y = 1.6;

const sites = Object.keys(SITE_KIND) as ContractSiteId[];

let made: Simulation | undefined;
let focus: Vec3 | undefined;
/** The world, its chunks round `p` loaded (the player put there and one step, unless she is there already). */
const worldAt = (p: Vec3) => {
  const sim = (made ??= Simulation.create({ seed: 1 }));
  if (focus === p) return sim.world;
  focus = p;
  const player = sim.player();
  if (!player) throw new Error("no player");
  player.position = { ...p };
  player.prevPosition = { ...p };
  sim.step();
  return sim.world;
};

/** Is a kind handed out: not a delivery's (nobody comes) nor a docks kind Genzō no longer offers (the escort, `DOCKS_CONTRACT_KINDS`)? */
const offered = (k: ContractKind): boolean => k !== "delivery" && (CONTRACT_KINDS[k].giver !== "genzo" || k === "sabotage" || DOCKS_CONTRACT_KINDS.includes(k));

/** Every character of a site's crew where it turns up (ADR-0034's variation's included), on the sites of the jobs handed out. */
export const crewPoints = (): CrewPoint[] =>
  sites
    .filter((s) => offered(SITE_KIND[s]))
    .flatMap((site) => {
      const plan = SITE_PLANS[site] ?? {};
      return [
        ...CONTRACT_SITE_SPAWNS[site].map((at, i) => ({ site, role: `crew ${i}`, at })),
        ...(plan.guards ?? []).map((at, i) => ({ site, role: `bodyguard ${i}`, at })),
        ...(plan.twin ? [{ site, role: "twin", at: plan.twin }] : []),
        ...(plan.lookout ? [{ site, role: "lookout", at: plan.lookout }] : []),
        ...(plan.ambush ?? []).map((at, i) => ({ site, role: `ambush ${i}`, at })),
      ];
    });

/** Where the player stands talking to a giver: 1.2 and 2 m off on eight bearings, on open cells of the walk raster with the giver in reach at chest height. */
const talkSpots = (at: Vec3): Vec3[] => {
  const world = worldAt(at);
  const ground = groundOf(world);
  const field = fieldFor(world, NEAR_WINDOW, floorOf(at.y, ground.heightAt(at.x, at.z, at.y + STEP_HEIGHT)), deckReach(ground, at, at), at);
  const spots: Vec3[] = [];
  for (let k = 0; k < 8; k++) {
    for (const r of [1.2, 2]) {
      const [x, z] = [at.x + r * Math.sin((k * Math.PI) / 4), at.z + r * Math.cos((k * Math.PI) / 4)];
      const c = field ? cellIndex(field.raster, x, z) : -1;
      if (c < 0 || field?.raster.open[c] !== 1) continue;
      const y = ground.heightAt(x, z, at.y + STEP_HEIGHT);
      if (Math.abs(y - at.y) > STEP_HEIGHT) continue;
      if (clearSight(world, { x: at.x, y: at.y + 1.25, z: at.z }, { x, y: y + 1.25, z })) spots.push({ x, y, z });
    }
  }
  return spots;
};

/**
 * Rule 1 over the city's sites: the findings of `contract-spawn-in-sight`. A line of sight is
 * clear only with the giver's chunks loaded and again with the crew's: a chunk not loaded has no
 * solids, so a line through it is clear; the two loads leave unchecked only the middle of a line
 * past both ends' chunks (a crew some 200 m off and more).
 */
export const contractSpawnsInSight = (): Finding[] => {
  const crew = crewPoints();
  return (Object.keys(GIVER_AT) as (keyof typeof GIVER_AT)[]).flatMap((id) => {
    const giver: Giver = { id, at: GIVER_AT[id], spots: talkSpots(GIVER_AT[id]) };
    if (giver.spots.length === 0) throw new Error(`no spot to talk to ${id} from`);
    const own = crew.filter((c) => CONTRACT_KINDS[SITE_KIND[c.site as ContractSiteId]].giver === id);
    const fromGiver = own.filter((c) => seenFromGiver(c, giver, (a, b) => clearSight(worldAt(giver.at), a, b)));
    const seen = new Set(fromGiver.filter((c) => seenFromGiver(c, giver, (a, b) => clearSight(worldAt(c.at), a, b))));
    return spawnsInSight(own, () => giver, (c) => seen.has(c));
  });
};

/** The guards of a site's crew standing watch: its posts, less those that come at the alarm or walk a patrol. */
const watchersOf = (site: ContractSiteId): Watcher[] => {
  const posts = W3_CONTRACT_POSTS[site];
  return CONTRACT_SITE_SPAWNS[site].flatMap((at, i) => {
    const post = posts?.[i];
    if (post) return post.onAlarm || post.route ? [] : [{ at: post.at, yaw: post.yaw, vision: sightOf(post.type) }];
    return [{ at, yaw: contractSpawnYaw(site, at), vision: sightOf(i % 3 === 2 ? "hebi_brawler" : "hebi_ganger") }];
  });
};

const centreOf = (ps: readonly Vec3[]): Vec3 => ({
  x: ps.reduce((s, p) => s + p.x, 0) / ps.length,
  y: Math.min(...ps.map((p) => p.y)),
  z: ps.reduce((s, p) => s + p.z, 0) / ps.length,
});

/** The walk grid of the floor round `centre`: the cells walked to it on the steering's raster, and the level graph's stairs off it. */
const gridAt = (centre: Vec3): WalkGrid => {
  const world = worldAt(centre);
  const ground = groundOf(world);
  const field = fieldFor(world, NEAR_WINDOW, floorOf(centre.y, ground.heightAt(centre.x, centre.z, centre.y + STEP_HEIGHT)), deckReach(ground, centre, centre), centre);
  if (!field) throw new Error(`no walk raster at ${centre.x},${centre.z}`);
  const r: Raster = field.raster;
  const feet = (c: number): Vec3 | null => ((field.dist[c] ?? FAR) < FAR ? cellCentre(r, c, r.base ? (r.base[c] ?? r.floor) : r.floor) : null);
  const byId = new Map(WORLD_NAV.nodes.map((n) => [n.id, n.at]));
  const stairs = new Set<number>();
  for (const e of WORLD_NAV.edges) {
    const [a, b] = [byId.get(e.a), byId.get(e.b)];
    if (!a || !b || Math.abs(a.y - b.y) <= SAME_FLOOR) continue;
    for (const end of [a, b]) {
      const c = cellIndex(r, end.x, end.z);
      const f = c < 0 ? null : feet(c);
      if (f && Math.abs(f.y - end.y) <= SAME_FLOOR) stairs.add(c);
    }
  }
  const from = (c: number): number[] => {
    const bits = inMask(r, c);
    return STEPS.flatMap(([dx, dz], i) => (bits & (1 << i) ? [c + dz * r.cells + dx] : []));
  };
  return { size: r.cells * r.cells, feet, from, stairs };
};

let fights: { fight: SiteFight; approach: Approach }[] | undefined;
/** Rule 4 measured on every guarded site, once a process: the site's fight and its ways in. */
export const contractFights = (): { fight: SiteFight; approach: Approach }[] => {
  if (fights) return fights;
  const out: { fight: SiteFight; approach: Approach }[] = [];
  for (const site of sites.filter((s) => GUARDED.includes(SITE_KIND[s]))) {
    const watchers = watchersOf(site);
    const centre = centreOf(watchers.map((w) => w.at));
    const item = SITE_KIND[site] === "retrieve" ? CONTRACT_ITEM_SPOTS[site] : SITE_KIND[site] === "infiltrate" ? W3_ITEM_SPOTS[site] : undefined;
    // The walk raster of the crew's floor, its cells those walked to the goal: the crate or the data, else the crew.
    const spot = item ? { x: item.x, y: centre.y, z: item.z } : centre;
    const grid = gridAt(spot);
    const goal: number[] = [];
    for (let c = 0; c < grid.size; c++) {
      const f = grid.feet(c);
      if (!f) continue;
      const ok = item ? Math.hypot(f.x - item.x, f.z - item.z) <= PICKUP && Math.abs(f.y - item.y) <= PICKUP_Y : Math.hypot(f.x - centre.x, f.z - centre.z) <= SHOT;
      if (ok) goal.push(c);
    }
    const world = worldAt(spot);
    const fight: SiteFight = { site, centre, watchers, goal };
    out.push({ fight, approach: approach(fight, grid, (a, b) => clearSight(world, a, b)) });
  }
  return (fights = out);
};

/** Rule 4's findings over the city: `contract-no-quiet-way` and `contract-no-loud-front`. */
export const contractApproaches = (): { quiet: Finding[]; loud: Finding[] } => {
  const found = contractFights().map(({ fight, approach: a }) => approachFindings(fight, a));
  return { quiet: found.flatMap((f) => f.quiet), loud: found.flatMap((f) => f.loud) };
};
