Zadanie: naprawa G-1116 (zgłoszenie użytkownika 5.12): podsumowanie zrealizowanego zlecenia pokazuje się dopiero po wyjściu z rozmowy, a wcześniej gracz może już wziąć następne zlecenie. Oczekiwane: karta w chwili wypłaty, nad rozmową; rozmowa czeka, aż gracz zamknie kartę.

Stan na main (po scaleniu #1393, pistolet od Kaito):
- `DebriefCard` w `packages/ui/src/hud/contract-card.tsx`: `shown = debrief !== null && !talking`, więc w rozmowie karta jest ukryta; poza rozmową zamyka się sama po ok. 15 s.
- Ink po `complete_contract()` w `contract_payday` (`packages/narrative/ink/{en,pl}/m0.ink`, także `m4-doki.ink`, `m4-targ.ink`) przechodzi od razu do `contract_offer` i menu tablicy.
- Zdarzenia `ContractDebrief` (zlecenia z tablicy) i `QuestDebrief` (wypłata m0 z potrąceniem za pistolet, #1393) mapują się na ten sam VM karty (`packages/app/src/contract-hud.ts`). Obie ścieżki mają działać tak samo.

Przeczytaj: wpis G-1116 w `docs/glitches.md`; ADR-0046 (testy bez renderera), ADR-0031 (rozmiar plików, kontroler + prezenter w app, wąski interfejs intencji i hook w UI), ADR-0056 (i18n), ADR-0108 (nagrody kroków, `QuestDebrief`, dopisek z #1393); `packages/ui/src/hud/contract-card.tsx`, komponent rozmowy w `packages/ui`, kontroler rozmowy w `packages/app` (jak wybory trafiają do ink i jak UI blokuje wejście); docs/agenci-zasady.md.

Gałąź `fix/podsumowanie-w-rozmowie` od origin/main:
`git fetch origin main && git checkout -b fix/podsumowanie-w-rozmowie origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina). Nie pushuj.

## Zakres
1. Najpierw ustal i opisz w raporcie: skąd karta dostaje dane i kiedy, jak rozmowa i karta dzielą wejście (klawiatura, pad, dotyk, Esc), co robi samoczynne zamknięcie po 15 s, czy zapis jest możliwy przy otwartej karcie.
2. Karta pokazuje się w chwili wypłaty, także w trakcie rozmowy, nad oknem rozmowy (warstwa modalna). Do jej zamknięcia wybory rozmowy są zablokowane (klawisze, klik, dotyk, pad) i rozmowa nie idzie dalej. Zamknięcie karty (przycisk, Enter/Spacja, Esc, pad) oddaje wejście rozmowie bez utraty wyboru i bez podwójnego kliknięcia przechodzącego do rozmowy.
3. W rozmowie karta nie zamyka się sama po 15 s (gracz może czytać); poza rozmową zachowanie bez zmian.
4. Wypłata poza rozmową (jeśli taka istnieje) działa jak dziś.
5. Bez zmian w ink, jeśli się da: blokada po stronie app i UI. Jeśli ink musi czekać (np. `contract_payday` przed `contract_offer`), uzasadnij i zrób to w obu językach.
6. `rej.py g-status G-1116 …` po naprawie (`python3 -I tools/rejestry/rej.py`), plik w `changelog.d/`.

## Testy i wzorce
- Test komponentu (`packages/ui/test`): karta widoczna przy `talking`, wybory rozmowy zablokowane do zamknięcia karty, bez samoczynnego zamknięcia w rozmowie. Pada bez poprawki.
- Test sesji bez renderera (`packages/app/test`, fałszywy `RenderPort`, ADR-0046): zlecenie z tablicy u Kaito oddane w rozmowie, po `complete_contract` VM karty jest ustawiony, rozmowa jest wstrzymana, wybór przed zamknięciem karty nic nie robi, po zamknięciu wybór działa. To samo dla wypłaty m0 (`QuestDebrief`). Testy krokują symulację i czekają na stan, nie na zegar. Pada bez poprawki.
- e2e lokalnie najwyżej jeden spec (rozmowa z wypłatą, jeśli jest; inaczej opisz, że nie puszczony), pełne w CI.
- Wzorzec: stos warstw modalnych UI (screen stack / modal layer: warstwa na wierzchu dostaje wejście, niższe czekają; np. Unreal CommonUI „activatable widget stack”, Unity UI Toolkit z warstwami modalnymi) i Observer dla zdarzenia wypłaty. Opisz w raporcie, czym się różnimy i dlaczego. Bez nowego ADR, chyba że zmieniasz kontrakt w `core` (wtedy krótki dopisek do ADR-0108).

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`; testy ui i app (`pnpm test:related`, potem pełne pakietów); `pnpm exec vitest run tools/code-health`; skan i18n bez nowych polskich literałów poza katalogami; każdy nowy test poniżej ok. 5 s; plik w `changelog.d/`.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem poprawka, jeden glitch); każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków), bez prettiera z domyślną szerokością.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1116-raport.md: przyczyna, rozwiązanie i wzorzec z różnicami, wejście (klawiatura, pad, dotyk), testy z dowodem (padają bez poprawki), czego nie sprawdzono, gałąź i SHA.
