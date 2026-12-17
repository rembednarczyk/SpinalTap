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
