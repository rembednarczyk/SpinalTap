import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ContractBadge } from "@seki/core";
import { money, moneyDelta, useLocale } from "../i18n/number";
import { useT, useText } from "../i18n/use-t";
import type { ContractIntents } from "../intents";
import type { ContractDebriefVm, UiState } from "../store/ui-store";
import { useContractIntents, useUi } from "../use-ui";

/** Icon (24 px SVG path) of each badge; the name and the meaning are `badge.<id>` and `badge.<id>.hint` (ADR-0056). */
export const BADGE_ICON: Readonly<Record<ContractBadge, string>> = {
  ghost: "M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12 Z M12 9 A3 3 0 1 1 11.99 9 Z M4 20 L20 4",
  no_alarm: "M6 17 V11 A6 6 0 0 1 18 11 V17 Z M10 20 H14 M4 20 L20 4",
  clean: "M12 3 A9 9 0 1 1 11.99 3 Z M12 10 A2 2 0 1 1 11.99 10 Z M12 1 V5 M12 19 V23 M1 12 H5 M19 12 H23",
  untouched: "M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z",
  swift: "M13 2 L4 14 H11 L10 22 L20 9 H13 Z",
  netrunner: "M7 7 H17 V17 H7 Z M10 3 V7 M14 3 V7 M10 17 V21 M14 17 V21 M3 10 H7 M3 14 H7 M17 10 H21 M17 14 H21",
};

export const BadgeIcon = ({ badge }: { badge: ContractBadge }) => (
  <svg className="badge-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={BADGE_ICON[badge]} />
  </svg>
);

/** "m:ss". */
export const formatSeconds = (s: number): string => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

/** How long the card stays in sight when nobody closes it, ms. */
const CARD_MS = 15_000;

/**
 * What the card says was paid: what the giver reports as paid, or the rate and the bonuses less
 * what was kept back, never below zero (lines kept back larger than the rate pay nothing, ADR-0108).
 */
export const debriefTotal = (d: ContractDebriefVm): number =>
  d.paid ?? Math.max(0, d.reward + d.bonus + d.styleBonus - (d.deductions ?? []).reduce((sum, x) => sum + x.amount, 0));

/**
 * The pay lines: the rate, then a contract's condition and style bonuses and its time, then
 * each line the giver kept back (an item's name and the amount, on the minus). A story job's
 * card (no rank) has only the rate and the lines kept back.
 */
const DebriefPay = ({ debrief }: { debrief: ContractDebriefVm }) => {
  const t = useT();
  const tx = useText();
  const locale = useLocale();
  const contract = debrief.rank !== null;
  return (
    <dl className="debrief__pay">
      <div>
        <dt>{t("debrief.rate")}</dt>
        <dd>{money(locale, debrief.reward)}</dd>
      </div>
      {contract && (
        <>
          <div>
            <dt>{t("debrief.bonus")}</dt>
            <dd>{debrief.bonus > 0 ? moneyDelta(locale, debrief.bonus) : "—"}</dd>
          </div>
          <div>
            <dt>
              {t("debrief.styleBonus")}
              {debrief.fixer ? ` (${debrief.fixer})` : ""}
            </dt>
            <dd>{debrief.styleBonus > 0 ? moneyDelta(locale, debrief.styleBonus) : "—"}</dd>
          </div>
        </>
      )}
      {(debrief.deductions ?? []).map((d) => (
        <div key={d.label} className="debrief__deduction" data-testid="debrief-deduction">
          <dt>{t("debrief.deduction", { item: tx(d.label) })}</dt>
          <dd>{moneyDelta(locale, -d.amount)}</dd>
        </div>
      ))}
      {debrief.seconds !== null && (
        <div>
          <dt>{t("debrief.time")}</dt>
          <dd>{formatSeconds(debrief.seconds)}</dd>
        </div>
      )}
    </dl>
  );
};

/** Keys that close the card over a conversation: the wheel's confirm, and a pad's confirm (Enter) and back (Escape). */
const MODAL_CLOSE_KEYS = new Set(["Enter", "NumpadEnter", "Space", "Escape"]);

/** A window over the game that takes the controls; the metro ride does too but is none: a strip with no keys, beside the card. */
const isCovered = (s: UiState): boolean => s.controlBlocked && s.metroRide === null;

const onPageSeen = (changed: () => void) => {
  document.addEventListener("visibilitychange", changed);
  return () => document.removeEventListener("visibilitychange", changed);
};
/** Is the page itself in sight? A phone that switched apps pauses nothing: the game has no mouse to lose there. */
const isPageSeen = () => document.visibilityState !== "hidden";

/**
 * Closes the card once it was in sight for its time. A window over it, a conversation, the character menu, the pause and
 * a page in the background stop the time, and it goes on from there (G-2019): the menu and the pause take the card down,
 * so the time is kept apart from it, in a component that is always there.
 */
export const DebriefTimer = () => {
  const debrief = useUi((s) => s.debrief);
  const pageSeen = useSyncExternalStore(onPageSeen, isPageSeen);
  const uncovered = useUi((s) => s.debrief !== null && s.screen === "playing" && s.characterTab === null && s.dialogue === null && !isCovered(s));
  const seen = uncovered && pageSeen;
  const intents = useContractIntents();
  const left = useRef(CARD_MS);
  useEffect(() => {
    left.current = CARD_MS;
  }, [debrief]);
  useEffect(() => {
    if (!seen) return;
    const since = performance.now();
    const timer = setTimeout(() => intents.dismissDebrief(), left.current);
    return () => {
      clearTimeout(timer);
      left.current -= performance.now() - since;
    };
  }, [debrief, seen, intents]);
  return null;
};

