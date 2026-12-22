import { type NavEdge, type NavGraph, type NavNode, lazyNav, mergeNav } from "./builders";
import { METRO_ENTRANCES, type MetroEntranceDef, metroGround } from "./metro";
import { PAVILION, type PavilionSpot, STAIRS, spotFrame } from "./metro-pavilion";
import { FLIGHT } from "./metro-platform";

/**
 * The metro's entrances in the level graph (ADR-0021, G-368): the pavilion's stairs from the
 * street to the hall and, at an entrance A, the second flight from the landing behind the end
 * wall to the platform. On its own floor (the street, the hall, the platform) an NPC walks round
 * the obstacles itself; the graph only says which way down. The nodes stand on the axis of the
 * flights, a step outside the opening and `OFF_FLIGHT` off the ends of each flight. A node is
 * reached only in a straight line from where one stands, so the street round the pavilion has its
 * corners too: from beside it or behind it the door is behind its walls.
 */

/** A node this far past the end of a flight stands clear of its first and last step. */
const OFF_FLIGHT = 0.4;
/** The corners' nodes stand this far off the pavilion's walls. */
const OFF_WALL = 1;
/** The node in an end wall's own doorway: in the wall's thickness, this far in from the stairs' side. */
const END_DOOR_IN = 0.125;
const END_DOOR_SIDE = 0.7;

/** The corners round a pavilion on the street, on its sides off a wall of the map, each side's front then back (T-160). */
export const roundPoints = (spot: PavilionSpot): { readonly part: string; readonly x: number; readonly z: number }[] =>
  ([-1, 1] as const).flatMap((side) => {
    if (spot.wall?.side === side) return [];
    const w = side * (PAVILION.width / 2 + OFF_WALL);
    const { point } = spotFrame(spot);
    return [
      { part: `front${side}`, ...point(-OFF_WALL, w) },
      { part: `back${side}`, ...point(PAVILION.length + OFF_WALL, w) },
    ];
  });

const entranceNav = (e: MetroEntranceDef & { readonly station: string }): NavGraph => {
  const { point, rect } = spotFrame(e.spot);
  const id = (part: string) => `metro-${e.station}-${e.label}-${part}`;
  const foot = STAIRS.landing + STAIRS.run;
  const node = (part: string, u: number, y: number): NavNode => ({ id: id(part), at: { ...point(u, 0), y } });
  const nodes: NavNode[] = [{ id: id("door"), at: e.door }, node("head", STAIRS.landing / 2, e.street), node("foot", foot + OFF_FLIGHT, e.floor)];
  const edges: NavEdge[] = [
    { a: id("door"), b: id("head") },
    { a: id("head"), b: id("foot"), via: rect(0, foot, -STAIRS.width / 2, STAIRS.width / 2) },
  ];
  // Round the pavilion on the street, but not on the side of a wall of the map close beside it (T-160): the street under
  // the corners baked with the entrance's ground (ADR-0115 B3c6a).
  const street = metroGround(e).round;
  const corners = roundPoints(e.spot).map((c, k): NavNode => ({ id: id(c.part), at: { x: c.x, z: c.z, y: street[k]! } }));
  for (let k = 0; k < corners.length; k += 2) {
    const [front, back] = [corners[k]!, corners[k + 1]!];
    nodes.push(front, back);
    edges.push({ a: id("door"), b: front.id }, { a: front.id, b: back.id });
  }
  // A doorway in the end wall of its own (metro B by Alchemia, ADR-0074 stage 10): a node in it, on
  // the side clear of the ticket machine; the passage beyond belongs to what it leads to.
  if (e.endDoor && !e.platform) {
    nodes.push({ id: id("end"), at: { ...point(PAVILION.length - END_DOOR_IN, STAIRS.width / 2 - END_DOOR_SIDE), y: e.floor } });
    edges.push({ a: id("foot"), b: id("end") });
  }
  const p = e.platform;
  if (p) {
    nodes.push(node("landing", p.u.stepsTop - OFF_FLIGHT, p.hall), node("bottom", p.u.back + OFF_FLIGHT, p.floor));
    edges.push({ a: id("foot"), b: id("landing") }, { a: id("landing"), b: id("bottom"), via: rect(p.u.wallEnd, p.u.back, -FLIGHT.width / 2, FLIGHT.width / 2) });
  }
  return { nodes, edges };
};

/** Made on its first read (ADR-0115 B3b3b2c): the pavilions and their nodes on the street stand on the terrain. */
export const METRO_NAV: NavGraph = lazyNav(() => mergeNav(...METRO_ENTRANCES.map(entranceNav)));
