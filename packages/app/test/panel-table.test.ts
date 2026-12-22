import { afterEach, describe, expect, it, vi } from "vitest";
import { ACT_THREE_EPILOGUE, type AudioPort, type RenderPort, seenFlag } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore, patchUi } from "@seki/ui";
import { GameSession } from "../src/game-session";

/**
 * What each panel does to the running game, read off a session one panel at a time (H10): who has
 * the controls, whether the clock runs, what may open over it, the save, and what closes it.
 */

const render: RenderPort = {
  spawn() {},
  updateTransform() {},
  despawn() {},
  clear() {},
  setCameraMode() {},
  attachCamera() {},
  playEffect() {},
  setAppearance() {},
};
const silent: AudioPort = { play() {}, stopAll() {} };

const setup = () => {
  const ui = createUiStore();
  const session = new GameSession({ render, audio: silent, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 2024, now: () => new Date(2026, 10, 1, 20, 0), scenery: false });
  const view = session["view"];
  view.set("playing");
  return { session, ui, c: session["c"], view };
};
type Setup = ReturnType<typeof setup>;

const PANELS = ["dialogue", "shop", "loot", "character", "phone", "breach", "metro", "ride", "wait", "endScreen"] as const;
type Panel = (typeof PANELS)[number];

/** The panel's own word on whether it is up. */
const isUp = ({ c }: Setup, panel: Panel): boolean => {
  if (panel === "breach") return c.hack.breachOpen;
  if (panel === "ride") return c.metro.riding;
  return c[panel].isOpen;
};

/** The panel says it is up, and nothing else in the session has changed. */
const pretend = ({ c }: Setup, panel: Panel): void => {
  if (panel === "breach") vi.spyOn(c.hack, "breachOpen", "get").mockReturnValue(true);
  else if (panel === "ride") vi.spyOn(c.metro, "riding", "get").mockReturnValue(true);
  else vi.spyOn(c[panel] as { readonly isOpen: boolean }, "isOpen", "get").mockReturnValue(true);
};

/** Puts the panel up as the game does. */
const open = ({ session, c }: Setup, panel: Panel): void => {
  const by: Record<Panel, () => void> = {
    dialogue: () => c.dialogue.open("fixer"),
    shop: () => c.shop.open("clinic", "mori"),
    loot: () => c.loot.open("bag"),
    character: () => c.character.openCharacterScreen("inventory"),
    phone: () => c.phone.openPhone(),
    breach: () => c.hack.openBreach("terminal"),
    metro: () => c.metro.open("doki", false),
    ride: () => session.bus.emit("MetroDeparted", { from: "doki", to: "kanal", seconds: 30 }),
    wait: () => c.wait.openWait(),
    endScreen: () => {
      session.sim.enqueue({ type: "set-flag", flag: seenFlag(ACT_THREE_EPILOGUE) });
      session.sim.applyPendingCommands();
      c.endScreen.showIfDue();
    },
  };
  by[panel]();
};

/** What the game refuses, asked while a panel is up. */
const WHILE_UP: Record<string, (s: Setup) => boolean> = {
  "no control": ({ session }) => !session.inControl,
  "clock stands": ({ view }) => !view.running,
  "no character menu": ({ c, ui }) => {
    c.character.openCharacterScreen("inventory");
    const shut = ui.getState().characterTab === null;
    c.character.closeSilently();
    return shut;
  },
  "no kiosk": ({ c, ui }) => {
    c.metro.open("doki", false);
    const shut = ui.getState().metroMap === null;
    c.metro.closeSilently();
    return shut;
  },
  "no encounter": ({ session, c }) => {
    const talk = vi.spyOn(c.dialogue, "open").mockImplementation(() => {});
    session.bus.emit("EncounterStarted", { encounterId: "test", knot: "fixer", npcId: null });
    return talk.mock.calls.length === 0;
  },
  "no phone": ({ c, ui }) => {
    c.phone.openPhone();
    const shut = !ui.getState().phoneOpen;
    c.phone.closeSilently();
    return shut;
  },
  "no wait": ({ c, ui }) => {
    c.wait.openWait();
    const shut = ui.getState().wait === null;
    c.wait.closeSilently();
    return shut;
  },
  "banners wait": ({ c }) => {
    const sync = vi.spyOn(c.wave1, "sync");
    c.hud.sync();
    return sync.mock.lastCall![0].busy;
  },
  "no save": ({ c }) => !c.saves.canSave(),
  "no autosave": ({ c }) => !c.autosave["deps"].safe(),
  "no autosave in pause": (s) => {
    patchUi(s.ui, { screen: "paused" });
    const refused = !s.c.autosave["deps"].safe();
    patchUi(s.ui, { screen: "playing" });
    return refused;
  },
};

