Zdjęcia z gry robią maszyny GitHuba, a maszyna sesji zostaje wolna (decyzja użytkownika 26.12, ADR-0143).

**Dlaczego.** Obejrzenie jednej poprawki ulicy kosztuje tu czekanie w kolejce maszyny (mediana ok. 4 min), 37–78 s startu gry i ok. 15 s na kadr; samo budowanie trwa 3–9 s.

**Co jest**
- `pnpm zdjecia lista.json --ci [--przed <ref>]`: lista kadrów z kamer wizji albo własnych, pora, pogoda, rozmiar, seria klatek z przesuwaną kamerą, własne skrypty pomiaru. Wynik wraca jako pliki i tabela.
- Gra przed i po zmianie jest fotografowana na tej samej maszynie, więc tabela mówi, czy para jest ta sama co do piksela.
- Zbudowana gra jest pamiętana dla commitu. Workflow ma tylko odczyt repo i rusza wyłącznie na polecenie.
- Wspólna część z mutacjami (wysłanie commitu, uruchomienie, czekanie, pobranie) przeniesiona do `tools/dowod/src/remote.ts`.

**Sprawdzone.** Testy `tools/zdjecia`, `tools/dowod`, `tools/code-health`, typy, lint. Trzy kadry z prawdziwej gry nowym narzędziem: od dotychczasowego skryptu różnią się w 2,5–2,7% pikseli, a ten sam kadr zrobiony dwa razy w jednym przebiegu w 2,7% (deszcz, drony, ludzie); budynki, okna i światła te same. **Niesprawdzone przed scaleniem:** samo uruchomienie na GitHubie, bo działa dopiero z main; próba zaraz po scaleniu.

Gracz nic nie widzi.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
