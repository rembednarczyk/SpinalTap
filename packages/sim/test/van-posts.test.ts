import { describe, expect, it } from "vitest";
import { TERRITORY_ACTORS, TERRITORY_GROUPS } from "../src";
import { SCHEDULES } from "../src/content/schedules";
import { GAME_ACTORS } from "../src/content/street-props";
import { DELIVERY_HOURS } from "../src/content/traffic-net";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { scheduledPose } from "../src/world/schedule";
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

/** Where the characters stand at some time of the deliveries, come to a stop of their day; one on its way walks out of a van's. */
const stops = Object.entries(SCHEDULES).flatMap(([key, def]) => {
  const at = new Map<string, At>();
  for (const plan of [def, ...(def.variants ?? []).map((v) => v.plan)])
    for (let m = DELIVERY_HOURS.from * 60; m < DELIVERY_HOURS.to * 60; m += 5) {
      const { arrived, position } = scheduledPose(plan, { seconds: m * 60 });
      if (arrived) at.set(`${position.x}, ${position.z}`, position);
    }
  return [...at.values()].map((p) => ({ key, at: p }));
});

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
