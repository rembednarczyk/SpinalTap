import { type Vec3, angleDelta } from "@seki/core";
import { type Entity, INTERIORS, type NavNode, S7_NAV, SIM_HZ, chestOf, interiorAt, lineOfSight, eyeOf, shotOrigin } from "@seki/sim";
import type { GameSession } from "../src/game-session";
import { ARRIVED } from "../src/gps/gps-tracker";
import { type Approach, type Spot, type Ui, frame, shootDown } from "./story-helpers";

/*
 * The player of the route test T1 (docs/plany/trasa-2h.md): walks to every goal of the story as
 * a player does, along the GPS route the HUD shows (ADR-0106), fights on foot, and keeps the
 * numbers of each leg. Pattern: a playtest bot on the critical path of a vertical slice (the
 * "playtest script"), steered by "seek" towards the next corner of the route (Reynolds,
 * "Steering Behaviors For Autonomous Characters", 1999). The GPS grid has no interiors yet
 * (ADR-0106 stage 5), so the doors of the clinic and the bar come from their street-level graph
 * `S7_NAV`, as a player sees a door; a goal the GPS does not lead to gets the player's own
 * waypoint, as a player taps the map. Only a test helper: the game does not change.
 */

/** Within this of a door node or of the spot the walk is done (m). */
const NODE_NEAR = 0.6;
/** Moving less than this from where a window began, for `STALL_S`, is a stall (m, s). */
const STALL_RADIUS = 1.5;
const STALL_S = 3;
/** No progress for this long is stuck: the leg fails (s). */
export const STUCK_S = 10;
/** The longest a fight goes on foot before the helper (`shootDown`) settles it (s). */
const FIGHT_S = 90;
/** Below this share of health with no medkit she is topped up in a fight. */
const RESCUE_AT = 0.25;
/** Out of rounds in a fight (none loaded, none in the pouch) she gets this many magazines' worth. */
const RESUPPLY_MAGAZINES = 4;
/** How often a walk looks for enemies shooting at her (steps). */
const RETURN_FIRE_EVERY = 15;
/** She walks up to an enemy until this near and in sight, then stands and fires (m). */
const CLOSE_IN = 10;
/** The GPS leads to the goal when its route ends this near it; else she puts a waypoint there (m). */
const ROUTE_ENDS_NEAR = 20;
/** The HUD (and with it the GPS route) is drawn every this many steps: 15 frames a second. */
const FRAME_EVERY = 4;
/** The longest one walk may take before the test gives up (s): far over any leg of act I. */
const WALK_CAP_S = 600;

export interface Stall {
  readonly x: number;
  readonly z: number;
  /** Seconds without progress. */
  seconds: number;
  /** Past `STUCK_S`: the leg failed here. */
  stuck: boolean;
}

export interface Fight {
  /** Enemies she fought. */
  enemies: number;
  seconds: number;
  /** Health lost in the fight. */
  damage: number;
  /** Times she was topped up near death (she would have died there). */
  rescues: number;
  /**
   * Times her gun ran dry with nothing in the pouch and she was given rounds: the bot does not loot
   * the bodies as a player does, and a fight it cannot win would go on until the walk's cap.
   */
  resupplies: number;
  /** The helper finished it (`shootDown`), the fight on foot did not. */
  helper: boolean;
}

/** One leg of the route: from the end of the last to the start of the next, talks included. */
export interface Leg {
  readonly label: string;
  /** The HUD's objective when the leg began. */
  readonly objective: string;
  readonly startTick: number;
  endTick: number;
  /** Metres walked on foot. */
  walked: number;
  /** The GPS route's length when the leg began (m), null without a route. */
  gps: number | null;
  /** A straight line from the start to the goal (m). */
  readonly straight: number;
  /** The GPS did not lead there: she put her own waypoint on the goal. */
  waypoint: boolean;
  /**
   * The HUD's objective moved on before she asked the GPS (she shot the job's targets on her way
   * out of the bar): it leads to what comes next, and her waypoint on the old goal is no fault of it.
   */
  moot: boolean;
  readonly stalls: Stall[];
  readonly hints: string[];
  /** Health lost on the leg, fights included. */
  damage: number;
  fight: Fight | null;
}

type Point = { readonly x: number; readonly z: number };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const node = (id: string): NavNode => S7_NAV.nodes.find((n) => n.id === id)!;

