import { useT } from "../i18n/use-t";
import { BUTTON_MODES, Choice, Toggle } from "./settings-choice";
import { useStanceControls } from "./use-stance-controls";

/**
 * Crouch and sprint in the control settings (29.11): hold or toggle for each, and whether a
 * sprint press stands her up from a crouch (as in action games) or a crouch wins over it (as in
 * stealth games, the default), with a line on what the switch does.
 */
export const StanceControls = () => {
  const c = useStanceControls();
  const t = useT();
  return (
    <>
      <Choice label="settings.crouchMode" value={c.crouchMode} options={BUTTON_MODES} onChange={c.setCrouchMode} />
      <Choice label="settings.sprintMode" value={c.sprintMode} options={BUTTON_MODES} onChange={c.setSprintMode} />
      <Toggle label="settings.sprintLiftsCrouch" on={c.sprintLiftsCrouch} onChange={c.setSprintLiftsCrouch} />
      <p className="settings__hint" data-testid="sprint-lifts-crouch-note">
        {t("settings.sprintLiftsCrouch.hint")}
      </p>
    </>
  );
};
