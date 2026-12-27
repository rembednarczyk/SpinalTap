# ADR-0129: Osłona (wejście, krok wzdłuż, wyjście) z klipów Mixamo

Status: Przyjęty (17.12, odpowiedzi użytkownika w sekcji „Pytania do użytkownika”; szkic z 17.12, polecenie użytkownika „zaplanuj ADR-y dla drabiny, skrzyń i osłony”; druga część etapu B animacji Mixamo). Dotyczy ADR-0089 (AI walki, wariant C: osłony), ADR-0016 (kucanie), ADR-0126 (wzór pola w `Transform`), ADR-0090 (klipy Mixamo), ADR-0002. Wzorzec: Cover System z gier z widokiem z oczu i trzeciej osoby (punkty osłon z kierunkiem i wysokością, wejście, wychylenie, ruch wzdłuż; Gears of War, The Division) oraz maszyna stanów animacji sterowana stanem sim.

## Kontekst
- Klipy z Dysku (`/root/mixamo/Action Adventure Pack (1)`): `stand to cover`, `left cover sneak`, `right cover sneak`, `cover to stand` (po jednym i po wariancie „(2)”). To kandydat 2 z `docs/animacje-mixamo.md`.
- Renderer nie ma stanu osłony, `Transform` go nie niesie. W sim osłony też nie ma: ADR-0089 wybrał wariant B, a C (punkty osłon w treści, zachowanie „osłona, wychylenie, seria”) czeka na pomiary B i na decyzję, najpierw tylko w W-3 (backlog, „AI walki: osłony”).
- Gracz nie ma mechaniki osłony (ADR-0089: „osłona gracza” to dziś brak linii od strzelców).

## Decyzja
1. **Kontrakt.** `Transform.cover?: { amount: number; lateral: number; low: boolean }` w `core/src/ports/types.ts`: `amount` 0 poza osłoną do 1 w osłonie (łagodzony przez sim jak `crouch`), `lateral` prędkość w m/s wzdłuż osłony ze znakiem (dodatnia w prawo patrząc na osłonę), `low` to osłona niska (kuc, wychylenie nad) albo wysoka (plecami, wychylenie w bok). Pole nieobecne poza osłoną. Bez komendy i zdarzenia.
2. **Sim.** Komponent `cover` `{ pointId, normal, low, t }` dla postaci w osłonie, ustawiany przez system AI walki (ADR-0089 C: punkt osłony zarezerwowany w `tactic`) i, jeśli wejdzie, przez wejście gracza. Wejście `ENTER_COVER_TIME` = 0,5 s, wyjście `EXIT_COVER_TIME` = 0,4 s, krok wzdłuż osłony `COVER_SNEAK_SPEED` = 1,2 m/s. Ruch wzdłuż osłony ogranicza do jej długości, ściana bez przenikania. Kolejność: system osłony po `ai` i przed `movementSystem` w `createSystems()` (ADR-0002); sam wpis do rejestru kolejności jest zmianą w tym PR.
3. **Obraz.** Wpisy `coverEnter`, `coverSneakL`, `coverSneakR`, `coverExit` w sekcji `body` (przycięte `window`, `hipsFrom: "first"`). Renderer gra wejście od `amount` rosnącego, `coverSneakL/R` według znaku `lateral` z prędkością klipu do prędkości kroku, wyjście od `amount` malejącego. Postać obraca się plecami do osłony wokół normalnej `normal` (kierunek bierze z `yaw` sim).
4. **Zapis.** Punkty osłon to treść, nie zapis (ADR-0089). Komponent `cover` gracza wchodzi do `StanceSnapshot`, więc `SAVE_SCHEMA_VERSION` 65 i migracja v64 → v65 z testem w `migrations.ts`, ale tylko w etapie, który daje graczowi osłonę (pytanie 1, B i C). NPC w osłonie nie zapisuje się osobno: ADR-0089 trzyma jego `tactic` poza zapisem albo w już zapisywanym stanie AI; do potwierdzenia grepem w etapie 1.
5. **Trafienia.** Osłona niska zmniejsza trafialną sylwetkę jak kuc (ADR-0016) o dalsze 40% powierzchni głowy i tułowia, wysoka o 70%; liczby do dostrojenia po pomiarach ADR-0089.

## Test przyjęcia
- Test `sim`: wejście do punktu osłony trwa `ENTER_COVER_TIME`, `lateral` ograniczone długością osłony, wyjście przywraca `amount` 0.
- Test obrazu: klip wejścia kończy się na wysokości bioder osłony niskiej bez skoku powyżej 0,1 m na klatkę.
- `pnpm dowod` dla wejścia i kroku wzdłuż, e2e W-3 z jednym strzelcem w osłonie, migawka obejrzana.
- Hash: etap 1 (tylko obraz i kontrakt) bez zmiany. Etapy z AI i graczem zmieniają zachowanie strzelców W-3, więc złoty hash przesuwa się ręcznie z regułą w commicie; wersja zapisu 65 tylko, gdy gracz dostaje osłonę.

