import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import type { BreachDaemonId } from "@seki/core";
import { useHackIntents, useUi } from "../use-ui";
import { ONE_DECIMAL, formatNumber, useLocale } from "../i18n/number";
import { useT } from "../i18n/use-t";
import { useBackKey } from "../menus/use-back-key";
import { useFocusTrap } from "../menus/focus-trap";
import { moveFocus } from "../menus/use-screen-nav";
import { BREACH_SECONDS, type BreachCell, DAEMON_INFO, autoSolve, bufferOf, generateBreach, isFinished, isLegal, nextCell, solvedDaemons } from "./breach-logic";

/** Random source of the layout; tests pass their own. */
export type BreachRng = () => number;

const Sequence = ({ codes, won, daemon }: { codes: readonly string[]; won: boolean; daemon: BreachDaemonId }) => {
  const info = DAEMON_INFO[daemon];
  const t = useT();
  return (
    <li className={`breach__daemon${won ? " breach__daemon--won" : ""}`} data-testid={`breach-daemon-${daemon}`}>
      <span className="breach__codes">
        {codes.map((c, i) => (
          <span key={i} className="breach__code">
            {c}
          </span>
        ))}
      </span>
      <span className="breach__daemon-name">
        {won ? "✓ " : ""}
        {t(info.name)}
      </span>
      <span className="breach__daemon-effect">{t(info.effect)}</span>
    </li>
  );
};

/**
 * The terminal minigame (Breach Protocol): a code matrix, the buffer and 1-3 daemon sequences.
 * Picks alternate between a row and a column; the active line is outlined and striped, not
 * only coloured. The timer starts with the first pick and can be turned off in the settings.
 * The arrows and the pad walk the allowed cells and the buttons (`data-pad-nav`, ADR-0107 stage
 * E4d), A picks, B and Escape do what Disconnect does, or Finish once the run is over.
 */
export const BreachPanel = ({ rng = Math.random }: { rng?: BreachRng }) => {
  const breach = useUi((s) => s.breach);
  if (!breach) return null;
  return <BreachGame key={breach.terminalKey} daemons={breach.daemons} rng={rng} />;
};

/** A key held down presses nothing: one Enter would run through the picks to the end, each cell handing the focus on. */
const ignoreHeldPress = (e: KeyboardEvent): void => {
  if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
};

/**
 * Keeps the focus on something that can be pressed: a cell picked goes disabled and the buttons
 * change at the end, so a focus lost that way moves to `data-pad-first`, else to the first button.
 */
const useKeptFocus = (free: boolean, picks: number, done: boolean) => {
  const panel = useFocusTrap(free);
  useEffect(() => {
    if (!free || !panel.current) return;
    const at = document.activeElement;
    if (at && panel.current.contains(at) && !at.matches(":disabled")) return;
    moveFocus(panel.current, null, "down");
  }, [free, picks, done]);
  return panel;
};

