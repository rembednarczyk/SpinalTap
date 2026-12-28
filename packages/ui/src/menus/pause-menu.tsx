import { useState } from "react";
import { CreditsScreen } from "../credits/credits-screen";
import { PauseDifficulty } from "../difficulty/difficulty-screens";
import { useT } from "../i18n/use-t";
import { useSessionIntents, useUi, useWaitIntents } from "../use-ui";
import { ControlsHelp } from "./controls-help";
import { TrapWindow } from "./focus-trap";
import { SaveSlots } from "./save-slots";
import { SettingsPanel } from "./settings-panel";

export const PauseMenu = () => {
  const intents = useSessionIntents();
  const wait = useWaitIntents();
  const blocked = useUi((s) => s.waitBlocked);
  const t = useT();
  const [tab, setTab] = useState<"main" | "save" | "load" | "settings" | "difficulty" | "credits">("main");
  return (
    <TrapWindow className="screen screen--pause" data-testid="pause-menu">
      <h2 className="screen__heading">{t("pause.heading")}</h2>
      {tab === "main" && (
        <div className="menu">
          <button type="button" className="menu__item" onClick={() => intents.resume()}>
            {t("pause.resume")}
          </button>
          <button type="button" className="menu__item" disabled={blocked !== null} aria-describedby={blocked ? "pause-wait-reason" : undefined} onClick={() => wait.openWait()}>
            {t("pause.wait")}
          </button>
          {blocked && (
            <p id="pause-wait-reason" className="menu__reason" data-testid="wait-reason">
              {t(`wait.blocked.${blocked}`)}
            </p>
          )}
          <button type="button" className="menu__item" onClick={() => setTab("save")}>
            {t("pause.save")}
          </button>
          <button type="button" className="menu__item" onClick={() => setTab("load")}>
            {t("pause.load")}
          </button>
          <button type="button" className="menu__item" onClick={() => setTab("settings")}>
            {t("pause.settings")}
          </button>
          <button type="button" className="menu__item" onClick={() => setTab("difficulty")}>
            {t("pause.difficulty")}
          </button>
          <button type="button" className="menu__item menu__item--ghost" onClick={() => intents.quitToTitle()}>
            {t("pause.mainMenu")}
          </button>
          <button type="button" className="menu__item menu__item--ghost" onClick={() => setTab("credits")}>
            {t("pause.credits")}
          </button>
          <ControlsHelp />
        </div>
      )}
      {tab === "credits" && <CreditsScreen intents={{ closeCredits: () => setTab("main") }} />}
      {tab !== "main" && tab !== "credits" && (
        <div className="menu">
          {tab === "settings" ? <SettingsPanel /> : tab === "difficulty" ? <PauseDifficulty /> : <SaveSlots mode={tab} />}
          <button type="button" className="menu__item menu__item--ghost" onClick={() => setTab("main")}>
            {t("menu.back")}
          </button>
        </div>
      )}
    </TrapWindow>
  );
};