/**
 * The card's keys. Over a conversation it is the top layer of a modal stack (G-1116): it hears its
 * keys first (capture) and stops them there, so neither the wheel nor the pause takes the same press,
 * and it waits for the player. Out of one, Enter closes it, or its time (`DebriefTimer`); under a
 * window (`covered`) Enter is the window's, not the card's below it (G-1984).
 */
const useDebriefClose = (shown: boolean, modal: boolean, covered: boolean, intents: ContractIntents) => {
  useEffect(() => {
    if (!shown || (covered && !modal)) return;
    const onKey = (e: KeyboardEvent) => {
      if (!modal) {
        if (e.code === "Enter" || e.code === "NumpadEnter") intents.dismissDebrief();
        return;
      }
      if (!MODAL_CLOSE_KEYS.has(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      // A key held down since the pick that paid would close the card before it is read.
      if (!e.repeat) intents.dismissDebrief();
    };
    window.addEventListener("keydown", onKey, modal);
    return () => window.removeEventListener("keydown", onKey, modal);
  }, [shown, modal, covered, intents]);
};

/**
 * End-of-contract card (ADR-0028): rank, the badges earned (with the fixer's style marked),
 * the pay split into the rate, the condition bonus and the style bonus, and the time. Comes up
 * the moment the job is paid; in the conversation that paid it, over the wheel, which waits till
 * the card is closed (G-1116). The button or Enter close it, over a talk also Space and Escape; with the controls taken
 * (a talk, the metro) the arrows and the pad read it and come to the button.
 */
export const DebriefCard = () => {
  const debrief = useUi((s) => s.debrief);
  const modal = useUi((s) => s.dialogue !== null);
  const covered = useUi(isCovered);
  // With the controls hers the arrows walk her, and under a window they are the window's (G-2182).
  const arrows = useUi((s) => s.controlBlocked) && (modal || !covered);
  const intents = useContractIntents();
  const shown = debrief !== null;
  const t = useT();
  const locale = useLocale();
  useDebriefClose(shown, modal, covered, intents);

  if (!shown) return null;
  const total = debriefTotal(debrief);
  const card = (
    <section className="debrief" data-testid="debrief" aria-label={t("debrief.label")} data-pad-nav={arrows || undefined}>
      <header className="debrief__head">
        <div>
          <div className="debrief__eyebrow">
            {t("debrief.done")}
            {debrief.fixer ? ` · ${debrief.fixer}` : ""}
          </div>
          <div className="debrief__title">{debrief.title}</div>
        </div>
        {debrief.rank && (
          <div className={`debrief__rank debrief__rank--${debrief.rank}`} data-testid="debrief-rank" aria-label={t("debrief.rank", { rank: debrief.rank })}>
            {debrief.rank}
            <span className="debrief__rank-text">{t(`rank.${debrief.rank}`)}</span>
          </div>
        )}
      </header>
      <div className="debrief__body" data-pad-scroll tabIndex={-1}>
        {debrief.variation && (
          <p className="debrief__variation" data-testid="debrief-variation">
            {debrief.variation.labels.join(" · ")}
            {debrief.variation.twist && <b className="debrief__twist"> · {debrief.variation.twist}</b>}
          </p>
        )}
        {debrief.badges.length > 0 && (
          <ul className="debrief__badges">
            {debrief.badges.map((b) => (
              <li
                key={b.id}
                className={`debrief__badge${b.earned ? " debrief__badge--earned" : ""}${b.style ? " debrief__badge--style" : ""}`}
                data-testid={`badge-${b.id}`}
                title={t(`badge.${b.id}.hint`)}
              >
                <BadgeIcon badge={b.id} />
                <span className="debrief__badge-label">{t(`badge.${b.id}`)}</span>
                <span className="debrief__badge-state">{b.earned ? "✓" : "✗"}</span>
                {b.style && <span className="debrief__badge-style">{t("debrief.style")}</span>}
              </li>
            ))}
          </ul>
        )}
        <DebriefPay debrief={debrief} />
      </div>
      <dl className="debrief__pay debrief__sum">
        <div className="debrief__total">
          <dt>{t("debrief.total")}</dt>
          <dd data-testid="debrief-total">{money(locale, total)}</dd>
        </div>
      </dl>
      <button type="button" className="debrief__close" onClick={() => intents.dismissDebrief()}>
        {t("debrief.next")} <kbd>Enter</kbd>
      </button>
    </section>
  );
  return modal ? (
    <div className="debrief-modal" data-testid="debrief-modal">
      {card}
    </div>
  ) : (
    card
  );
};

/**
 * The condition bonus next to the objective: kept (✓) or lost for good (✗, struck through). Only
 * under the contract's own step, not under a story entry the HUD shows meanwhile (G-919).
 */
export const BonusIndicator = () => {
  const bonus = useUi((s) => s.contractBonus);
  const kind = useUi((s) => s.objectiveKind);
  const t = useT();
  const tx = useText();
  const locale = useLocale();
  if (!bonus || kind === "story") return null;
  return (
    <div className={`hud__bonus${bonus.kept ? "" : " hud__bonus--lost"}`} data-testid="contract-bonus" aria-label={t(bonus.kept ? "debrief.bonusKept" : "debrief.bonusLost")}>
      <BadgeIcon badge={bonus.badge} />
      <span className="hud__bonus-label">{tx(bonus.label)}</span>
      <span className="hud__bonus-pay">+{money(locale, bonus.bonus)}</span>
      <span className="hud__bonus-state">{bonus.kept ? "✓" : "✗"}</span>
    </div>
  );
};
