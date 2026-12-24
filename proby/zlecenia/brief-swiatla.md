Zadanie (prośba użytkownika z 4.12): „Popraw w grze oświetlenie tak, aby nie dawało wrażenia, że zapala się dopiero, jak się zbliżam”. Pracujesz w swoim worktree od origin/main (`pnpm install --offline`), pakiet engine (Rendering / NPR). Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj, oddaj commity na gałęzi `fix/swiatla-bez-zapalania` i raport po polsku.

Diagnoza (moja, sprawdź):
1. `packages/engine/src/npr/toon-point-lights.ts`: shader toon ma 8 miejsc (`MAX_POINT_LIGHTS`). `select()` rozdaje je skokowo:
   - najpierw światła w promieniu `LIGHT_SLOT_DISTANCE` = 50 m od kamery, w kolejności rejestracji, a nie od najbliższego;
   - światło dostaje miejsce albo go nie dostaje, z pełną jasnością od razu.
   Gdy gracz się zbliża, światło wskakuje na miejsce i okolica nagle się rozjaśnia.
2. `packages/engine/src/renderer/mapcity/scene-lamps.ts`:
   - grupy lamp scen (targi, place, hale metra; `SCENE_LAMP_GROUPS` w `packages/sim/src/content/district-targ.ts`, `near` 40–85 m) włączają się skokowo, gdy oko wejdzie w `near`;
   - rejestrowanych jest tylko 5 najbliższych (`SCENE_LAMP_SLOTS`), więc przy zmianie piątki też jest skok.
3. Podobnie wybierają „najbliższe” `alchemia/pavilion-lamps.ts`, `tessen-w3/w3-lights.ts` oraz odbicia na mokrej ulicy (`mapcity/lamp-streak-feed.ts`, `pickStreakLamps`, sloty).
4. Latarnie uliczne mają stałe aureole i plamy światła na chodniku (`mapcity/lamp-halos.ts`, `prop-halo.ts`). Lampy scen (girlandy targów i inne) prawdopodobnie ich nie mają, więc z daleka ich okolica jest ciemna. Sprawdź.

Wzorzec, na którym się oprzeć (podaj w ADR albo w sekcji ADR-0047 / ADR-0102 i opisz różnice):
- wygaszanie świateł z odległością zamiast odcięcia: Unreal „Max Draw Distance” z „Max Distance Fade Range”, Unity HDRP „Fade Distance” świateł;
- przy stałej liczbie miejsc: wybór k najbliższych z ciągłą wagą, która schodzi do zera przy krawędzi, czyli przy odległości pierwszego światła bez miejsca (nr 9). Zamiana światła 8. i 9. dzieje się wtedy, gdy oba mają wagę bliską 0, więc bez skoku;
- dalekie lampy pokazane tanią, zawsze obecną atrapą: aureola i plama światła, jak latarnie w ADR-0047.
- Klastrowane cieniowanie (Olsson, Persson; bez limitu świateł) jest właściwym rozwiązaniem docelowym, ale za dużym na tę zmianę. Wpisz je do ADR jako dalszy krok.

Proponowany kształt (zmieniaj, jeśli pomiar powie inaczej):
- A. `ToonPointLights`:
  - wybór według priorytetu, a potem odległości od fokusu, czyli kamery (najbliższe pierwsze, stabilnie);
  - każdemu aktywnemu światłu waga mnożąca intensywność w `apply()`: `w = clamp((edge − d) / band, 0, 1)` (albo smoothstep). `edge` to odległość pierwszego światła bez miejsca, a przy ≤ 8 kandydatach dalekie wygaszanie `FAR`. `band` jest proporcjonalny do `edge` (np. min(15 m, edge/2)), żeby w gęstej girlandzie najbliższe miały pełną moc;
  - test ciągłości: przy ruchu fokusu krokami po 0,1 m suma i każda waga zmieniają się płynnie, bez skoku jasności w punkcie powyżej progu.
  - Uwaga na `setScope` (wnętrza) i światła z `priority` (reflektor drona): one nie mogą zgasnąć przez wagę.
- B. `SceneLamps`:
  - kandydatów więcej niż 8 (np. 12), żeby krawędź wyboru leżała w zbiorze;
  - włączanie grup bez skoku: grupa wchodzi z wagą 0 albo dalej niż `FAR`.
- C. Lampy scen (girlandy, żarówki, hale metra), które nie mają atrapy z daleka: plama i aureola jak u latarni, zawsze widoczne nocą.
- D. Odbicia na mokrej ulicy (`lamp-streak-feed`): ta sama zasada wagi przy krawędzi wyboru, jeśli dziś skaczą.

Bramki i dowody:
- Testy bez przeglądarki (engine) dla A, B i D: ciągłość jasności przy ruchu fokusu. Pada na obecnym kodzie, przechodzi po zmianie.
- Zmiana wyglądu NPR: `pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all`. Nową migawkę obejrzyj (Read na pliku png) i opisz różnicę. Budżety wywołań rysowania i aktywnych siatek nie mogą rosnąć bez uzasadnienia.
- Pokaż przed i po w nocy: zrzuty z tej samej trasy, np. dojście do targu na placu Zamkowym albo do Bazaru z 100 m do 10 m, co 10–20 m. Użyj istniejących narzędzi zrzutów e2e albo `tools`. Pliki zostaw w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/swiatla/ i wymień je w raporcie.
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine.
- Wpis `changelog.d/2026-12-04-swiatla-bez-zapalania.md`.
- Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
  Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- co było przyczyną;
- co zmieniono;
- liczby: skok jasności przed i po, wywołania rysowania;
- ścieżki zrzutów;
- czego nie sprawdzono, np. telefon i GPU;
- gałąź i SHA.
