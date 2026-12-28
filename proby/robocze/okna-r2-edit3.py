import re
f="packages/ui/test/pad-menu-nav.test.tsx"
s=open(f).read()
a=s.index('  it("enters a list that scrolls'); b=s.index('  it("walks the pause menu with')
s=s[:a]+'''  it("enters a list that scrolls at what it shows, and goes on past its edge inside it", () => {
    const region = document.createElement("div");
    // The list shows 100-160, so the keys b and c; a, d and e are scrolled away, over what stands around it.
    region.innerHTML = "<button>head</button><ul data-pad-list><button>a</button><button>b</button><button>c</button><button>d</button><button>e</button></ul><button>reset</button><button>back</button>";
    document.body.append(region);
    const place = (el: Element, top: number, bottom: number) => {
      el.getBoundingClientRect = () => ({ left: 280, right: 320, width: 40, top, bottom, height: bottom - top }) as DOMRect;
    };
    place(region.querySelector("ul")!, 100, 160);
    const Y: Readonly<Record<string, number>> = { head: 60, a: 85, b: 120, c: 150, d: 185, e: 215, reset: 200, back: 240 };
    const buttons = [...region.querySelectorAll("button")];
    for (const el of buttons) place(el, Y[el.textContent]! - 10, Y[el.textContent]! + 10);
    const go = (from: string, dir: "up" | "down") => {
      const el = buttons.find((b) => b.textContent === from)!;
      el.focus();
      moveFocus(region, el, dir);
      return document.activeElement?.textContent;
    };
    expect([go("head", "down"), go("reset", "up"), go("reset", "down"), go("back", "up")]).toEqual(["b", "c", "back", "reset"]);
    expect([go("b", "up"), go("c", "down")]).toEqual(["a", "d"]);
    region.remove();
  });

'''+s[b:]
open(f,'w').write(s)
f="packages/persistence/test/indexed-db-recovery.test.ts"
s=open(f).read()
m='  it("the limit is ten seconds"'
assert s.count(m)==1
s=s.replace(m,'''  it("the open that fails after the limit leaves no rejection unhandled", async () => {
    const events = new EventTarget();
    const request = Object.create(IDBOpenDBRequest.prototype, {
      error: { value: new DOMException("Internal error opening backing store", "UnknownError") },
      addEventListener: { value: events.addEventListener.bind(events) },
      removeEventListener: { value: events.removeEventListener.bind(events) },
    }) as IDBOpenDBRequest;
    opens.mockImplementationOnce(() => request);
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const asked = expect(store().get("quick")).rejects.toMatchObject({ name: "TimeoutError" });
      await vi.advanceTimersByTimeAsync(OPEN_LIMIT_MS);
      await asked;
      events.dispatchEvent(new Event("error"));
      await turns();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

'''+m)
# one builder of a failing request for both
old='''const failingOpen = (name = "UnknownError") => (): IDBOpenDBRequest => {
  const events = new EventTarget();
  const request = Object.create(IDBOpenDBRequest.prototype, {
    error: { value: new DOMException("Internal error opening backing store", name) },
    addEventListener: { value: events.addEventListener.bind(events) },
    removeEventListener: { value: events.removeEventListener.bind(events) },
  }) as IDBOpenDBRequest;
  queueMicrotask(() => events.dispatchEvent(new Event("error")));
  return request;
};
'''
assert old in s
s=s.replace('/** An open that fails the way the browser\'s does: an error event on its request. */\n'+old,'''/** An open that fails the way the browser's does, an error event on its request, once `fail` is called. */
const openToFail = (name: string) => {
  const events = new EventTarget();
  const request = Object.create(IDBOpenDBRequest.prototype, {
    error: { value: new DOMException("Internal error opening backing store", name) },
    addEventListener: { value: events.addEventListener.bind(events) },
    removeEventListener: { value: events.removeEventListener.bind(events) },
  }) as IDBOpenDBRequest;
  return { request, fail: () => void events.dispatchEvent(new Event("error")) };
};
const failingOpen = (name = "UnknownError") => (): IDBOpenDBRequest => {
  const { request, fail } = openToFail(name);
  queueMicrotask(fail);
  return request;
};
''')
a=s.index('    const events = new EventTarget();\n    const request'); b=s.index('    opens.mockImplementationOnce(() => request);')
s=s[:a]+'    const { request, fail } = openToFail("UnknownError");\n'+s[b:]
s=s.replace('      events.dispatchEvent(new Event("error"));\n      await turns();','      fail();\n      await turns();')
open(f,'w').write(s)
