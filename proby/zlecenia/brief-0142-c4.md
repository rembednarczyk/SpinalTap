# ADR-0142 C4: nowe cieniowanie postaci włączone dla gracza
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). ADR: docs/adr/0142-*.md (wiersz C4 i „Przyjęcie”). Worktree `cien-c4`, gałąź feat/adr0142-c4-wlaczenie, z main po scaleniu #2266.

## Zgoda użytkownika (1.01)
„Tak, cieniowanie odpowiada”, na pytanie, czy z kolorami z arkusza włączyć je w grze po kontroli i testach. Obraz jest przyjęty: nie stroisz kolorów, progów ani neonów.

## Zakres
1. Nowe cieniowanie jest domyślne na high, medium i low. Stary wygląd zostaje pod parametrem `?shading=dawne` (decyzja z 23.12); `?shading=sheet` działa dalej i znaczy to samo co domyślne. Zmień `packages/app/src/{boot-params,game-renderer}.ts` i opisy parametru; domyślną wartość silnika trzymaj w jednym miejscu. Podgląd postaci (`tools/character-preview`), arena i narzędzia zdjęć mają rysować to, co gra.
2. G-2378: lalka Seki w ekwipunku (`renderer/preview-stage.ts:245`) i każda inna scena z postacią (menu, tworzenie, podgląd ubrania, zdjęcia) w tym samym cieniowaniu co gra, przy obu ustawieniach. Przeszukaj wszystkie miejsca, które tworzą `ToonMaterials` albo `MoonShadow`.
3. G-2379: testy dla ośmiu miejsc bez testu (lista we wpisie i dopisku; mutacje: S/v0142/mut1, S/v0142b/mut1.log). Każda mutacja ma kłaść test.
4. Migawki: nowe obrazy `e2e/npr-perf.spec.ts`, `models.spec.ts` i każde inne, na którym stoi postać, tylko te, które zmienia cieniowanie. Obejrzyj każdą przed commitem i zapisz stare obok nowych w S/pm/c4/ark1.png. `reference-m0` w swoim progu. Progów i budżetów nie podnosisz; gdy jakiś pada, podaj liczby i zostaw go mnie.
5. Koszt: klatka low i high main | C4 na Rynku, w tłumie i w klinice, po 2 biegi, przez GitHub (docs/agenci-kroki/zdjecia.md), liczba programów shaderów, czas do pierwszej klatki. Kompilacja nie może dołożyć przycięcia w czasie gry: programy gotowe przed pokazaniem postaci, jak dziś. Zmierzone wcześniej za przełącznikiem: low +5 do +11%, high +3 do +7%; potem doszły kolory (624 działania na piksel postaci zamiast 535), ich kosztu nikt nie zmierzył. Jeżeli da się to obniżyć bez zmiany obrazu (wspólne programy, obliczenia raz na postać), zrób to; próbę opisz liczbami.
6. Wpis w changelog.d dla gracza, ADR-0142 (wiersz C4, Stan), bez rejestru.

7. Uwagi kontroli kolorów (S/v0142k): podmiany tekstów z S/c4-teksty.json (komentarz w toon-shader-light.ts i zdanie w ADR; zdanie o testach „przed C4” zaktualizuj). Testy, które kładą osiem przeżywających mutacji z v0142k/mut1: exposure 2,6 i 15, kontrast skóry 1,7, nasycenie ubrania 2,6, grey 1, biel 0,14, oko nasycane jak ubranie, światło skóry [1,04, 1, 0,95]. Oczekiwane liczby wpisz w test, nie czytaj ich z SHEET_LOOK. Biel: dwie bliskie sobie biele (0,80 i 0,88) w świetle dnia dają różne wartości poniżej 1.
8. Obejrzyj czerwony neon na skórze i postać w ruchu (krótki film S/pm/c4/film.mp4: chód ze słońca w cień, obrót, noc przy neonach), bo tego po zmianie kolorów nikt nie widział. W pełnym słońcu biała koszula Kaito ma 79% pikseli z kanałem 255: pokaż zbliżenie, nie poprawiaj bez zgłoszenia.

## Przyjęcie
- Start bez parametrów: nowe cieniowanie na wszystkich postaciach, także tłumie z daleka i lalce; `?shading=dawne`: obraz main sprzed zmiany (te same warunki, różnica najwyżej jak między dwoma biegami main).
- Zapis gry bez zmian, przełącznik tylko w adresie.
- Testy progów z obu stron i miejsc podłączenia, mutacje według S/mutacje-ci.md.

## Kolizje i maszyna
dobycie (`clips/*`, `loadout.ts`), ladowanie i kop-sprint (`clips/{air,roll,move}-clips.ts`, `camera/view-*`), luk i rondo (sim). Jedna przeglądarka naraz, zdjęcia i mutacje przez GitHub, po jednym procesie testów; dysku ok. 2-3 GB, sprzątaj własne katalogi. Wzorów użytkownika (/root/wzor-seki) nie kopiuj nigdzie.
