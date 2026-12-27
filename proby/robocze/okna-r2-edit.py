import sys
def rep(f, pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(f,'w').write(s)
rep("packages/ui/src/menus/use-screen-nav.ts",[
(""" * last one in the document wins, so a sheet over its tab takes them first.
 */""",""" * last one in the document wins, so a sheet over its tab takes them first. A button alone in a row
 * as wide as the list, marked `data-pad-row`, stands in every column of it: up and down stop there
 * whatever side it is on (G-2047).
 */"""),
("""interface Box {
  readonly x: number;
  readonly y: number;
}

const centre = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
""","""interface Box {
  readonly x: number;
  readonly y: number;
  /** Left and right end of the row it has to itself (`data-pad-row`): up and down, it is anywhere on it. */
  readonly row?: readonly [number, number];
}

const centre = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  const row = el.closest("[data-pad-row]")?.getBoundingClientRect();
  return row ? { ...at, row: [row.left, row.right] } : at;
};

/** How far apart two boxes stand sideways: their centres, a row of its own counted from its nearest end. */
const sideways = (a: Box, b: Box): number => {
  const [aLeft, aRight] = a.row ?? [a.x, a.x];
  const [bLeft, bRight] = b.row ?? [b.x, b.x];
  return Math.max(0, bLeft - aRight, aLeft - bRight);
};
"""),
("""    const across = Math.abs(dir === "left" || dir === "right" ? dy : dx);
""","""    const across = dir === "left" || dir === "right" ? Math.abs(dy) : sideways(from, c);
"""),
])
rep("packages/ui/src/menus/settings-panel.tsx",[
("""<div className="settings__note" data-testid="settings-reload" ref={ref}>""","""<div className="settings__note" data-testid="settings-reload" data-pad-row ref={ref}>"""),
])
rep("packages/ui/src/hud/contract-card.tsx",[
("""import { useEffect, useRef } from "react";""","""import { useEffect, useRef, useSyncExternalStore } from "react";"""),
("""/**
 * Closes the card once it was in sight for its time. A window over it, a conversation, the character menu and the pause
 * stop the time, and it goes on from there (G-2019): the last two take the card down, so the time is kept apart from it,
 * in a component that is always there.
 */
""","""const onPageSeen = (changed: () => void) => {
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
"""),
("""  const seen = useUi((s) => s.debrief !== null""","""  const pageSeen = useSyncExternalStore(onPageSeen, isPageSeen);
  const uncovered = useUi((s) => s.debrief !== null"""),
("""  const intents = useContractIntents();
  const left = useRef(CARD_MS);""","""  const seen = uncovered && pageSeen;
  const intents = useContractIntents();
  const left = useRef(CARD_MS);"""),
])
rep("packages/ui/test/debrief-time.test.tsx",[
("""  it("the metro ride leaves""","""  it("a page in the background (a phone that switched apps) stops it, and it goes on from there", () => {
    const seen = vi.spyOn(document, "visibilityState", "get");
    const page = (state: DocumentVisibilityState) => {
      seen.mockReturnValue(state);
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    };
    try {
      pass(10_000);
      page("hidden");
      pass(60_000);
      expect(up()).toBe(true);
      page("visible");
      pass(SHOWN - 10_000 - 1);
      expect(up()).toBe(true);
      pass(1);
      expect(up()).toBe(false);
    } finally {
      seen.mockRestore();
    }
  });

  it("the metro ride leaves"""),
])
rep("packages/ui/test/pad-menu-nav.test.tsx",[
("""  it("walks the pause menu with""","""  // The places of G-2047 in Chromium at 1280 × 720: the button at the list's left edge, the settings' controls in their column.
  it("stops at a button with a row of its own, whatever side it is on, both ways", () => {
    const textures = [{ x: 642, y: 36 }, { x: 724, y: 36 }];
    const reload = { x: 535, y: 156, row: [445, 835] } as const;
    const slider = { x: 688, y: 205 };
    const tab = { x: 577, y: -87 };
    const all = [tab, ...textures, reload, slider];
    for (const t of textures) expect(all[nearestInDirection(t, all, "down")]).toBe(reload);
    expect(all[nearestInDirection(slider, all, "up")]).toBe(reload);
    expect(all[nearestInDirection(reload, all, "up")]).toBe(textures[0]);
    expect(all[nearestInDirection(reload, all, "down")]).toBe(slider);
    // Beside the row, not on it: as far as its end, in the cone up to there and no further.
    const beside = (x: number) => nearestInDirection({ x, y: 100 }, [reload], "down");
    expect([beside(835 + 55), beside(835 + 57), beside(445 - 55), beside(445 - 57)]).toEqual([0, -1, 0, -1]);
    // Left and right go by the button itself.
    expect(nearestInDirection({ x: 600, y: 156 }, [reload], "right")).toBe(-1);
    expect(nearestInDirection({ x: 600, y: 156 }, [reload], "left")).toBe(0);
  });

  it("walks the pause menu with"""),
])
