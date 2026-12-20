import { type BagCell, type ItemRef, type Locale, RARITIES, type Rarity, itemIcon } from "@seki/core";
import { type CSSProperties, type PointerEvent, useEffect, useRef } from "react";
import { compareText } from "../i18n/number";
import { type Translate, type TranslateText, textTranslator } from "../i18n/t";
import { useT, useText } from "../i18n/use-t";
import { ItemIcon } from "../icons/item-icon";
import { type Direction, moveFocus } from "../menus/use-screen-nav";
import { SELECT_INK, rarityFrame } from "../icons/rarity-ink";
import { CATEGORY_ORDER, FILTERS, type GridFilter, categoryOf, itemName, matchesFilter, rarityLabel, shortName } from "./item-text";
import { useWideCells } from "./use-wide-cells";

export type GridSort = "category" | "rarity" | "name";

export const NEXT_SORT: Readonly<Record<GridSort, GridSort>> = { category: "rarity", rarity: "name", name: "category" };

/** Grid columns (plan §7: 6 × 4 cells of 52 px). */
export const GRID_COLUMNS = 6;
/** A press held this long opens the details (touch). */
export const LONG_PRESS_MS = 400;
/** Two taps on the same cell within this window are the default action. */
export const DOUBLE_TAP_MS = 350;

export const refOf = (cell: BagCell): ItemRef => (cell.kind === "item" ? { uid: cell.item.uid } : { stack: cell.id });
export const refKey = (ref: ItemRef): string => ("uid" in ref ? `u:${ref.uid}` : `s:${ref.stack}`);

const defOf = (cell: BagCell) => (cell.kind === "item" ? cell.item.def : cell.id);
const rarityOf = (cell: BagCell): Rarity => (cell.kind === "item" ? cell.item.rarity : "common");

/** The bag filtered and sorted for the grid. Order within equal keys stays pick-up order. */
export const arrangeCells = (cells: readonly BagCell[], filter: GridFilter, sort: GridSort, locale: Locale): BagCell[] => {
  const shown = cells.filter((c) => matchesFilter(defOf(c), filter));
  const tx = textTranslator(locale);
  const byName = (a: BagCell, b: BagCell) => compareText(locale, itemName(tx, defOf(a)), itemName(tx, defOf(b)));
  const byCategory = (a: BagCell, b: BagCell) => CATEGORY_ORDER.indexOf(categoryOf(defOf(a))) - CATEGORY_ORDER.indexOf(categoryOf(defOf(b)));
  const byRarity = (a: BagCell, b: BagCell) => RARITIES.indexOf(rarityOf(b)) - RARITIES.indexOf(rarityOf(a));
  const order = sort === "category" ? [byCategory] : sort === "rarity" ? [byRarity, byCategory] : [byName];
  return shown
    .map((c, i) => ({ c, i }))
    .sort((a, b) => {
      for (const f of order) {
        const d = f(a.c, b.c);
        if (d !== 0) return d;
      }
      return a.i - b.i;
    })
    .map((x) => x.c);
};

export const GridFilters = ({ value, onChange }: { value: GridFilter; onChange: (f: GridFilter) => void }) => {
  const t = useT();
  return (
    <div className="inv__filters" role="tablist" aria-label={t("inventory.filters")}>
      {FILTERS.map((id) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} className={`inv__filter${value === id ? " inv__filter--on" : ""}`} onClick={() => onChange(id)}>
          {t(`inventory.filter.${id}`)}
        </button>
      ))}
    </div>
  );
};

export interface CellHandlers {
  readonly onSelect: (ref: ItemRef, index: number) => void;
  readonly onDefault: (ref: ItemRef) => void;
  readonly onDetails: (ref: ItemRef, index: number) => void;
}

/** Rarity label short enough for a cell corner; the full one is in the details and the cell's name. */
const tierShort = (t: Translate, rarity: Exclude<Rarity, "common">): string => t(`inventory.rarityShort.${rarity}`);