const BreachGame = ({ daemons, rng }: { daemons: readonly BreachDaemonId[]; rng: BreachRng }) => {
  const intents = useHackIntents();
  const t = useT();
  const locale = useLocale();
  const untimed = useUi((s) => s.settings.untimedBreach);
  const puzzle = useMemo(() => generateBreach(rng, daemons), [rng, daemons]);
  const [picks, setPicks] = useState<readonly BreachCell[]>([]);
  const [left, setLeft] = useState(BREACH_SECONDS);
  const started = picks.length > 0;
  const timedOut = !untimed && left <= 0;
  const done = timedOut || isFinished(puzzle, picks);
  const won = solvedDaemons(puzzle, picks);
  const buffer = bufferOf(puzzle, picks);
  // A scene of the street may start a talk over the panel: the keys are the talk's until it ends.
  const free = useUi((s) => s.dialogue === null);
  const panel = useKeptFocus(free, picks.length, done);
  const leave = () => intents.submitBreach(won);
  useBackKey(leave, free);

  useEffect(() => {
    if (untimed || !started || done) return;
    const timer = setInterval(() => setLeft((l) => Math.max(0, Math.round((l - 0.1) * 10) / 10)), 100);
    return () => clearInterval(timer);
  }, [untimed, started, done]);

  const last = picks[picks.length - 1];
  // The line the next pick is in: the top row first, then the previous pick's column or row.
  const activeRow = !last ? 0 : picks.length % 2 === 0 ? last.row : null;
  const activeCol = last && picks.length % 2 === 1 ? last.col : null;
  const next = nextCell(puzzle, picks);

  return (
    <div ref={panel} className="breach" role="dialog" aria-label={t("breach.label")} data-testid="breach" data-pad-nav={free ? "" : undefined} onKeyDown={ignoreHeldPress}>
      <div className="breach__head">
        <span className="breach__eyebrow">Breach Protocol</span>
        {untimed ? (
          <span className="breach__timer breach__timer--off">{t("breach.untimed")}</span>
        ) : (
          <span className={`breach__timer${left < 8 ? " breach__timer--low" : ""}`} data-testid="breach-timer">
            {started ? `${formatNumber(locale, left, ONE_DECIMAL)} s` : t("breach.waiting", { seconds: BREACH_SECONDS })}
          </span>
        )}
      </div>
      {!started && (
        <p className="breach__rules" data-testid="breach-rules">
          {t("breach.rules")}
        </p>
      )}
      <div className="breach__body">
        <div className="breach__matrix" role="grid" aria-label={t("breach.matrix")} style={{ gridTemplateColumns: `repeat(${puzzle.size}, 1fr)` }}>
          {puzzle.matrix.map((row, r) =>
            row.map((code, c) => {
              const cell = { row: r, col: c };
              const used = picks.some((p) => p.row === r && p.col === c);
              const legal = !done && isLegal(puzzle, picks, cell);
              const active = !done && (activeRow === r || activeCol === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  role="gridcell"
                  className={`breach__cell${active ? " breach__cell--line" : ""}${legal ? " breach__cell--legal" : ""}${used ? " breach__cell--used" : ""}`}
                  disabled={!legal}
                  aria-label={t(used ? "breach.cellUsed" : "breach.cell", { code, row: r + 1, col: c + 1 })}
                  data-testid={`breach-cell-${r}-${c}`}
                  data-pad-first={legal && next?.row === r && next.col === c ? "" : undefined}
                  onClick={() => setPicks([...picks, cell])}
                >
                  {used ? "[ ]" : code}
                </button>
              );
            }),
          )}
        </div>
        <div className="breach__side">
          <div className="breach__label">{t("breach.buffer")}</div>
          <div className="breach__buffer" data-testid="breach-buffer">
            {Array.from({ length: puzzle.bufferSize }, (_, i) => (
              <span key={i} className={`breach__slot${buffer[i] ? " breach__slot--full" : ""}`}>
                {buffer[i] ?? ""}
              </span>
            ))}
          </div>
          <div className="breach__label">{t("breach.sequences")}</div>
          <ul className="breach__daemons">
            {puzzle.sequences.map((s) => (
              <Sequence key={s.daemon} daemon={s.daemon} codes={s.codes} won={won.includes(s.daemon)} />
            ))}
          </ul>
        </div>
      </div>
      <div className="breach__actions">
        {done ? (
          <>
            <span className="breach__result" data-testid="breach-result">
              {timedOut ? `${t("breach.timeUp")} ` : ""}
              {won.length > 0 ? t("breach.uploaded", { daemons: won.map((d) => t(DAEMON_INFO[d].name)).join(", ") }) : t("breach.nothing")}
            </span>
            <button type="button" className="breach__btn breach__btn--go" onClick={leave}>
              {t("breach.finish")}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="breach__btn" onClick={() => intents.submitBreach(autoSolve(puzzle))} title={t("breach.autoHint")}>
              {t("breach.auto")}
            </button>
            <button type="button" className="breach__btn breach__btn--ghost" onClick={leave}>
              {t("breach.disconnect")}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
