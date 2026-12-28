import { describe, expect, it } from "vitest";
import { type DomainState, type GameCommand, KAITO_PISTOL_FLAG, M0_TARGET_TAG, createDomainState, killedFlag } from "@seki/core";
import { InkCompileError, NarrativeRuntime, STORY_SOURCE, STORY_SOURCES, compileInk } from "../src";

/** The Polish story by default; a language asked for plays both sources (ADR-0056). */
const setup = (locale?: "pl" | "en") => {
  const commands: GameCommand[] = [];
  const runtime = locale ? new NarrativeRuntime(STORY_SOURCES, (c) => commands.push(c), { locale }) : new NarrativeRuntime(STORY_SOURCE, (c) => commands.push(c));
  return { runtime, commands };
};

const atStep = (stepIndex: number, patch: Partial<DomainState> = {}): DomainState => ({
  ...createDomainState(),
  quests: { m0_first_contract: { status: "active", stepIndex } },
  ...patch,
});

describe("ink content", () => {
  it("compiles without errors", () => {
    expect(() => compileInk(STORY_SOURCE)).not.toThrow();
  });

  it("reports compile errors", () => {
    expect(() => compileInk("=== a ===\n-> nowhere")).toThrow(InkCompileError);
  });
});

describe("fixer conversation", () => {
  it("first meeting: names Seki, gives the contract and raises met_fixer", () => {
    const { runtime, commands } = setup();
    let view = runtime.start("fixer", createDomainState());
    expect(view.lines[0]).toEqual({ speaker: "Kaito", text: "No proszę. Chodzący trup z wraku na Krakowskim." });
    expect(view.choices.map((c) => c.text)).toEqual(["Kim jesteś?", "Co mi się stało?"]);

    view = runtime.choose(0);
    expect(view.lines[0]?.speaker).toBe("speaker.you");
    expect(view.choices).toHaveLength(2);

    view = runtime.choose(0);
    expect(view.lines[0]).toEqual({ speaker: "Seki Senshi", text: "Niech będzie. Na razie." });
    // Kaito hands over the pistol with the job (decision of 5.12), then sends her back to the bar.
    expect(view.lines.some((l) => l.speaker === "Kaito" && l.text.startsWith("Unity-9."))).toBe(true);
    expect(view.ended).toBe(false);
    view = runtime.choose(0);
    expect(view.lines[0]).toEqual({ speaker: "Seki Senshi", text: "Biorę. Leży w dłoni, jakby pamiętała moją rękę." });
    expect(view.ended).toBe(true);
    expect(commands).toEqual([
      { type: "set-alias", alias: "Seki Senshi" },
      { type: "change-reputation", faction: "fixers", delta: 5 },
      { type: "set-flag", flag: "met_fixer" },
    ]);
  });

  it("first meeting happens at the Neon Koi counter and sends her back there (G-034)", () => {
    const { runtime } = setup();
    const lines: string[] = [];
    let view = runtime.start("fixer", atStep(0));
    for (let guard = 0; guard < 10; guard++) {
      lines.push(...view.lines.map((l) => `${l.speaker ?? ""}: ${l.text}`));
      if (view.ended) break;
      view = runtime.choose(0);
    }
    const all = lines.join("\n");
    expect(all).toContain("nad ladą");
    expect(all).toContain("wróć tutaj, do Neon Koi");
    expect(all).not.toContain("fotel");
    expect(lines.some((l) => l.startsWith("Doktor Mori:"))).toBe(false);
  });

  it("before the first meeting Mori sends her from the clinic to Kaito at Neon Koi (G-034)", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("mori", atStep(0));
    const all = view.lines.map((l) => l.text).join("\n");
    expect(all).toContain("Biała lampa pod sufitem");
    expect(all).toContain("Czeka na ciebie w Neon Koi");
    // The talk comes first, the clinic's shelves are one of its lines.
    expect(view.choices.map((c) => c.tone)).toEqual(["main", "leave"]);
    expect(commands).toEqual([]);
  });

  it.each([
    ["ume", "Neon Koi"],
    ["koi_barman", "przy ladzie"],
  ])("before the first meeting %s points to Kaito at the bar, not in the clinic (G-034)", (knot, where) => {
    const { runtime } = setup();
    const all = runtime
      .start(knot, atStep(0))
      .lines.map((l) => l.text)
      .join("\n");
    expect(all).toContain(where);
    expect(all).not.toContain("Klinika jest");
    expect(all).not.toContain("Nie było go całą noc. Siedział u Moriego");
  });

  it("refusing the name still sets the alias but skips the reputation bonus", () => {
    const { runtime, commands } = setup();
    runtime.start("fixer", createDomainState());
    runtime.choose(1);
    runtime.choose(1);
    runtime.choose(1);
    expect(commands.map((c) => c.type)).toEqual(["set-alias", "set-flag"]);
  });

  it.each(["pl", "en"] as const)("either answer to Kaito's pistol ends the first meeting with met_fixer (%s)", (language) => {
    const texts: string[][] = [];
    for (const answer of [0, 1]) {
      const { runtime, commands } = setup(language);
      runtime.start("fixer", createDomainState());
      runtime.choose(0);
      let view = runtime.choose(0);
      expect(view.choices).toHaveLength(2);
      view = runtime.choose(answer);
      expect(view.ended).toBe(true);
      expect(commands.at(-1)).toEqual({ type: "set-flag", flag: "met_fixer" });
      texts.push(view.lines.map((l) => l.text));
    }
    // The two answers differ, and both end on the way back to the bar.
    expect(texts[0]?.[0]).not.toBe(texts[1]?.[0]);
    for (const t of texts) expect(t.at(-1)).toBe(language === "pl" ? "Potem wróć tutaj, do Neon Koi. Będę przy ladzie." : "Then come back here, to the Neon Koi. I'll be at the bar.");
  });

  it("while the contract is open, Kaito sends her to the alley", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("fixer", atStep(1));
    expect(view.lines[0]?.text).toContain("Kurier dalej oddycha");
    expect(runtime.choose(1).ended).toBe(true);
    expect(commands).toEqual([]);
  });

  it("payday raises reported_back and costs standing with Hebi", () => {
    const { runtime, commands } = setup();
    runtime.start("fixer", atStep(2, { flags: ["met_fixer", killedFlag(M0_TARGET_TAG)] }));
    const view = runtime.choose(0);
    expect(view.ended).toBe(true);
    expect(commands).toEqual([
      { type: "change-reputation", faction: "fixers", delta: 5 },
      { type: "change-reputation", faction: "hebi", delta: -15 },
      { type: "set-flag", flag: "reported_back" },
    ]);
  });

  it("at payday Kaito minds the pistol he took off the pay, only when he gave it", () => {
    for (const language of ["pl", "en"] as const) {
      const said = (flags: string[]): string[] => {
        const { runtime } = setup(language);
        runtime.start("fixer", atStep(2, { flags }));
        return runtime.choose(1).lines.map((l) => l.text);
      };
      const minus = language === "pl" ? "Minus pistolet. Mówiłem, że liczę." : "Minus the gun. I told you I count.";
      expect(said(["met_fixer", killedFlag(M0_TARGET_TAG), KAITO_PISTOL_FLAG])).toContain(minus);
      expect(said(["met_fixer", killedFlag(M0_TARGET_TAG)])).not.toContain(minus);
    }
  });

  it("after the quest, Kaito uses the alias when offering more work", () => {
    const { runtime } = setup();
    const domain = createDomainState();
    const view = runtime.start("fixer", {
      ...domain,
      quests: { m0_first_contract: { status: "completed" } },
      character: { ...domain.character, alias: "Seki Senshi" },
      contracts: { active: null, completed: 1 },
    });
    expect(view.lines[0]?.text).toBe("Hebi znowu wystawili ludzi na moją ulicę. Robota czeka, Seki Senshi.");
  });
});

