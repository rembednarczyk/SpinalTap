import { useT } from "../i18n/use-t";
import { useSettingsIntents, useUi } from "../use-ui";

/**
 * The city's map deployed anew in the session (ADR-0115 B3c8d4): the tiles of the old one will not come, so a notice
 * over every screen asks the player to save and reload the page. It leaves the game under it to play and the pause
 * menu to save; the reload is the app's (the `reload` intent, as a graphics quality that needs one).
 */
export const MapUpdatedNotice = () => {
  const updated = useUi((s) => s.mapUpdated);
  const intents = useSettingsIntents();
  const t = useT();
  if (!updated) return null;
  return (
    <div className="map-updated" role="alert" data-testid="map-updated" data-over-windows>
      <p>{t("mapUpdated.note")}</p>
      <button type="button" className="menu__item" onClick={() => intents.reload()}>
        {t("mapUpdated.reload")}
      </button>
    </div>
  );
};
