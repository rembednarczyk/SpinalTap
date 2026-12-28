import { useT } from "../i18n/use-t";
import { useSettingsIntents } from "../use-ui";
import { TrapWindow } from "./focus-trap";

/**
 * The game stopped for good (G-2180): no frame of it gets through, so it says so and offers to load the page anew.
 * Alone on the page, so nothing else hears its keys: the arrows, Tab and the pad stop at its button as on any screen.
 * No save is offered: the error may have left the game half way through a step.
 */
export const StoppedScreen = ({ error, version }: { error: string; version: string | undefined }) => {
  const intents = useSettingsIntents();
  const t = useT();
  return (
    <TrapWindow className="screen screen--stopped" role="alertdialog" aria-labelledby="stopped-title" aria-describedby="stopped-text" data-testid="stopped-screen">
      <h2 id="stopped-title" className="screen__heading">{t("crash.stopped")}</h2>
      <p id="stopped-text" className="screen__sub">{t("crash.stoppedText")}</p>
      <div className="menu">
        <button type="button" className="menu__item" onClick={() => intents.reload()}>
          {t("crash.reload")}
        </button>
      </div>
      <p className="screen__sub screen__error">{version ? `${error} · ${version}` : error}</p>
    </TrapWindow>
  );
};
