import { useEffect } from "react";
import { money, useLocale } from "../i18n/number";
import { useT, useText } from "../i18n/use-t";
import { rarityLabel } from "../inventory/item-text";
import { TrapWindow } from "../menus/focus-trap";
import { useLootIntents, useUi } from "../use-ui";

/**
 * A searched bag (ADR-0015): the lines with quantities and rarity labels, one button per line
 * and "Take all". The world goes on meanwhile, as at the clinic counter; E takes all (so
 * a double E on a bag empties it), Esc leaves it. A dead enemy's body (ADR-0119 E3) is searched
 * the same way, and "Pick up the body" leaves the rest in it and puts the body on her shoulder.
 * The pad's arrows walk the buttons (`data-pad-nav`, ADR-0107 stage 3), A presses, B leaves.
 */
export const LootPanel = () => {
  const t = useT();
  const tx = useText();
  const locale = useLocale();
  const loot = useUi((s) => s.loot);
  const intents = useLootIntents();

  useEffect(() => {
    if (!loot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") intents.closeLoot();
      else if (e.key === "e" || e.key === "E") intents.takeLoot("all");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loot, intents]);

  if (!loot) return null;
  return (
    <TrapWindow className="loot" data-testid="loot" role="dialog" aria-label={t("loot.label")} data-pad-nav>
      <header className="loot__head">
        <div className="loot__eyebrow">{t(loot.owner === "body" ? "loot.eyebrow.body" : "loot.eyebrow")}</div>
        <h2 className="loot__title">{t(`loot.title.${loot.owner}`)}</h2>
      </header>
      {loot.lines.length === 0 ? (
        <p className="loot__empty">{t("loot.empty")}</p>
      ) : (
        <ul className="loot__lines">
          {loot.lines.map((l) => (
            <li key={l.index} className={`loot__line${l.rarity ? ` rarity--${l.rarity}` : ""}`} data-testid="loot-line">
              <span className="loot__name">{l.kind === "eddies" ? money(locale, l.qty) : l.kind === "ammo" ? t("loot.ammo", { name: tx(l.label) }) : tx(l.label)}</span>
              {l.rarity && <span className="loot__rarity">{rarityLabel(t, l.rarity)}</span>}
              <span className="loot__qty">{l.kind !== "eddies" && (l.qty > 1 || l.kind !== "item") ? `× ${l.qty}` : ""}</span>
              <button type="button" className="loot__take" onClick={() => intents.takeLoot(l.index)}>
                {t("loot.take")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="loot__actions">
        <button type="button" className="loot__close" onClick={() => intents.closeLoot()}>
          {t("loot.leave")}
        </button>
        {loot.owner === "body" && (
          <button type="button" className="loot__carry" data-testid="loot-carry" onClick={() => intents.carryBody()}>
            {t("loot.carry")}
          </button>
        )}
        <button type="button" className="loot__all" data-testid="loot-take-all" onClick={() => intents.takeLoot("all")}>
          <span className="dialogue__key">E</span> {t("loot.takeAll")}
        </button>
      </div>
    </TrapWindow>
  );
};
