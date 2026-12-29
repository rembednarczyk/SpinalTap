import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type {
  CameraIntents,
  CharacterIntents,
  ContractIntents,
  DifficultyIntents,
  GraphicsIntents,
  JournalIntents,
  DialogueIntents,
  EndScreenIntents,
  HackIntents,
  LootIntents,
  MapIntents,
  MetroIntents,
  PartIntents,
  PhoneIntents,
  ProgressionIntents,
  RadioIntents,
  SessionIntents,
  SettingsIntents,
  ShopIntents,
  StartSaveIntents,
  UiIntents,
  WaitIntents,
} from "./intents";
import type { UiState, UiStore } from "./store/ui-store";

export const UiContext = createContext<{ store: UiStore; intents: UiIntents } | null>(null);

const useUiContext = () => {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("UiContext missing");
  return ctx;
};

export const useUi = <T,>(selector: (s: UiState) => T): T => useStore(useUiContext().store, selector);

/** Every intent at once: only for composition (GameUi) and tests. Components take a narrow hook below (ADR-0031). */
export const useIntents = (): UiIntents => useUiContext().intents;

export const useSessionIntents = (): SessionIntents => useUiContext().intents;
export const usePartIntents = (): PartIntents => useUiContext().intents;
export const useStartSaveIntents = (): StartSaveIntents => useUiContext().intents;
export const useDialogueIntents = (): DialogueIntents => useUiContext().intents;
export const useShopIntents = (): ShopIntents => useUiContext().intents;
export const useLootIntents = (): LootIntents => useUiContext().intents;
export const useCharacterIntents = (): CharacterIntents => useUiContext().intents;
export const useProgressionIntents = (): ProgressionIntents => useUiContext().intents;
export const useSettingsIntents = (): SettingsIntents => useUiContext().intents;
export const useDifficultyIntents = (): DifficultyIntents => useUiContext().intents;
export const useCameraIntents = (): CameraIntents => useUiContext().intents;
export const useGraphicsIntents = (): GraphicsIntents => useUiContext().intents;
export const usePhoneIntents = (): PhoneIntents => useUiContext().intents;
export const useContractIntents = (): ContractIntents => useUiContext().intents;
export const useJournalIntents = (): JournalIntents => useUiContext().intents;
export const useMapIntents = (): MapIntents => useUiContext().intents;
export const useHackIntents = (): HackIntents => useUiContext().intents;
export const useMetroIntents = (): MetroIntents => useUiContext().intents;
export const useRadioIntents = (): RadioIntents => useUiContext().intents;
export const useWaitIntents = (): WaitIntents => useUiContext().intents;
export const useEndScreenIntents = (): EndScreenIntents => useUiContext().intents;
