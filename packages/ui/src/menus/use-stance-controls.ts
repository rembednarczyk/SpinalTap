import type { AimMode } from "../store/ui-store";
import { useSettingsIntents, useUi } from "../use-ui";

/** The crouch and sprint settings (29.11) as the controls section needs them. */
export interface StanceControls {
  readonly crouchMode: AimMode;
  readonly sprintMode: AimMode;
  /** "Sprint stands up from crouch": off by default, a crouch then wins over the sprint button. */
  readonly sprintLiftsCrouch: boolean;
  setCrouchMode(mode: AimMode): void;
  setSprintMode(mode: AimMode): void;
  setSprintLiftsCrouch(on: boolean): void;
}

/** The stance settings from the store; changes go through the settings intent and on to the input adapter. */
export const useStanceControls = (): StanceControls => {
  const crouchMode = useUi((s) => s.settings.crouchMode);
  const sprintMode = useUi((s) => s.settings.sprintMode);
  const sprintLiftsCrouch = useUi((s) => s.settings.sprintLiftsCrouch);
  const intents = useSettingsIntents();
  return {
    crouchMode,
    sprintMode,
    sprintLiftsCrouch,
    setCrouchMode: (m) => intents.changeSettings({ crouchMode: m }),
    setSprintMode: (m) => intents.changeSettings({ sprintMode: m }),
    setSprintLiftsCrouch: (on) => intents.changeSettings({ sprintLiftsCrouch: on }),
  };
};
