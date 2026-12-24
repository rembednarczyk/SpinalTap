## Co
Przewrotka jako unik w walce (ADR-0126, decyzja użytkownika 17.12: „Unik w walce”, po walce wręcz).
- Nowe pole `Transform.roll` w portach `core`, okno uniku w `sim`, klip `dodgeRoll` z Mixamo „falling to roll” (0,1–1,17 s, 32 klatki).
- Zapis v64 z migracją i testem.

## Hasze (pozwolenie użytkownika 17.12 na ADR-y w toku)
Wszystkie z powodu zapisu v64: determinism 47b1ea26→a8f079f7, sidestep seed 21 f44e5e9d→d5e659ea, seed 5 b8c9728f→a62ef7d8.

## Sprawdzone
Dowód (test pada bez zmiany), lint, depcheck, code-health, test:related, build, typecheck.

## Niesprawdzone
e2e i wygląd w grze (CI). Brak zdarzenia `Rolled`, więc bez dźwięku; okno nie chroni przed quickhackami, wybuchami i autami.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
