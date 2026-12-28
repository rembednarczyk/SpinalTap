def rep(f, pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(f,'w').write(s)
rep("packages/ui/src/menus/use-screen-nav.ts",[
(""" * whatever side it is on (G-2047).
 */"""," * whatever side it is on (G-2047). A list that scrolls inside the screen, marked `data-pad-list`, is\n * entered at what it shows: its other items have places too, over whatever stands around it.\n */"),
("""/** The region's buttons and fields the arrows go over. */""","""/** Is `el` scrolled out of a list (`data-pad-list`) that `focused` is outside of? Inside it the focus brings it in. */
const scrolledAway = (el: Element, focused: Element): boolean => {
  const list = el.closest("[data-pad-list]");
  if (!list || list.contains(focused)) return false;
  const { top, bottom } = list.getBoundingClientRect();
  const { y } = centre(el);
  return y < top || y > bottom;
};

/** The region's buttons and fields the arrows go over. */"""),
("""items.filter((el) => el !== focused && !focused.contains(el));""","""items.filter((el) => el !== focused && !focused.contains(el) && !scrolledAway(el, focused));"""),
])
rep("packages/ui/src/menus/settings-panel.tsx",[
("""<ul className="keys__list">""","""<ul className="keys__list" data-pad-list>"""),
])
rep("packages/ui/test/pad-menu-nav.test.tsx",[
("""import { nearestInDirection } from""","""import { moveFocus, nearestInDirection } from"""),
("""  it("walks the pause menu with""","""  it("enters a list that scrolls at what it shows, and goes on inside it past its edge", () => {
    const region = document.createElement("div");
    document.body.append(region);
    region.innerHTML = '<ul data-pad-list><button>0</button><button>1</button><button>2</button><button>3</button></ul><button>under</button><button>foot</button>';
    const place = (el: Element, x: number, top: number, bottom: number) => {
      el.getBoundingClientRect = () => ({ left: x - 20, right: x + 20, width: 40, top, bottom, height: bottom - top }) as DOMRect;
    };
    // The list shows 100-160: the keys 1 and 2. The key 0 lies over it, the key 3 between "under" and "foot".
    const [k0, k1, k2, k3, under, foot] = [...region.querySelectorAll("button")] as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    place(region.querySelector("ul")!, 300, 100, 160);
    [k0, k1, k2, k3].forEach((k, i) => place(k, 300, 70 + 60 * i - 20 * i, 90 + 60 * i - 20 * i));
    place(under, 300, 170, 180);
    place(foot, 300, 230, 250);
    const go = (from: HTMLElement, dir: "up" | "down") => {
      from.focus();
      moveFocus(region, from, dir);
      return document.activeElement?.textContent;
    };
    expect(go(foot, "up")).toBe("under");
    expect(go(under, "down")).toBe("foot");
    expect(go(under, "up")).toBe("2");
    expect(go(k1, "up")).toBe("0");
    expect(go(k2, "down")).toBe("under");
    region.remove();
  });

  it("walks the pause menu with"""),
])
rep("e2e/settings-nav.spec.ts",[
("""    const y = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2;
    };
""",""),
("Math.abs(y(el) - y(last)) < 4","el.parentElement === last.parentElement"),
("""      await page.evaluate(() => {
        document.querySelector<HTMLElement>("[role=tab]")!.click();
""","""      await page.evaluate(async () => {
        document.querySelector<HTMLElement>("[role=tab]")!.click();
        await new Promise((r) => setTimeout(r, 50));
"""),
])
