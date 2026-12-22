import type { MessageKey } from "../i18n/en";
import { useT } from "../i18n/use-t";
import type { LoadingStage } from "../store/ui-vm";
import { useSessionIntents, useUi } from "../use-ui";

const STAGE_KEY: Readonly<Record<LoadingStage, MessageKey>> = {
  tiles: "loading.stage.tiles",
  models: "loading.stage.models",
  cityKit: "loading.stage.cityKit",
  city: "loading.stage.city",
  shaders: "loading.stage.shaders",
};

/**
 * The start of a game (ADR-0057): a bar of what is prepared and the stage under way, the map's tiles round the start
 * first (ADR-0115 B3c6d3). Nothing to press: the game starts by itself once every stage is over. A start that failed has
 * a retry and the way back to the title, whatever stopped it (G-1988); tiles that did not load are named.
 */
export const LoadingScreen = () => {
  const { progress, stage, failed } = useUi((s) => s.loading);
  // Tiles of a map deployed anew will not come again: the notice to reload stands in for their names (B3c8d4).
  const updated = useUi((s) => s.mapUpdated);
  const intents = useSessionIntents();
  const t = useT();
  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return (
    <div className="screen screen--loading" data-testid="loading-screen">
      <h2 className="screen__heading">{t("loading.heading")}</h2>
      <div className="loading__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t("loading.heading")}>
        <div className="loading__fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="screen__sub loading__stage" data-testid="loading-stage">
        {stage ? t(STAGE_KEY[stage]) : " "}
      </p>
      {failed && !(updated && failed.length > 0) && (
        <div className="menu" data-testid="loading-failed">
          <p className="screen__sub">{failed.length > 0 ? t("loading.failed", { tiles: failed.join(", ") }) : t("loading.failedStart")}</p>
          <button type="button" className="menu__item" onClick={() => intents.retryLoading()}>
            {t("loading.retry")}
          </button>
          <button type="button" className="menu__item menu__item--ghost" onClick={() => intents.quitToTitle()}>
            {t("death.title")}
          </button>
        </div>
      )}
    </div>
  );
};
