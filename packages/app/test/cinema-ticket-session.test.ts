import { describe, expect, it } from "vitest";
import { type ActivityId, type EntityId, hm } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { CINEMA_SEAT, SIM_HZ, STAGE_CHUNK, cinemaShowKey } from "@seki/sim";
import { GameSession } from "../src/game-session";
import { FakeRender, frame, steps, teleport } from "./story-helpers";

/*
 * The outdoor cinema before Centrum Kultury in the session (ADR-0111 stage 2b2), headless: in the
 * evening of a film the HUD offers a ticket at the projector, the key pays for it and sits Seki in
 * her lounger (the renderer is told she sits), the HUD offers to stand up, and a step stands her up.
 */

/** The fake port with the activities it was told. */
class ActivityRender extends FakeRender {
  readonly activities = new Map<EntityId, ActivityId | null>();
  setActivity(id: EntityId, activity: ActivityId | null) {
    this.activities.set(id, activity);
  }
}

const DAY = 86400;

const setup = () => {
  const render = new ActivityRender();
  const ui = createUiStore();
  const session = new GameSession({ render, audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 5, now: () => new Date(2026, 11, 3) });
  return { session, ui, render };
};

const skipTo = (session: GameSession, minute: number) => {
  const now = Math.floor((session.sim.domain.clock.seconds % DAY) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) session.sim.enqueue({ type: "wait", minutes });
  steps(session, 1);
};

/** An evening of a film, Seki at the projectionist. */
const atTheProjector = (session: GameSession) => {
  session.newGame();
  for (let i = 0; i < 10 && !cinemaShowKey(session.sim.seed, session.sim.domain.clock); i++) {
    skipTo(session, hm(9));
    skipTo(session, hm(21));
  }
  expect(cinemaShowKey(session.sim.seed, session.sim.domain.clock)).not.toBeNull();
  teleport(session, -120, -165, Math.PI);
  steps(session, 40 * SIM_HZ);
  const projectionist = [...session.sim.world].find((e) => e.passerby && e.chunk === STAGE_CHUNK && e.passerby.index === 0)!;
  const at = projectionist.position;
  teleport(session, at.x, at.z + 1.2, Math.PI);
  steps(session, 2);
};

describe("the outdoor cinema's ticket in the session (ADR-0111 stage 2b2)", () => {
  it("sells a ticket at the projector, sits her in her lounger for the renderer, and stands her up with a step", () => {
    const { session, ui, render } = setup();
    atTheProjector(session);
    expect(ui.getState().prompt).toBe("Buy a ticket");
    const eddies = session.sim.domain.wallet.eddies;
    steps(session, 1, frame({ interact: true }));
    steps(session, 2);
    const me = session.sim.player()!;
    expect(session.sim.domain.wallet.eddies).toBeLessThan(eddies);
    expect(Math.hypot(me.position.x - CINEMA_SEAT.at.x, me.position.z - CINEMA_SEAT.at.z)).toBeLessThan(0.01);
    expect(render.activities.get(me.id)).toBe("sit");
    expect(ui.getState().prompt).toBe("Stand up");
    steps(session, 1, frame({ moveZ: 1 }));
    expect(render.activities.get(me.id)).toBeNull();
    expect(ui.getState().prompt).not.toBe("Stand up");
  });

  it("gives 'Stand up' back after a panel opened and closed in the lounger (G-1083)", () => {
    const { session, ui } = setup();
    atTheProjector(session);
    steps(session, 1, frame({ interact: true }));
    steps(session, 2);
    expect(ui.getState().prompt).toBe("Stand up");
    session.intents.openWait();
    expect(ui.getState().wait).not.toBeNull();
    expect(ui.getState().prompt).toBeNull();
    session.intents.closeWait();
    expect(ui.getState().prompt).toBe("Stand up");
    session.intents.openCharacterScreen("inventory");
    expect(ui.getState().prompt).toBeNull();
    session.intents.closeCharacterScreen();
    expect(ui.getState().prompt).toBe("Stand up");
    // Still in the lounger, and the prompt holds while she sits.
    steps(session, 30);
    const me = session.sim.player()!;
    expect(Math.hypot(me.position.x - CINEMA_SEAT.at.x, me.position.z - CINEMA_SEAT.at.z)).toBeLessThan(0.01);
    expect(ui.getState().prompt).toBe("Stand up");
  });
});