## Konsekwencje
- Etap 1 nie dodaje osłon w grze: bez ADR-0089 C i bez wejścia gracza pole `cover` nie jest nigdzie ustawiane, więc jedyny widok to tryb podglądu postaci.
- Zależność od ADR-0089 C: ten ADR niczego tam nie rozstrzyga, tylko dostarcza obraz i stan.

## Plan etapu 1 (17.12, po przeglądzie klipów)
- **Kontrakt** jak w pkt 1, bez zmian granic: jedno pole opcjonalne w `Transform`, bez komendy, zdarzenia i zapisu. Sim go nie ustawia, złoty hash i `SAVE_SCHEMA_VERSION` bez zmian.
- **Klipy.** Paczka ma po dwa warianty wejścia i wyjścia: `stand to cover (2)` kończy w kucu (biodra -0,51 długości nogi od pozy wiązania), `stand to cover` stojąco (-0,11); `cover to stand` zaczyna z kucu, `cover to stand (2)` ze stania. Kroki `left/right cover sneak` stoją plecami do ściany (-0,10..-0,17), więc są krokiem wzdłuż osłony wysokiej. Tablica ma 4 wpisy z pkt 3: `coverEnter` = `stand to cover (2)` (okno 0,17–1,0 s, `hipsFrom: "first"`), `coverExit` = `cover to stand` (okno 0–1,2 s, `hipsFrom: "last"`, bo kończy na stojąco), oba z `inPlace` (skręt ok. -130° i +138° zostaje w polu `turn`, obraca korzeń przez `yaw` sim), `coverSneakL/R` z `turn` (klip stoi tyłem), pętla, biodra od średniej.
- **Obraz.** Wejście i wyjście grają we własnym tempie (0,83 s i 1,2 s), `amount` wybiera tylko kierunek: sterowane samym `amount` w 0,5 i 0,4 s z pkt 2 głowa skakała o 0,11–0,13 m na klatkę. Wyjście dogrywa się po zniknięciu pola. Osłona niska trzyma ostatnią klatkę wejścia na wysokości pełnego kucu (głębokość liczona dla rigu), rig stoi pod spodem; krok wzdłuż niskiej osłony nie ma klipu (nogi stoją, korzeń jedzie), do decyzji w etapie 2. Osłona wysoka: postawa i krok z `coverSneakL/R` (dodatnie `lateral` to jej lewa ręka, plecami do osłony), bez klipu wejścia i wyjścia (tylko waga od `amount`).
- **Podgląd:** `?cover=low|high` (opcja renderera `coverPreview`), śledzona postać w pętli 8,5 s.
- **Dla etapu 2:** `ENTER_COVER_TIME` i `EXIT_COVER_TIME` krótsze od klipów (0,5/0,4 s wobec 0,83/1,2 s), więc obraz dochodzi później niż stan sim; do wyrównania albo przycięcia okien. Punkt 4: `tactic` NPC jest w zapisie (`TacticSnapshot`, od v46), więc punkt osłony zarezerwowany w `tactic` zmienia schemat zapisu także przy osłonie tylko dla NPC.

