## Co
ADR-0116 etap 4: radiowozy Tessenu patrolują ulice kinematycznie, po pasach sieci ruchu, według rozkładu z ziarna.

- Reguła w core: `crime/patrol.ts` (kontakt patrolu z graczem).
- Trasy i rozkład: `world/police-patrol.ts`; system straży `systems/police-patrol-system.ts` (kolejność w `createSystems()`).
- Ruch: radiowóz na pasie nie panikuje, nie da się go przejąć, ma limit prędkości, nie wraca do pogoni za rozkładem w trakcie jazdy za graczem.
- `crime-system`: kontakt patrolu. App: buczenie hover radiowozu.
- 6 patroli (Śródmieście, Podzamcze, Nabrzeże po 2, trasy 252–609 m, okrążenie 35–54 s). Stare Miasto nie ma pasów aut, więc bez patroli (odstępstwo opisane w ADR). Żadna trasa nie idzie przez Rynek ani deptaki.

## Wzorzec
Kinematyczny ruch po ścieżce z rozkładem (waypoint following na grafie pasów, jak ruch uliczny w GTA i Watch Dogs), z powrotem na rozkład (resync) poza wzrokiem gracza. Opis i różnice w ADR-0116, sekcja etapu 4.

## Dowody
- Każda zmiana ma test, który bez niej pada (podmiana pliku): wyłączenie paniki, brak przejęcia, kontakt patrolu, brak pogoni za rozkładem w trakcie jazdy za graczem, limit prędkości, buczenie, reguła w core.
- Ziarna 3, 5, 9: cały plik testów zielony; najmniejszy odstęp ruchu za radiowozem mediana 3,5 m.
- Zapis bajt w bajt równy grze bez ruchu; złote hashe bez zmian.

## Bramki (lokalnie)
typecheck, lint, depcheck, test:rerun core sim app engine (906 plików, 6571 testów), test:related, hashes:check, tools (code-health, i18n-scan, glitch-scan, bez nowych miejsc), build, e2e/npr-perf 14/14 (migawka i budżety bez zmian).

## Koszt
`bench:ab` +7,6% do +11% przy rozrzucie par −6..+26%; w jednym procesie z patrolami włączonymi i wyłączonymi (pary przeplatane) różnica w szumie; sam system straży 2,5 µs na krok. Różnicy z `bench:ab` nie wyjaśniono: do sprawdzenia przez weryfikatora.

## Nie sprawdzono
Radiowóz na trasie w przeglądarce i na telefonie; czy 2,24 m radiowozu mieści się w zasięgu pasa liczonym dla furgonetek ok. 2,2 m.

## Ryzyka (zgłoszone do rejestru)
Powrót na rozkład w miejscu widocznym dla gracza (S3), auto sąsiedniego pasa trzyma patrol poza ulicą do 16 s (S4), szerokość radiowozu wobec pasa (S4). G-1142 (nieufny radiowóz stoi za graczem na pasie) dotyczy też patroli.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