describe("Ume conversation", () => {
  it("returns a memory once, then remembers she told it", () => {
    const { runtime, commands } = setup();
    let view = runtime.start("ume", createDomainState());
    expect(view.lines.some((l) => l.text.includes("doktora Mori"))).toBe(true);
    view = runtime.choose(0);
    expect(view.lines.find((l) => l.speaker === null)?.text).toContain("deszcz");
    expect(commands).toContainEqual({ type: "unlock-memory", memoryId: "street_runner" });

    view = runtime.start("ume", { ...createDomainState(), flags: ["ume_memory"] });
    expect(view.ended).toBe(true);
    expect(view.lines).toHaveLength(1);
  });

  // ADR-0070: a refusal only at the hostile tier (-50 or worse); a wary street gets a cold line, then the talk.
  it("refuses to talk when the street fears Seki, and is only cold when it distrusts her", () => {
    const { runtime, commands } = setup();
    const d = createDomainState();
    const view = runtime.start("ume", { ...d, reputation: { ...d.reputation, civilians: -60 } });
    expect(view.lines).toEqual([{ speaker: "speaker.ume", text: "Nie podchodź do mnie. Widziałam, co robisz na tej ulicy." }]);
    expect(view.ended).toBe(true);
    expect(commands).toEqual([]);
    const wary = runtime.start("ume", { ...d, reputation: { ...d.reputation, civilians: -30 } });
    expect(wary.lines[0]).toEqual({ speaker: "speaker.ume", text: "A, to ty. Ludzie o tobie gadają, dziecko. Nie wiem, w co wierzyć." });
    expect(wary.lines.length).toBeGreaterThan(1);
    expect(wary.lines.map((l) => l.text).join(" ")).not.toContain("Nie podchodź");
  });
});

