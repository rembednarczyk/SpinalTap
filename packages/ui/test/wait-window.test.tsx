// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type ForecastHourVm, type ForecastVm, GameUi, type UiIntents, type UiState, type WaitVm, createUiStore } from "../src";
import { clampWaitHours, ticksFrom, waitEnd } from "../src/wait/wait-end";

/** Waiting: the window's slider, the time it ends (past midnight), its keys, and the pause menu's entry. */

const intents = () => {
  const fns = new Map<PropertyKey, ReturnType<typeof vi.fn>>();
  return new Proxy({}, { get: (_, k) => fns.get(k) ?? fns.set(k, vi.fn()).get(k) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

const H = 3600;
/** 22:30 of day 2. */
const LATE = 86_400 + 22 * H + 30 * 60;
/** The window at a clock, a clear night ahead unless the test gives its own forecast. */
const waitAt = (clockSeconds: number, forecast: Partial<ForecastVm> = {}): WaitVm => {
  const until = clockSeconds + 24 * H;
  const clear: ForecastHourVm = { weather: "clear", until, open: true, sight: 100, hearing: 100 };
  return { clockSeconds, forecast: { spells: [{ weather: "clear", from: clockSeconds, to: until }], cover: [], hours: Array.from({ length: 24 }, () => clear), ...forecast } };
};
const CONTROLS = [{ action: "wait", label: "Wait", codes: ["KeyL"] }];

const mount = (state: Partial<UiState> = {}) => {
  const store = createUiStore({ screen: "playing", controls: CONTROLS, ...state });
  const i = intents();
  render(<GameUi store={store} intents={i} />);
  return { store, i };
};

const slider = () => screen.getByRole("slider", { name: "Hours to wait" }) as HTMLInputElement;
const until = () => screen.getByTestId("wait-until").textContent;
const key = (code: string) => fireEvent.keyDown(window, { code });

afterEach(cleanup);

describe("the end of the wait", () => {
  it("adds whole hours, past midnight onto the next day", () => {
    expect(waitEnd(LATE, 1)).toEqual({ time: "23:30", day: 2 });
    expect(waitEnd(LATE, 2)).toEqual({ time: "00:30", day: 3 });
    expect(waitEnd(LATE, 24)).toEqual({ time: "22:30", day: 3 });
    expect(waitEnd(0, 5)).toEqual({ time: "05:00", day: 1 });
  });

  it("keeps the hours whole and within 1 to 24", () => {
    expect([0, 1, 2.6, 24, 99, -3, Number.NaN].map(clampWaitHours)).toEqual([1, 1, 3, 24, 24, 1, 1]);
  });
});

describe("the wait window", () => {
  it("opens on one hour and shows the end as the slider moves", () => {
    mount({ wait: waitAt(LATE) });
    expect(screen.getByTestId("wait-window")).toBeTruthy();
    expect(screen.getByText("Now 22:30, day 2")).toBeTruthy();
    expect(slider().value).toBe("1");
    expect(slider().min).toBe("1");
    expect(slider().max).toBe("24");
    expect(until()).toBe("You will be done at 23:30, day 2");
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(screen.getByTestId("wait-hours").textContent).toBe("3 hours");
    expect(until()).toBe("You will be done at 01:30, day 3");
  });

  it("the touch buttons step an hour and stop at the ends", () => {
    mount({ wait: waitAt(LATE) });
    const less = screen.getByRole("button", { name: "One hour less" }) as HTMLButtonElement;
    const more = screen.getByRole("button", { name: "One hour more" }) as HTMLButtonElement;
    expect(less.disabled).toBe(true);
    fireEvent.click(more);
    expect(slider().value).toBe("2");
    fireEvent.change(slider(), { target: { value: "24" } });
    expect(more.disabled).toBe(true);
    fireEvent.click(less);
    expect(slider().value).toBe("23");
  });

  it("Wait asks for the chosen hours, Cancel closes", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    fireEvent.change(slider(), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Wait" }));
    expect(i.waitHours).toHaveBeenCalledWith(3);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(i.closeWait).toHaveBeenCalledTimes(1);
  });

  it("arrows change the hours, Enter waits once, Esc closes", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    key("ArrowRight");
    key("ArrowUp");
    key("ArrowRight");
    key("ArrowLeft");
    expect(slider().value).toBe("3");
    key("ArrowDown");
    key("ArrowDown");
    key("ArrowDown");
    expect(slider().value).toBe("1");
    key("ArrowRight");
    key("Enter");
    expect(i.waitHours).toHaveBeenCalledTimes(1);
    expect(i.waitHours).toHaveBeenCalledWith(2);
    key("Escape");
    expect(i.closeWait).toHaveBeenCalledTimes(1);
  });

  it("Enter presses the focused button and nothing else: Cancel cancels, a step steps, Wait waits once (G-1956)", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    /** Enter as the browser sends it: the button's own click follows unless the window takes the key. */
    const enter = (name: string, code = "Enter") => {
      const button = screen.getByRole("button", { name });
      button.focus();
      if (fireEvent.keyDown(button, { code })) fireEvent.click(button);
    };
    enter("One hour more");
    enter("One hour more", "NumpadEnter");
    expect(slider().value).toBe("3");
    enter("One hour less");
    expect(slider().value).toBe("2");
    expect(i.waitHours).not.toHaveBeenCalled();
    enter("Cancel");
    expect(i.closeWait).toHaveBeenCalledTimes(1);
    expect(i.waitHours).not.toHaveBeenCalled();
    enter("Wait");
    expect(i.waitHours).toHaveBeenCalledTimes(1);
    expect(i.waitHours).toHaveBeenLastCalledWith(2);
    // On the slider Enter waits, as with nothing in focus.
    slider().focus();
    fireEvent.keyDown(slider(), { code: "Enter" });
    expect(i.waitHours).toHaveBeenCalledTimes(2);
    expect(i.closeWait).toHaveBeenCalledTimes(1);
  });

  /** A click as the browser makes it: the press focuses the button unless the window keeps the focus. */
  const click = (name: string, release = true) => {
    const button = screen.getByRole("button", { name });
    if (fireEvent.mouseDown(button)) button.focus();
    if (release) fireEvent.click(button);
  };

  it("Enter after clicks on + waits the hours chosen, and Tab to + and Enter adds one (G-1956)", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    for (let n = 0; n < 3; n++) click("One hour more");
    expect(slider().value).toBe("4");
    key("Enter");
    expect(slider().value).toBe("4");
    expect(i.waitHours).toHaveBeenCalledTimes(1);
    expect(i.waitHours).toHaveBeenLastCalledWith(4);
    click("One hour less");
    key("Enter");
    expect(i.waitHours).toHaveBeenLastCalledWith(3);
    // The focus of the keyboard: the button it stands on is what Enter presses.
    screen.getByRole("button", { name: "One hour more" }).focus();
    key("Enter");
    expect(slider().value).toBe("4");
    expect(i.waitHours).toHaveBeenCalledTimes(2);
  });

  it("a press let go off Cancel does not make Enter cancel, and the slider still takes the mouse (G-1956)", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    click("Cancel", false);
    key("Enter");
    expect(i.closeWait).not.toHaveBeenCalled();
    expect(i.waitHours).toHaveBeenCalledTimes(1);
    // Its drag is the browser's default action.
    expect(fireEvent.mouseDown(slider())).toBe(true);
  });

  it("the pad's A on Cancel cancels: an Enter sent to the window, with no default action (G-1956)", () => {
    const { i } = mount({ wait: waitAt(LATE) });
    screen.getByRole("button", { name: "Cancel" }).focus();
    key("Enter");
    expect(i.closeWait).toHaveBeenCalledTimes(1);
    expect(i.waitHours).not.toHaveBeenCalled();
  });

  it("starts from one hour again at every opening", () => {
    const { store } = mount({ wait: waitAt(LATE) });
    key("ArrowRight");
    expect(slider().value).toBe("2");
    act(() => store.setState({ wait: null }));
    expect(screen.queryByTestId("wait-window")).toBeNull();
    act(() => store.setState({ wait: waitAt(0) }));
    expect(slider().value).toBe("1");
    expect(until()).toBe("You will be done at 01:00, day 1");
  });

  it("the bound key opens it and closes it; a rebound key moves with the binding", () => {
    const { i, store } = mount();
    key("KeyL");
    expect(i.openWait).toHaveBeenCalledTimes(1);
    act(() => store.setState({ wait: waitAt(LATE) }));
    key("KeyL");
    expect(i.closeWait).toHaveBeenCalledTimes(1);
    act(() => store.setState({ wait: null, controls: [{ action: "wait", label: "Wait", codes: ["KeyU"] }] }));
    key("KeyL");
    expect(i.openWait).toHaveBeenCalledTimes(1);
    key("KeyU");
    expect(i.openWait).toHaveBeenCalledTimes(2);
  });

  it("in Polish: the hours' plural and the end", () => {
    mount({ wait: waitAt(LATE), settings: { ...DEFAULT_SETTINGS, locale: "pl" } });
    fireEvent.change(sliderPl(), { target: { value: "5" } });
    expect(screen.getByTestId("wait-hours").textContent).toBe("5 godzin");
    expect(until()).toBe("Skończysz o 03:30, dzień 3");
    fireEvent.change(sliderPl(), { target: { value: "2" } });
    expect(screen.getByTestId("wait-hours").textContent).toBe("2 godziny");
    expect(screen.getByRole("button", { name: "Czekaj" })).toBeTruthy();
  });
});

