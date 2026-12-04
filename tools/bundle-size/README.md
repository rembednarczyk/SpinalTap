# tools/bundle-size: rozmiar paczki JS według obszarów kodu

Pomiar do ADR-0114 (etap E0 i kryterium E1: paczka sim bez treści miasta). Liczy każdy bajt zbudowanych plików JS według mapy źródeł (source map v3), tak jak `source-map-explorer`: odcinek wygenerowanego tekstu należy do źródła swojego segmentu aż do następnego segmentu w linii, a tekst bez segmentu (klej bundlera) idzie do „other”.

```
/home/user/bin/seki-heavy pnpm bundle:size [--out <raport.json>] [--keep]
pnpm bundle:size --dist <katalog z assets/*.js i .map>
```

- Bez `--dist` buduje `packages/app` (`vite build --sourcemap`) do katalogu tymczasowego i usuwa go na końcu (`--keep` zostawia). To ciężkie zadanie (ok. 20 s), więc przez `seki-heavy`.
- Wynik: suma JS (min i gzip, największy plik), `sim` razem i każdy obszar z `src/groups.ts`: tablice miasta (`content/lublin/*.generated.ts`) osobno od reszty `content/lublin`, reszta treści sim, reszta sim, pakiety, Babylon, React, inne biblioteki.
- Gzip obszaru to gzip jego własnego tekstu sklejonego w kolejności pliku, więc gzipy obszarów nie sumują się do gzipu pliku: to raport, nie rachunek.

## Pomiar 4.12 (main `1b89f675`)

```
total JS: 10.83 MB min / 3.02 MB gzip in 317 files (largest settings-*.js 6.70 MB)
sim: 3.57 MB min / 1.02 MB gzip
  sim/lublin tables: 2.84 MB min / 0.76 MB gzip
  sim/lublin code: 0.05 MB min / 0.02 MB gzip
  sim/content other: 0.37 MB min / 0.13 MB gzip
  sim/rest: 0.32 MB min / 0.11 MB gzip
  engine: 1.50 MB min / 0.45 MB gzip
  babylon: 2.97 MB min / 0.77 MB gzip
```

Największy plik (`settings-*.js`, 6,7 MB) to nie sam sim: trzyma też engine (1,5 MB), część Babylona (0,96 MB) i UI (0,37 MB). Tablice miasta to w nim 2,84 MB, a nie 5,5 MB, jak szacował pierwszy szkic ADR-0114.
