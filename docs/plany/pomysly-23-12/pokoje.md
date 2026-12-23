# Pokoje, które pamiętają (ADR-0099, po W8)

## Cel dla gracza
Gracz wraca do kliniki albo Koi i widzi ślad po tym, co zrobił w fabule. Ślad pojawia się, gdy nie patrzy. Nic nie trzeba klikać i nic nie wyskakuje na ekranie.

## Co już jest w kodzie
Ścieżki od `packages/`.
- Detal pokoi stoi ręcznie i na stałe: `sim/src/content/{clinic,koi}-detail.ts`, lista w `room-detail-scenery.ts:74`. Jest wypiekany w blok mebli 256 m (`engine/src/renderer/mapcity/prop-block.ts:33,143`), więc wymiana w bloku to wypiek całego bloku.
- Warunek na flagi: `Presence` z `all/any/none` (`sim/src/world/presence.ts`). Wybory fabularne leżą osobno, w `story.choices` (`core/src/story/story.ts:130`).
- Wzór stanu świata z flag: `FaraHoloSync` wysyła efekt po zmianie, a `HudSyncController.reset` zeruje go po `clear` (`app/src/controllers/hud-sync.ts:129-132`). Wzór osobnej siatki: `GalleryDetailView`.
- Flagi: `met_fixer`, `reported_back`, `kagami_job` (`narrative/ink/pl/m0.ink:82,105,206`), `mori_module` (`m3-echo.ink:128`), `act2_ending`, `ending:<id>`, `seen:act3_epilogue`. Wybór `job` zapada w `m0.ink:195-202`.

## Jak działa
Każdy pokój ma pole na jedną rzecz. Wiersze sprawdzamy od góry, wygrywa pierwszy pasujący, bez pasującego pole jest puste.

| Pokój | Warunek | Rzecz | Skąd |
|---|---|---|---|
| Klinika | `ending:aya` | teczka pacjenta z napisem AYA | Mori wpisuje ją do kartoteki (`m3-echo.ink:152`) |
| | `ending:seki` | pinceta i stojak z pustym gniazdem | Mori wyjął moduł pincetą do fiolki, potem ją sprzedał |
| | `mori_module` | igła na tacce i wydruk skanu | igła i skan z ink; wydruk to dopisek |
| Koi | `seen:act3_epilogue` i `choices.job = refused` | butelka sake i czysta czarka | „Kaito stawia ci sake” (`m3-zrodlo.ink:232`) |
| | `kagami_job` bez `act2_ending` | odtwarzacz | „Kaito puszcza nagranie”; wygląd to dopisek |
| | `met_fixer` bez `reported_back` | rozwinięta barowa ścierka | w niej był pistolet |

Przy `job = taken` Kaito wypłaca premię, a rzeczy ink nie podaje, więc po epilogu lada zostaje pusta. Wiersz ma pole `presence` i nieobowiązkowe `choice`; nowych flag nie ma. Dopiski zatwierdza kurator.

**Kapsuła** odchodzi do osobnego projektu. Dziś to pokój na wynajem z rzeczami obcego lokatora (karta `capsule.md`), więc jedna podmieniona rzecz wyglądałaby jak błąd. Użytkownik zdecydował 23.12, że Seki tam zamieszka, więc pokój zmieni się cały (`kapsula.md`).

**Miejsca** (stare współrzędne pokoi, model do 0,30 × 0,40 m):
- Klinika: lada recepcji, wierzch 1,05 m, środek x −10,36, z 1,70. Czytnik i drobiazgi stoją obok.
- Koi: lada, wierzch 1,10 m, środek x 13,70, z 4,25, między Kaito a stołkiem na z 5. Szklanki kończą się na z 2,2.

**Generator** nie czyta flag. Gdy ubierze te pokoje, dostanie pola w `taken` zawsze, także puste, więc zwykły drobiazg nie drgnie po zmianie flagi.

**Wymiana.** Silnik trzyma stan pokazany i żądany, osobno dla pokoju. Podmienia, gdy:
- oko jest poza pokojem, co najmniej 15 m od pola, a pole poza kadrem;
- albo oko jest co najmniej 50 m od pola;
- albo widoki wyczyszczono (nowa gra, wczytanie): od razu z flag.