## Wykonanie etapu 2 (18.12, po ADR-0089 etap 7a)
- **Sim.** Komponent `cover { pointId, normal, low, t }` (`CoverHold` w `world/components/body.ts`) i `coverSystem` (`sim/src/systems/cover-system.ts`) po systemach AI, przed `movementSystem` (wpis w `createSystems()` z regułą ADR-0129). Strzelec z `tactic.cover` w fazie `hide` dostaje komponent, `t` rośnie do 1 w `ENTER_COVER_TIME` 0,5 s; w `peek`, po wyjściu z punktu albo obezwładnieniu maleje do 0 w `EXIT_COVER_TIME` 0,4 s i komponent znika, martwy traci go od razu. Ogłuszony albo w zamachu stoi w miejscu jak kuc 7a (`offBalance`, G-1498): obraz zostaje tak głęboko w osłonie jak ciało. `render-sync` wysyła `Transform.cover { amount: t, lateral: 0, low }`.
- **Walka bez zmian.** System nie decyduje i nie losuje: kuc, trafienia, oko i wychylenie zostają z 7a (`posture`, `COVER_CROUCH_TIME` 0,3 s). Pkt 5 (dalsze 40% sylwetki) pominięty: w 7a osłonę daje sama geometria taśmy (promień `clearShot`), mnożnik liczyłby ją drugi raz.
- **Kierunek postaci.** `yaw` sim zostaje twarzą do gracza (stożek widzenia `ganger-perception` i strzał biorą `yaw`), więc obrót plecami do osłony z pkt 3 nie wchodzi: postać kuca twarzą do taśmy i wstaje nad nią. `normal` jest w komponencie dla obrotu pokazowego, do decyzji po obejrzeniu w grze.
- **Krok wzdłuż.** `lateral` 0: strzelcy 7a nie chodzą wzdłuż taśmy, `CoverPoint` nie ma długości, więc `COVER_SNEAK_SPEED` i ograniczenie do długości osłony czekają na punkt z długością (7b).
- **Zapis.** Komponent poza zapisem: po wczytaniu powstaje z `tactic.cover` (v68) z `t` równym kucowi, więc strzelec wczytany za osłoną jest w niej od razu; wczytany w drodze do niej (kuc poniżej 1) dostaje `t` = kuc · 0,3/0,5, czyli wartość sprzed zapisu (G-1497; skulony nie mówi, ile osłony już jest, przez ostatnie 0,2 s wejścia dostaje 1); od tej wartości zaczyna też po wstaniu z ziemi w `hide`, więc wczytany wtedy idzie dalej tak samo. Wczytany w fazie `peek` z kucem powyżej 0 dostaje komponent z `t` = 1 − (1 − kuc) · 0,3/0,4, czyli dokładnie wartość sprzed zapisu (G-1481), tylko w pierwszym kroku po wczytaniu (po wstaniu z ziemi kuc stoi tam, gdzie był, a osłony już nie ma, więc nie mówi, ile jej zostało); w ogłuszeniu i w zamachu `t` stoi razem z kucem (G-1498), więc wczytany wtedy dostaje tę wartość pomniejszoną o krok, którego ogłuszenie nie odejmuje; wyprostowany nie ma go (ostatnie 5 kroków wyjścia, `t` do 0,21, nie da się odtworzyć z kucu). `SAVE_SCHEMA_VERSION` i złoty hash bez zmian (podłoga nie ma punktów osłon, migawka nie niesie komponentu).
- **Znane:** klipy grają we własnym tempie (wejście 0,83 s, wyjście 1,2 s), a strzelec strzela po ok. 0,2 s wstawania; obraz dochodzi do pionu po strzale. Do przycięcia okna `coverExit` w rendererze po obejrzeniu w grze. Rozwiązane w G-2120: wyjście zza niskiej osłony idzie za kucem symulacji (`Transform.crouch`), a broń idzie w górę razem z nim.
- **Test:** `sim/test/w3-cover-picture.test.ts` (wejście w 30 krokach, wyjście 1/24 na krok, `Transform.cover` w `RenderSync`, śmierć, wczytanie); scena hali wspólna z 7a w `test/fixtures/w3-cover-hall.ts`.

## Etapy (każdy osobny PR, ok. 80 tur)
1. Kontrakt `cover`, 4 klipy, renderer, tryb podglądu postaci w osłonie, test obrazu.
2. Komponent `cover` w sim i system osłony po ADR-0089 C: strzelec W-3 chowa się i wychyla; hash ręcznie.
3. Osłona gracza wg odpowiedzi na pytanie 1 (z zapisem v65).

## Pytania do użytkownika
Odpowiedzi użytkownika (17.12): 1. A, osłona tylko dla NPC. 2. Etap 2 czeka na pomiary wariantu B z ADR-0089.

1. Czy gracz ma mieć osłonę?
   - A: tylko NPC (rekomendacja na teraz): klipy pracują po ADR-0089 C, bez zapisu i bez nowych wejść.
   - B: gracz wchodzi automatycznie, gdy kuca przy niskiej przeszkodzie (bez nowego klawisza), wersja zapisu 65.
   - C: osobny klawisz „osłona”, wersja 65, zmiana sterowania w UI i `InputFrame`.
2. Kiedy etap 2 po ADR-0089 C: czekać na pomiary wariantu B (rekomendacja, jak w ADR-0089), czy zrobić osłonę NPC równolegle tylko w W-3?

## Zamknięcie 20.12

Etapy 1 (kontrakt `cover`, klipy, renderer) i 2 (osłona w sim, strzelec W-3 chowa się i wychyla) są w main (#1806 … #1840). Etap 3 (osłona gracza) odpada: odpowiedź użytkownika z 17.12 na pytanie 1 to „A, osłona tylko dla NPC”, więc nie ma zapisu v65 ani osłony gracza. Archiwum według przeglądu otwartych ADR-ów 20.12.
