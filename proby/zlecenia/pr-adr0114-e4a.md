## Co

ADR-0114 E4, część 1: skan wybranych kafli.

- `pnpm scan:tiles <dzielnica|kafel>` skanuje wybrane kafle.
  - `readCity(..., only)` i `SEKI_MAP_TILES` wczytują tabele tylko z wybranych kafli. Sieć ruchu zostaje cała.
- `scanScope` (`tools/glitch-scan/src/scan-tiles.ts`) porównuje z bazą tylko klucze kafli celu.
  - `GLITCH_BASELINE=accept|update` zapisuje tylko te klucze.
  - `scan:diff` czyta pole `tiles` z raportu i porównuje tylko te kafle.
- Strażnik rzuca błąd, gdy proces wczytał mniej niż:
  - kafle celu;
  - ich wiersz `CONTENT_REACH`;
  - 8 sąsiadów.
- Rdzeń to kafle dzielnic z kuracją, bo ich moduły szukają swoich chunków przy imporcie.
- Decyzje użytkownika 13.12 w sprawie ADR-0114 są w `docs/decyzje.md`:
  - próg przeniesienia danych 10 km²;
  - magazyn danych: zasoby wydania na GitHubie;
  - kolejność: E4 przed E3b.

## Sprawdzone

- `pnpm gates`: zielone, 7/7.
- Pełny skan trwa 73 s, wcześniej 77 s. `scan:diff origin/main report`: 4809 → 4809.
- Cel 9_0 i 10_0 (10 z 16 kafli): 48 s. Wszystkie 320 rodzajów, które przeszły, mają na celu te same klucze co pełny skan.

## Czego nie sprawdzono

- Równości na surowej dzielnicy, bo takiej jeszcze nie ma.
- Wykrywanie zmienionych kafli i pamięć wyników to część 2.
- Logika kafli w `scan:diff` jest sprawdzona ręcznie, bez testu jednostkowego.
