## ADR-0115 B3b3b2b: plany dnia i tłum nad chunkami-duchami

Import `schedules` i `crowd` przestaje wymuszać treść całego miasta: metro, miejsca aktywności, plac, P-1 i deptak Alchemii w grafie tłumu liczą się przy pierwszym użyciu. Wynik bit w bit równy main (treść, symulacja, zapis), złoty hash bez zmian.

**Wzorzec:** leniwa inicjalizacja (Lazy Initialization, Fowler PoEAA; virtual proxy GoF) i fasada (GoF) nad siecią ruchu. Różnica: w gorących pętlach systemów nie ma pośrednika (Proxy kosztował +4,7% kroku), więc sieć liczy `traffic-net.ts`, a `traffic.ts` podaje gotowe tablice.

### Pomiar i podział
Pomiar na main: import `schedules` wymuszał 38 069 wywołań treści chunków (7358 ms), a `crowd` 37 111 (6861 ms).

Zakres wyszedł ponad 25 plików, więc dzielę:
- **B3b3b2b (ten PR, ok. 13 plików treści):** wszystko, co odblokowuje `schedules` i `crowd`.
- **B3b3b2c (ok. 30 plików):** sceny mapy świata, indeks i nawigacja Alchemii, girlandy, detal metra, `ck-stage`, `capsule-room`, a do tego przejście `parked-cars` i `barrier-room` na `traffic-net.ts`. Plan jest w ADR.

### Rozwiązanie
- Metro, miejsca aktywności oraz plac, P-1 i deptak Alchemii w grafie tłumu liczą się przy pierwszym użyciu (`lazyArray` i `lazy`).
- Dwa cięcia grafu:
  - nowy moduł `alchemia/front-crowd.ts`;
  - `schedules` bierze dane z liści Alchemii i z `GAME_ACTORS` zamiast z `WORLD_CHUNKS`.
- Trzy poziomy Alchemii (−0,94, −1,19 i −0,64) są teraz liczbami planu. Test `alchemia-levels` pilnuje, że są równe gruntowi co do bitu.
- `lazyArray` czytana w trakcie własnego liczenia rzuca błąd (uwaga v1419, z testem).
- Sieć ruchu w `lazyArray` dawała +4,7% na krok miasta, bo każdy odczyt w gorących pętlach systemu ruchu przechodził przez pułapkę Proxy. Teraz sieć liczy `traffic-net.ts` jako funkcje `lazy`, a `traffic.ts` jest fasadą z gotowymi tablicami dla systemów. Tłum bierze sieć z `traffic-net.ts`. Systemów nie ruszałem.
- Uwagi k1419 są zrobione: komentarz i linia ADR, dopisek „(zrobione w B3b3b2a)” oraz szerszy `map_re`. Polecenie `rej.py t-append T-166` jest wykonane i w commicie.

### Liczby
**Import po zmianie:**
- `schedules`: 5 wywołań (`rawHeight` chunków miejsc gry), 470 ms;
- `crowd`: 5 wywołań, 668 ms;
- cały `@seki/sim`: z 38 470 do 33 619 wywołań. Sieć ruchu odpowiada za 7522 z nich, reszta to lista B3b3b2c.

**Wynik równy main.** Skróty treści (791–800 kluczy), symulacji (nowa gra 35503130, 200 kroków 27118b66) i zapisu (befe1c4fa2e9a2a3) są równe 48f379f2 w 4 kolejnościach. Zapis jest bajt w bajt ten sam, więc nie trzeba podbijać wersji schematu.

**Pomiary w parach (bench:ab):**

| Pomiar | Wynik | Strona A |
|---|---|---|
| Kroki miasta | +0,0% (8 par; przed fasadą +4,7%) | de5ca337, sim jak w bazie |
| `determinism.test.ts` | −2,3% | de5ca337 |
| Sesja | −5,8% | baza 48f379f2 |
| Testy scen (przed fasadą) | +2,3% | be151bc5 |

Mediany sesji przed i po:
- import 1506 i 1441 ms;
- `setup` 1100 i 1159 ms;
- nowa gra 613 i 580 ms;
- sterta na końcu 259 i 257 MB.

Start i pamięć się nie zmieniają, bo import `@seki/sim` dalej liczy całe miasto (B3b3b2c i B3c).

**Paczka:** settings 3365,61 kB (gzip 1039,04), main 957,20 kB. Tyle samo co przed zmianą. `dist` usunięty.

**Km² mapy:** bez zmian, ten krok nie dodaje terenu.

### Bramki (logi w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3b3b2b/gates2/)
Wszystkie zielone na dc84a1d8. Commity po nim zmieniają tylko dokumentację.
- typecheck, lint, depcheck, code-health;
- sim, core i persistence: 487 plików, 3746 testów;
- engine i app: 439 plików, 3010 testów;
- `hashes:check` (złoty hash bez zmian) i `tables:check` (50 tabel);
- skan: 344 testy, `scan:diff` 4803 → 4803, żaden klucz nie przybył ani nie ubył;
- build.

Sondy mutacyjne: 33 z 33 czerwonych (lista w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3b3b2b/mut/mutations.txt).

### Dług i kolejny etap
- **B3b3b2c:** lista instrukcji wymuszających treść przy imporcie `@seki/sim` jest w ADR.
- **B3c:** systemy dostaną sieć ruchu per kafel z rejestru zamiast z fasady. Nowy czytelnik sieci w gorącej pętli nie może używać `lazyArray`.
- Poziomy Alchemii trzeba poprawić przy nowym NMT, a test to wymusi.
- Literówka w treści commitu b8988fca („tłum tłum frontu”). Bez amend nie da się jej poprawić.

### Czego nie sprawdzono
- e2e i rozruch w przeglądarce (zrobi CI).
- Przegląd kuratora topografii i change-verifier: zlecone równolegle z otwarciem PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
