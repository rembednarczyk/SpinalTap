ADR-0115 B3c6d1e krok 5: `mapGameProps` razem z miejscami i pasami tłumu, warunki kuratora Z13, Z12' i Z3''.

- Położenie miejsc tłumu, miejsc aktywności i mebli liczone bez terenu (`lazyPlace`, getter wysokości), wysokość przy pierwszym odczycie.
- Scena grupuje tyły Neon Koi tylko, gdy dotyka ich działki.
- Zasięg od chunka bez rozgrzania: pasy tłumu 264 → 160 m, miejsca aktywności 200 → 0 m, `gamePropsOf` 370 → 228 m, meble i latarnie 220 → 20 m, auta 410 → 290 m.
- Z13: testy chunka samego z Proxy dla tłumu (15 chunków) i `gamePropsOf` (wszystkie chunki), wzory `crowdReads` i `sceneReads`; pas przez granicę liczony raz.
- Z12': `RENDER_CONTEXT` to maksimum zasięgów czytelników renderera (miejsca pamięci 94 m); mutacja `STREET_REACH` 200 czerwona.
- Z3'': punkt listy zabytków dla każdej z trzech klas zmiany pierścienia.
- `CONTENT_REACH` 83 → 78 par; `pnpm ring:edge` 0 braków, `pnpm reach:equal origin/main` równe.
- `ring:edge` czyta też eksportowane stałe zasięgu.

Gra bit-równa main: złote skróty bez zmian, skan 4809 → 4809, orto 0, pomosty 19, tables:check zielone. Wymaga przeglądu topography-curator (zmiana pierścienia).

Main z G-1221 (#1634) i G-1222 (#1638) scalony w gałąź (36f1b6dd) bez konfliktów; bramki po scaleniu powtórzone przez orkiestratora.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