describe("the forecast in the wait window (ADR-0137)", () => {
  /** 22:30: drizzle for an hour and a half, fog to 09:00, then an overcast sky to the end. */
  const FOG = LATE + 1.5 * H;
  const OVER = LATE + 10.5 * H;
  const hourAt = (n: number): ForecastHourVm =>
    n * H < 1.5 * H
      ? { weather: "drizzle", until: FOG, open: false, sight: 100, hearing: 85 }
      : n * H < 10.5 * H
        ? { weather: "fog", until: OVER, open: false, sight: 52, hearing: 100 }
        : { weather: "overcast", until: LATE + 24 * H, open: true, sight: 100, hearing: 100 };
  const night = waitAt(LATE, {
    spells: [
      { weather: "drizzle", from: LATE, to: FOG },
      { weather: "fog", from: FOG, to: OVER },
      { weather: "overcast", from: OVER, to: LATE + 24 * H },
    ],
    cover: [{ from: FOG, to: OVER }],
    hours: Array.from({ length: 24 }, (_, i) => hourAt(i + 1)),
  });
  const row = () => screen.getByTestId("wait-weather").textContent;
  const mark = () => Number.parseFloat(screen.getByTestId("wait-mark").style.left);
  const pick = (hours: number) => fireEvent.change(slider(), { target: { value: String(hours) } });

  it("the slider, the buttons and the arrows move the mark and the words together", () => {
    mount({ wait: night });
    expect(row()).toBe("23:30: drizzle until 00:00guards' sight 100% · hearing 85%");
    expect(mark()).toBeCloseTo(100 / 24);
    key("ArrowRight");
    expect(row()).toBe("00:30: fog until 09:00guards' sight 52% · hearing 100%");
    expect(mark()).toBeCloseTo(200 / 24);
    pick(12);
    expect(row()).toBe("10:30: overcast until at least 22:30guards' sight 100% · hearing 100%");
    expect(mark()).toBeCloseTo(50);
    fireEvent.click(screen.getByRole("button", { name: "One hour less" }));
    expect(mark()).toBeCloseTo(1100 / 24);
    // The longest wait: what comes after the forecast is not known.
    pick(24);
    expect(row()).toBe("22:30: overcastguards' sight 100% · hearing 100%");
    expect(mark()).toBeCloseTo(100);
  });

  describe("the strip under a finger or the mouse", () => {
    /** The strip 480 px wide from x = 100: 20 px an hour. */
    const strip = () => {
      const e = screen.getByTestId("wait-strip");
      e.getBoundingClientRect = () => ({ left: 100, width: 480 }) as DOMRect;
      return e;
    };
    const at = (clientX: number, pointerId = 1) => ({ clientX, pointerId, button: 0 });

    it("a press picks the nearest whole hour, 1 and 24 at the ends", () => {
      const { i } = mount({ wait: night });
      const s = strip();
      const picked = [100, 129, 131, 289, 291, 309, 311, 569, 580, 700, 0].map((x) => {
        fireEvent.pointerDown(s, at(x));
        fireEvent.pointerUp(s, at(x));
        return Number(slider().value);
      });
      expect(picked).toEqual([1, 1, 2, 9, 10, 10, 11, 23, 24, 24, 1]);
      fireEvent.pointerDown(s, at(300));
      expect(row()).toBe("08:30: fog until 09:00guards' sight 52% · hearing 100%");
      expect(mark()).toBeCloseTo(1000 / 24);
      key("Enter");
      expect(i.waitHours).toHaveBeenCalledWith(10);
    });

    it("follows the finger until it is up or lost, and no other finger", () => {
      mount({ wait: night });
      const s = strip();
      const value = () => Number(slider().value);
      fireEvent.pointerMove(s, at(300));
      expect(value()).toBe(1);
      fireEvent.pointerDown(s, at(200));
      fireEvent.pointerMove(s, at(300));
      expect(value()).toBe(10);
      fireEvent.pointerDown(s, at(500, 2));
      fireEvent.pointerMove(s, at(500, 2));
      fireEvent.pointerUp(s, at(500, 2));
      expect(value()).toBe(10);
      fireEvent.pointerMove(s, at(340));
      expect(value()).toBe(12);
      fireEvent.pointerUp(s, at(340));
      fireEvent.pointerMove(s, at(200));
      expect(value()).toBe(12);
      fireEvent.pointerDown(s, at(200));
      fireEvent.pointerCancel(s, at(200));
      fireEvent.pointerMove(s, at(300));
      expect(value()).toBe(5);
    });

    it("leaves the right button alone", () => {
      mount({ wait: night });
      fireEvent.pointerDown(strip(), { ...at(300), button: 2 });
      expect(slider().value).toBe("1");
    });
  });

  it("marks midnight, six, noon and eighteen on the strip, wherever the clock stands", () => {
    const ticks = (clock: number) => ticksFrom(clock).map((t) => (t - clock) / H);
    expect(ticks(LATE)).toEqual([1.5, 7.5, 13.5, 19.5]);
    // On the hour itself both ends of the strip carry a mark.
    expect(ticks(86_400 + 6 * H)).toEqual([0, 6, 12, 18, 24]);
    expect(ticks(6 * H + 1)[0]).toBeCloseTo(6);
    expect(ticks(6 * H + 1)).toHaveLength(4);
    mount({ wait: night });
    expect([...document.querySelectorAll<HTMLElement>(".forecast__time")].map((e) => [e.textContent, Number.parseFloat(e.style.left)])).toEqual([
      ["00:00", 6.25],
      ["06:00", 31.25],
      ["12:00", 56.25],
      ["18:00", 81.25],
    ]);
    expect(document.querySelectorAll(".forecast__tick")).toHaveLength(4);
  });

  it("says what the line under the strip means", () => {
    const { store } = mount({ wait: night });
    expect(screen.getByText("guards see or hear less")).toBeTruthy();
    act(() => store.setState({ settings: { ...DEFAULT_SETTINGS, locale: "pl" } }));
    expect(screen.getByText("strażnicy słabiej widzą lub słyszą")).toBeTruthy();
  });

  it("draws the weathers and the cover to the hours, and names them for a screen reader", () => {
    mount({ wait: night });
    const strip = screen.getByRole("img", { name: "Weather for the next 24 hours: 22:30 drizzle, 00:00 fog, 09:00 overcast" });
    const at = (cls: string) => [...strip.querySelectorAll<HTMLElement>(cls)].map((e) => [e.style.left, e.style.width].map((v) => Number(Number.parseFloat(v).toFixed(2))));
    expect(at(".forecast__spell")).toEqual([
      [0, 6.25],
      [6.25, 37.5],
      [43.75, 56.25],
    ]);
    expect(at(".forecast__cover")).toEqual([[6.25, 37.5]]);
  });

  it("marks a sense at 70% of its range or less, sight and hearing alike", () => {
    const hour = (sight: number, hearing: number): ForecastHourVm => ({ weather: "fog", until: OVER, open: false, sight, hearing });
    const pairs = [hour(71, 71), hour(70, 71), hour(71, 70), hour(69, 69)];
    mount({ wait: waitAt(LATE, { hours: pairs }) });
    const dull = () => [...document.querySelectorAll(".forecast__sense--dull")].map((e) => e.textContent);
    expect(dull()).toEqual([]);
    key("ArrowRight");
    expect(dull()).toEqual(["guards' sight 70%"]);
    key("ArrowRight");
    expect(dull()).toEqual(["hearing 70%"]);
    key("ArrowRight");
    expect(dull()).toEqual(["guards' sight 69%", "hearing 69%"]);
  });

  it("in Polish: the heading, the weather, its end and the senses", () => {
    mount({ wait: night, settings: { ...DEFAULT_SETTINGS, locale: "pl" } });
    expect(screen.getByRole("heading", { name: "Prognoza" })).toBeTruthy();
    key("ArrowRight");
    expect(row()).toBe("00:30: mgła do 09:00wzrok strażników 52% · słuch 100%");
    fireEvent.change(sliderPl(), { target: { value: "12" } });
    expect(row()).toBe("10:30: pochmurno co najmniej do 22:30wzrok strażników 100% · słuch 100%");
  });
});

