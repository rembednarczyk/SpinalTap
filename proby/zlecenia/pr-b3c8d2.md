## B3c8d2 (ADR-0115): sha warstw w porcie kafli, test sesji na rendererze

- **Port** (`packages/app/src/map-tiles-fetch.ts`): każda warstwa kafla przechodzi tylko przy zgodnym rozmiarze i sha256 z indeksem; warstwa z innego wypieku pada jak błąd serwera (ponowienia, potem `stuck` z nazwą kafla). Sprawdzane wszystkie cztery warstwy (uzasadnienie w ADR).
- **`sha256.ts`**: pętla bez alokacji w rundzie, 5,1 MB w node 183 → 45 ms.
- **Test sesji** `packages/app/test/tiles-render-session.test.ts`: `release` nad `BabylonRenderer` (NullEngine), droga start → wschód nabrzeża → start; chunki w `HeldScenery` zawsze z treścią, kafle startu wychodzą z chunkami renderera, po powrocie te same chunki i plan dronów.
- Mutacje `docs/mutacje/b3c8d2.json`: 4/4.
- Reszta (pomiary w przeglądarce, histereza, GPS, metro, `keptSince`) jako B3c8d3 w ADR.

**Bramki u autora.** `pnpm gates --pkgs core,app --skip test:rerun`: 7/7. Kod symulacji bez zmian, hashe zgodne.

Do decyzji: nowe wdrożenie mapy w trakcie sesji kończy się `stuck` na kaflu zamiast propozycji przeładowania (komunikat UI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
