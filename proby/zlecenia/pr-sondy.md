Decyzja użytkownika z 12.12 (`docs/decyzje.md`, „Przeglądy i dokumentacja tańsze w tokenach”, punkt 1): sonda równości z main i sonda krawędzi pierścienia kafli stają się narzędziami. Do tej pory weryfikator i kurator każdego kroku ADR-0115 pisali je od zera.

- `pnpm reach:equal <ref>` (`tools/review-probes`) sprawdza, czy gra per chunk w 6 punktach jest równa refowi co do bitu:
  - meble, bariery, latarnie, `gamePropsOf` i auta;
  - zapytania komórek na siatce 7,3 m;
  - kolejność wstecz, chunk sam w świeżym grafie modułów;
  - świat po setup i po 900 krokach oraz `stateHash`.

  Ref sprawdza się w worktree, a wynik zatwierdzonego drzewa trafia do pamięci. Wyjście to „równe” albo różnice (chunk, czytelnik, pierwszy różny element) z kodem 1. Na main: równe w 44 s. Przesunięta kolumna ogłoszeniowa daje 8 różnic.
- `pnpm ring:edge [<ref>]` sprawdza, czy odczyty renderera wokół rysowanych chunków trafiają tylko w kafle pierścienia `CONTENT_REACH`. Czytelnicy: zabytki 70 m, pamięć 54, kaniony 35, słupy 27, schody 10, widoki 2. Narzędzie liczy siatkę 10 m i punkty, podaje zapas zasięgu, a z refem także zmiany pierścienia. Na main: 0 braków, zapas 200 m, ok. 5 s.
- Test `tools/review-probes/test/review-probes.test.ts` (0,2 s): przesunięty mebel daje różnicę, czytelnik zależny od kolejności też, wiersz bez kafla stykającego się daje brak, a granica zasięgu jest sprawdzona w obie strony. 10 mutacji narzędzia, wszystkie czerwone.
- Dokumentacja: `docs/agenci-zasady.md`, `change-verifier`, `topography-curator` (krok ADR-0115 zaczyna się od obu poleceń) i README.
- Rejestry: dopiski k1635 i v1635 do #1635 (backlog, T-311). Wpis backlogu „Sondy przeglądu jako narzędzia” jest zamknięty.

Wzorce: złoty wzorzec (golden master; Feathers) w wersji testu różnicowego (McKeeman 1998) oraz Spatial Partition (Nystrom). Zero zmian w `packages/*/src`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
