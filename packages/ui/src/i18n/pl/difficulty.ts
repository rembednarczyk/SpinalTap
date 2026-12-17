import type { DifficultyKey } from "../en/difficulty";
import type { Message } from "../message";

/** Polish texts of the difficulty (ADR-0066, stage 2): the English keys. */
export const plDifficulty = {
  "difficulty.heading": "Poziom trudności",
  "difficulty.preset.story": "Opowieść",
  "difficulty.preset.normal": "Normalny",
  "difficulty.preset.hard": "Trudny",
  "difficulty.preset.custom": "Własny",
  "difficulty.desc.story": "Dla fabuły: wrogowie biją słabiej, później cię zauważają, szybciej padają, strzelają po jednym, a okno parowania jest dłuższe.",
  "difficulty.desc.normal": "Gra wyważona tak, jak ma się w nią grać.",
  "difficulty.desc.hard": "Te same zasady i ostrzejsze liczby: wrogowie biją mocniej, celniej strzelają, szybciej cię zauważają, więcej z nich strzela naraz, a okno parowania jest krótsze.",
  "difficulty.desc.custom": "Twój zestaw mnożników z suwaków poniżej.",
  "difficulty.custom": "Własne ustawienia",
  "difficulty.field.damageTaken": "Otrzymywane obrażenia",
  "difficulty.field.npcAccuracy": "Celność wrogów",
  "difficulty.field.awareness": "Czujność wrogów",
  "difficulty.field.reinforce": "Posiłki",
  "difficulty.field.npcHealth": "Zdrowie wrogów",
  "difficulty.field.snipeTell": "Ostrzeżenie snajpera",
  "difficulty.field.npcPressure": "Presja wrogów",
  "difficulty.field.parryWindow": "Okno parowania",
  "difficulty.pending": "Zmieni się po walce.",
  "difficulty.slot": "Poziom trudności: {preset}",
  "newGame.heading": "Nowa gra",
  "newGame.start": "Rozpocznij",
  "newGame.w3Slice": "Zacznij w W-3 (poziom 12)",
  "newGame.w3Place": "Nabrzeże · W-3",
  "newGame.w3Intro": "Poziom 12, załadowany AR-5 w dłoni i punkty do wydania. Genzō czeka przy kontenerze KAIUN obok metra: zapytaj go o partię dronów.",
  "pause.difficulty": "Poziom trudności",
} as const satisfies Readonly<Record<DifficultyKey, Message>>;
