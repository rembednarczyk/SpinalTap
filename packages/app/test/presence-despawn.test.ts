import { describe, expect, it } from "vitest";
import { KAGAMI_AMBUSH_FLAG, KAGAMI_JOB_FLAG } from "@seki/core";
import { KUROSAWA_SPOT } from "@seki/sim";
import { giveKaitoPistol, setup, shootDown, steps, teleport } from "./story-helpers";
import type { GameSession } from "../src/game-session";

/**
 * G-033: a character whose presence condition stops holding leaves the scene the way a chunk
 * unload does ("unloaded"), so the renderer does not play its death fall. A kill leaves its
 * body lying with its view (ADR-0119 E1; before it read as "removed"): no despawn at all.
 */

const idOf = (s: GameSession, key: string) => [...s.sim.world].find((e) => e.key === key)?.id;

const start = () => {
  const ctx = setup();
  ctx.session.newGame();
  giveKaitoPistol(ctx.session);
  steps(ctx.session, 1);
  return { ...ctx, despawns: ctx.render.despawns };
};

describe("G-033: leaving by the flags is not a death", () => {
  it("a conditional character that a flag sends away despawns as unloaded", () => {
    const { session, despawns } = start();
    session.sim.enqueue({ type: "set-flag", flag: KAGAMI_JOB_FLAG });
    // Kurosawa waits on the square behind Alchemia while the Kagami job is open (alchemia-market.ts).
    const deck = { ...KUROSAWA_SPOT, x: KUROSAWA_SPOT.x + 1.5 };
    teleport(session, deck.x, deck.z, Math.PI / 2, 0, deck.y);
    steps(session, 2);
    const kurosawa = idOf(session, "kurosawa");
    expect(kurosawa).toBeDefined();

    despawns.length = 0;
    session.sim.enqueue({ type: "set-flag", flag: KAGAMI_AMBUSH_FLAG });
    steps(session, 1);
    expect(idOf(session, "kurosawa")).toBeUndefined();
    expect(despawns).toContainEqual([kurosawa, "unloaded"]);
  });

  it("a ganger that is shot down lies on: no despawn, unloaded or removed (ADR-0119 E1)", () => {
    const { session, despawns } = start();
    const courier = idOf(session, "courier");
    expect(courier).toBeDefined();
    shootDown(session, "courier");
    steps(session, 1);
    expect(despawns.filter(([id]) => id === courier)).toEqual([]);
    expect(session.sim.world.with("downed").entities.find((e) => e.id === courier)?.downed.dead).toBe(true);
  });
});