describe("reputation in Kaito's offer", () => {
  const offer = (reputation: Partial<DomainState["reputation"]>) => {
    const d = createDomainState();
    return setup().runtime.start("fixer", {
      ...d,
      quests: { m0_first_contract: { status: "completed" } },
      character: { ...d.character, alias: "Seki Senshi" },
      reputation: { ...d.reputation, ...reputation },
    });
  };
  const texts = (r: Partial<DomainState["reputation"]>) => offer(r).lines.map((l) => l.text);

  it("says nothing extra while everyone is neutral", () => {
    expect(texts({})).toHaveLength(1);
  });

  it("warns about a hostile gang, or teases about a friendly one", () => {
    expect(texts({ hebi: -20 }).some((t) => t.includes("strzelają do ciebie bez gadania"))).toBe(true);
    expect(texts({ hebi: 20 }).some((t) => t.includes("już do ciebie nie strzelają"))).toBe(true);
  });

  it("acknowledges a good standing with the fixers", () => {
    expect(texts({ fixers: 40 }).some((t) => t.includes("lepsze stawki"))).toBe(true);
  });
});

describe("state persistence", () => {
  it("saves and restores ink state", () => {
    const { runtime } = setup();
    runtime.start("fixer", createDomainState());
    runtime.choose(0);
    const json = runtime.saveState();
    const other = setup().runtime;
    other.loadState(json);
    expect(other.saveState()).toBe(json);
    other.resetState();
    expect(other.saveState()).not.toBe(json);
  });

  it("a state that will not load leaves the ink where it was, the talk in progress with it (G-1991)", () => {
    const { runtime } = setup();
    const first = runtime.start("fixer", createDomainState());
    const before = runtime.saveState();
    const { variablesState: _, ...cutShort } = JSON.parse(setup().runtime.saveState()) as Record<string, unknown>;
    for (const json of ["{}", "", JSON.stringify({ ...cutShort, inkSaveVersion: 1 }), JSON.stringify(cutShort)]) {
      expect(() => runtime.loadState(json)).toThrow();
      expect(runtime.saveState()).toBe(before);
    }
    // The talk goes on, and cut short it still goes back to before it began.
    const same = setup().runtime;
    same.start("fixer", createDomainState());
    expect(first.choices.length).toBeGreaterThan(0);
    expect(runtime.choose(0)).toEqual(same.choose(0));
    const other = setup();
    const untouched = other.runtime.saveState();
    other.runtime.start("fixer", createDomainState());
    expect(() => other.runtime.loadState(JSON.stringify(cutShort))).toThrow();
    expect(other.runtime.interrupt()).toBe(true);
    expect(JSON.parse(other.runtime.saveState())).toEqual(JSON.parse(untouched));
  });

  it("a state without its counts, or with a number that is none, does not load and leaves the ink where it was (G-2010)", () => {
    const { runtime } = setup();
    runtime.start("fixer", createDomainState());
    runtime.choose(0);
    const whole = runtime.saveState();
    const state = JSON.parse(whole) as Record<string, unknown>;
    expect(state).toMatchObject({ visitCounts: { "fixer.first_meeting.0.c-0": 1 }, turnIdx: 1 });
    const cases = ["visitCounts", "turnIndices", "turnIdx", "storySeed", "previousRandom"].flatMap((key) => {
      const { [key]: _, ...without } = state;
      return [without, { ...state, [key]: null }, { ...state, [key]: "x" }].map((broken) => [key, broken] as const);
    });
    const other = setup().runtime;
    other.start("ume", createDomainState());
    const before = other.saveState();
    for (const [key, broken] of [...cases, ["visitCounts", { ...state, visitCounts: { a: null } }] as const]) {
      expect(() => other.loadState(JSON.stringify(broken)), JSON.stringify(broken[key])).toThrow(key);
      expect(other.saveState()).toBe(before);
    }
    other.loadState(whole);
    expect(other.saveState()).toBe(whole);
  });

  it("an untouched story's state, with nothing counted yet, loads", () => {
    const fresh = setup().runtime.saveState();
    expect(JSON.parse(fresh)).toMatchObject({ visitCounts: {}, turnIndices: {}, turnIdx: -1 });
    const { runtime } = setup();
    runtime.start("fixer", createDomainState());
    runtime.loadState(fresh);
    expect(runtime.saveState()).toBe(fresh);
  });
});