/** The interiors the street-level graph reaches, by where they stand on the map (x, z). */
const NAV_ROOMS = INTERIORS.filter((d) => S7_NAV.nodes.some((n) => interiorAt(n.at)?.id === d.id));
const roomOf = (p: Point): string | null =>
  NAV_ROOMS.find((d) => d.rooms.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ))?.id ?? null;
const nodesIn = (room: string) => S7_NAV.nodes.filter((n) => interiorAt(n.at)?.id === room);
/** A room's doors: the node in front of each and the one just inside. */
const doorsOf = (room: string) =>
  S7_NAV.edges.flatMap((e) => {
    const [a, b] = [node(e.a), node(e.b)];
    const [ina, inb] = [interiorAt(a.at)?.id === room, interiorAt(b.at)?.id === room];
    return ina === inb ? [] : [{ out: ina ? b : a, in: ina ? a : b }];
  });
const nearest = (nodes: readonly NavNode[], p: Point) => nodes.reduce((m, n) => (dist(n.at, p) < dist(m.at, p) ? n : m));

/** The way between two nodes of a room, breadth first over its edges. */
const wayIn = (room: string, from: NavNode, to: NavNode): NavNode[] => {
  const inside = new Set(nodesIn(room).map((n) => n.id));
  const back = new Map<string, string>([[from.id, ""]]);
  const queue = [from.id];
  while (queue.length && !back.has(to.id)) {
    const cur = queue.shift()!;
    for (const e of S7_NAV.edges) {
      const next = e.a === cur ? e.b : e.b === cur ? e.a : null;
      if (!next || !inside.has(next) || back.has(next)) continue;
      back.set(next, cur);
      queue.push(next);
    }
  }
  const way: NavNode[] = [];
  for (let id = to.id; id; id = back.get(id) ?? "") way.unshift(node(id));
  return way;
};

const alive = (e: Entity | undefined): e is Entity => !!e && (e.health?.current ?? 0) > 0 && !e.unconscious;

export class RouteWalker implements Approach {
  readonly legs: Leg[] = [];
  private last: Point | null = null;
  private hp = -1;
  private fight: Fight | null = null;
  private steps = 0;

  constructor(private readonly ui: Ui) {
    // A hint hidden for a talk and shown again is the same hint: counted once.
    let shown: string | null = null;
    ui.subscribe((st) => {
      if (st.hint && st.hint.id !== shown) this.legs.at(-1)?.hints.push(st.hint.id);
      if (st.hint) shown = st.hint.id;
    });
  }

  to(s: GameSession, key: string, spot: () => Spot): void {
    const [x, z, yaw] = spot();
    const goal = { x, z };
    const leg = this.begin(s, key, goal);
    const room = roomOf(goal);
    this.leaveRoom(s, room, goal);
    this.followGps(s, leg, goal);
    this.enterRoom(s, room, goal);
    this.walk(s, () => goal, NODE_NEAR);
    const p = s.sim.player()!;
    this.tick(s, frame({ lookYaw: angleDelta(p.yaw, yaw), lookPitch: -p.pitch }));
  }

  takeDown(s: GameSession, keys: readonly string[]): void {
    const find = (key: string) => [...s.sim.world].find((e) => e.key === key);
    // Shot back on the way there, they may be down already: no leg of their own then.
    const first = keys.map(find).find(alive);
    if (!first) return;
    const leg = this.begin(s, `fight: ${keys.join(", ")}`, first.position);
    for (const key of keys) {
      const at = find(key)?.position;
      if (!at) continue;
      this.leaveRoom(s, roomOf(at), at);
      this.followGps(s, leg, at);
      this.walk(s, () => {
        const e = find(key);
        return alive(e) && !this.inSight(s, e, CLOSE_IN) ? e.position : null;
      }, 1.5);
    }
    this.fightOnFoot(s, leg, keys.map(find).filter(alive));
    for (const key of keys) {
      if (alive(find(key))) {
        this.fightOf(leg).helper = true;
        shootDown(s, key);
      }
    }
  }

  /** Closes the last leg at the current step. */
  finish(s: GameSession): void {
    const leg = this.legs.at(-1);
    if (leg) leg.endTick = s.sim.tick;
  }

  private begin(s: GameSession, label: string, goal: Point): Leg {
    this.finish(s);
    s.render(0);
    const leg: Leg = {
      label,
      objective: this.ui.getState().objective ?? "",
      startTick: s.sim.tick,
      endTick: s.sim.tick,
      walked: 0,
      gps: null,
      straight: Math.round(dist(s.sim.player()!.position, goal)),
      waypoint: false,
      moot: false,
      stalls: [],
      hints: [],
      damage: 0,
      fight: null,
    };
    this.legs.push(leg);
    return leg;
  }

