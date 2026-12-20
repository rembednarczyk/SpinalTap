import { useState } from "react";
import { useT } from "../i18n/use-t";

/**
 * How many of a stack fit in the bag: the rest of its last cell and every free cell (as
 * `stackRoom` in core counts it), from the counter's view of the bag.
 */
export const stackRoomOf = (have: number, stack: number, freeCells: number): number => (have % stack === 0 ? 0 : stack - (have % stack)) + freeCells * stack;

/** How many one press can buy: as many as the money pays for, and no more than `room` takes. */
export const buyLimit = (price: number, eddies: number, room: number): number => Math.max(0, Math.min(room, Math.floor(eddies / Math.max(1, price))));

/**
 * The quantity chosen, from 1 (the slider's floor), cut to `max` when the limit drops under it
 * (money spent, bag filled).
 */
export const useQuantity = (max: number): readonly [number, (n: number) => void] => {
  const [qty, setQty] = useState(1);
  return [Math.min(qty, max), setQty];
};

/**
 * How many to buy or sell (ADR-0107 stage 3): a slider from 1 to `max`, which the pad's left and
 * right step by one through the panel's navigation; nothing when only one can go.
 */
export const QuantityField = ({ value, max, onChange }: { readonly value: number; readonly max: number; readonly onChange: (n: number) => void }) => {
  const t = useT();
  if (max < 2) return null;
  return (
    <label className="shop__qty">
      <input type="range" min={1} max={max} step={1} value={value} aria-label={t("shop.quantity")} data-testid="shop-qty" onChange={(e) => onChange(Number(e.currentTarget.value))} />
      <span className="shop__qty-value" data-testid="shop-qty-value">
        {value}
      </span>
    </label>
  );
};
