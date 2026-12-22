/** What the panels on screen keep shut, by the app's registry of panels (`panels.ts`). Written as one opens or closes, and by the HUD sync. */
export interface PanelsUiState {
  /** The player has no control: no touch pad on screen, no radio key. */
  readonly controlBlocked: boolean;
  /** The character menu does not open. */
  readonly menusBlocked: boolean;
  /** The phone does not open. */
  readonly phoneBlocked: boolean;
}

export const NO_PANELS: PanelsUiState = { controlBlocked: false, menusBlocked: false, phoneBlocked: false };
