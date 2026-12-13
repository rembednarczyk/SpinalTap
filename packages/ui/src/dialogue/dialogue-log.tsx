import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useT } from "../i18n/use-t";
import type { DialogueLineVm } from "../store/ui-vm";
import type { LineSkip } from "./use-line-skip";

/** A line of the step being said (ADR-0124): `before` the one said now, or `said` now; neither once the step is done. */
type Said = "before" | "said" | undefined;

const Line = ({ line, past, said }: { line: DialogueLineVm; past: boolean; said?: Said }) => {
  const kind = line.speaker ? "subs__line" : "subs__line subs__line--narration";
  const state = past ? " subs__line--past" : said ? ` subs__line--${said}` : "";
  return (
    <p className={kind + state}>
      {line.speaker && <span className="subs__speaker">{line.speaker}</span>}
      {line.text}
    </p>
  );
};

interface Props {
  readonly history: readonly DialogueLineVm[];
  /** The whole step; `spoken` of them are out (ADR-0124), all of them without it. */
  readonly lines: readonly DialogueLineVm[];
  readonly spoken?: number | undefined;
  /** A line is being said: the earlier ones of the step dim, the way on shows under them. */
  readonly speaking?: boolean;
  readonly skip?: LineSkip;
}

/**
 * Subtitles (ADR-0039): only the lines of the last step, read from the top (G-283: a log of the
 * whole talk that jumped to its end at every step pulled the eye away from what was just said).
 * The lines of a step come one at a time as they are said (ADR-0124), the earlier ones dimmed till
 * the step is done; a click or a tap on the box, or the way-on button, skips one. The earlier lines
 * of the talk open behind a button until the next step. A step too long for the box shows an arrow
 * until it is scrolled to its end.
 */
export const DialogueLog = ({ history, lines, spoken, speaking = false, skip }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const t = useT();
  const [openAt, setOpenAt] = useState<readonly DialogueLineVm[] | null>(null);
  const [more, setMore] = useState(false);
  const open = openAt === lines && history.length > 0;
  const out = spoken ?? lines.length;
  const measure = useCallback(() => {
    const el = ref.current;
    setMore(el !== null && el.scrollHeight - el.scrollTop - el.clientHeight > 1);
  }, []);
  // Asked for by the player: land on the newest earlier line, just above the current ones.
  useLayoutEffect(() => {
    const last = open ? [...(ref.current?.querySelectorAll<HTMLElement>(".subs__line--past") ?? [])].at(-1) : undefined;
    if (ref.current && last) ref.current.scrollTop = last.offsetTop + last.offsetHeight - ref.current.clientHeight;
    measure();
  }, [open, lines, measure]);
  // A line just said comes into view at the bottom of the box, if the step outgrew it.
  useLayoutEffect(() => {
    const box = ref.current;
    const said = box?.querySelector<HTMLElement>(".subs__line--said");
    if (box && said && speaking) box.scrollTop = Math.max(box.scrollTop, said.offsetTop + said.offsetHeight - box.clientHeight);
    measure();
  }, [out, speaking, measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);
  return (
    <div className="subs" {...skip}>
      {history.length > 0 && (
        <button type="button" className="subs__history" aria-expanded={open} onClick={() => setOpenAt(open ? null : lines)}>
          {t("dialogue.history")}
        </button>
      )}
      <div className="subs__scroll" ref={ref} onScroll={measure} data-dialogue-log="" role="log" aria-label={t("dialogue.log")} tabIndex={-1}>
        {open && history.map((l, i) => <Line key={`h${i}`} line={l} past />)}
        {lines.slice(0, out).map((l, i) => (
          <Line key={`n${history.length + i}`} line={l} past={false} said={!speaking ? undefined : i < out - 1 ? "before" : "said"} />
        ))}
      </div>
      {speaking && (
        <button type="button" className="subs__next" data-testid="dialogue-next" aria-label={t("dialogue.nextHint")}>
          {t("dialogue.next")}
          <kbd className="subs__key" aria-hidden="true">
            E
          </kbd>
        </button>
      )}
      {more && (
        <div className="subs__more" aria-hidden="true">
          ▼
        </div>
      )}
    </div>
  );
};