describe("fixer contracts (M1)", () => {
  const afterM0 = (contracts: DomainState["contracts"]): DomainState => {
    const d = createDomainState();
    return {
      ...d,
      quests: { m0_first_contract: { status: "completed" } },
      character: { ...d.character, alias: "Seki Senshi" },
      contracts,
    };
  };

  it("offers a job and accepts it", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("fixer", afterM0({ active: null, completed: 0 }));
    expect(view.choices.map((c) => c.text)).toEqual([
      "Biorę robotę.",
      "Gdzie tu się można podrasować?",
      "Nie dziś.",
    ]);
    expect(runtime.choose(0).ended).toBe(true);
    expect(commands).toEqual([{ type: "accept-contract" }]);
  });

  it("points to the ripperdoc and comes back to the offer", () => {
    const { runtime } = setup();
    runtime.start("fixer", afterM0({ active: null, completed: 0 }));
    const view = runtime.choose(1);
    expect(view.lines.some((l) => l.text.includes("doktora Mori"))).toBe(true);
    expect(view.choices).toHaveLength(3);
  });

  it("names the site of a running contract", () => {
    const { runtime } = setup();
    const view = runtime.start(
      "fixer",
      afterM0({ active: { id: "c1", siteId: "east_lot", targets: 2, reward: 500, status: "active" }, completed: 0 }),
    );
    // The site goes by key; the app writes it in the player's language (app `i18n-content.test.ts`).
    expect(view.lines[0]?.text).toContain("contract.site.east_lot");
    expect(view.ended).toBe(true);
  });

  it("pays for a cleared contract and offers the next one", () => {
    const { runtime, commands } = setup();
    const view = runtime.start(
      "fixer",
      afterM0({ active: { id: "c3", siteId: "car_wash", targets: 3, reward: 800, status: "cleared" }, completed: 2 }),
    );
    expect(commands).toEqual([{ type: "complete-contract" }]);
    expect(view.lines.some((l) => l.text.includes("nie chybia"))).toBe(true);
    expect(view.choices[0]?.text).toBe("Biorę robotę.");
  });
});

