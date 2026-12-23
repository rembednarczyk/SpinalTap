import type { AudioPort, EntityId, RenderPort } from "@seki/core";
import { RenderSync, SIM_DT } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import type { CameraRig } from "../../engine/src/camera/camera-rig";
import type { ViewSwing } from "../../engine/src/camera/view-kick";
import type { BabylonRenderer } from "../../engine/src/renderer/babylon-renderer";
import type { CharacterRig } from "../../engine/src/renderer/character-rig";
import { nullRenderer } from "../../engine/test/fixtures/null-renderer";
import { input, streetSim, teleportPlayer } from "../../sim/test/helpers";
import { presentCombat } from "../src/presenters/combat";
import { presenterContext } from "../src/presenters/context";

/*
 * Her fight as the game shows it (ADR-0125 4b2a): the simulation, its events over the bus, the game's presenter and the
 * renderer's figures and first person view, stepped together. For the tests of the moves' picture.
 */

interface Parts {
  readonly characters: { rigOf(id: EntityId): CharacterRig | null };
  readonly rig: CameraRig;
}
let renderer: BabylonRenderer;
const parts = (): Parts => renderer as unknown as Parts;
/** For `beforeAll` and `afterAll`: one renderer for the file. */
export const openRenderer = (): void => {
  renderer = nullRenderer();
};
export const closeRenderer = (): void => (renderer as unknown as { stage: { dispose(): void } }).stage.dispose();
/** The renderer's effect as the presenters send it, on its own. */
export const playEffect: RenderPort["playEffect"] = (effect) => renderer.playEffect(effect);
/** The swing under way in her view in first person; null when none is. */
export const viewSwing = (): ViewSwing | null => (parts().rig.meleeView as unknown as { swing: ViewSwing | null }).swing;

export type Held = Parameters<typeof input>[0];
export const ticks = (seconds: number) => Math.round(seconds / SIM_DT);

/** Her on the street with bare fists, nobody armed about, played through the presenter into the renderer. */
export const game = () => {
  const sim = streetSim({ seed: 5 });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const sync = new RenderSync(renderer as unknown as RenderPort);
  const hooks = { playerId: () => sim.player()?.id ?? null } as unknown as Parameters<typeof presenterContext>[4];
  const offs = presentCombat(presenterContext(sim.bus, renderer, { play: () => {} } as unknown as AudioPort, createUiStore(), hooks));
  const step = (n: number, held: Held = {}): void => {
    for (let i = 0; i < n; i++) {
      sim.step(input(held));
      sync.sync(sim.world, 1, undefined, sim.domain);
      renderer.frame(SIM_DT);
    }
  };
  step(1, { weaponSlot: 3 });
  step(50);
  const p = sim.player()!;
  teleportPlayer(sim, p.position, 0);
  p.health = { current: 10_000, max: 10_000 };
  step(1);
  const end = (): void => {
    for (const off of offs) off();
    for (const e of [...sim.world.with("view")]) renderer.despawn(e.id, "unloaded");
  };
  return { sim, p, step, end, rig: (id = p.id) => parts().characters.rigOf(id)! };
};
export type MeleeGame = ReturnType<typeof game>;
