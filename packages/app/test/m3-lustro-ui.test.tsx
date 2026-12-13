// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KUROSAWA_SPOT } from "@seki/sim";
import { mountGame, run, sayAll, unmountGame } from "./game-ui";

/** Act II's key conversation through the dialogue UI (formerly e2e/m3-lustro.spec.ts, ADR-0046). */
afterEach(unmountGame);

describe("act II on the overpass in the game", () => {
  it("Kurosawa's deal on the overpass ends act II and Kagami's copy plays", () => {
    const g = mountGame({ seed: 11 });
    fireEvent.click(screen.getByRole("button", { name: "New Game" }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByTestId("hud")).toBeTruthy();

    // Straight to the last step of act II, after the "aya" ending, Kaito's job taken.
    run(() =>
      g.seki.jump({
        quests: { m0_first_contract: { status: "completed" }, m3_echo: { status: "completed" }, m3_lustro: { status: "active", stepIndex: 3 } },
        story: { choices: { case: "opened", name: "spoken", crash: "wheel", rooftop: "together", job: "taken", voice: "listened" }, ending: "aya", act2Ending: null, act3Ending: null },
        flags: ["act1_ending", "ending:aya", "kagami_job", "met_fixer", "met_ren", "recalled:last_call", "recalled:rooftop", "ren_trail", "reported_back", "seen:act2_opening"],
      }),
    );
    expect(g.seki.state().objective).toContain("Kurosawa from Kagami is waiting in the passage under Alchemia's front");

    // In the passage under Alchemia's front, next to him (ADR-0074 B1); a step streams the market in.
    run(() => {
      const p = { ...KUROSAWA_SPOT, x: KUROSAWA_SPOT.x + 1.5 };
      g.seki.teleport(p.x, p.z, Math.PI / 2, 0, p.y);
    });
    g.step(2);
    const prompt = () => screen.queryByTestId("prompt")?.textContent ?? "";
    for (let i = 0; i < 120 && !prompt().includes("Talk to Kurosawa"); i++) g.step(1);
    expect(prompt()).toContain("Talk to Kurosawa");
    g.step(1, { interact: true });

    const dialogue = () => screen.getByTestId("dialogue");
    // Kurosawa says his lines one at a time (ADR-0124): the whole step and its options once they are skipped.
    expect(within(dialogue()).queryByRole("group", { name: "Reply" })).toBeNull();
    sayAll();
    expect(dialogue().textContent).toContain("dział odzysku");
    expect(dialogue().textContent).toContain("przyjęła pani zlecenie");
    fireEvent.click(within(dialogue()).getByRole("button", { name: /Bierzcie Rena i archiwum/ }));
    sayAll();
    expect(dialogue().textContent).toContain("chip w białym etui");
    fireEvent.click(within(dialogue()).getByRole("button", { name: /End conversation/ }));
    g.step(2);

    expect(screen.getByText("End of Act II: Lustro")).toBeTruthy();
    expect(g.seki.state().flags).toEqual(expect.arrayContaining(["act2_ending", "ending:kagami"]));
    // The recording from Kagami plays on its own as a flashback.
    sayAll();
    expect(dialogue().textContent).toContain("Wszystko się zgadza.");
  });
});