const label = (t: Translate, tx: TranslateText, cell: BagCell): string => {
  const name = itemName(tx, defOf(cell));
  const qty = cell.kind === "stack" ? ` × ${cell.qty}` : "";
  const tier = cell.kind === "item" && cell.item.rarity !== "common" ? `, ${rarityLabel(t, cell.item.rarity)}` : "";
  return `${name}${qty}${tier}`;
};

/**
 * Frame of a cell with an icon (ADR-0073), inline (`rarityFrame`): the rarity's colour on the 2 px
 * border, and when selected a white ring inside it instead of the magenta outline over it (a rare
 * frame is magenta too).
 */
export const iconCellStyle = (rarity: Rarity, selected: boolean): CSSProperties | undefined => {
  // Every item has an icon since stage 2, so every bag cell takes this frame and this ring.
  const frame = rarityFrame(rarity);
  const ring = selected ? { outline: "none", boxShadow: `inset 0 0 0 2px ${SELECT_INK}` } : {};
  const style = { ...frame, ...ring };
  return Object.keys(style).length > 0 ? style : undefined;
};

/**
 * One cell. A tap or click selects; a second one soon after on the same cell, a right click or
 * Enter does the default action; a held touch opens the details. No dragging. A `bare` cell (a
 * phone) shows only the icon, the stack count and the tier; its name is in the label and, after a
 * tap, in the details (ADR-0073 stage 2). The focus selects too, so the pad's arrows that bring it
 * into the grid bring the details with it (ADR-0107 stage 3); `first` is where they bring it.
 */
