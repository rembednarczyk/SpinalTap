import { CYBERWARE_CATALOG, itemSummary, shopItemName } from "@seki/core";
import { type Translate, type TranslateText, type UiStore, moneyDelta, textTranslator, translator } from "@seki/ui";
import type { Presenter } from "./context";

/** The toasts' texts in the language of the settings at the moment of the event (ADR-0056). */
export const uiText = (ui: UiStore): Translate => translator(ui.getState().settings.locale);

/** Domain texts from core (item and implant names) in the language of the settings. */
export const uiDomainText = (ui: UiStore): TranslateText => textTranslator(ui.getState().settings.locale);

/** A change of the money in a toast, "+24 zł" or "−300 zł", in the language of the settings. */
const uiMoney = (ui: UiStore, delta: number): string => moneyDelta(ui.getState().settings.locale, delta);

/** Trade and money: purchases, sales, repairs, implants, transfers and refusals at the counter. */
export const presentTrade: Presenter = ({ bus, audio, toast, ui }) => [
  bus.on("EddiesChanged", (e) => {
    if (e.delta > 0 && e.source === undefined) toast("money", uiMoney(ui, e.delta), uiText(ui)("shop.toast.transfer"));
  }),
  bus.on("CyberwareInstalled", (e) => {
    const t = uiText(ui);
    const tx = uiDomainText(ui);
    const def = CYBERWARE_CATALOG[e.cyberwareId];
    const old = e.replaced ? tx(CYBERWARE_CATALOG[e.replaced].name) : null;
    const text = old === null ? tx(def.description) : t(e.stowed ? "shop.toast.stowed" : "shop.toast.replaced", { name: old });
    toast("cyberware", t("shop.toast.implanted", { name: tx(def.name) }), text);
    audio.play("purchase");
  }),
  bus.on("CyberwareRemoved", (e) => {
    const t = uiText(ui);
    toast("cyberware", t("shop.toast.removed", { name: uiDomainText(ui)(CYBERWARE_CATALOG[e.cyberwareId].name) }), t("shop.toast.inBackpack"));
    audio.play("ui-select");
  }),
  bus.on("ItemBought", (e) => {
    const qty = (e.qty ?? 1) > 1 ? ` × ${e.qty}` : "";
    toast("system", `${uiText(ui)("shop.toast.bought", { name: uiDomainText(ui)(shopItemName(e.itemId)) })}${qty}`, uiMoney(ui, -e.price));
    audio.play("purchase");
  }),
  bus.on("ItemSold", (e) => {
    toast("money", `${uiText(ui)("shop.toast.sold", { name: uiDomainText(ui)(itemSummary(e.defId).name) })}${e.qty > 1 ? ` × ${e.qty}` : ""}`, uiMoney(ui, e.price));
    audio.play("sell");
  }),
  bus.on("ItemRepaired", (e) => {
    const t = uiText(ui);
    toast("system", t("shop.toast.repaired", { name: uiDomainText(ui)(itemSummary(e.defId).name) }), e.parts > 0 ? t("shop.toast.repairParts", { price: uiMoney(ui, -e.price), parts: e.parts }) : uiMoney(ui, -e.price));
    audio.play("repair");
  }),
  bus.on("CapacityUpgraded", (e) => {
    const t = uiText(ui);
    toast("system", t("shop.backpack.name"), t("shop.toast.slots", { count: e.capacity }));
    audio.play("purchase");
  }),
  bus.on("PurchaseFailed", (e) => {
    const t = uiText(ui);
    const clinic = (e.shopId ?? "clinic") === "clinic";
    // The clinic sells no ammo, so its refusal names what it still offers (G-359).
    const text = e.reason === "refused" && clinic ? t("shop.failure.refusedClinic") : t(`shop.failure.${e.reason}`);
    toast("system", t(`shop.refused.${e.shopId ?? "clinic"}`), text);
    audio.play("denied");
  }),
];