  private inSight(s: GameSession, e: Entity, range: number): boolean {
    const p = s.sim.player()!;
    return dist(p.position, e.position) < range && lineOfSight(s.sim.world, eyeOf(p), chestOf(e));
  }

  /** Out of the room she stands in, by its door nearest the goal, unless the goal is in it too. */
  private leaveRoom(s: GameSession, goalRoom: string | null, goal: Point): void {
    const here = roomOf(s.sim.player()!.position);
    if (!here || here === goalRoom) return;
    const door = doorsOf(here).reduce((m, d) => (dist(d.out.at, goal) < dist(m.out.at, goal) ? d : m));
    for (const n of [...wayIn(here, nearest(nodesIn(here), s.sim.player()!.position), door.in), door.out]) this.walk(s, () => n.at, NODE_NEAR);
  }

  /** Into the goal's room by its door nearest her, to the node nearest the goal. */
  private enterRoom(s: GameSession, room: string | null, goal: Point): void {
    if (!room || roomOf(s.sim.player()!.position) === room) return;
    const door = doorsOf(room).reduce((m, d) => (dist(d.out.at, s.sim.player()!.position) < dist(m.out.at, s.sim.player()!.position) ? d : m));
    for (const n of [door.out, ...wayIn(room, door.in, nearest(nodesIn(room), goal))]) this.walk(s, () => n.at, NODE_NEAR);
  }

  /** Along the HUD's GPS route towards `goal`, until it is near or the route ends. */
  private followGps(s: GameSession, leg: Leg, goal: Point): void {
    const near = () => dist(s.sim.player()!.position, goal) < ARRIVED;
    if (near()) return;
    let route = this.ui.getState().mapRoute;
    const end = (r: NonNullable<typeof route>) => ({ x: r.points.at(-2)!, z: r.points.at(-1)! });
    const placed = !route || dist(end(route), goal) > ROUTE_ENDS_NEAR;
    if (placed) {
      s.intents.setWaypoint(goal.x, goal.z);
      const moot = this.ui.getState().objective !== leg.objective;
      leg.moot ||= moot;
      leg.waypoint ||= !moot;
      s.render(0);
      route = this.ui.getState().mapRoute;
    }
    leg.gps ??= route?.length ?? null;
    if (!route) return;
    const to = route.to;
    this.walk(s, () => {
      const r = this.ui.getState().mapRoute;
      if (!r || r.to !== to || near()) return null;
      // The next corner of the route; once at it, the one after (the HUD cuts the route a frame late).
      const p = s.sim.player()!.position;
      if (Math.hypot(r.points.at(-2)! - p.x, r.points.at(-1)! - p.z) < 1) return null;
      const k = r.points.length >= 6 && Math.hypot(r.points[2]! - p.x, r.points[3]! - p.z) < 1 ? 4 : 2;
      return r.points.length > k + 1 ? { x: r.points[k]!, z: r.points[k + 1]! } : null;
    }, 0);
    if (placed) s.intents.clearWaypoint();
  }

  /** Seeks `next()` until it is null or within `near`; a stall gets a sidestep and a jump, stuck fails. */
  private walk(s: GameSession, next: () => Point | null, near: number): void {
    const leg = this.legs.at(-1)!;
    let from = { ...s.sim.player()!.position };
    let since = this.steps;
    let stall: Stall | null = null;
    for (const start = this.steps; this.steps - start < WALK_CAP_S * SIM_HZ; ) {
      // Shot at on the way: she fights back first, as a player does, then walks on.
      if (this.steps % RETURN_FIRE_EVERY === 0 && s.sim.aimTargets().length > 0) {
        this.fightOnFoot(s, leg, []);
        since = this.steps;
      }
      const p = s.sim.player()!;
      const t = next();
      if (!t || dist(p.position, t) < near) return;
      if (dist(p.position, from) > STALL_RADIUS) {
        from = { ...p.position };
        since = this.steps;
        stall = null;
      }
      const still = (this.steps - since) / SIM_HZ;
      const yaw = Math.atan2(t.x - p.position.x, t.z - p.position.z);
      const look = { lookYaw: angleDelta(p.yaw, yaw), lookPitch: -p.pitch };
      if (still < STALL_S) {
        this.tick(s, frame({ ...look, moveZ: 1, sprint: true }));
        continue;
      }
      if (!stall) leg.stalls.push((stall = { x: Math.round(p.position.x), z: Math.round(p.position.z), seconds: 0, stuck: false }));
      stall.seconds = Math.round(still);
      if (still > STUCK_S) {
        stall.stuck = true;
        throw new Error(`stuck on "${leg.label}" at (${stall.x}, ${stall.z}) for ${STUCK_S} s`);
      }
      // A player pressed against something steps aside and hops: left one second, right the next.
      const side = Math.floor(still) % 2 === 0 ? 1 : -1;
      this.tick(s, frame({ ...look, moveX: side, moveZ: 0.5, jump: (this.steps - since) % SIM_HZ === 0 }));
    }
    throw new Error(`"${leg.label}" walked for ${WALK_CAP_S} s`);
  }