Dwie flagi przed wymianą: widać tylko ostatni stan. Rozmowa niczego nie zmienia do wyjścia.

**Rysunek.** Osobna siatka na pokój, na materiale `streetProp`, włączona do 45 m, gaszona od 50 m. Pokoje stoją po dwóch stronach deptaka, więc bywają widoczne oba: najwyżej 2 wywołania, z G-buforem 4. Model do 1500 trójkątów. Rysuje je nowy `RoomMemoryView` w `renderer/rooms/`, wpisany na listę `ScenePart` z H6. `CapsuleRoomView` zostaje bez zmian.

**Reset.** `RoomMemorySync` stoi obok `FaraHoloSync` i zeruje go `HudSyncController.reset` (wpis `hud` w `SESSION_PARTS`). `RoomMemoryView` ma wiersz w tabeli `AFTER_CLEAR` z H1 K4: gubi stan pokazany i czeka na pierwszy efekt.

**Kolizje.** Zero nowych brył, graf nawigacji bez zmian.

## Teksty PL i EN przykładowe
Nowych kluczy i18n nie ma, na modelu jest tylko „AYA”. Wpis w `changelog.d`:
- PL: „Klinika i Neon Koi zmieniają się po ważnych chwilach fabuły.”
- EN: “The clinic and Neon Koi change after key story moments.”

## Zapis i złoty hash
Bez zmian. Stan wynika z zapisanych flag i wyborów, stare zapisy dostają go od razu. Symulacja nie zyskuje encji, brył ani id.

## Podział na PR-y
1. **Reguły, S** (Simulation; efekt `room-memory` w portach to kontrakt, więc przegląd Architekta): `content/room-memory.ts` z `roomMemory(flags, choices)`.
2. **Modele, S** (Rendering): 6 kształtów na końcu `ROOM_DETAIL_SHAPES`, nowy `room-detail-pamiec-props.glb` (`room-detail-props.glb` ma 721 z 768 KiB), dopisany do listy w `engine/test/room-detail-props.test.ts`. Nie obok partii 0099 W5–W8.
3. **Widok i wymiana, M** (Rendering, Infra): `RoomMemoryView`, `RoomMemorySync`, inwentarz `tools/rooms`, karty. Po H1 K4 i H6.

## Przyjęcie
- Reguły: każdy układ użytych flag razy trzy stany wyboru `job` (brak, `refused`, `taken`) daje najwyżej jedną rzecz na pole; każdy wiersz z warunkiem i bez; `taken` po epilogu to pusta lada.
- Wymiana: 14,9 i 15,1 m; pole w kadrze i poza nim; 49,9 i 50,1 m w kadrze; w pokoju nigdy; po wczytaniu od razu, także z pokoju do pokoju.
- Podparcie: spód do 5 mm od wierzchu, cały obrys na ladzie, zero przecięć z sąsiadami.
- Mutacje: brak warunku kadru, 15 → 5 m, odwrócone `none`, pominięte `choice`, zamiana wierszy, brak resetu po każdej stronie.
- Zrzuty z 3 m: 6 wariantów i 2 stany puste, high i low. `npr-perf` w budżecie.

## Czego nie robimy
Nagród, podnoszenia, podpowiedzi, dźwięków, nowych flag, kapsuły, kwestii o tych rzeczach (rozmowa mogłaby wyprzedzić wymianę).

## Ryzyka
- Gracz nie zauważy: jeśli na zrzucie z 3 m rzecz się nie czyta, model wraca do poprawki przed PR 3.
- W8 zajmie pole: test podparcia i przecięć padnie w PR-ze W8.

## Krytyka
Wdrożone: sake z wyborem `job`, rzeczy tylko z ink albo oznaczony dopisek, siatka na pokój, własny widok po H6, reset z obu stron, lista plików w teście, mniejszy zakres. Bezprzedmiotowe po odłożeniu kapsuły: worek, jego dwa testy, półka wobec `room-props.glb`, para `ending:seki` i `ending:kagami`. Odrzucone: nowa flaga dla `job`, bo wybór już jest w zapisie.
