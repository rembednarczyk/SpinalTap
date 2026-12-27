import type { PanelsUiState } from "@seki/ui";

/**
 * What a panel does to the running game (H10). Every question is answered for every panel, here and
 * nowhere else: a new panel without an answer does not compile.
 */
export interface PanelTraits {
  /** The player has no control while it is up: no input reaches the simulation, no pause. */
  readonly blocksControl: boolean;
  /** The clock stands while it is up; the others freeze the player but not the world. */
  readonly stopsTime: boolean;
  /** The character menu does not open over it, by a key or by a click (G-1983). */
  readonly blocksMenus: boolean;
  /**
   * Neither the metro's kiosk nor a street encounter opens over it. The world starts those and the simulation waits
   * for them to end, so a panel that lets the world go on without holding a talk (the phone, a breach) lets them in;
   * in play the simulation starts no encounter with any panel up (`SessionState.panelUp`, G-2018).
   */
  readonly blocksScenes: boolean;
  /** The phone does not open over it. */
  readonly blocksPhone: boolean;
  /** The wait window does not open over it. */
  readonly blocksWait: boolean;
  /** The HUD's banners and calls wait till it is gone. */
  readonly holdsBanners: boolean;
  /** No save, the autosave neither, also when paused with it up. In play the autosave wants control as well. */
  readonly blocksSave: boolean;
  /** Another game (a new one, a load) and the way to the title close it: it ends with its game (`Panels.leave`). */
  readonly closesOnLoad: boolean;
  /** Any screen but the game closes it (the pause, death, the loading). */
  readonly closesOnScreenChange: boolean;
  /** Fire cuts it short (ADR-0016): with it up, everything `closesOnLoad` names closes. */
  readonly closesUnderFire: boolean;
}

/** The panels in the order they close. */
export const PANEL_TRAITS = {
  metro: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: true, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: true },
  // The ride ends at its stop, or with its game (`MetroController.reset`); its screen carries no panel to close.
  ride: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: false, blocksSave: true, closesOnLoad: false, closesOnScreenChange: false, closesUnderFire: false },
  wait: { blocksControl: true, stopsTime: true, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: false, holdsBanners: true, blocksSave: false, closesOnLoad: true, closesOnScreenChange: true, closesUnderFire: false },
  dialogue: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: true, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: true },
  // `holdsBanners`: the HUD asks about the character menu by itself (`HudPanels.characterOpen`).
  character: { blocksControl: true, stopsTime: true, blocksMenus: false, blocksScenes: false, blocksPhone: true, blocksWait: true, holdsBanners: false, blocksSave: false, closesOnLoad: true, closesOnScreenChange: true, closesUnderFire: false },
  shop: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: true, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: true },
  loot: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: true, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: true },
  phone: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: false, blocksPhone: false, blocksWait: true, holdsBanners: true, blocksSave: false, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: false },
  breach: { blocksControl: true, stopsTime: false, blocksMenus: true, blocksScenes: false, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: false, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: false },
  endScreen: { blocksControl: true, stopsTime: true, blocksMenus: true, blocksScenes: true, blocksPhone: true, blocksWait: true, holdsBanners: true, blocksSave: false, closesOnLoad: true, closesOnScreenChange: false, closesUnderFire: false },
} as const satisfies Record<string, PanelTraits>;

export type PanelId = keyof typeof PANEL_TRAITS;
type ClosingTrait = "closesOnLoad" | "closesOnScreenChange";

/** How the registry sees one panel. */
interface PanelHandle {
  readonly isOpen: () => boolean;
  /** Takes it off the screen without telling the simulation or moving the pointer. */
  readonly close?: () => void;
}

/** Every panel's handle; one that a load or a screen change closes must say how. */
export type PanelHandles = {
  readonly [K in PanelId]: true extends (typeof PANEL_TRAITS)[K][ClosingTrait] ? Required<PanelHandle> : PanelHandle;
};

const PANEL_IDS = Object.keys(PANEL_TRAITS) as PanelId[];

/** The session's panels asked by what they do, not by name. */
export class Panels {
  constructor(private readonly handles: PanelHandles) {}

  /** A panel with this trait is up. */
  anyOpen(trait: keyof PanelTraits): boolean {
    return PANEL_IDS.some((id) => PANEL_TRAITS[id][trait] && this.handles[id].isOpen());
  }

  /** What the UI asks of the panels on screen before a key opens something; it keeps no list of its own (G-1977). */
  get blocks(): PanelsUiState {
    return { controlBlocked: this.anyOpen("blocksControl"), menusBlocked: this.anyOpen("blocksMenus"), phoneBlocked: this.anyOpen("blocksPhone") };
  }

  /** Every panel with this trait closes, without telling the simulation. */
  close(trait: ClosingTrait): void {
    for (const id of PANEL_IDS) {
      const { close }: PanelHandle = this.handles[id];
      if (PANEL_TRAITS[id][trait]) close?.();
    }
  }

  /** The running game is being left (`SESSION_PARTS`): every panel that ends with it closes. */
  leave(): void {
    this.close("closesOnLoad");
  }
}

/** A controller with one panel. */
interface PanelController {
  readonly isOpen: boolean;
  closeSilently(): void;
}

/** The controllers behind the panels. */
export interface PanelControllers extends Readonly<Record<Exclude<PanelId, "metro" | "ride" | "breach">, PanelController>> {
  readonly metro: PanelController & { readonly riding: boolean };
  readonly hack: { readonly breachOpen: boolean; closeSilently(): void };
}

/** The panels of the session's controllers, read when asked: the controllers are created after. */
export const createPanels = (controllers: () => PanelControllers): Panels => {
  const panel = (id: Exclude<PanelId, "ride" | "breach">) => ({ isOpen: () => controllers()[id].isOpen, close: () => controllers()[id].closeSilently() });
  return new Panels({
    metro: panel("metro"),
    ride: { isOpen: () => controllers().metro.riding },
    wait: panel("wait"),
    dialogue: panel("dialogue"),
    character: panel("character"),
    shop: panel("shop"),
    loot: panel("loot"),
    phone: panel("phone"),
    breach: { isOpen: () => controllers().hack.breachOpen, close: () => controllers().hack.closeSilently() },
    endScreen: panel("endScreen"),
  });
};