  private fightOf(leg: Leg): Fight {
    return (leg.fight ??= { enemies: 0, seconds: 0, damage: 0, rescues: 0, resupplies: 0, helper: false });
  }

  /**
   * Aims at the nearest enemy fighting her (or the keyed ones) and fires until none is left. Low on
   * health with no medkit she is topped up, as `shootDown` does, and the rescue is counted.
   */
  private fightOnFoot(s: GameSession, leg: Leg, keyed: Entity[]): void {
    const fight = this.fightOf(leg);
    this.fight = fight;
    const start = this.steps;
    const met = new Set(keyed.map((e) => e.id));
    try {
      while ((this.steps - start) / SIM_HZ < FIGHT_S) {
        const p = s.sim.player()!;
        const seen = s.sim.aimTargets().map((c) => [...s.sim.world].find((e) => e.id === c.id));
        const target = [...seen, ...keyed].filter(alive).sort((a, b) => dist(a.position, p.position) - dist(b.position, p.position))[0];
        if (!target) break;
        met.add(target.id);
        if (p.health && p.health.current < p.health.max * RESCUE_AT && this.ui.getState().medkits === 0) {
          p.health = { ...p.health, current: p.health.max };
          this.hp = p.health.max;
          fight.rescues++;
        }
        // The HUD's magazine (drawn every few steps), the pouch from the game, so one dry spell counts once.
        const arms = this.ui.getState().weapons;
        const ammo = p.combatant?.stats?.ammo;
        const domain = s.sim.domain as { ammo: Readonly<Record<string, number>> };
        if (ammo && arms?.loaded === 0 && arms.magazine && !domain.ammo[ammo]) {
          domain.ammo = { ...domain.ammo, [ammo]: RESUPPLY_MAGAZINES * arms.magazine };
          fight.resupplies++;
        }
        const o = shotOrigin(s.sim.world, p, s.sim.domain.preferences.cameraMode);
        const c: Vec3 = chestOf(target);
        const yaw = Math.atan2(c.x - o.x, c.z - o.z);
        const pitch = Math.atan2(o.y - c.y, Math.hypot(c.x - o.x, c.z - o.z));
        const st = this.ui.getState();
        const n = this.steps - start;
        this.tick(
          s,
          frame({
            lookYaw: angleDelta(p.yaw, yaw),
            lookPitch: pitch - p.pitch,
            fire: true,
            moveZ: this.inSight(s, target, CLOSE_IN) ? 0 : 1,
            reload: st.reloadNeeded && n % 30 === 0,
            useItem: st.medkits > 0 && st.hp < st.maxHp * 0.35 && n % 60 === 0,
          }),
        );
      }
    } finally {
      fight.seconds += (this.steps - start) / SIM_HZ;
      fight.enemies += met.size;
      this.fight = null;
    }
  }

  /** One step of the game, with the HUD drawn every few, the walk measured and the wounds counted. */
  private tick(s: GameSession, input: Parameters<GameSession["step"]>[0]): void {
    s.step(input);
    if (++this.steps % FRAME_EVERY === 0) s.render(0);
    if (s.sim.session.gameOver) throw new Error(`the player died on "${this.legs.at(-1)?.label}"`);
    const p = s.sim.player();
    const leg = this.legs.at(-1);
    if (!p || !leg) return;
    const d = this.last ? dist(this.last, p.position) : 0;
    // A step longer than this is the helper's teleport, not a walk.
    if (d < 2) leg.walked += d;
    this.last = { x: p.position.x, z: p.position.z };
    const hp = p.health?.current ?? 0;
    if (this.hp >= 0 && hp < this.hp) {
      leg.damage += this.hp - hp;
      if (this.fight) this.fight.damage += this.hp - hp;
    }
    this.hp = hp;
  }
}
