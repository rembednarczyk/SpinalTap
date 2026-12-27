Naprawia: G-1803, G-2136, G-2137. G-2143 zostaje otwarty (naprawiona jedna z przyczyn).

## Co się zmienia
- **G-1803:** radiowóz na wezwaniu:
  - pojawia się tylko tam, gdzie ruch zostawia mu miejsce (dotąd czasem w aucie albo tuż przed nim, do 42 kJ);
  - trzyma się swojej linii, gdy obok jeździ się z przeciwka albo ktoś jest na pasie obok, zamiast ścinać zakręt;
  - zwalnia przed autem, które jego droga mija, a jego nadwozie by zaczepiło.
- **G-2137:** w zakręt ostrzejszy, niż umie skręcić, wjeżdża wolniej i przyspiesza dopiero ustawiony wzdłuż pasa. Na końcu drogi staje prosto.
- **G-2136:** ruch czyta pas po łuku, gdy stoi na nim auto Tessena. Auta Seki i prosta jak dotąd.
- **G-2143, część:** ruch poprzeczny przestaje czekać na radiowóz, który sam stoi ponad 3 s. Dotąd czekali na siebie nawzajem.

Pościg, objazd wraku i reguła ulic jednokierunkowych z #2132 bez zmian; ich testy przechodzą bez edycji.

## Pomiar (te same ziarna i miejsca, 172 sceny, do 150 s, baza 50db27cc8 → po)

| Zestaw | Przejazdy | Dojechało | Mediana dojazdu* | Postoje > 60 s | Zderzenia z ruchem (największe) | Ze ścianą (największe) | Poza jezdnią |
|---|---|---|---|---|---|---|---|
| podstawowy, 80 scen | 58 → 58 | 56 → 56 | 24,7 → 25,2 s | 2 → 2 | 6 → 2 (41,9 → 7,4 kJ) | 20 → 3 (95 → 2,2 kJ) | 28,2 → 5,9 s |
| z drugim wezwaniem, 40 | 53 → 54 | 49 → 50 | 25,6 → 27,5 s | 7 → 7 | 4 → 0 (39,9 kJ → brak) | 25 → 0 (94,5 kJ → brak) | 53,6 → 6,5 s |
| dodatkowe miejsca, 36 | 32 → 32 | 30 → 30 | 20,5 → 22,4 s | 2 → 2 | 3 → 0 (10,6 kJ → brak) | 17 → 0 (88,4 kJ → brak) | 9,1 → 5,5 s |
| Grafa z wrakiem S 290, 16 | 16 → 16 | 15 → 16 | 21,7 → 20,9 s | 1 → 0 | 0 → 2 (1,4 kJ) | 0 → 0 | 3,6 → 6,1 s |

*Tylko przejazdy, które dojechały przed i po. Razem 149: 23,4 → 24,1 s (+3 %). W zestawach drugim i trzecim wzrost to 8 i 9 %, czyli ponad cel 5 %.

- Zderzeń z ruchem razem 13 → 4, ze stojącym autem 6 → 1 (0,6 kJ, auto obok pasa). Ze stojącym na swoim pasie: 0.
- Ściany razem 62 → 3. Zostają trzy otarcia o barierkę 3 Maja S 228, do 2,2 kJ.
- Tabela liczy jazdę na wezwanie. W powrotach w zestawie z drugim wezwaniem: 9 → 5 uderzeń, najmocniejsze 32,5 → 4 kJ.
- G-2136, osobny pomiar: radiowóz zaparkowany na łuku Grafy, trasy 90 i 91, 104 sceny: zderzenia w 9 scenach (do 23,3 kJ) → 0. (Treść commita G-2136 podaje błędnie 22 miejsca, a commita 78e253b7f 5 scen migawki zamiast 4.)

## Czego nie ma
- **Prusa (część G-2137) nie odtwarza się:** na drogach, które wybiera gra, przed zmianą 0 s poza jezdnią i 0 uderzeń w ścianę, także z wezwaniem na S 560, 590 i 620.
- **G-2143, reszta:** 80-84 s za zaparkowanym radiowozem na Biernackiego S 488 (ulica dwukierunkowa, nie wolno go objechać; reguła z #2132); Biernackiego S 1045 za końcem pasa tras 111 i 112, dopóki gracz patrzy; al. Tysiąclecia S 468 w kolejce trasy 70 (przyczyna nieustalona). Ustąpił postój 118 s na Grafie S 217 (drugi radiowóz w korku). Jeden przejazd na Biernackiego (S 500, ziarno 13, duży ruch) dojeżdżał przedtem po 108,6 s, a po zmianie nie dojechał w 150 s.
- Na jednokierunkowej ulicy z wolnym pasem obok radiowóz nadal bierze zakręt szeroko: trzymanie linii wydłużało tam dojazd o kilka sekund.

## Testy
- `police-keep-line`, `police-comes-on` (G-1803), `police-corner` (G-2137), `traffic-parked-bend`, `traffic-parked-bend-street` (G-2136), `police-stood` (G-2143). `pnpm dowod` pada bez zmiany dla wszystkich poza `traffic-parked-bend`, dla którego nie był puszczony (jego mutacje padają).
- Wszystkie testy `police*`, `traffic*` i `determinism*`: 795 zielonych.
- Mutacje `docs/mutacje/radiowoz-ruch.json`: 50 z 50 na GitHubie. `--auto-progi` dołożyło 34 mutacje stałych; 13 z nich, na dawnych stałych ruchu (`traffic-siren.ts`, `traffic-yield.ts`), ta lista testów nie łapie. Podpięcia `comeOn` w `police-dispatch.ts` nie pilnuje żaden test.
- `pnpm gates`: wszystko zielone poza lintem (dwa zbędne importy w testach); po poprawce typecheck, lint i testy powiązane zielone.
- Migawki: `police-unit-golden` (4 sceny z wezwaniem) i `traffic-golden` (przejazd syreny) zmienione przez nową jazdę na wezwaniu; w pościgu pieszo ubyło 6 zderzeń. PIT, blokada i pościg autem stoją. Złote hashe, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
