import { useEffect, useState } from "react";
import type { PhoneMessageVm, PhoneThreadVm } from "../store/hud-vm";
import { usePhoneIntents, useUi } from "../use-ui";
import { RadioTuner } from "../radio/radio";
import { useT } from "../i18n/use-t";
import { TrapWindow } from "../menus/focus-trap";

/** The phone key; kept out of the key bindings (menus.RESERVED_KEYS). */
export const PHONE_KEY = "KeyT";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Portrait = ({ name, big = false }: { name: string; big?: boolean }) => (
  <span className={`phone__portrait${big ? " phone__portrait--big" : ""}`} aria-hidden="true">
    {initials(name)}
  </span>
);

const firstLine = (m: PhoneMessageVm) => m.lines.find((l) => l.text)?.text ?? "";

/**
 * On top of the HUD: a holocall (story, interrupts anything) with the caller's portrait and the
 * caption, or one short notification at a time (contracts and news, only when it is quiet).
 */
export const PhoneNotice = ({ touch = false }: { touch?: boolean }) => {
  const notice = useUi((s) => s.phoneNotice);
  const t = useT();
  if (!notice) return null;
  const m = notice.message;
  if (notice.holocall) {
    return (
      <div className="holocall" data-testid="holocall" role="status" aria-live="assertive" key={m.id}>
        <Portrait name={m.contact} big />
        <div className="holocall__body">
          <div className="holocall__who">
            <span className="holocall__tag">{m.kind === "call" ? t("phone.holocall") : t("phone.urgent")}</span> {m.contact}
          </div>
          {m.lines.map((l, i) => (
            <p key={i} className="holocall__line">
              {l.speaker && l.speaker !== m.contact && <b>{l.speaker}: </b>}
              {l.text}
            </p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={`phone-notice phone-notice--${m.priority}`} data-testid="phone-notice" role="status" aria-live="polite" key={m.id}>
      <span className="phone-notice__icon" aria-hidden="true">
        {m.kind === "call" ? "☏" : "✉"}
      </span>
      <div className="phone-notice__body">
        <div className="phone-notice__who">{m.contact}</div>
        <div className="phone-notice__text">{firstLine(m)}</div>
      </div>
      {!touch && <kbd className="phone-notice__key">T</kbd>}
    </div>
  );
};

const Thread = ({ thread }: { thread: PhoneThreadVm }) => {
  const t = useT();
  return (
    <div className="phone__thread" data-testid="phone-thread">
      <div className="phone__thread-head">
        <Portrait name={thread.contact} />
        <span>{thread.contact}</span>
      </div>
      <ol className="phone__messages" data-pad-scroll tabIndex={0}>
        {thread.messages.map((m) => (
          <li key={m.id} className={`phone__message phone__message--${m.priority}`}>
            <span className="phone__time">
              {m.time} · {m.kind === "call" ? t("phone.call") : t("phone.sms")}
            </span>
            {m.lines.map((l, i) => (
              <p key={i} className="phone__text">
                {l.speaker && l.speaker !== thread.contact && <b>{l.speaker}: </b>}
                {l.text}
              </p>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
};

/**
 * The phone (T): an inbox with one thread per contact. Opening a thread marks it read. T or Esc
 * closes it, the arrows and the pad walk it (`data-pad-nav`), from the thread on show. Not available under a panel that keeps it shut (`phoneBlocked`: a conversation, a shop, a menu, the wait).
 */
export const PhonePanel = ({ touch = false }: { touch?: boolean }) => {
  const open = useUi((s) => s.phoneOpen);
  const phone = useUi((s) => s.phone);
  const blocked = useUi((s) => s.phoneBlocked);
  const intents = usePhoneIntents();
  const [selected, setSelected] = useState<string | null>(null);
  const t = useT();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === PHONE_KEY && !e.repeat) {
        if (open) intents.closePhone();
        else if (!blocked) intents.openPhone();
      } else if (e.code === "Escape" && open) {
        e.preventDefault();
        intents.closePhone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, blocked, intents]);

  const current = phone.threads.find((th) => th.from === selected) ?? phone.threads[0] ?? null;
  // The shown thread is read.
  const unreadShown = open && current !== null && current.unread > 0 ? current.from : null;
  useEffect(() => {
    if (unreadShown) intents.readThread(unreadShown);
  }, [unreadShown, intents]);

  if (!open) return null;
  return (
    <TrapWindow className="phone" role="dialog" aria-label={t("phone.label")} data-testid="phone" data-pad-nav>
      <header className="phone__bar">
        <span className="phone__title">{t("phone.label")}</span>
        <button type="button" className="phone__close" aria-label={t("phone.close")} onClick={() => intents.closePhone()}>
          ✕
        </button>
      </header>
      <RadioTuner touch={touch} first={phone.threads.length === 0} />
      {phone.threads.length === 0 ? (
        <p className="phone__empty">{t("phone.empty")}</p>
      ) : (
        <div className="phone__body">
          <ul className="phone__contacts" role="tablist" aria-label={t("phone.contacts")}>
            {phone.threads.map((th) => (
              <li key={th.from}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={current?.from === th.from}
                  data-pad-first={current?.from === th.from ? "" : undefined}
                  className={`phone__contact${current?.from === th.from ? " phone__contact--on" : ""}`}
                  onClick={() => setSelected(th.from)}
                >
                  <Portrait name={th.contact} />
                  <span className="phone__contact-name">{th.contact}</span>
                  {th.unread > 0 && (
                    <span className="phone__unread" aria-label={t("phone.unread", { count: th.unread })}>
                      {th.unread}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {current && <Thread thread={current} />}
        </div>
      )}
    </TrapWindow>
  );
};