export const ItemCell = ({
  cell,
  index,
  selected,
  bare = false,
  first = false,
  handlers,
}: {
  cell: BagCell;
  index: number;
  selected: boolean;
  bare?: boolean;
  first?: boolean;
  handlers: CellHandlers;
}) => {
  const t = useT();
  const tx = useText();
  const press = useRef<{ timer: ReturnType<typeof setTimeout> | null; type: string; long: boolean }>({ timer: null, type: "mouse", long: false });
  const lastTap = useRef(-Infinity);
  const ref = refOf(cell);
  const stop = () => {
    if (press.current.timer) clearTimeout(press.current.timer);
    press.current.timer = null;
  };
  const rarity = cell.kind === "item" ? cell.item.rarity : null;
  return (
    <button
      type="button"
      className={`inv__cell inv__cell--icon${bare ? " inv__cell--bare" : ""}${selected ? " inv__cell--on" : ""}${rarity && rarity !== "common" ? ` rarity--${rarity}` : ""}`}
      style={iconCellStyle(rarityOf(cell), selected)}
      data-testid="item-cell"
      data-def={defOf(cell)}
      aria-pressed={selected}
      aria-label={label(t, tx, cell)}
      data-pad-first={first || undefined}
      onFocus={() => {
        if (!selected) handlers.onSelect(ref, index);
      }}
      onPointerDown={(e: PointerEvent) => {
        stop();
        press.current = { type: e.pointerType, long: false, timer: null };
        if (e.pointerType === "mouse") return;
        press.current.timer = setTimeout(() => {
          press.current.long = true;
          handlers.onDetails(ref, index);
        }, LONG_PRESS_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onClick={() => {
        if (press.current.long) {
          press.current.long = false;
          return;
        }
        const now = performance.now();
        const double = now - lastTap.current < DOUBLE_TAP_MS;
        lastTap.current = double ? -Infinity : now;
        if (double) handlers.onDefault(ref);
        else handlers.onSelect(ref, index);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        // A held finger raises contextmenu on Android; only the mouse's right button acts.
        if (press.current.type !== "mouse") return;
        handlers.onSelect(ref, index);
        handlers.onDefault(ref);
      }}
    >
      <ItemIcon icon={itemIcon(defOf(cell))} rarity={rarityOf(cell)} />
      {!bare && <span className="inv__cell-name">{shortName(tx, defOf(cell))}</span>}
      {cell.kind === "stack" && <span className="inv__cell-qty">{cell.qty}</span>}
      {rarity && rarity !== "common" && <span className="inv__cell-tier">{tierShort(t, rarity)}</span>}
    </button>
  );
};

/** Where an arrow from cell `at` of `count` goes in the grid, or null when it leaves the grid there. */
export const gridStep = (at: number, count: number, dir: Direction): number | null => {
  const col = at % GRID_COLUMNS;
  const lastRow = Math.floor((count - 1) / GRID_COLUMNS);
  if (dir === "left") return col === 0 ? null : at - 1;
  if (dir === "right") return col === GRID_COLUMNS - 1 || at === count - 1 ? null : at + 1;
  if (dir === "up") return at < GRID_COLUMNS ? null : at - GRID_COLUMNS;
  return Math.floor(at / GRID_COLUMNS) === lastRow ? null : Math.min(count - 1, at + GRID_COLUMNS);
};

const ARROWS: Readonly<Record<string, Direction>> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/**
 * The bag as a 6-column grid with empty cells up to the capacity. Arrow keys move the selection
 * and the focus, Enter does the default action. An arrow that would leave the grid moves the focus
 * on over the panel (the slots, the filters, the actions) as the pad's arrows do there. The pad's
 * keys come to the window, not to the grid (ADR-0107): the grid hears them there while it has the
 * focus, and marks itself `data-own-keys` so the panel's navigation leaves them to it.
 */
export const ItemGrid = ({
  cells,
  capacity,
  selectedKey,
  selectedIndex,
  handlers,
}: {
  cells: readonly BagCell[];
  capacity: number;
  selectedKey: string | null;
  selectedIndex: number | null;
  handlers: CellHandlers;
}) => {
  const t = useT();
  const bare = !useWideCells();
  const grid = useRef<HTMLDivElement>(null);
  const empty = Math.max(0, capacity - cells.length);
  const onKey = (e: KeyboardEvent) => {
    const el = grid.current;
    if (cells.length === 0 || !el) return;
    const buttons = [...el.querySelectorAll<HTMLElement>('[data-testid="item-cell"]')];
    const focused = buttons.findIndex((b) => b === document.activeElement);
    const at = selectedIndex ?? focused;
    const dir = ARROWS[e.key];
    if (dir) {
      e.preventDefault();
      const next = at < 0 ? 0 : gridStep(at, cells.length, dir);
      if (next === null) {
        const panel = el.closest<HTMLElement>("[data-pad-nav]");
        if (panel) moveFocus(panel, buttons[focused] ?? buttons[at] ?? null, dir);
        return;
      }
      handlers.onSelect(refOf(cells[next]!), next);
      buttons[next]?.focus();
    } else if (e.key === "Enter" && at >= 0 && cells[at]) {
      e.preventDefault();
      handlers.onDefault(refOf(cells[at]));
    }
  };
  // The pad's keys, sent to the window: heard here while a cell has the focus.
  const latest = useRef(onKey);
  latest.current = onKey;
  useEffect(() => {
    const onWindowKey = (e: KeyboardEvent) => {
      const el = grid.current;
      if (e.defaultPrevented || !el || (e.target instanceof Node && el.contains(e.target)) || !el.contains(document.activeElement)) return;
      latest.current(e);
    };
    window.addEventListener("keydown", onWindowKey);
    return () => window.removeEventListener("keydown", onWindowKey);
  }, []);
  const first = selectedIndex ?? 0;
  return (
    <div className="inv__grid" ref={grid} data-testid="item-grid" data-own-keys role="group" aria-label={t("inventory.section.bag")} onKeyDown={(e) => onKey(e.nativeEvent)}>
      {cells.map((c, i) => {
        const key = refKey(refOf(c));
        const selected = selectedKey === key && (c.kind === "item" || selectedIndex === null || selectedIndex === i);
        return <ItemCell key={c.kind === "item" ? c.item.uid : `${c.id}#${i}`} cell={c} index={i} selected={selected} bare={bare} first={i === first} handlers={handlers} />;
      })}
      {Array.from({ length: empty }, (_, i) => (
        <div key={`empty${i}`} className="inv__cell inv__cell--empty" aria-hidden="true" />
      ))}
    </div>
  );
};