describe("interrupted conversations (ADR-0016)", () => {
  const cleared = (): DomainState => {
    const d = createDomainState();
    return {
      ...d,
      quests: { m0_first_contract: { status: "completed" } },
      character: { ...d.character, alias: "Seki Senshi" },
      contracts: { active: { id: "c1", siteId: "car_wash", targets: 2, reward: 500, status: "cleared" }, completed: 0 },
    };
  };

  it("rolls ink back when nothing has happened yet, so the talk starts over the same", () => {
    const { runtime, commands } = setup();
    const before = runtime.saveState();
    const first = runtime.start("fixer", createDomainState());
    runtime.choose(0);
    expect(runtime.inConversation).toBe(true);
    expect(runtime.interrupt()).toBe(true);
    expect(runtime.inConversation).toBe(false);
    expect(runtime.saveState()).toBe(before);
    expect(commands).toEqual([]);
    const again = runtime.start("fixer", createDomainState());
    expect(again).toEqual(first);
  });

  it("keeps ink's memory once effects went out, and does not repeat them", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("fixer", cleared());
    expect(view.choices.length).toBeGreaterThan(0);
    expect(commands).toEqual([{ type: "complete-contract" }]);
    expect(runtime.interrupt()).toBe(false);
    // The sim has paid: the contract is gone. Talking again offers the next job, no second payout.
    const paid = { ...cleared(), contracts: { active: null, completed: 1 } };
    const again = runtime.start("fixer", paid);
    expect(commands).toEqual([{ type: "complete-contract" }]);
    expect(again.choices[0]?.text).toBe("Biorę robotę.");
  });

  it("leaves no pending choices in the saved state", () => {
    const { runtime } = setup();
    runtime.start("fixer", cleared());
    runtime.interrupt();
    const restored = setup().runtime;
    restored.loadState(runtime.saveState());
    expect(restored.inConversation).toBe(false);
    expect(restored.start("ume", createDomainState()).lines.length).toBeGreaterThan(0);
  });
});

