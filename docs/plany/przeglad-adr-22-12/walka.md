# Przegląd otwartych ADR-ów: walka, skradanie i zlecenia (22.12.2026)

ADR-y: 0125, 0110, 0089, 0091, 0075, 0135, 0073. Kod czytany na main 89ce3401 (w trakcie doszedł 1429e6f0, refaktor aplikacji H8c/H8d). Rejestry z `.claude/worktrees/rejestr-1374/docs`. Tylko odczyt: gry, testów ani skanów nie uruchamiano. Ścieżki względem `packages/`; `sim/`, `core/`, `engine/`, `ui/`, `app/` to ich `src/`.

## Podsumowanie

| ADR | Zostało | Gotowość | Zalecenie |
|---|---|---|---|
| 0125 walka wręcz | 4b2 (obraz kopnięcia, ciężkiego ciosu i uniku; zaczepka i osiłek), G-1366 | brakuje danych | uzupełnić i budować, pierwszy w kolejce |
| 0110 starcia zleceń | 3b (biuro i nabrzeże W-3), okno cichej drogi (G-1851), G-1038, schody skrytki | brakuje danych | uzupełnić i budować |
| 0089 AI walki | strojenie, 7b osłony, 7c flankowanie, znak przed serią | założenia nieaktualne | zmienić założenia |
| 0091 życie miasta | tylko strojenie po playteście | brakuje danych | zamknąć |
| 0075 chwyt i zwłoki | zabicie 0,8 s; ragdoll etapy 4–5 | założenia nieaktualne | zmienić założenia, potem archiwum |
| 0135 Golem v.XIV | wszystko | wymaga decyzji (kwestia Mori) | uzupełnić i budować |
| 0073 ikony i ubrania | E3, E4, reszta drobna | założenia nieaktualne | połączyć z 0086 |

