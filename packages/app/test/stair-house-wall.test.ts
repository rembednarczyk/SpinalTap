import { describe, expect, it } from "vitest";
import { P1_STAIR } from "@seki/sim";
import { frame, setup, steps, teleport } from "./story-helpers";

/**
 * G-1076: north of P-1's stair house by Alchemia the house's east wall (0.2 m) and the rounded
 * corner of metro B's pavilion close to a wedge. Walking or stepping aside along the wall and
 * jumping, the hands caught the pavilion's plinth and the pull-up ended in the wedge, or in the
 * pavilion's body on it; the push-out squeezed her through the house's wall into its shaft, onto
 * the stairs. Starts and inputs found by a sweep of the corner (one session, as a player's).
 */

const CASES = [
  { label: "walking south along the wall, jumping", x: 427.8, z: 24, yaw: Math.PI, side: 0, sprint: false, jumpEvery: 45 },
  { label: "a sprint stepping aside and hopping", x: 429, z: 24, yaw: 2.36, side: 1, sprint: true, jumpEvery: 30 },
  { label: "a sprint stepping aside, hopping less often", x: 427.8, z: 24, yaw: 4.32, side: -1, sprint: true, jumpEvery: 45 },
] as const;

/** Over the stair house's floor plan within its walls: in its shaft. */
const inShaft = (p: { x: number; z: number }): boolean =>
  p.x > P1_STAIR.minX + P1_STAIR.wall && p.x < P1_STAIR.maxX - P1_STAIR.wall && p.z > P1_STAIR.minZ + P1_STAIR.wall && p.z < P1_STAIR.maxZ - P1_STAIR.wall;

describe("the wall of P-1's stair house by metro B's pavilion (G-1076)", () => {
  it("keeps her out of the shaft whatever she does in the corner", () => {
    const { session } = setup();
    session.newGame();
    steps(session, 2);
    for (const g of [...session.sim.world.with("ai")]) session.sim.world.remove(g);
    const p = session.sim.player()!;
    const inside: string[] = [];
    for (const c of CASES) {
      teleport(session, c.x, c.z, c.yaw);
      p.velocity = { x: 0, y: 0, z: 0 };
      steps(session, 2);
      expect(inShaft(p.position)).toBe(false);
      for (let i = 0; i < 180; i++) {
        session.step(frame({ moveX: c.side * (i < 90 ? 1 : -1), moveZ: c.side === 0 ? 1 : 0.5, sprint: c.sprint, jump: i % c.jumpEvery === 0 }));
        if (inShaft(p.position)) {
          inside.push(`${c.label}: step ${i} at (${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})`);
          break;
        }
      }
    }
    expect(inside).toEqual([]);
  });
});