describe("act I: Echo (M3)", () => {
  const echo = (stepIndex: number, patch: Partial<DomainState> = {}): DomainState => {
    const d = createDomainState();
    return {
      ...d,
      quests: { m0_first_contract: { status: "completed" }, m3_echo: { status: "active", stepIndex } },
      character: { ...d.character, alias: "Seki Senshi", memories: ["combat_reflex"] },
      ...patch,
    };
  };
  const withMemories = (d: DomainState, ...memories: DomainState["character"]["memories"]): DomainState => ({
    ...d,
    character: { ...d.character, memories: [...d.character.memories, ...memories] },
  });
  const text = (v: { lines: readonly { text: string }[] }) => v.lines.map((l) => l.text).join("\n");

  it.each([
    ["recall_courier_case", 0, { type: "story-choice", choice: "case", option: "opened" }, "chipów pamięci"],
    ["recall_courier_case", 1, { type: "story-choice", choice: "case", option: "sealed" }, "lżejsza, niż powinna"],
    ["recall_operating_table", 0, { type: "story-choice", choice: "name", option: "spoken" }, "Nazywam się Aya"],
    ["recall_operating_table", 1, { type: "story-choice", choice: "name", option: "silent" }, "nie podaje imienia"],
    ["recall_crash_night", 0, { type: "story-choice", choice: "crash", option: "wheel" }, "sama o tym zdecydowałaś"],
    ["recall_crash_night", 1, { type: "story-choice", choice: "crash", option: "ren" }, "zapis zakończony"],
  ] as const)("%s, choice %i: records the choice and marks the flashback played", (knot, pick, command, line) => {
    const { runtime, commands } = setup();
    const first = runtime.start(knot, echo(0));
    expect(first.choices).toHaveLength(2);
    const view = runtime.choose(pick);
    expect(view.ended).toBe(true);
    expect(text(view)).toContain(line);
    const memory = knot.replace("recall_", "");
    expect(commands).toEqual([command, { type: "set-flag", flag: `recalled:${memory}` }]);
  });

  it("names the people inside the memories", () => {
    const { runtime } = setup();
    expect(runtime.start("recall_courier_case", echo(0)).lines.find((l) => l.speaker)?.speaker).toBe("Ren");
    expect(runtime.start("recall_operating_table", echo(0)).lines.find((l) => l.speaker)?.speaker).toBe("speaker.tech");
  });

  it("Mori explains the module once the first flashback was played", () => {
    const { runtime, commands } = setup();
    let view = runtime.start("mori", echo(1, { flags: ["recalled:courier_case"] }));
    expect(view.lines[0]?.speaker).toBe("speaker.mori");
    expect(text(view)).toContain("Moduł pamięci Kagami");
    view = runtime.choose(1);
    expect(view.ended).toBe(true);
    expect(commands).toEqual([{ type: "set-flag", flag: "mori_module" }]);
  });

  it("Mori only small-talks before the flashback, and hints at implants on the implant step", () => {
    const { runtime, commands } = setup();
    expect(text(runtime.start("mori", echo(1)))).toContain("Coś boli?");
    expect(text(runtime.start("mori", echo(2)))).toContain("budzi się przy nowym chromie");
    expect(commands).toEqual([]);
  });

  const choices = (c: DomainState["story"]["choices"]): Partial<DomainState> => ({
    story: { choices: c, ending: null, act2Ending: null, act3Ending: null },
    flags: ["recalled:crash_night"],
  });

  it("finale: two owned memories keep the module and bring back the name Aya", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("mori", echo(3, choices({ case: "opened", name: "spoken", crash: "ren" })));
    expect(view.ended).toBe(true);
    expect(text(view)).toContain("chip z moim imieniem");
    expect(text(view)).toContain("Czterdzieści jeden razy");
    expect(text(view)).not.toContain("sama skręciłam");
    expect(text(view)).toContain("Zostaw go.");
    expect(view.lines.at(-2)?.speaker).toBe("Seki Senshi");
    expect(commands).toEqual([{ type: "set-alias", alias: "Aya" }, { type: "resolve-ending" }]);
  });

  it("finale: otherwise Mori cuts the module out and she stays Seki", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("mori", echo(3, choices({ case: "sealed", name: "silent", crash: "wheel" })));
    expect(text(view)).toContain("Teraz też nie muszę");
    expect(text(view)).toContain("nie podałam im imienia");
    expect(text(view)).not.toContain("skończył jak ich maszyna");
    expect(text(view)).toContain("Wyjmij go.");
    expect(commands).toEqual([{ type: "resolve-ending" }]);
  });

  it("after the ending Mori remembers what was decided", () => {
    const { runtime } = setup();
    const done = (ending: "aya" | "seki") => ({ ...createDomainState(), story: { choices: {}, ending, act2Ending: null, act3Ending: null } });
    expect(text(runtime.start("mori", done("aya")))).toContain("Aya. Jak głowa?");
    expect(text(runtime.start("mori", done("seki")))).toContain("Fiolki już u mnie nie ma");
  });

  it("Kaito notices the first glitch while paying for the act I contract", () => {
    const { runtime } = setup();
    const view = runtime.start("fixer", echo(0, { contracts: { active: { id: "c1", siteId: "east_lot", targets: 2, reward: 500, status: "cleared" }, completed: 0 } }));
    expect(text(view)).toContain("Gdzie odpłynęłaś?");
  });

  it("the stół memory unlocks a question about Kagami for Kaito", () => {
    const { runtime } = setup();
    const before = runtime.start("fixer", echo(2));
    expect(before.choices).toHaveLength(3);
    const view = runtime.start("fixer", withMemories(echo(2), "courier_case", "operating_table"));
    expect(view.choices.map((c) => c.text)).toContain("Co wiesz o Kagami Biotech?");
    const answer = runtime.choose(3);
    expect(text(answer)).toContain("Kupują od ludzi wspomnienia");
    expect(answer.choices).toHaveLength(3);
  });

  it("the walizka memory unlocks a question about Ren for Ume", () => {
    const { runtime, commands } = setup();
    let view = runtime.start("ume", withMemories(echo(1), "courier_case"));
    expect(view.choices.map((c) => c.text)).toEqual(["Znałaś mnie wcześniej?", "Muszę iść.", "Pamiętasz Rena?"]);
    view = runtime.choose(2);
    expect(text(view)).toContain("Ren Odagiri");
    expect(commands).toEqual([
      { type: "set-flag", flag: "ume_ren" },
      { type: "change-reputation", faction: "civilians", delta: 3 },
    ]);

    // After Ume's own memory she still offers the Ren talk, until it happened.
    view = runtime.start("ume", withMemories(echo(1, { flags: ["ume_memory"] }), "courier_case"));
    expect(view.choices.map((c) => c.text)).toEqual(["Pamiętasz Rena?", "Muszę iść."]);
    expect(text(runtime.choose(0))).toContain("ludzie w czystych butach");
    view = runtime.start("ume", withMemories(echo(1, { flags: ["ume_memory", "ume_ren"] }), "courier_case"));
    expect(view.ended).toBe(true);
  });

  it("rejects unknown memories and story choices coming from ink", () => {
    const run = (body: string) => new NarrativeRuntime(`${STORY_SOURCE}\n=== bad ===\n${body}\n-> END`, () => {}).start("bad", createDomainState());
    expect(() => run('{ has_memory("nope"): x }')).toThrow(/unknown memory/);
    expect(() => run('~ story_choice("case", "maybe")')).toThrow(/unknown story choice/);
    expect(() => run('~ story_choice("mood", "opened")')).toThrow(/unknown story choice/);
  });
});

