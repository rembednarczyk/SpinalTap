# ADR-0127: Drabina, wyjście górą i zeskok z klipów Mixamo

Status: Przyjęty (17.12, odpowiedzi użytkownika w sekcji „Pytania do użytkownika”; szkic z 17.12, polecenie użytkownika „zaplanuj ADR-y dla drabiny, skrzyń i osłony”; druga część etapu B animacji Mixamo). Dotyczy ADR-0021 (skoki, lądowanie, drabiny), ADR-0090 (klipy Mixamo, p. 16), ADR-0126 (wzór pola `Transform.roll`), ADR-0002 (kolejność systemów). Wzorzec: Animation State Machine sterowana stanem symulacji, jak w ADR-0126; bez dodatkowego wzorca spoza tego.

## Kontekst
- Dziś drabina ma w obrazie jedną pętlę wspinania (`Transform.climb`, prędkość w m/s). Przy górze `ladder-system.ts` puszcza drabinę i ustawia `mantle` o długości `STEP_OFF_TIME` = 0,6 s (podciągnięcie na krawędź w `movementSystem`). Puszczenie drabiny w dół daje `PUSH_OFF` i zwykły lot, bez osobnego obrazu.
- Klipy z Dysku (`/root/mixamo/_root`): `Climbing To Top` (plik 2,1 MB, kilka sekund, pełne wyjście górą z pozycji na szczeblach do stania na krawędzi) i `Jumping Down` (0,5 MB, zeskok). Raport etapu B (cz. 1) odłożył je, bo renderer nie wie, że postać właśnie wychodzi górą ani że zeskakuje. Długości w sekundach mierzy etap 1 z manifestu narzędzia `tools/animations` (nie zmierzone w tym szkicu).
- Klip dłuższy od `STEP_OFF_TIME` ślizgałby stopy po krawędzi albo kazałby graczowi stać, gdy sim już go przesunęła.

## Decyzja
1. **Kontrakt.** `Transform.ladderOut?: { kind: "top" | "off"; t: number }` w `core/src/ports/types.ts`: `top` to wyjście górą, `off` to zeskok z drabiny (obraz dotychczasowego puszczenia przyciskiem skoku powyżej 1,5 m, p. 3); `t` w sekundach od początku, pole nieobecne poza tym. Bez nowej komendy i bez zdarzenia.
2. **Wyjście górą.** Długość `STEP_OFF_TIME` rośnie z 0,6 s do `LADDER_TOP_TIME` (propozycja 1,2 s, do ustalenia po pytaniu 1), a droga `mantle.from → to` idzie krzywą bioder z klipu (tabela 8 do 10 punktów w `sim`, jak `ROLL_PATH` w ADR-0126). Sterowanie podczas wyjścia jak dziś w mantlu: bez ruchu, kamera swobodna w granicach tułowia.
3. **Zeskok.** Dotychczasowe puszczenie drabiny przyciskiem skoku (odbicie od ściany i spadek bez zmian, bez nowego wejścia; odpowiedź użytkownika 2) wyżej niż `LADDER_DROP_MIN` = 1,5 m nad podłogą pod postacią gra `off` przez `LADDER_OFF_TIME` = 0,5 s albo do wcześniejszego lądowania (klip przycięty do fazy lotu, 1,45-1,75 s „Jumping Down”, z pochyleniem tułowia odwróconym od ściany; lądowanie obsługuje istniejący klip lądowania z ADR-0021). Poniżej progu bez zmian.
4. **Klipy.** Wpisy `ladderTop` i `ladderOff` w sekcji `body` manifestu, przycięte polem `window` (jak `dodgeRoll`), `hipsFrom: "first"`. Renderer (`clips/ladder-clips.ts`) gra je od `ladderOut.t` z prędkością `klip / czas sim`, bierze z bioder tylko wysokość i pochylenie (drogę robi symulacja). Wejście i wyjście z klipu z wagą rampy 0,12 s, jak w ADR-0126.
5. **Stan i zapis.** `mantle` jest już w stanie gracza. Jeśli `StanceSnapshot` go zapisuje, zmiana długości nie zmienia schematu i `SAVE_SCHEMA_VERSION` zostaje (64). Jeśli zapis go nie obejmuje, nowy `ladderOut` też go nie dostaje (gra zapisana na drabinie wczytuje się na drabinie). Potwierdza etap 1 grepem po `mantle` w `packages/persistence` i `core/src/save`.
6. **Kolejność systemów.** Bez zmian w `createSystems()`: `ladder-system` już poprzedza `movementSystem`.

## Test przyjęcia
- Test `sim`: pełne wyjście górą trwa `LADDER_TOP_TIME`, kończy na `l.exit` z błędem poniżej 1 cm, `ladderOut` znika po końcu; zeskok z 3 m daje `off` 0,5 s, z 1 m nie daje.
- Test obrazu (`engine`): stopa na krawędzi nie przesuwa się o więcej niż 3 cm względem świata między 60% a 100% klipu.
- `pnpm dowod`: „pada bez zmiany, przechodzi z nią” dla wyjścia górą i zeskoku; zrzuty zeskoku z drabiny Pawilonu Alchemii (`content/alchemia/pavilion.ts`) obejrzane przed commitem (spec e2e zeskoku poza repozytorium: sprawdzał tylko stan symulacji, a grupa E2E(3) jest blisko limitu jobu).
- Hash: skrypty złotego hasha wchodzą na drabinę tylko wtedy, gdy któryś ją zawiera (etap 1 sprawdza grepem). Przy zawartej drabinie hash zmienia się przez dłuższy `mantle`, zapisuje go orkiestrator ręcznie z przyczyną.

## Konsekwencje
- Wyjście górą jest dłuższe o 0,6 s, co zmienia tempo wspinaczki w W-3 i Alchemii; scenariusze e2e z drabiną mogą wymagać dłuższych czekań.
- Kamera przy wyjściu górą bez dodatkowego ruchu; ewentualne chwilowe obniżenie oczu to osobny krok.
- Zeskok z drabiny pod NPC (drabiny w treści NPC) poza zakresem.

## Etapy (każdy osobny PR, ok. 80 tur)
1. Kontrakt `ladderOut`, pomiar klipów, `LADDER_TOP_TIME`, krzywa bioder, test `sim`, wyjście górą w obrazie.
2. Zeskok `off`, próg wysokości, przycięcie klipu, dowód (bez speca e2e: test sim i test obrazu w engine; weryfikacja 17.12).

## Pytania do użytkownika
Odpowiedzi użytkownika (17.12): 1. B, wyjście górą przycięte do ok. 1,2 s. 2. Tylko animacja puszczenia drabiny powyżej 1,5 m, bez nowej mechaniki.

1. Jak długie ma być wyjście górą?
   - A: pełny klip (kilka sekund): wiernie, ale gracz stoi bezczynnie, a pościg na drabinie staje się łatwy.
   - B: klip przycięty do ok. 1,2 s (rekomendacja): widać podciągnięcie i krok na krawędź, tempo zbliżone do dziś.
   - C: zostaje 0,6 s, klip przyspieszony: najmniej zmian, ale ruchy nienaturalne.
2. Czy zeskok z drabiny ma być osobną mechaniką (klawisz w dół na wysokości), czy tylko animacją dotychczasowego puszczenia? Rekomendacja: tylko animacja puszczenia powyżej 1,5 m, bez nowego wejścia.
