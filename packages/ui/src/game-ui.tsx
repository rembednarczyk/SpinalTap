import { useEffect, useMemo } from "react";
import { DialoguePanel } from "./dialogue/dialogue-panel";
import { Hud } from "./hud/hud";
import { useT } from "./i18n/use-t";
import { CharacterScreen } from "./menus/character-screen";
import { ShopPanel } from "./shop/shop-panel";
import { LootPanel } from "./loot/loot-panel";
import { TouchControls } from "./touch/touch-controls";
import type { TouchPadSink } from "./touch/touch-pad-sink";
import type { UiIntents } from "./intents";
import { DeathScreen } from "./menus/death-screen";
import { LoadingScreen } from "./menus/loading-screen";
import { MapUpdatedNotice } from "./menus/map-updated";
import { StoppedScreen } from "./menus/stopped-screen";
import { PauseMenu } from "./menus/pause-menu";
import { TitleScreen } from "./menus/title-screen";
import type { UiStore } from "./store/ui-store";
import { UiContext, useUi } from "./use-ui";
import { BreachPanel } from "./breach/breach-panel";
import { DebriefCard, DebriefTimer } from "./hud/contract-card";
import { Toasts } from "./hud/toasts";
import { PhonePanel } from "./phone/phone";
import { MetroMap, MetroRide } from "./metro/metro-panel";
import { RadioKey } from "./radio/radio";
import { WaitPanel } from "./wait/wait-panel";
import { EndScreen } from "./ending/end-screen";
import { UiScaleRoot } from "./scale/use-ui-scale";
import { useScreenNav } from "./menus/use-screen-nav";
import { UiGlitch } from "./glitch/ui-glitch";

/**
 * Accessibility settings on the document root (ADR-0028): subtitle size as `--subs-scale` and an
 * opaque subtitle box as `subs-solid`, the
 * legible font, reduced flashes and the colour-blind palette as attributes the styles read.
 */
const Accessibility = () => {
  const legible = useUi((s) => s.settings.legibleFont);
  const reduce = useUi((s) => s.settings.reduceFlashes);
  const palette = useUi((s) => s.settings.colorblind);
  const subs = useUi((s) => s.settings.subtitleScale);
  const subsBox = useUi((s) => s.settings.subtitleBackground);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--subs-scale", String(subs));
    root.classList.toggle("subs-solid", subsBox);
    root.classList.toggle("legible-font", legible);
    root.classList.toggle("reduce-flashes", reduce);
    if (palette === "off") delete root.dataset.palette;
    else root.dataset.palette = palette;
  }, [legible, reduce, palette, subs, subsBox]);
  return null;
};

const Screens = ({ touch, version }: { touch: TouchPadSink | undefined; version: string | undefined }) => {
  const screen = useUi((s) => s.screen);
  const blocked = useUi((s) => s.controlBlocked);
  // The character screen covers the whole game; the HUD under it would only show through.
  const menu = useUi((s) => s.characterTab !== null) && screen === "playing";
  const t = useT();
  return (
    <>
      {touch && screen === "playing" && !blocked && !menu && <TouchControls pad={touch} />}
      {touch && <div className="rotate-hint">{t("touch.rotate")}</div>}
      {screen !== "title" && screen !== "loading" && !menu && <Hud touch={touch} />}
      {!menu && <Toasts />}
      {screen === "playing" && <DialoguePanel />}
      {screen === "playing" && <ShopPanel />}
      {screen === "playing" && <LootPanel />}
      {screen === "playing" && <CharacterScreen />}
      {screen === "playing" && !menu && (
        <div className="ui-layer">
          <DebriefCard />
        </div>
      )}
      {screen === "playing" && <PhonePanel touch={touch !== undefined} />}
      {screen === "playing" && <BreachPanel />}
      {screen === "playing" && <MetroMap />}
      {screen === "playing" && <MetroRide />}
      {screen === "playing" && <RadioKey />}
      {screen === "playing" && <WaitPanel />}
      {screen === "playing" && <EndScreen />}
      {screen === "title" && <TitleScreen version={version} />}
      {screen === "loading" && <LoadingScreen />}
      {screen === "paused" && <PauseMenu />}
      {screen === "dead" && <DeathScreen />}
      <MapUpdatedNotice />
    </>
  );
};

/** The game's screens, or the stopped game's window alone: with them gone nothing else takes its keys (G-2180). */
const Page = (props: { touch: TouchPadSink | undefined; version: string | undefined }) => {
  const stopped = useUi((s) => s.stopped);
  return stopped === null ? <Screens {...props} /> : <StoppedScreen error={stopped} version={props.version} />;
};

/**
 * Root of the React overlay. Reads only the store; acts only through intents. `version` is the build
 * shown on the title screen, so a bug report can name it.
 */
/** Arrows and the pad move the focus over the menu screens (ADR-0107). */
const ScreenNav = () => {
  useScreenNav();
  return null;
};

export const GameUi = ({ store, intents, touch, version }: { store: UiStore; intents: UiIntents; touch?: TouchPadSink; version?: string }) => {
  const value = useMemo(() => ({ store, intents }), [store, intents]);
  useEffect(() => {
    document.documentElement.classList.toggle("touch-mode", !!touch);
  }, [touch]);
  return (
    <UiContext.Provider value={value}>
      <Accessibility />
      <UiGlitch />
      <UiScaleRoot touch={!!touch} />
      <Page touch={touch} version={version} />
      <DebriefTimer />
      <ScreenNav />
    </UiContext.Provider>
  );
};
