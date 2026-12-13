import { beforeAll, describe, expect, it } from "vitest";
import { CORPSE_LOCAL, type Locale } from "@seki/core";
import { CARRY_HOLD_SECONDS, type Entity, SIM_HZ, clinicPoint, gangerEntity } from "@seki/sim";
import { patchUi } from "@seki/ui";
import { CITY_BUILD_MS, type Ui, buildCity, frame, setup, steps, teleport } from "./story-helpers";

/**
 * Every death leaves a corpse in a headless session (ADR-0119 E1, with E0's picture): no despawn
 * at the death, its transform told `dead`, the prompt to pick it up in her language; a corpse
 * cleared away by the limit of a fight (E2) is despawned.
 */

const CROUCH = frame({ crouch: true });
const speak = (ui: Ui, locale: Locale) => patchUi(ui, { settings: { ...ui.getState().settings, locale } });

beforeAll(buildCity, CITY_BUILD_MS);

/** A new game out on the deptak, nobody armed about, crouched. */
const street = () => {
  const { session, ui, render } = setup();
  session.newGame();
  steps(session, 2);
  for (const g of [...session.sim.world.with("ai")]) session.sim.world.remove(g);
  const at = clinicPoint(-4, 0, 4.4);
  teleport(session, at.x, at.z, 0, 0, at.y);
  steps(session, 30, CROUCH);
  return { session, ui, render };
};

/** A Tessen guard `dx` east and `dz` north of the player. */
const guardAt = (session: ReturnType<typeof street>["session"], id: number, dx: number, dz: number): Entity => {
  const p = session.sim.player()!;
  const at = { x: p.position.x + dx, y: p.position.y, z: p.position.z + dz };
  return session.sim.world.add(gangerEntity(id, { key: `corpse-${id}`, position: at, yaw: 0 }, null, 80, p.chunk ?? "", undefined, "tessen_guard"));
};

/** Shot dead by her (as her hit leaves it) and a step for the picture. */
const shoot = (session: ReturnType<typeof street>["session"], g: Entity): void => {
  g.lastHitBy = session.sim.player()!.id;
  g.lastHitCause = "shot";
  g.health = { current: 0, max: g.health!.max };
  steps(session, 1, CROUCH);
};

describe("a corpse in the session (ADR-0119 E1)", () => {
  it("shot dead, it stays in the picture told dead, and she is offered to search it (its loot is in the body, E3 part 2), in English and in Polish", () => {
    const { session, ui, render } = street();
    const guard = guardAt(session, 9000, 0, 1.2);
    steps(session, 1, CROUCH);
    shoot(session, guard);
    expect(render.despawns.filter(([id]) => id === guard.id)).toEqual([]);
    expect(render.transforms.get(guard.id)).toMatchObject({ dead: true, unconscious: true });
    steps(session, 1, CROUCH);
    expect(ui.getState()).toMatchObject({ prompt: "Search the body", promptLong: "Hold: pick up" });
    speak(ui, "pl");
    expect(ui.getState()).toMatchObject({ prompt: "Przeszukaj ciało", promptLong: "Przytrzymaj: podnieś" });
  });

  it("the key held 0.4 s on it picks it up with its loot in it, no loot panel (ADR-0119 E3, part 3)", () => {
    const { session, ui } = street();
    const guard = guardAt(session, 9050, 0, 1.2);
    steps(session, 1, CROUCH);
    shoot(session, guard);
    steps(session, 1, CROUCH);
    steps(session, 1, frame({ crouch: true, interact: true, interactHeld: true }));
    steps(session, Math.round(CARRY_HOLD_SECONDS * SIM_HZ), frame({ crouch: true, interactHeld: true }));
    expect(session.sim.session.carrying).toBe(guard.id);
    expect(ui.getState().loot).toBeNull();
    expect(session.sim.domain.loot.containers.find((c) => c.key === `loot:${guard.key}`)?.body).toBe(guard.key);
  });

  it("a hold cut short by the phone (or the character menu) does nothing: no loot panel over it, none after it", () => {
    const { session, ui } = street();
    const guard = guardAt(session, 9060, 0, 1.2);
    steps(session, 1, CROUCH);
    shoot(session, guard);
    steps(session, 1, CROUCH);
    const hold = Math.round(CARRY_HOLD_SECONDS * SIM_HZ);
    for (const [open, close] of [
      [() => session.intents.openPhone(), () => session.intents.closePhone()],
      [() => session.intents.openCharacterScreen("inventory"), () => session.intents.closeCharacterScreen()],
    ] as const) {
      steps(session, 1, frame({ crouch: true, interact: true, interactHeld: true }));
      steps(session, 5, frame({ crouch: true, interactHeld: true }));
      open();
      steps(session, hold, frame({ crouch: true, interactHeld: true }));
      expect(ui.getState().loot).toBeNull();
      close();
      steps(session, hold, CROUCH);
      expect(ui.getState().loot).toBeNull();
      expect(session.sim.session.carrying).toBeNull();
    }
    expect(ui.getState().prompt).toBe("Search the body");
  });

  it("cleared away by the limit of a fight behind her (ADR-0119 E2), the oldest corpse is despawned", () => {
    const { session, render } = street();
    const first = guardAt(session, 9100, 0, -1.2);
    steps(session, 1, CROUCH);
    shoot(session, first);
    for (let i = 1; i < CORPSE_LOCAL; i++) shoot(session, guardAt(session, 9100 + i, i - 6, -8));
    expect(render.despawns.filter(([id]) => id === first.id)).toEqual([]);
    shoot(session, guardAt(session, 9200, 6, -8));
    expect(render.despawns.filter(([id]) => id === first.id)).toEqual([[first.id, "removed"]]);
  });
});
