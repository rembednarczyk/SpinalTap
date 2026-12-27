# Paczka glitchy: panel Breach Protocol bez pada i liczby w złym języku (G-1953, G-1884, G-1962)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/breach, gałąź fix/breach-pad-liczby z origin/main 224eca1e8. Praca LEKKA: testy w jsdom, bez przeglądarki, jeden proces vitest naraz.

- **G-1953 (S3):** panel Breach Protocol (`packages/ui/src/breach/breach-panel.tsx`) nie jest `.screen`, nie ma `data-pad-nav` ani klawisza wstecz. Na padzie krzyżak, A i B nic nie robią, Escape też nie, a panel otwiera się, gdy alarm już trwa. Wzorce: `loot/loot-panel.tsx`, `shop/shop-panel.tsx`, `menus/use-screen-nav.ts`, `menus/use-back-key.ts`, ADR-0107 etap 3.
- **G-1884 (S4):** portfel w HUD zawsze w formacie pl-PL, także po angielsku. Numer linii w rejestrze może być nieaktualny; sprawdź, czy błąd jeszcze jest. Jeśli zniknął, udowodnij to testem i napisz, który commit go zdjął.
- **G-1962 (S4):** po polsku liczby z kropką zamiast przecinka: kilometry trasy (`hud/minimap.tsx`), unik (`hud/body-hud.tsx`), wszczep (`hud/ability-widget.tsx`), licznik Breach (`breach-panel.tsx`), ceny w `app/src/presenters/trade.ts` i `app/src/loot-view.ts`. Wzorzec: `formatNumber`, `amount`, `money` z `packages/ui/src/i18n/number.ts`.

## Co ma działać w Breach na samym padzie i samej klawiaturze
1. Po otwarciu fokus staje na pierwszej dozwolonej komórce, nie na „Rozłącz” ani na „Auto”: jedno przypadkowe A nie może skończyć hakowania.
2. Strzałki chodzą po dozwolonych komórkach i przyciskach. Niedozwolone są `disabled`. Po wyborze komórki ona sama staje się `disabled` i traci fokus: fokus ma przejść na sensowną dozwoloną komórkę w nowej linii, a po końcu gry na „Zakończ”. Rozegraj w teście całą grę samymi klawiszami, aż do wysłania wyniku.
3. B i Escape rozłączają, z tym samym skutkiem co przycisk „Rozłącz” (wynik zdobyty dotąd zostaje), a po końcu gry z tym samym skutkiem co „Zakończ”. Jedno naciśnięcie działa raz: nie zamyka przy okazji niczego pod spodem i nie otwiera pauzy. Sprawdź, kto jeszcze słucha Escape i B w aplikacji (`packages/app`, `packages/engine/src/input`), oraz czy klawisz trzymany w chwili otwarcia panelu nie zamyka go od razu.
4. Mysz, dotyk i czytnik ekranu bez zmian. Czas, trudność, nagrody i wynik „Auto” bez zmian. To poprawka obsługi, nie rozgrywki; jeśli coś wymagałoby zmiany zasad, zatrzymaj się i opisz.
5. ADR-0107: dopisz panel do etapu, którego dotyczy.

## Liczby
Jedna wspólna droga z i18n, bez nowej funkcji, jeśli stara wystarcza. Dopilnuj, żeby kolejne miejsce nie wróciło do `toFixed` w tekście dla gracza: jeśli da się prosto, dopisz strażnika obok istniejących skanów (`tools/i18n-scan`), z wyjątkami dla współrzędnych SVG i stylów CSS. Gdyby strażnik miał być duży, opisz go zamiast budować. Panele pomiarowe dla deweloperów (`city-cost-*`, `crowd-trial-panel`) zostają bez zmian. Licznik zmienia się co 0,1 s: nie twórz nowego `Intl.NumberFormat` w każdej klatce, jeśli `formatNumber` to robi, zmierz koszt.

## Dowód i warunki
1. Osobny commit na glitch, najpierw test, który pada, w obu językach. Test pada bez zmiany i przechodzi z nią (`pnpm dowod`).
2. Mutacje w docs/mutacje/breach-pad-liczby.json, `--ci` (S/mutacje-ci.md).
3. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu; do tego pełne testy `packages/ui` i testy `packages/app` dotykające zmienionych plików (bramki biorą tylko 40 najbliższych).
4. Sprawdź grepem w `e2e/`, które scenariusze czytają te teksty (licznik, ceny, portfel) i czy oczekują kropki; popraw je razem ze zmianą. Lokalnie najwyżej jeden spec e2e, i tylko gdy zmieniasz jego oczekiwania.
5. Opis PR: S/pr-breach.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: …”, stopka jak w S/pr-scena.md; plik w changelog.d.

## Kolizje
Otwarte PR-y: #2115 (auto, app/presenters), #2117 (kreska, engine/npr), #2119 (sceny, sim). Radiowóz (sim), mgła i tułów (engine). Jeśli dotykasz `packages/app/src/session-loop.ts` albo wejścia w silniku, napisz to. Rejestru nie edytujesz; znaleziska poboczne w raporcie. Maszyna ma mało wolnej pamięci: nie puszczaj równolegle typecheck i testów.