Najpilniejsze: 0125 4b2. Mechanika kopnięcia i uniku jest na main od 21.12 (#1974), a obrazu nie ma: kopnięcie wygląda jak cios pięścią, unik nie ma klipu.

## ADR-0125 Walka wręcz z klipów Mixamo
**Zrobione:** E1 (#1768), E2, E3 a/b/c (#1799, #1832), 4a (#1964), 4b1 (#1974, 5e700f03, zapis v69). Nagłówek „Status” w ADR-ze kończy się na etapie 3.

**Dowody luki 4b2**
- `MeleeSwing` nie mówi, który ruch padł: `{ entityId, strike, windup, recovery }` (core/events/domain-events.ts:122), choć `MeleeMove = "heavy" | "kick"` istnieje (core/combat/melee.ts:97).
- Renderer zna tylko „light” i „heavy” z numeru ciosu w kombinacji (engine/renderer/melee-timing.ts:17-21, clips/fist-clips.ts `strikeClipOf`, camera/view-fists.ts:93).
- `NpcReaction` nie ma zaczepki (domain-events.ts:328). `hebi_thug` jest w katalogu (core/items/enemies.ts:66, 90 PŻ), w tabeli doświadczenia i w tekstach, a nie stoi nigdzie na mapie.
- Klipy leżą w `/root/mixamo/combat` (19 plików FBX i LISTA.txt), poza repozytorium i tylko w tym kontenerze. W `tools/animations/manifest.json` nie ma Boxing, Fist Fight A, Dodging, Knee Jabs To Uppercut, Knee Kick Lead, Roundhouse Kick, Flying Kick, Taunt.

**Czego brakuje i propozycje**
1. Kontrakt: `MeleeSwing.move?: "heavy" | "kick"`, unik w `Transform` tak jak `roll` z ADR-0126. Zatwierdza Architekt.
2. Okna klipów: agent mierzy moment uderzenia w FBX i dopasowuje do `windup` z profilu. Budżet: `body-clips.generated.ts` (dziś 1 245 353 B) rośnie najwyżej o 80 KB (moja propozycja, bez pomiaru).
3. Zaczepka: raz na walkę, graczka 2–6 m, 1,5 s, przerywa ją cios, jedna kwestia pl/en.
4. Miejsca: po jednym osiłku w 3 terytoriach (podwórze za myjnią, Rynek, stoiska przy Dworcu) w miejsce zwykłego członka, żeby limit 8 członków na chunk został.
5. Odbiór: test „każdy ruch gra swój klip” (kopnięcie nie może wybrać klipu haka), moment uderzenia w klipie ±1 klatka od `windup`, unik widoczny w FPP i TPP, zrzuty.
6. Tabela decyzji z nocy 20.12 (kopnięcie ze sprintu, ciężki cios z przytrzymania, unik nie chroni przed kulami, cywil nie oddaje, NPC nie paruje) ma dopisek „do potwierdzenia”. Mechanika jest już w grze, więc proponuję uznać ją za przyjętą, a uwagi zebrać w playteście.
7. Podział: 4b2a obraz graczki i NPC, 4b2b osiłek z zaczepką. 4b2a nie rusza zapisu; 4b2b zmienia obsadę, wymaga sprawdzenia hasha.

**Pomysł:** pojedynek na pięści. Osiłek terytorium zaczepia, graczka z podniesionymi pięściami przyjmuje wyzwanie, reszta grupy stoi i patrzy. Wygrana bez broni i bez zabicia zmniejsza urazę gangu o 10 i nie daje poszukiwania; wyciągnięcie broni kończy pojedynek i zwykła walka rusza. Korzysta z `grudge` (core/world/territories.ts) i osiłka, więc nie potrzebuje nowych modeli.

## ADR-0110 Starcia zleceń
**Zrobione:** E1 (#1166), 2a (#1171), 2b (#1186, #1236), 2c (#1967), 3a (#1977). Test G-1848 (#1972).

**Zostało:** 3b `tessen_office` i `quay_terminal`; G-1851 (decyzja 22.12: cicha droga ma istnieć zawsze); G-1038; front przez biegi schodów dla `hebi_stash`; zapowiedź rajdu w HUD (G-1014).

**Dowody:** wzorce skanu w `tools/glitch-scan/test/baseline`: `contract-no-loud-front` = hebi_stash, tessen_office; `contract-no-quiet-way` = tessen_office; `contract-spawn-in-sight` = 12 wpisów, wszystkie nabrzeże.

**Sprzeczności, które agent musiałby zgadywać**
1. `tessen_office` to rodzaj `infiltrate`: wykrycie przed skopiowaniem danych kończy zlecenie (`failContract(ctx, "detected")`, sim/systems/contract-system.ts:65), a karta `docs/pomieszczenia/tessen-office.md` pisze, że głośnej drogi nie ma. Reguła 4 wymaga tam frontu. `GUARDED` w contract-world.ts obejmuje `infiltrate`. Propozycja: zwolnić `infiltrate` z frontu, cicha droga zostaje obowiązkowa.
2. Wszystkich 5 postaci `quay_terminal` jest `onAlarm` (sim/content/tessen-w3/posts.ts:62-68): pojawiają się przy włamaniu, gdy graczka stoi przy terminalu (2484; 430). Skan mierzy je z miejsca rozmowy z Genzō. Propozycja: dla `onAlarm` mierzyć z terminalu, a pojawienie się wstrzymać, dopóki graczka widzi punkt (wzór: sim/world/crew-arrival.ts, `seesSpawns`, limit 100 m). Inaczej poprawka przesunie ludzi tak, żeby nie widział ich Genzō, a gracz dalej zobaczy, jak wyrastają z ziemi.
3. Powód braku cichej drogi w biurze nieustalony. Kandydaci: drzwi na kod, nieruchomy pomiar strażników, przerwa strażnika (minuty 20–25), której skan nie zna. Agent sprawdza sondą przed ruszeniem stanowisk. Dodatkowo strażnik (2488,6; 438,4) patrzy w ścianę 2 m przed sobą.
4. G-1851: brak definicji „okna”. Propozycja: przy każdej z 20 sprawdzonych kombinacji i przy cesze paranoid istnieje przerwa co najmniej 1,5 raza dłuższa niż przejście w kucki między osłonami, nie rzadziej niż co 12 s; test na 20 układach, który dziś pada w 4.
5. G-1038: 15 s odstępu ma działać także po limicie 45 s; gdy graczka stoi na trasie fali, fala wychodzi drugimi schodami. Pomiar: kontakt dziś po 7,8–15,0 s.
6. Dług karty nabrzeża do tego samego PR-a: osłona do 4 m od terminalu (najbliższa 4,9 m), tekst Genzō o strzelcu „na podeście wieży” (stoi na dachu rzędu N), haki `hook_hack_1/2` o magazynie i dźwigu, których nie ma.

**Hash:** zmienia się tylko, gdy scenariusz testu dotknie tych miejsc; autor raportuje, zgody nie ma.
**Kolizje:** ADR-0089 7b (te same miejsca), ADR-0082 (zamknięty, źródło planu W-3).
**Pomysł:** rozpoznanie. Gdy graczka obejrzy miejsce skanerem przed wejściem, mapa w telefonie zapamiętuje oznaczonych strażników i obie drogi, a zleceniodawca po robocie komentuje styl (po cichu, siłą, bez zabitych). Styl jest już liczony w core/contracts/debrief.ts i scoring.ts, brakuje kwestii i widoku.

## ADR-0089 AI walki i krzywa trudności
**Zrobione:** E1 #684, E2 #698, E3 #700, E4 #702, E5 #703 i #704, E6 #705, 7a #1817, dyscyplina ognia Tessen #1897.

**Zostało:** strojenie pod cele tempa, 7b, 7c, znak przed serią (decyzja „będzie”, w kodzie tylko laser strzelca i zamach w zwarciu).

**Dlaczego założenia nie działają**
- `sim/test/combat-pace.test.ts` pilnuje dzisiejszych pasm, `PACE_TARGETS` nie są asercjami. Czas zabicia członka gangu 0,87–1,15 s przy celu 1,8–3; bierna graczka przeżywa ponad 60–100 s przy celu 10–14; ochroniarz 1,4–2,0 s przy celu 3–4,5.
- Decyzja 17.11: dłuższy czas zabicia tylko z ruchu wroga, bez zmiany PŻ. Etapy 3–4 dały ruch i prawie nie zmieniły czasu.
- `docs/plany/trasa-2h.md`, wariant C: dwa razy szybszy SMG dał w zleceniu medianę 106,5 PŻ straty i ratunek w 5 z 6 ziaren. Cel dla jednego wroga kłóci się z walką z grupą.
- Punkty osłon są tylko w W-3 (sim/content/cover-points.ts).

**Nowe założenia**
1. Skreślić cel czasu zabicia, zostawić podłogę 0,8 s (dzisiejsze pasmo).
2. Mierzyć grupę 3 wrogów: bierna graczka ginie na Normalnym po 12–18 s, na Trudnym najwyżej 0,65 tego, na Opowieści co najmniej 1,6 raza dłużej. Agent mierzy SMG ×1,3 i ×1,5. Odbiór na trasie: mediana straty w zleceniu do 60 PŻ, 0 uratowań na 6 ziarnach.
3. Znak przed serią 0,3–0,35 s (Opowieść ×1,6, Trudny ×0,8, wzór `snipeTell`): krótki błysk przy lufie. Test: żadna pierwsza kula serii bez znaku.
4. 7b bez generatora na całe miasto: 3–6 punktów wpisanych ręcznie w każdym miejscu zlecenia, razem z ADR-0110. Test: punkt poza ścianą, osłona 0,9–1,2 m, czysta linia strzału po wychyleniu, najwyżej 32 promienie na krok.
5. 7c tylko dla Tessen.
**Pomysł (rozwija decyzję 18.12 o różnych dynamikach):** każda frakcja walczy inaczej i da się to usłyszeć. Tessen: osłony, dwójki, krótkie komendy, jeden przyciska, drugi obchodzi. Hebi: szarża, hałas, mało osłon, po śmierci ochroniarza połowa ucieka. Kagami: cisza, brak okrzyków, jeden celny strzał ze znakiem.
**Do użytkownika:** czy walki mają być trudniejsze niż dziś (kierunek), po playteście.

## ADR-0091 Życie miasta między zleceniami
**Zrobione:** E1–E6 (#742–#746, #752, #754, #756, #829, #821), odrodzenie członków (#1801). E8 jest zrobione przez ADR-0116 6c: `securityAt` zwraca zawsze Tessen (sim/systems/crime-report.ts:36); tekst ADR-a pisze „odłożone”.
**Zostało:** E7, strojenie po playteście, bez miar.
**Propozycja:** dopisać stan E8, przenieść ADR do archiwum, E7 do backlogu. Najpierw sonda agenta: liczba ostrzeżeń i prowokacji na 30 minut spaceru, zarobek z przestępstw (nie więcej niż połowa stawki zleceń 215–235 €$/min z testów `w3-sabotage*.test.ts`), czas powrotu do tolerancji.
**Pomysł na osobny ADR:** skutki widoczne na ulicy. Po trzech udaremnionych przestępstwach w dzielnicy grupa w tym terytorium pustoszeje na dobę, a przechodnie i sprzedawcy o tym mówią. Bez nowych modeli.

## ADR-0075 Chwyt, ragdoll, zwłoki
**Zrobione:** E1 #359, E2 #371, G-457 #370. E3 zastąpił ADR-0119. Animacje z klipów w ADR-0125 3c.
**Zostało:** decyzja 19.12 „zabicie w chwycie 0,8 s, duszenie 1,2 s” niezrobiona: `TAKEDOWN_TIME = 1.2` (sim/systems/takedown-system.ts:20), `KILL_TIME = 1.2` (engine/renderer/grab-pose.ts:24). Ragdoll jest tylko dla potrąconych (ADR-0118).
**Luki**
1. `TakedownStarted.duration` idzie przed wyborem. Propozycja: czas w `TakedownChosen`.
2. Quick Takedown (×0,6) daje 0,48 s, a skręt głowy 0,4 + 0,12 = 0,52 s się nie mieści. Propozycja: skalować klip długością fazy; to zamyka też G-482 (klip duszenia urywa się w 60%).
3. Test: zabicie 0,8 s, z perkiem 0,48 s, duszenie 1,2 s i 0,72 s, skręt przed końcem fazy.
4. E4–E5 skreślić: decyzja 13.12 ogranicza ragdoll do ewidentnych przełamań, śmierć grają klipy kierunkowe, a ciało jest w symulacji. Śmierć w skoku i na drabinie (G-481) załatwić opuszczeniem ciała na grunt.
**Do użytkownika:** czy ragdoll przy strzałach skreślić (rekomendacja: tak).

## ADR-0135 Golem v.XIV
**Zrobione:** nic, `git grep -i golem` poza docs jest puste. Skala: 103 pliki, 476 linii z „quickhack”.
**Luki**
1. „Złoty hash bez zmian” jest nieprawdą: hash liczy cały zapis z numerem wersji, a zmiana `StyleKind "quickhack"` (core/progression/style.ts:9,11) wymaga v70. Potrzebna zgoda na hash; test migracji: styl i postęp z v69 przeżywają.
2. Teksty: PL world.ts:248-253, 266, 267, 310, domain.ts:146, 294, progression.ts:85, 91, m3-echo.ink:101 i test `narrative/test/mori-opening.test.ts`. Potrzebna odmiana. Propozycja: „Golem v.XIV” to system, a pojedyncze działania to „polecenia” („+{ram} RAM za polecenie”). Szerokość w HUD do sprawdzenia przy 667 × 375.
3. Klawisze sprawdzone: wybór działa na cyfrach w skanerze (engine/input/keymap.ts:119-130), nazwy nie ma w ustawieniach gracza, więc migracja ustawień niepotrzebna.
4. Podział: PR 1 teksty i Mori (widoczne, bez hasha), PR 2 kod i migracja skryptem, wtedy gdy otwartych gałęzi jest mało.
**Warianty Mori (wybiera użytkownik), wzór długości: dwa zdania**
- A: „Przy okazji masz Golema, wersja czternasta. Poprzednie trzynaście się nie przyjęło, więc doceń.” / „You've also got a Golem, version fourteen. The first thirteen didn't take, so be grateful.”
- B: „Wgrałem ci Golema v.XIV. Zbudowano go dla wojska, ale wolał myśleć, więc oddali go tanio.” / „I loaded you a Golem v.XIV. They built it for the army, but it preferred to think, so it went cheap.”
- C: „Masz w głowie Golema v.XIV. Na razie tylko słucha; jak zacznie wykładać o ludzkości, przyjdź, to wyłączę.” / „There's a Golem v.XIV in your head. For now it just listens; if it starts lecturing you on humanity, come back and I'll switch it off.”
Rekomendacja: C, bo zapowiada pomysł poniżej. Po każdej kwestii zostaje zdanie, co system robi („Spojrzysz na kogoś z wszczepami albo na kamerę…”).
**Pomysł:** Golem odzywa się tekstem w skanerze. 12 krótkich uwag, każda raz na grę, najwyżej jedna na 5 minut; w akcie III milknie, tak jak u Lema. Osobny etap po zmianie nazwy, wymaga pola w zapisie.

## ADR-0073 Ikony i wygląd ubrań
**Zrobione:** E1 #334, E2 #340.
**Zostało:** E3 (lamówka rzadkości na Seki, wspólne barwy, kombinezon Tessen), E4 (siatki), ikony w panelu łupu i w „Naprawie”, G-419 (S4).
**Dowody:** siatki ubrań przejął ADR-0086 (app/public/garments, `garment-*` w engine). `AppearanceDescriptor` bez rzadkości (core/ports/types.ts:594-603). Barwy zdublowane: `LOOT_STRIP` (engine/renderer/props.ts:72) i `RARITY_INK` (ui/icons/rarity-ink.ts:9). Domyślna kamera to FPP, więc lamówkę widać tylko w TPP i w podglądzie.
**Propozycja:** E4 wykreślić na rzecz 0086. Lamówka jako jeden punkt 0086: świecący pasek 1,5 cm na krawędzi kurtki, od „niezwykłej” wzwyż, barwa w wierzchołkach (bez nowego wywołania rysowania), migawka NPR. Ikony w łupie i wspólna tabela barw w core/items/rarity.ts jako dwa małe zadania backlogu. Potem archiwum 0073.

## Kolejność
1. 0125 4b2a (gracz ma mechanikę bez obrazu). 2. 0075 zabicie 0,8 s z G-482, potem archiwum. 3. 0110 3b z G-1851 i punktami osłon 0089 7b w tych samych miejscach. 4. 0089 znak przed serią i strojenie na grupie, po H3 (`dealDamage`). 5. 0125 4b2b. 6. 0135, gdy otwartych gałęzi jest mało. 0091 i 0073 do archiwum od razu, same dokumenty.
Plan H1 nie zależy od tych ADR-ów: P2 (kamera po wczytaniu) rusza `view-melee.ts` i `choke-arms.ts`, więc 0125 4b2a i 0075 nie powinny iść równolegle z P2.

## Pytania do użytkownika (tylko gust i kierunek)
1. Kwestia Mori: A, B czy C.
2. Czy ragdoll przy strzałach skreślić (rekomendacja: tak).
3. Czy walka z grupą ma być groźniejsza niż dziś.
4. Które pomysły wziąć: pojedynek na pięści, różne frakcje, rozpoznanie, głos Golema, skutki na ulicy. Rekomendacja: pojedynek i frakcje.
5. Zgoda na złoty hash dla 0135 (sama wersja zapisu).

## Nie sprawdzone
Gra na telefonie i padzie (zasięg kciuka przy kopnięciu i uniku); przyczyna braku cichej drogi w biurze; rzeczywisty przyrost pliku klipów; działanie progów proponowanych tu jako liczby (to propozycje, nie pomiary); dzisiejszy wygląd kombinezonu Tessen; użycie klipów kroku w bok u NPC.
