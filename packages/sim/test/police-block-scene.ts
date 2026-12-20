import type { HeatState } from "@seki/core";
import { LANE_GRAPH, TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePath } from "../src/world/police-lanes";
import { BLOCK_PREFIX, junctionsAhead } from "../src/world/police-block";
import { lanePose } from "../src/world/traffic";
import { fromYaw } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { type ApproachScene, type Straight, approachScene } from "./police-pit-approach-scene";

/*
 * The road block (ADR-0116 stage 6g) on Lublin's straights with a junction 120–250 m on (`police-block.test.ts`): her at
 * the wheel at `speed` (past the PIT's 18 m/s unless set, so no PIT turns her off her lane), Tessen hunting her at `level`
 * in contact, the level's first two units in the column far behind her (6f's scene), the third coming in on a lane into her
 * lane's junction, `upstream` m short of it, at its route's speed.
 */

/** Her lanes, each with a junction 120–250 m before her and a lane into it: Al. Tysiąclecia's right one, Aleja Solidarności's, Biernackiego's into Ruska. */
export const BLOCK_STRAIGHTS: readonly Straight[] = [
  {
    name: "Al. Tysiąclecia",
    route: "Aleja Tysiąclecia#podzamcze-0-0.5:0>Aleja Unii Lubelskiej#podzamcze-2-0.3:0",
    s: 270,
    end: 600,
  },
  {
    name: "Aleja Solidarności",
    route: "Aleja Solidarności#podzamcze-0-0.1:0",
    s: 80,
    end: 400,
  },
  {
    name: "Biernackiego",
    route:
      "Mieczysława Biernackiego#podzamcze-0-2.2:b>Mieczysława Biernackiego#podzamcze-0-1.18:f>Ruska#podzamcze-0-1.10:f>Ruska#podzamcze-2-1.2:0>Lwowska#podzamcze-2-0.10:0>Rondo Romana Dmowskiego#podzamcze-2-0.5:0>Aleja Tysiąclecia#podzamcze-0-0.11:0",
    s: 480,
    end: 800,
  },
];

export interface BlockSetup {
  readonly level?: HeatState["level"];
  readonly speed?: number;
  readonly upstream?: number;
  /** Where the third unit comes from: a lane into the junction (`upstream` m short of it), or her lane `ahead` m before her. */
  readonly ahead?: number;
  readonly seed?: number;
}

export interface BlockScene extends ApproachScene {
  /** Her lane's route index. */
  readonly route: number;
  /** The blocks' flags. */
  readonly blocks: () => string[];
}

/** The lane into the first junction ahead of her that one comes in on: its route and the junction's node's arc length on it. */
const intoJunction = (route: number, s: number): { route: number; s: number } => {
  for (const j of junctionsAhead(route, s)) {
    const n = LANE_GRAPH.along(route).find((k) => LANE_GRAPH.node(k).s === j)!;
    const e = LANE_GRAPH.into(n).find((o) => LANE_GRAPH.node(o.to).route !== route);
    if (e) return LANE_GRAPH.node(e.to);
  }
  throw new Error(`no lane into a junction ahead of ${s} on ${TRAFFIC_ROUTES[route]!.id}`);
};

export const blockScene = (straight: Straight, { level = 3, speed = 13, upstream = 30, ahead, seed = 3 }: BlockSetup = {}): BlockScene => {
  const s = approachScene(straight, {
    level,
    speed,
    behind: 200,
    units: 3,
    seed,
  });
  const route = TRAFFIC_ROUTES.findIndex((r) => r.id === straight.route);
  const into = ahead === undefined ? intoJunction(route, straight.s) : { route, s: straight.s + ahead + upstream };
  const r2 = TRAFFIC_ROUTES[into.route]!;
  const u = s.units[2]!;
  const from = Math.max(0, into.s - upstream);
  const points = Array.from({ length: Math.ceil((into.s - from) / 5) + 1 }, (_, k) => lanePose(r2, Math.min(into.s, from + 5 * k), 0)).map(
    (q) => [q.x, q.z] as const,
  );
  u.path = lanePath(
    points,
    points.map(() => r2.speed),
  );
  u.along = 0;
  const body = s.body(u)!;
  const q = lanePose(r2, from, 0);
  const f = { x: Math.sin(q.yaw), z: Math.cos(q.yaw) };
  body.car.pos = { x: q.x, y: body.car.pos.y, z: q.z };
  body.car.q = fromYaw(q.yaw);
  body.car.vel = { x: f.x * r2.speed, y: 0, z: f.z * r2.speed };
  placeEntity(body, body.car);
  return {
    ...s,
    route,
    blocks: () => s.sim.domain.flags.filter((x) => x.startsWith(BLOCK_PREFIX)),
  };
};
