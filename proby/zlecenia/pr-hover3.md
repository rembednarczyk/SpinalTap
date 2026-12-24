## Co
ADR-0116 etap 3: pusty radiowóz Tessenu na Turystycznej (Nabrzeże, 84 m na południe od bramy W-3) można przejąć. Kara −5 u Tessen, heat 2 przy strażniku Tessenu w zasięgu wzroku, lokalizator przez 30 s daje Tessenowi kontakt z pozycją radiowozu. Radiowóz trafia do zapisu jak auto gracza (v55).

- `sim`: tryb jazdy jako State (`drive-mode.ts`, koła albo zawis); długi etapu 2: biodra 1,01 m z `extras.seat`, grunt pod pustym radiowozem, stan zawisu tworzony w pierwszym kroku zamiast cichej jazdy na kołach, płynny hamulec przy 0,5; przejęcie, kara, lokalizator, podpowiedź `prompt.car.takePolice` (en/pl).
- `app`: w radiowozie nie gra silnik auta ani „engine-stop”; buczenie pustego radiowozu od zawisu jałowego; HUD z „H” i paskiem ciągu.
- `persistence`: `SAVE_SCHEMA_VERSION` 55 z migracją i walidacją. Złoty hash podłogi zmienia się z c5a73c8e na 3e2e2aaf wyłącznie przez numer wersji zapisu (przy v54 wychodzi stary hash).
- ADR-0116 „Wykonanie (etap 3)”: State/Strategy dla trybu jazdy, Type Object wariantu, łańcuch migracji (Memento z wersją), odstępstwa.

## Odstępstwa
- Syrena odłożona do etapu 5 (brak nagrania CC0; `aside` reaguje tylko na ciało gracza). Klakson zostaje klaksonem.
- Kurz, bryzgi i plama cienia zostają w długu (żadna scena budżetu nie ma radiowozu w kadrze).
- Patrol Tessenu, który widzi przejęcie, liczy się jako załoga (załóg jeszcze nie ma).

## Testy
21 nowych testów, każda poprawka z dowodem „pada bez” (grunt pustego radiowozu 0,370 m przy progu 0,03; bez reguły heat 2 wychodzi heat 1; stary hamulec skok 7,845 → 6,430 m/s; stare audio: obciążenie 0,77 i pętla silnika). Bramki lokalnie: typecheck, lint, depcheck, build, test:related, pełne testy pakietów (8094), code-health, i18n-scan, glitch-scan, hashes:check, scan:diff 4803 → 4803, e2e `npr-perf` 14/14 w budżetach.

## Nie sprawdzono
Wsiadanie na 1,01 m w przeglądarce, telefon, dotyk i pad, dźwięk na słuch, pełne e2e (CI). Przegląd `topography-curator` miejsca radiowozu w toku.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
