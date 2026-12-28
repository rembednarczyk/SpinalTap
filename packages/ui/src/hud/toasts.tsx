import { CURRENCY } from "../i18n/number";
import { useText } from "../i18n/use-t";
import { useUi } from "../use-ui";

const ICON: Record<string, string> = { quest: "◆", "side-quest": "◇", memory: "◎", money: CURRENCY, reputation: "▲", system: "■", cyberware: "⌬" };

/**
 * The messages, on a layer of their own right over the HUD's: the title and the loading screen have no HUD, and what
 * goes wrong with a save there is told the same way (G-1989). One column for every screen, so a message up while the
 * screen changes stays the same one, drawn and read out once.
 */
export const Toasts = () => {
  const toasts = useUi((s) => s.toasts);
  const text = useText();
  const talking = useUi((s) => s.dialogue !== null);
  const bare = useUi((s) => s.screen === "title" || s.screen === "loading");
  // The contract card takes the middle of the screen (G-846): the column keeps its newest line. One left up in a game
  // gone to the title is not on screen there.
  const briefing = useUi((s) => s.debrief !== null) && !talking && !bare;
  return (
    <div className={`ui-layer toast-layer${bare ? " toast-layer--bare" : ""}`}>
      <div className={`toasts${talking ? " toasts--talk" : ""}${briefing ? " toasts--brief" : ""}${bare ? " toasts--bare" : ""}`} aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`}>
            <span className="toast__icon" aria-hidden="true">{ICON[t.kind]}</span>
            <div>
              <div className="toast__title">
                {text(t.title)}
                {(t.count ?? 1) > 1 && <span className="toast__count"> ×{t.count}</span>}
              </div>
              {t.text && <div className="toast__text">{text(t.text)}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
