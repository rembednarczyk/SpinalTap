import type { BabylonRenderer } from "@seki/engine";
import { ground, koiPoint } from "@seki/sim";
import type { UiStore } from "@seki/ui";
import type { DebugApi } from "./debug-api";
import type { GameSession } from "./game-session";

// Title screen backdrop: from the corner of Plac Litewski by the wreck, down the deptak.
const TITLE_VIEW = { position: ground(146, -49, 2.2), target: ground(232, -64, 3.5) };
// Reference frame for NPR snapshots: Seki on the deptak in front of Neon Koi, under its sign.
const REFERENCE_VIEW = { position: koiPoint(2.83, 1.66, 5.59), target: koiPoint(5.5, 1.15, 0.9) };
const REFERENCE_SPOT = koiPoint(4.6, 0, 0.6);

/** Fixed camera on the title screen and in reference mode; reacts to screen changes only. */
export const bindBackdrop = (ui: UiStore, rig: Pick<BabylonRenderer["rig"], "setReferenceView">, reference: boolean): void => {
  let lastScreen: string | null = null;
  const apply = () => {
    const screen = ui.getState().screen;
    if (screen === lastScreen) return;
    lastScreen = screen;
    if (screen === "title" || reference) {
      const view = reference ? REFERENCE_VIEW : TITLE_VIEW;
      rig.setReferenceView(view.position, view.target);
    } else {
      rig.setReferenceView(null);
    }
  };
  ui.subscribe(apply);
  apply();
};

export interface ReferenceParts {
  readonly session: Pick<GameSession, "newGame" | "render">;
  readonly ui: UiStore;
  readonly uiRoot: { readonly style: { display: string } };
  readonly input: { enabled: boolean };
  readonly loop: { paused: boolean };
  readonly debug: Pick<DebugApi, "teleport">;
}

/** Starts the still of the NPR snapshot: a new game, frozen, Seki in front of Neon Koi. */
export const startReference = ({ session, ui, uiRoot, input, loop, debug }: ReferenceParts): void => {
  // The snapshot guards the 3D look only; the HUD has its own component tests.
  uiRoot.style.display = "none";
  session.newGame();
  input.enabled = false;
  loop.paused = true;
  debug.teleport(REFERENCE_SPOT.x, REFERENCE_SPOT.z, Math.PI - 0.3);
  session.render(0);
  ui.setState({ toasts: [] });
};
