Zadanie: cyberpunkowe akcenty Porsche 930 (decyzja użytkownika 4.12 w `docs/decyzje.md`, wpis „Porsche 930 z cyberpunkowymi akcentami (4.12)”; polecenie: „porsche dostaje cyberpunkowe akcenty”). Zbliżenia 12k (#1361) są już na main.

Przeczytaj: wpis decyzji, ADR-0058 (sekcje Porsche, dopisek 4.12 o zbliżeniach 12k), `docs/zasady-lokacji.md` (komiksowy realizm, emisja z umiarem, światło 60-30-10), docs/agenci-zasady.md.

Gałąź `feat/porsche-akcenty-2077` od origin/main:
`git fetch origin main && git checkout -b feat/porsche-akcenty-2077 origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj.

## Zakres
- Porsche zostaje 930 Turbo w kształcie i proporcjach (restomod). Akcenty Lublina 2077:
  - podświetlenie podwozia albo listwa LED w progach;
  - krawędź LED na spoilerze („wieloryb”);
  - świecąca tablica rejestracyjna;
  - ekran nawigacji w desce (widać go z wnętrza, w zbliżeniu);
  - barwy frakcji na lakierze (pas, numer albo grafika; dobierz z frakcji miasta, jeśli w repo jest paleta frakcji, i napisz którą).
- Akcenty świecą w skórze i materiale istniejącego wyglądu: bez nowych wywołań rysowania, bez nowych siatek. Budżety telefonu i P-2 (`tools/perf-budgets.json`) bez zmian, tabela dc/am przed i po.
- Wszystkie LOD-y: zbliżenie `-hi`, blisko, telefon (`-lite`), daleko. W wersji dalekiej tylko jako plamy koloru.
- Emisja z umiarem: akcent ma być widoczny nocą, ale nie może przejmować sceny (zasady lokacji). Dziennie bez świecenia, tylko kolor.
- Nie ruszaj Datsuna (jego bryła 1,63 m to osobny PR po tym).
- Przy okazji, osobnym małym commitem: dwa nieaktualne komentarze z weryfikacji #1361: `packages/engine/src/renderer/vehicle-closeup-pools.ts:28` („phones have no places, so no pool”) i `packages/engine/src/renderer/vehicle-views.ts:23` („on phones, its light version”). Pule i wersja `-lite` zależą od jakości (High/Medium/Low), nie od urządzenia (decyzja 4.12 w `docs/decyzje.md`).

## Wzorce
Opisz w dopisku do ADR-0058:
- atlas tekstur z kanałem emisji (jedna skóra, emisja z maski), zamiast osobnych siatek świateł;
- LOD per poziom (Luebke 2002): na dalekim poziomie akcent jako uśredniony kolor komórki (mipmapa);
- restomod jako praktyka (zachowanie sylwetki oryginału, zmiany w detalu i świetle).
Napisz, czym się różnimy i dlaczego.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine i tools/glitch-scan (baza bez nowych miejsc), `pnpm exec vitest run tools/code-health`, `pnpm build`, `hashes:check`; złoty hash bez zmian.
- Limity rozmiaru plików i trójkątów z #1361 bez podnoszenia.
- Wypiek deterministyczny (dwa przebiegi, te same bajty).
- Migawka NPR: obejrzyj ją. Jeśli Porsche jest w kadrze i się zmienia, zaktualizuj świadomie i opisz.
- Zrzuty `e2e/vehicle-shots.spec.ts` przed i po: przód, tył, bok, daleko, dzień, noc, wnętrze (ekran nawigacji), oba warianty Porsche, do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/porsche-akcenty/. Pokaż też wersję telefoniczną i daleką nocą.
- `changelog.d`.

## Commity i raport
Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku: co dodane i gdzie (komórki skóry, maska emisji), liczby przed i po (trójkąty, bajty, dc/am, pamięć skóry), zrzuty, czego nie sprawdzono, gałąź i SHA.
