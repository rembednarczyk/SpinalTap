import { describe, expect, it } from "vitest";
import { scanSource } from "../src/scan";

/**
 * G-247: text reaches the player not only as JSX text and literals written into JSX, but through
 * the text props of the game's own components, through constants and objects JSX shows, through
 * `.map` over a list of literals and through the toast and notify calls. Each case below has its
 * counterpart that must stay uncounted: i18n keys, ids, CSS classes, paths and kinds.
 */

const lines = (src: readonly string[], file = "x.tsx"): number[] => scanSource(file, src.join("\n")).map((f) => f.line);

describe("text the player reads through props, constants and toasts (G-247)", () => {
  it("counts the text props of the game's own components", () => {
    const src = [
      'const a = <Button label="move" />;',
      'const b = <Panel title="Settings" />;',
      'const c = <Dialog confirmLabel="Yes" />;',
      'const d = <Row label={on ? "On" : t("off")} />;',
      'const e = <ui.Card heading="Hello" />;',
      "const f = <Tip text={`Slot ${n}`} />;",
      'const g = <Button children="Open" />;',
    ];
    expect(lines(src)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const code = [
      'const a = <Button label={t("hud.move")} className="btn btn--primary" id="move" icon="/icons/move.svg" variant="primary" />;',
      'const b = <Button labelKey="move" kind="ghost" name="close" data-testid="button" />;',
      'const c = <Row label="hud.move" title="settings__title" text="fastTravel" />;',
      'const d = <Icon href="assets/icons/a.svg" label={`hud.${k}`} />;',
      'const e = <div label="move" />;',
    ];
    expect(lines(code)).toEqual([]);
  });

  it("counts the constants and objects JSX shows, in their own lines", () => {
    const src = [
      'const L = "Open";',
      'const LABELS = { open: "Open", close: "Close" } as const;',
      'const NAMES = { a: { label: "Map" } } satisfies Record<string, { label: string }>;',
      "const p = <p>{L}</p>;",
      "const q = <p>{LABELS[k]}</p>;",
      "const r = <Tab label={NAMES.a.label} />;",
      "function F() {",
      '  const s = on ? "On" : "Off";',
      "  return <b>{s}</b>;",
      "}",
      'function G({ hint = "Press to start" }) {',
      "  return <i>{hint}</i>;",
      "}",
    ];
    expect(lines(src)).toEqual([1, 2, 3, 8, 11]);
    const code = [
      'const CLS = "hud__row";',
      'const KEYS = { open: "hud.open", close: "hud.close" };',
      'const ICON = "/icons/x.svg";',
      'const MODE = "fastTravel";',
      'const KIND = "primary";',
      "const a = <p className={CLS}>{t(KEYS[k])}</p>;",
      "const b = <img src={ICON} data-mode={MODE} />;",
      "const c = <Button kind={KIND} label={t(KEYS.open)} />;",
      "const d = <p>{KEYS[k]}{MODE}{KEYS.length}</p>;",
      "function G() {",
      '  const label = "row";',
      "  return <i className={label} />;",
      "}",
      "function H() {",
      '  const label = t("x");',
      "  return <b>{label}</b>;",
      "}",
    ];
    expect(lines(code)).toEqual([]);
  });

  it("counts the literals a `.map` puts into JSX", () => {
    const src = [
      'const a = <ul>{["Open", "Close"].map((s) => <li key={s}>{s}</li>)}</ul>;',
      "const TABS = [",
      '  { id: "map",',
      '    label: "Map" },',
      "];",
      "const b = <nav>{TABS.map((tab) => <Tab key={tab.id} label={tab.label} />)}</nav>;",
      "const c = <nav>{TABS.map(({ label }) => <b>{label}</b>)}</nav>;",
    ];
    expect(lines(src)).toEqual([1, 4]);
    const code = [
      'const IDS = ["map", "journal"];',
      "const a = <nav>{IDS.map((id) => <Tab key={id} className={id} label={t(`tab.${id}`)} />)}</nav>;",
      'const b = <nav>{IDS.map((id, i) => <b key={id}>{i}</b>)}</nav>;',
      'const c = IDS.forEach((id) => <b>{id}{id.length}</b>);',
    ];
    expect(lines(code)).toEqual([]);
  });

  it("sees through `as`, arrays and `?:` inside template text", () => {
    const src = [
      'const a = <p>{"Paused" as string}</p>;',
      'const b = <p>{["Open", x]}</p>;',
      "const c = <p>{`${n} ${",
      '  on ? "full" : "empty"',
      "}`}</p>;",
    ];
    expect(lines(src)).toEqual([1, 2, 4]);
    const code = [
      'const a = <p>{`${n} ${on ? t("a.full") : t("a.empty")}`}</p>;',
      'const b = <p>{[t("hud.a"), x]}</p>;',
      "const c = <p>{k as string}</p>;",
    ];
    expect(lines(code)).toEqual([]);
  });

  it("counts the text given to toast and notify, not its kind or its keys", () => {
    const src = [
      'toast("Saved");',
      'ctx.toast("system", "Contract taken", `+${n}\u00a0zł`);',
      'this.deps.notify("Level up");',
      'notify(on ? "Locked" : t("x"));',
      'const MSG = "Saved";',
      'toast("system", MSG);',
      'toast.success("Done");',
    ];
    expect(lines(src, "x.ts")).toEqual([1, 2, 3, 4, 5, 7]);
    const code = [
      'toast("system", t("world.interrupted"), `-${p}\u00a0zł`);',
      'ctx.toast("money", t("shop.toast.transfer"));',
      'notify("hud.saved");',
      'log("Saved");',
      'const KIND = "cyberware";',
      'toast(KIND, t("shop.toast.implanted"), text);',
      'const x = { toast(kind, title, text = "") { return [kind, title, text]; } };',
    ];
    expect(lines(code, "x.ts")).toEqual([]);
  });
});
