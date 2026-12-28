import "./styles.css";
import "./wave2.css";
import "./scale/layers.css";
import "./scale/zones.css";

export * from "./store/ui-store";
export * from "./intents";
export { GameUi } from "./game-ui";
export { PART_RETRIES, PART_RETRY_MS } from "./parts/part";
export type { UiPartId } from "./parts/part-ids";
export { AUTOSAVE_SLOT, SAVE_SLOTS, W3_SLICE_SLOT } from "./menus/save-slots";
export { quickhacksFor } from "./hud/scanner";
export { BADGE_ICON } from "./hud/contract-card";
export { TOKENS, type TokenId } from "./hud/tokens";
export * from "./breach/breach-logic";
export type { TouchButton, TouchPadSink } from "./touch/touch-pad-sink";
export { capacityCost, capacityFit, overCapacityText, type CapacityFit } from "./shop/capacity";
export { RADIO_KEY } from "./radio/radio";
export { RESERVED_KEYS } from "./menus/key-label";
export { PAD_AIM_EVENT } from "./dialogue/use-dialogue-wheel";
export { MINIMAP_RANGE, LOOK_AHEAD } from "./hud/minimap";
export {
  translate,
  translator,
  translateText,
  textTranslator,
  formatMessage,
  isMessageKey,
  type MessageKey,
  type Translate,
  type TranslateText,
} from "./i18n/t";
export type { Message, MessageParams, PluralMessage } from "./i18n/message";
export { useT, useText } from "./i18n/use-t";
export { CURRENCY, amount, formatNumber, money, moneyDelta } from "./i18n/number";
export { CREDITS, CREDIT_LICENSES, CREDIT_SECTIONS, LICENSES, NON_COMMERCIAL, SHARE_ALIKE, type Credit, type CreditLicense, type CreditSection, type LicenseInfo } from "./credits/credits";
