# Jeszcze lżejsza kreska pełnej mocy: odczyt z podanym poziomem (ADR-0079)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/kreska-lod, gałąź perf/kreska-poziom z origin/main PO scaleniu #2198. Praca LEKKA.

## Zgoda użytkownika (29.12)
„Tak, zgoda na obydwa: (…) i lżejsza kreska”, po arkuszu S/pm/lzejsza/arkusz/arkusz-poziom.png (dziś obok nowej): zmienia 0,7-1,8 % pikseli, głównie pojedyncze punkty na cienkich liniach. Obraz ma być taki jak na arkuszu, większa zmiana wraca do użytkownika.

## Zrób
Łatka próby: S/pm/lzejsza/arkusz/poziom.patch (napisana na wersji sprzed rundy 2 #2198, przenieś ręcznie): bufor geometrii czytany przez `textureLod(…, 0.0)`, kafel mówi osobno o czterech kierunkach, pierścienie w czystym kierunku pomijane, odczyt głębokości dopiero, gdy jest potrzebny. Próba miała skróty (stałe 4.0, 5.0, 0.4, 0.45 wpisane na sztywno, brak drugiego kafla): zrób to porządnie, ze stałymi z `ink-reach.ts` i drugim kaflem przy szerokich pierścieniach, jeśli dalej daje zysk.
- **Tylko kreska malowana (`PAINTED_INK`, czyli `?look=full|kreska`).** Kreska domyślna bez `?look=`: program i obraz jak na main.
- WebGL1 nie ma `textureLod` bez rozszerzenia: sprawdź, jak silnik tłumaczy shader, i zostaw drogę dla niego.

## Dowód
- Stary i nowy shader na wejściach zapisanych z gry (narzędzia S/pm/lzejsza/narz, wejścia S/pm/lzejsza/wej): udział zmienionych pikseli na 4 kadrach najwyżej 1,8 %, bez zgubionych i urwanych linii; arkusz powiększeń S/pm/kreska-lod/ark.png (dziś | po | różnica ×4), obejrzany.
- Odczyty na piksel przed i po na 4 kadrach; czas przebiegu w rysowaniu programowym, pary po 3.
- Spokój w ruchu: ta sama scena przesunięta o ułamek piksela w 8 krokach, migotanie linii nie większe niż przed zmianą.
- Testy: jak w #2198 (`ink-reach`, `ink-reads`, `painted-ink`), całe main() z kaflem czystym w jednym kierunku; każdy test do 5 s lokalnie (na CI nowy test najwyżej 10 s). Mutacje z `--auto-linie`, `pnpm gates` raz.
Opis S/pr-kreska-poziom.md do 1500 znaków, wpis w changelog.d, dopisek w ADR-0079 (akapit „Pomijamy wszystko albo nic” zmienia sens).
## Kolizje
`malunek-nadbudow` (ściany, npr/worn-mark, wall-*), `ruch` (postacie), `klatki`: ich plików nie ruszaj.
