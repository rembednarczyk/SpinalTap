import { describe, expect, it } from "vitest";
import { TERRITORY_ACTORS, TERRITORY_GROUPS } from "../src";
import { SCHEDULES } from "../src/content/schedules";
import { GAME_ACTORS } from "../src/content/street-props";
import { DELIVERY_HOURS } from "../src/content/traffic-net";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { halfSize, lanePose } from "../src/world/traffic";

/*
 * Nobody of the game's own people stands in a delivery van's way (G-2305): an enemy at a post, a named character at a stop
 * of the day. A post makes no way for a van as a walker does, so on Grodzka the van stood before the Hebi's for good.
 */

const VAN = halfSize("delivery");
/** What the van reads (`traffic-yield.ts`): a body, the room beside it, and the gap it stands before one (m). */
const [BODY, SIDE, STOP_GAP] = [0.38, 0.35, 1.2];
const LANES = TRAFFIC_ROUTES.filter((r) => r.use === "deliveries");
type At = { readonly x: number; readonly z: number };

/** The lanes a van would stand on before a body at `p`, each with the first metre it does. */
const heldOn = (p: At): string[] =>
  LANES.flatMap((r) => {
    for (let s = 0; s <= r.length; s += 0.25) {
      const v = lanePose(r, s);
      const [dx, dz] = [p.x - v.x, p.z - v.z];
      const [fwd, lat] = [dx * v.tx + dz * v.tz, Math.abs(dx * v.tz - dz * v.tx)];
      if (fwd >= -VAN.l - BODY && fwd <= VAN.l + BODY + STOP_GAP && lat <= VAN.w + BODY + SIDE) return [`${r.id} s ${s}`];
    }
    return [];
  });

const minutesOf = (hour: number): number => hour * 60;
/** Where the characters stand at some time of the deliveries: the ends of their day's stops; a patrol's loop is walked, not stood at. */
const stops = Object.entries(SCHEDULES).flatMap(([key, def]) =>
  [def, ...(def.variants ?? []).map((v) => v.plan)].flatMap((plan) =>
    plan.stops.flatMap((s, i) => {
      const next = plan.stops[(i + 1) % plan.stops.length]!.at;
      const [from, to] = [minutesOf(DELIVERY_HOURS.from), minutesOf(DELIVERY_HOURS.to)];
      const on = next > s.at ? s.at < to && next > from : s.at < to || next > from;
      return on && !s.loop ? [{ key: `${key}: ${s.label}`, at: s.path.at(-1)! as At }] : [];
    }),
  ),
);

describe("the posts beside the delivery vans' lines (G-2305)", () => {
  it("none of the game's people stands where a van would wait for them", () => {
    const posts = GAME_ACTORS.map((a) => ({ key: a.spawn.key ?? "", at: a.spawn.position as At }));
    expect(LANES).toHaveLength(20);
    expect(posts.length).toBeGreaterThan(80);
    expect(stops.length).toBeGreaterThan(20);
    const held = [...posts, ...stops].flatMap(({ key, at }) => heldOn(at).map((on) => `${key} (${at.x.toFixed(2)}, ${at.z.toFixed(2)}) ${on}`));
    expect(held).toEqual([]);
  });

  it("the Hebi of Grodzka's bridge stand round their core as before, one a step nearer it", () => {
    const { core } = TERRITORY_GROUPS.find((g) => g.territory === "grodzka-bridge")!;
    const group = TERRITORY_ACTORS.filter((a) => a.kind === "ganger" && a.territory === "grodzka-bridge");
    expect(group.map((a) => Number(Math.hypot(a.spawn.position.x - core.x, a.spawn.position.z - core.z).toFixed(2)))).toEqual([1.4, 1.2, 1.4]);
    // Still facing the core, the third of a ring apart.
    for (const [i, a] of group.entries()) {
      const { x, z } = a.spawn.position;
      expect(Math.atan2(core.x - x, core.z - z)).toBeCloseTo(a.spawn.yaw, 6);
      expect(Math.sin(Math.atan2(x - core.x, z - core.z) - (i / 3) * 2 * Math.PI)).toBeCloseTo(0, 2);
    }
  });
});