/** What takes a panel off the screen without the player. */
const CLOSED_BY: Record<string, (s: Setup) => void> = {
  "a load": ({ view }) => view.closePanels(),
  "another screen": ({ view }) => view.set("paused"),
  fire: ({ view }) => view.interruptDialogue(),
};

const row = (panel: string, cells: readonly string[]): string => [panel.padEnd(9), ...cells].join(" | ").trimEnd();
const line = (panel: string, columns: readonly string[], marks: readonly boolean[]): string => row(panel, columns.map((c, i) => (marks[i] ? "x" : ".").padEnd(c.length)));

afterEach(() => vi.restoreAllMocks());

describe("panels of the session, one at a time (H10)", () => {
  it("with no panel up the player has the game: everything opens, saves and runs", () => {
    const s = setup();
    expect(Object.entries(WHILE_UP).filter(([, refused]) => refused(s)).map(([name]) => name)).toEqual([]);
  });

  it("what the game refuses while a panel is up", () => {
    const s = setup();
    const columns = Object.keys(WHILE_UP);
    const table = PANELS.map((panel) => {
      const marks = columns.map((name) => {
        pretend(s, panel);
        const refused = WHILE_UP[name]!(s);
        vi.restoreAllMocks();
        return refused;
      });
      return line(panel, columns, marks);
    });
    expect([row("", columns), ...table]).toEqual([
      "          | no control | clock stands | no character menu | no kiosk | no encounter | no phone | no wait | banners wait | no save | no autosave | no autosave in pause",
      "dialogue  | x          | .            | x                 | x        | x            | x        | x       | x            | x       | x           | x",
      "shop      | x          | .            | x                 | x        | x            | x        | x       | x            | x       | x           | x",
      "loot      | x          | .            | x                 | x        | x            | x        | x       | x            | x       | x           | x",
      "character | x          | x            | .                 | .        | .            | x        | x       | .            | .       | x           | .",
      "phone     | x          | .            | .                 | .        | .            | .        | x       | x            | .       | x           | .",
      "breach    | x          | .            | .                 | .        | .            | x        | x       | x            | .       | x           | .",
      "metro     | x          | .            | x                 | x        | x            | x        | x       | x            | x       | x           | x",
      "ride      | x          | .            | x                 | x        | x            | x        | x       | .            | x       | x           | x",
      "wait      | x          | x            | .                 | .        | .            | .        | .       | x            | .       | x           | .",
      "endScreen | x          | x            | x                 | x        | x            | x        | x       | x            | .       | x           | .",
    ]);
  });

  // The end screen stays through a load (G-1877) and the metro's kiosk under fire (G-1952): the game as it is, not as it should be.
  it("what closes a panel without the player", () => {
    const columns = Object.keys(CLOSED_BY);
    // One session a column (a session is the test's cost); what stays up is put away before the next panel, the end screen last.
    const closed = columns.map((name) => {
      const s = setup();
      return PANELS.map((panel) => {
        open(s, panel);
        expect(PANELS.filter((p) => isUp(s, p)), "up, alone").toEqual([panel]);
        CLOSED_BY[name]!(s);
        const gone = !isUp(s, panel);
        s.view.closePanels();
        s.c.metro.reset();
        s.view.set("playing");
        return gone;
      });
    });
    const table = PANELS.map((panel, i) => line(panel, columns, closed.map((column) => column[i]!)));
    expect([row("", columns), ...table]).toEqual([
      "          | a load | another screen | fire",
      "dialogue  | x      | .              | x",
      "shop      | x      | .              | x",
      "loot      | x      | .              | x",
      "character | x      | x              | .",
      "phone     | x      | .              | .",
      "breach    | x      | .              | .",
      "metro     | x      | .              | .",
      "ride      | .      | .              | .",
      "wait      | x      | x              | .",
      "endScreen | .      | .              | .",
    ]);
  });
});
