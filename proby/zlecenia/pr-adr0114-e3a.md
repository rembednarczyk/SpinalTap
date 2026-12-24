## Co

ADR-0114 E3a: manifest surowych kafli OSM i NMT oraz pomiar danych wejściowych z propozycją.

- `pnpm osm:fetch` zapisuje do `data/osm/sources.json` adres, datę, rozmiar i sha256 każdego surowego kafla, tak jak `data/gugik/sources.json`. Kafel z pamięci podręcznej bez wpisu albo z innymi bajtami daje ostrzeżenie.
- `map-refresh`: manifest jest w `DATED_MANIFESTS`, więc sama data pobrania nie liczy się jako zmiana mapy.
- Test `tools/osm-import/test/fetch-manifest.test.ts`, 3 przypadki.
- ADR-0114: sekcja „E3: pomiar i propozycja (13.12)” z pytaniami do użytkownika oraz „Wykonanie (E3a)”.
- Dopisane: `docs/tory/lublin-kod.md` (sekcja „Dane wejściowe”) i wpis w backlogu.

Pomiar na main 7a461d28: dane i wynik to ok. 12,4 MB na km², czyli ok. 1,8 GB na całe miasto w każdym worktree.

## Sprawdzone

- `pnpm gates`: zielone, 7/7.
- Treść, kafle i dane się nie zmieniły. Paczka gry i złoty hash też bez zmian.

## Czego nie sprawdzono

- Pętla pobierania w `fetch.ts` korzysta z sieci i nie ma testu.
- Manifest powstanie dopiero przy pierwszym pobraniu.
