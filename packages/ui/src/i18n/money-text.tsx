import { CURRENCY, money, useLocale } from "./number";

/** The player's money in the HUD and the character screen: `money`, with the sign in amber. */
export const MoneyText = ({ amount }: { readonly amount: number }) => {
  const text = money(useLocale(), amount);
  return (
    <>
      {text.slice(0, -CURRENCY.length)}
      <span className="hud__currency">{CURRENCY}</span>
    </>
  );
};