const sliderPl = () => screen.getByRole("slider", { name: "Ile godzin czekać" }) as HTMLInputElement;

describe("the pause menu's Wait", () => {
  it("opens the window when waiting is allowed", () => {
    const { i } = mount({ screen: "paused" });
    const wait = screen.getByRole("button", { name: "Wait" }) as HTMLButtonElement;
    expect(wait.disabled).toBe(false);
    expect(screen.queryByTestId("wait-reason")).toBeNull();
    fireEvent.click(wait);
    expect(i.openWait).toHaveBeenCalledTimes(1);
  });

  it("is off with a short reason in a fight, an alarm, a pursuit or a gang's warning", () => {
    const { i, store } = mount({ screen: "paused", waitBlocked: "combat" });
    const wait = screen.getByRole("button", { name: "Wait" }) as HTMLButtonElement;
    expect(wait.disabled).toBe(true);
    expect(screen.getByTestId("wait-reason").textContent).toBe("Not in a fight.");
    expect(wait.getAttribute("aria-describedby")).toBe("pause-wait-reason");
    fireEvent.click(wait);
    expect(i.openWait).not.toHaveBeenCalled();
    act(() => store.setState({ waitBlocked: "wanted" }));
    expect(screen.getByTestId("wait-reason").textContent).toBe("Not while you are hunted.");
    act(() => store.setState({ waitBlocked: "alarm" }));
    expect(screen.getByTestId("wait-reason").textContent).toBe("Not with the alarm raised.");
    act(() => store.setState({ waitBlocked: "warned" }));
    expect(screen.getByTestId("wait-reason").textContent).toBe("Not with a gang warning you: put the weapon away or walk off.");
  });

  it("is off with Tessen's squad after her (ADR-0082, 17.11), in English and in Polish", () => {
    const { store } = mount({ screen: "paused", waitBlocked: "hunt" });
    expect((screen.getByRole("button", { name: "Wait" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("wait-reason").textContent).toBe("Not with a Tessen squad on your trail.");
    act(() => store.setState({ settings: { ...DEFAULT_SETTINGS, locale: "pl" } }));
    expect(screen.getByTestId("wait-reason").textContent).toBe("Nie, gdy oddział Tessen jest na twoim tropie.");
  });

  it("the window's key does nothing in the pause menu", () => {
    const { i } = mount({ screen: "paused" });
    key("KeyL");
    expect(i.openWait).not.toHaveBeenCalled();
  });
});