describe("time of day (ADR-0017)", () => {
  const at = (hour: number, minute = 0): DomainState => ({ ...createDomainState(), clock: { seconds: hour * 3600 + minute * 60 } });

  it("Oyaji's closed stall says it is closed and when it opens", () => {
    const { runtime, commands } = setup();
    const view = runtime.start("oyaji_closed", at(22, 10));
    expect(view.lines.map((l) => l.speaker)).toEqual(["Oyaji", "Oyaji"]);
    expect(view.lines[0]?.text).toMatch(/Zamknięte/);
    expect(view.lines[1]?.text).toMatch(/ósmej/);
    expect(view.ended).toBe(true);
    expect(commands).toEqual([]);
    expect(runtime.start("oyaji_closed", at(4)).lines[0]?.text).toMatch(/O tej godzinie/);
  });

  it("Oyaji closes a gun shop, not a kitchen", () => {
    const said = setup().runtime.start("oyaji_closed", at(22, 10)).lines[0]?.text;
    expect(said).toMatch(/naboje pod kluczem/);
    expect(said).not.toMatch(/Gary/);
  });

  it("Goro's unit keeps the food hall's hours, 10:00 to midnight (FOODHALL_HOURS)", () => {
    const { runtime } = setup();
    const goro = (hour: number) => runtime.start("goro", at(hour)).lines[0]?.text ?? "";
    for (const hour of [10, 15, 22, 23]) expect(goro(hour)).toMatch(/Parasole/);
    for (const hour of [0, 3, 8, 9]) expect(goro(hour)).toMatch(/Stragan zamknięty/);
  });

  it("a feared Seki gets nothing but a closed shutter; a distrusted one a cold word first", () => {
    const { runtime } = setup();
    const domain = (civilians: number) => ({ ...at(23), reputation: { ...createDomainState().reputation, civilians } });
    expect(runtime.start("oyaji_closed", domain(-60)).lines).toEqual([{ speaker: "Oyaji", text: "Zamknięte. Dla ciebie zawsze zamknięte." }]);
    const wary = runtime.start("oyaji_closed", domain(-40)).lines;
    expect(wary[0]).toEqual({ speaker: "Oyaji", text: "A, to ty. Zamknięte i specjalnie dla ciebie nie otworzę." });
    expect(wary.length).toBeGreaterThan(1);
  });

  it("Ume in her doorway late at night mentions the hour, by day she does not", () => {
    const { runtime } = setup();
    expect(runtime.start("ume", at(23, 30)).lines[0]?.text).toMatch(/Nie śpisz/);
    expect(runtime.start("ume", at(12)).lines[0]?.text).toMatch(/wyciągali/);
    expect(runtime.start("ume", createDomainState()).lines[0]?.text).toMatch(/wyciągali/);
  });
});
