# ADR-0112: Pogoda: łańcuch stanów z zegara gry, klimat Lublina z deszczem ok. 25–30% czasu

Status: Przyjęty (29.11, decyzja użytkownika z 29.11 wieczorem). Dotyczy ADR-0010 (czas gry), ADR-0013 (dźwięk), ADR-0030 (efekty nad klatką), ADR-0046 (budżety).

## Kontekst

Zgłoszenie użytkownika z 29.11: „deszcz pada w grze bardzo często, powinny być też inne pogody”. Stan main: pogody nie ma. `packages/engine/src/renderer/screen-fx.ts` tworzy deszcz (`effects/rain.ts`, 2600 cząstek, rozbryzgi) przy starcie i wyłącza go tylko pod dachem (`setIndoor`). Szum deszczu w `audio/ambience.ts` gra stale. Mokre nawierzchnie i kałuże są częścią wyglądu miasta (`mapcity`), a nie stanem świata.

Decyzja użytkownika z pytania: „Klimat Lublina”. Pogoda zmienia się co kilka godzin gry, jak w realnym klimacie z cyberpunkową nutą: pogodnie, pochmurno, mżawka, deszcz, ulewa z burzą, mgła i smog. Deszcz w sumie ok. 25–30% czasu: więcej niż w prawdziwym Lublinie, bo neon w deszczu to klimat gry. Mokre ulice schną po deszczu.

## Wzorce

- **Łańcuch Markowa stanów pogody**: standard generatorów pogody (WGEN, C. W. Richardson, 1981: opad jako łańcuch Markowa, czas trwania epizodów z rozkładu) i systemów pogody w grach z otwartym światem (stan, macierz przejść, czas trwania, płynne przejście). Różnica: u nas pogoda jest czystą funkcją ziarna i zegara gry (epizody liczone od początku doby gry ze strumienia `deriveRandom(seed, "weather:<dzień>")`, z ostatnim stanem poprzedniej doby jako startem), jak sloty przechodniów w ADR-0040. Wczytana gra odtwarza ją bez zmiany schematu zapisu.
- **Wilgotność jako stan ciągły** (wetness, np. w silnikach z mokrymi nawierzchniami): poziom 0–1 rośnie w deszczu i opada po nim z czasem schnięcia, więc kałuże i połysk nie znikają z ostatnią kroplą.

## Decyzja

1. **Stan pogody w `core`** (`world/weather.ts`): `WeatherId` = `clear`, `overcast`, `drizzle`, `rain`, `storm`, `fog`, `smog`. Funkcja `weatherAt(seed, clock)` zwraca stan bieżący, następny i postęp przejścia (ok. 10 minut gry) oraz `wetness` 0–1. Bez `Math.random` i `Date.now`; losowość przez strumień ziarna.
2. **Klimat.** Macierz przejść i czasy epizodów (ok. 1,5–6 godzin gry) dobrane tak, żeby w długim przebiegu udział czasu wynosił w przybliżeniu: pogodnie 25%, pochmurno 25%, mżawka 10%, deszcz 15%, ulewa z burzą 3–5%, mgła 10% (częściej rano), smog 10%. Opad razem (mżawka, deszcz, ulewa) ok. 25–30%. Test w `packages/core/test` liczy udziały na wielu dobach gry i pilnuje przedziałów oraz tego, że przejścia mają sens (bez skoku z pogodnie w ulewę).
3. **Sim** czyta pogodę tylko tam, gdzie zmienia rozgrywkę: na start nigdzie. Później, na przykład zasięg wzroku strażników we mgle albo przechodnie pod daszkami w ulewie, osobnymi PR-ami.
4. **Engine i app.** App podaje rendererowi pogodę z zegara (`RenderPort`: jedna metoda ustawiająca stan, przejście i wilgotność). Renderer steruje:
   - deszczem (gęstość cząstek, rozbryzgi, kierunek od wiatru; zero przy pogodnie, mgle i smogu);
   - mgłą i smogiem (gęstość i barwa mgły sceny, smog żółtawo-brudny);
   - niebem i światłem (zachmurzenie, błyski przy burzy);
   - wilgotnością nawierzchni (połysk i kałuże z `wetness`).
   Audio: deszcz, ulewa i grzmot ze stanu, wiatr przy burzy. Budżet rysowania bez wzrostu: bramką są wywołania rysowania i aktywne siatki (ADR-0046).
5. **Migawki.** Migawka NPR i ujęcia perf ustawiają pogodę jawnie (dziś deszcz), więc istniejące migawki się nie zmieniają. Opcja w debugu do wymuszenia pogody.
6. **Kolejność.** Etap 1: `core` z testem klimatu. Etap 2: renderer i audio (deszcz, mgła, smog, wilgotność) z migawką na każdą pogodę. Etap 3: wpływ na rozgrywkę, każdy osobno. Każdy etap osobnym PR-em, zmiany renderera osobno od symulacji.

## Skutki

- Złoty hash podłogi testowej bez zmian, dopóki sim nie czyta pogody.
- Zapis bez zmian: pogoda wynika z ziarna i zegara.
- Kilka migawek na pogodę kosztuje czas e2e; liczymy je w jednym specu.
