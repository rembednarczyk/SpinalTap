# Krok: sonda symulacji (`pnpm sonda`)

Sekcja kroku zasad agentów (ADR-0122 P14, `tools/sonda`). Czytasz ją, gdy piszesz własną sondę symulacji: liczby z gry, których nie daje gotowe narzędzie (`pomiary.md`, „Rutynowy pomiar”). Zastępuje sondy wkładane do katalogów testów repo i własne `vitest.config`.

## Kiedy
- Nowa hipoteza, której nie obejmują `car:probe`, `reach:equal`, `tiles:measure` ani `lublin:pomiary`: gdzie stoi gracz po N krokach, co widzi strażnik, jak jedzie auto na danym spadku.
- Nie do dowodu zmiany (to test w repo i `pnpm dowod`) ani do pomiaru czasu (`pnpm bench:ab`).

## `pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600] [--no-lock]`
- Plik sondy leży w scratchpadzie (`<scratchpad>/<zadanie>-<co>.ts`). Narzędzie odrzuca pliki `*.test.ts` i sondy w `packages/*/test` albo `e2e` (kod 2).
- Uruchamia ją Vitest z konfiguracją `tools/sonda/src/sonda.config.ts`: korzeniem repo, setupem testów sim (projekt `shared` z `vitest.config.ts`: kafle, pamięć miasta) i aliasami. Idzie przez `seki-heavy` (limit liczy się od zajęcia miejsca) na 2 workerach. `--no-lock` pomija zamek, gdy już go trzymasz.
- Wynik trafia do `--out` (domyślnie katalog sondy): `<nazwa>.json` z obiektem zwróconym przez sondę, `<nazwa>.meta.json` z czasem i kluczami, `<nazwa>.log` z logiem Vitesta, a przy błędzie `<nazwa>.blad.txt` ze stosem. NaN i Infinity zostają w JSON-ie jako tekst, nie jako `null`.
- Na stdout idzie jedna linia: `sonda: <nazwa>: ok, sonda 1,2 s, razem 9,8 s; kroki=120, start{10}, koniec{10}; wynik <plik>`. Do raportu bierzesz liczby z JSON-a, nie z logu.
- Kody: 0 wynik zapisany, 1 sonda rzuciła (stos, 20 linii) albo przebieg padł przed nią (ogon logu), 2 zły argument, 4 limit czasu. Pomoc: `pnpm sonda --help`.

## Szablon
```ts
import { autoNa, gruntAuta, jedz, kroki, krokuj, stanAuta, stanGracza, symAt, type Kontekst } from "@seki/sonda";
import { clearSight } from "@seki/sim/src/world/hitscan";

export default (k: Kontekst) => {
  const sim = symAt(414, 10, { seed: 3, godzina: 8 }); // gra z graczem w (x, z), chunki wczytane
  krokuj(sim, kroki(5));                             // 5 s gry
  const car = autoNa("sedan", 418, 12, { sim, yaw: Math.PI / 2 });
  jedz(car, { throttle: 1 }, 3, gruntAuta(sim));
  return { gracz: stanGracza(sim), auto: stanAuta(car) }; // obiekt, który narzędzie zapisze jako JSON
};
```

Sonda eksportuje `default` (albo `sonda`): funkcję, która dostaje `{ out, nazwa }` i zwraca obiekt, także przez `async`. Własne pliki zapisuje w `k.out`. Importy:
- `@seki/core`, `@seki/sim`, `@seki/sim/lublin` są takie jak w `exports` pakietów;
- `@seki/<pakiet>/src/...` i `@seki/<pakiet>/test/...` dają dowolny moduł pakietu po ścieżce;
- `@seki/sonda` to biblioteka pomocników.

## Pomocniki (`tools/sonda/lib.ts`)
- **Symulacja:** `symAt(x, z, { seed, yaw, godzina, kroki, sim })` tworzy nową grę z graczem w punkcie mapy (tłum i ruch domyślnie wyłączone, potem 5 kroków), `teleport(sim, x, z, yaw)`, `doGodziny(sim, h, min)`, `krokuj(sim, n, wejście)`, `kroki(sekundy)`.
- **Auto:** `autoNa(model, x, z, { yaw, predkosc, sim })` stawia auto na płaskim albo, z `sim`, na podłodze mapy (`carAt`). `jedz(auto, { throttle, brake, steer }, sekundy, grunt, co)` jedzie krok po kroku jak gra, `gruntAuta(sim)` daje podłoże mapy.
- **Zrzut:** `stanAuta(auto)` (pozycja, prędkość, osie, bieg, `hash`), `stanGracza(sim)`, `zrzutJson(v, cyfry)` (zaokrąglone liczby), `skrot(v)` (12 znaków hasha).
- **Re-eksporty**, bez kopii: `teleportPlayer`, `run`, `carAt`, `input` z `packages/sim/test/helpers.ts` oraz `startCar`, `axes`, `stateHash`, `FLAT`, `DT` z `tools/car-probes/src/family.ts`.

Pomocnik powtarzany w trzech sondach dopisz do `lib.ts` razem z testem w `tools/sonda/test`, w osobnym PR-ze.
