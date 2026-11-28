# Zadania poboczne z wyborami: plan do decyzji (28.11)

Ostatnia pozycja listy P1 z audytu luk (`docs/audyt-luk.md`, wiersz „Pętla”: brak autorskich zadań pobocznych). Decyzja użytkownika z 28.11: najpierw plan z kilkoma pomysłami, bez pisania ink. Ten dokument proponuje pięć zadań i wspólny etap techniczny, który każde z nich potrzebuje.

## Co już jest (inwentarz)

- **Wątek główny**: cztery zadania (`m0_first_contract`, `m3_echo`, `m3_lustro`, `m3_zrodlo`, akt III z epilogiem). Używa Kaito, Mori, babci Ume, Rena, Kurosawy, archiwisty, Neon Koi, kliniki, dachu pawilonu Alchemii, przejścia T0, dziedzińca Zamku i podwórza myjni.
- **Treść poboczna bez historii**: kontrakty proceduralne (`m4-targ`, `m4-doki`), 15 scen ulicznych z wyborem raz na scenę (`enc-*.ink`, skutki tylko w reputacji i nagrodzie), tablica przestępstw (`street-crimes.ink`), rozmowy sprzedawców Alchemii (`sellers.ink`) i small talk (`m4-ulica.ink`: Hideo, Mei, Tetsu, Fumiko, Kenta, Goro, Sachiko, Oyaji).
- **Plotki bez dalszego ciągu**: `m4-ulica.ink` ustawia jednorazowe flagi `hideo_bridge`, `tetsu_alley`, `sachiko_car`, `kenta_overpass`, `goro_oyaji`, `mei_song`, `fumiko_night`, `oyaji_hebi`, `ume_archive`. Żaden kod ich nie czyta, więc są gotowymi zaczepami zadań.
- **Mechanika gotowa**:
  - kroki zadań z warunkami flag i wariantami celu (`quest-graph.ts`), dziennik i pinezka dla zadań `main: false`;
  - znacznik celu i trasa GPS (ADR-0106);
  - obecność postaci zależna od flag (`isPresent`), rozkłady dnia ze zmianą interakcji (`schedules.ts`), terytoria gangów z warunkiem;
  - reputacja sześciu frakcji (fixers, hebi, civilians, clinic, kagami, tessen), wspomnienia, wybory fabularne;
  - wszystko to zostaje w zapisie.
- **Braki, które blokują autorskie zadania** (etap 0 niżej):
  1. ink nie umie rozpocząć zadania (brak zewnętrznej funkcji `start_quest`);
  2. krok zna tylko koniunkcję warunków (`all`), bez „albo”;
  3. nagroda zadania nie daje przedmiotów;
  4. nic nie czyta flag plotek.

## Wzorzec

- **Zadanie poboczne z wyborem i odroczonym skutkiem**, jak w „Wiedźminie 3” (CD Projekt RED, wykłady GDC 2016 o projektowaniu zadań: wybór bez oczywistej dobrej odpowiedzi, skutek widoczny później w świecie, a nie tylko w liczbie).
- **Reputacja frakcji jako pamięć świata**, jak w „Fallout: New Vegas” (Obsidian): wybór przesuwa stosunek frakcji, a ta zmienia, kto rozmawia, handluje albo strzela.
- **Znaczący wybór** (Sid Meier, GDC 2012 „Interesting Decisions”): każda opcja coś daje i coś odbiera, a gracz wie dość, żeby wybierać świadomie.

Różnica u nas: skutki budujemy z mechanik, które już są (obecność postaci, rozkład dnia, sklep, terytorium, reputacja), zamiast osobnego systemu konsekwencji. Każde zadanie ma co najmniej jeden skutek, który widać w mieście, nie tylko w dzienniku.

## Pięć propozycji

Wspólne zasady każdego zadania:
- Teksty w `i18n/{en,pl}` i ink w obu językach (ADR-0056).
- 3–5 kroków, 2–3 zakończenia.
- Nagroda ze skalowania ADR-0059 (XP z poziomu dzielnicy, eddies przez reputację fixerów).
- Cel kroku z `target`, więc działają znacznik i GPS.

### 1. „Dług Oyajiego” (Alchemia, food hall P3) — najtańsze

- **Zaczep:** plotka `oyaji_hebi` (Oyaji płaci Hebi) i `goro_oyaji` (Goro wie, ile).
- **Postacie:** Oyaji, Goro, Kenta, czujka Hebi z T2 (w nocy patroluje P-2).
- **Przebieg:**
  1. Oyaji przyznaje się do długu.
  2. Goro mówi, kto zbiera.
  3. Czujka na P-2 nocą.
  4. Wybór.
- **Wybory i skutki:**
  - **Spłacić dług** (eddies w dół): Oyaji daje stały rabat w sklepie, Hebi bez zmian.
  - **Przegonić czujkę** (walka albo obezwładnienie): czujka znika z P-2, rośnie uraza Hebi w `alchemia-arcades`, a Oyaji boi się i zamyka stoisko na dwie doby.
  - **Podmienić towar z Kentą** (oszustwo): Hebi dostaje trefny towar, czujka wraca z obstawą na tydzień gry, Kenta znika z food hallu.
- **Technika:** wszystko istnieje (sklep, rozkład, obecność, terytorium). Rabat w sklepie to nowy modyfikator ceny w `trade`.
- **Koszt:** S–M.

### 2. „Wierni hologramu” (Plac po Farze) — miejsce jedyne w grze

- **Zaczep:** nowa postać przy fundamentach fary nocą: stara kościelna, która z pomocą dzieciaka-hakera utrzymuje hologram kościoła św. Michała. Tessen wydaje nakaz wyłączenia (pozwolenie na projekcję), a Kagami chce danych skanu kościoła z projektora.
- **Postacie:** kościelna (nowa), haker (nowy), Hideo (urzędnik Tessenu z rozkładem; zaczep `hideo_bridge`), Kurosawa albo człowiek Kagami.
- **Przebieg:**
  1. Kościelna prosi o pomoc.
  2. Hideo z nakazem na Bramowej.
  3. Oferta Kagami.
  4. Wybór przy projektorze.
- **Wybory i skutki:**
  - **Chronić** (podrobić pozwolenie u Hideo albo go przekupić): hologram zostaje, a nocą przy fundamentach pojawia się tłum ze zniczami; civilians w górę, tessen w dół.
  - **Sprzedać skan Kagami** (dużo eddies): hologram gaśnie na stałe, na placu stoi reklama Kagami; kagami w górę, civilians w dół.
  - **Oddać projektor Tessenowi:** hologram gaśnie, Hideo daje stały bilet metra, kościelna znika ze świata.
- **Technika:**
  - widoczność hologramu i reklamy zależna od flagi (engine `fara-holo-signs.ts` czyta stan z sim, nowa część za fasadą renderera);
  - dwie nowe postacie z modelem i rozkładem;
  - przegląd `topography-curator` (T-015).
- **Koszt:** M. Najmocniejszy widoczny skutek w mieście.

### 3. „Piosenka z piwnic” (Rynek Starego Miasta, Trasa Podziemna)

- **Zaczep:** plotka `mei_song` (Mei śpiewa piosenkę brata, który zniknął). Brat ukrywa się w piwnicach pod Rynkiem (skrytka `trasa-podziemna`).
- **Postacie:** Mei (karaoke 20–4), Tetsu (DENKI, zaczep `tetsu_alley`), brat (nowy), Hebi z terytorium `rynek`.
- **Przebieg:**
  1. Mei pyta o brata.
  2. Tetsu wskazuje zaułek za Bramą Krakowską.
  3. Trasa Podziemna (skradanie).
  4. Rozmowa z bratem, który ukradł Hebi chip.
  5. Wybór.
- **Wybory i skutki:**
  - **Wyprowadzić brata do Mei:** Mei nocą śpiewa jego piosenkę (nowy utwór w karaoke albo w radiu), a Hebi w `rynek` na dobę wrogie.
  - **Oddać chip Hebi:** brat odchodzi z miasta, Mei zamyka karaoke na tydzień, Hebi w górę.
  - **Sprzedać chip Tetsu:** Tetsu daje mod do broni (nagroda przedmiotem, etap 0), brat zostaje w piwnicach jako handlarz.
- **Technika:** wnętrze i skrytka istnieją. Nagroda przedmiotem i nowy utwór muzyki (ADR-0060 lub ADR-0013) są nowe.
- **Koszt:** M.

### 4. „Klucz urzędnika” (Hideo, Tessen, doki)

- **Zaczep:** plotka `hideo_bridge`: Hideo w drodze na przystanek gubi przepustkę Tessenu.
- **Postacie:** Hideo (rozkład Bramowa → Grodzka → autobus → SAKE), Genzō (doki, zlecenia przeciw Tessenowi), Tessen W-3.
- **Przebieg:**
  1. Przepustka znaleziona albo ukradziona z kieszeni Hideo.
  2. Genzō chce jej do W-3.
  3. Hideo błaga o zwrot.
  4. Wybór.
- **Wybory i skutki:**
  - **Oddać Hideo:** Hideo zostaje informatorem (raz w tygodniu gry SMS z ostrzeżeniem o obławie Tessenu).
  - **Dać Genzō:** zlecenia Genzō w W-3 zyskują drugie wejście (przepustka otwiera bramę wagonową), a Hideo traci pracę i zmienia rozkład (pije w SAKE cały dzień).
  - **Szantażować Hideo:** stały dochód, ale tessen w dół, a po trzecim razie Hideo zgłasza Seki (heat).
- **Technika:** rozkład z warunkiem flagi (nowe: wariant rozkładu po fladze), SMS z `phone.ink` poza kontraktami, zmiana wejścia W-3 (treść W-3, przegląd ADR-0082).
- **Koszt:** M–L.

### 5. „Archiwum babci Ume” (deptak, Brama Krakowska)

- **Zaczep:** plotka `ume_archive`: zmarły mąż Ume prowadził prywatne archiwum zdjęć Lublina sprzed korporacji. Klucz jest w skrytce w Bramie Krakowskiej, a Kagami skupuje takie zbiory (motyw pamięci z wątku głównego).
- **Postacie:** Ume, Tetsu (odczyt nośnika), człowiek Kagami, Kaito (kupiec na czarny rynek).
- **Przebieg:**
  1. Ume prosi o odzyskanie.
  2. Muzeum w Bramie Krakowskiej (wnętrze z planu `wnetrza-zabytkow.md` §1.2, na początek tylko skrytka przy bramie).
  3. Tetsu czyta nośnik.
  4. Wybór.
- **Wybory i skutki:**
  - **Oddać Ume:** nowe wspomnienie Seki (`unlock_memory`), a Ume przy ławce pokazuje zdjęcia, czyli nowa rozmowa codziennie.
  - **Sprzedać Kagami:** dużo eddies, Ume przestaje rozmawiać z Seki; kagami w górę, civilians w dół.
  - **Puścić przez Tetsu w miasto** (ekrany na fasadach): zdjęcia starego Lublina na ekranach reklamowych Krakowskiego nocą; civilians w górę, kagami w dół.
- **Technika:**
  - treść ekranów sterowana flagą (renderer: ekrany i neony już mają tekstury z atlasu);
  - wspomnienie w systemie wspomnień;
  - Brama Krakowska na razie bez wnętrza.
- **Koszt:** M. Najmocniej łączy się z tematem wątku głównego (pamięć, archiwum Kagami).

## Etap 0: wspólna technika (przed pierwszym zadaniem, osobny PR z ADR)

1. Zewnętrzna funkcja ink `start_quest(id)` i zadania poboczne w `QUEST_DEFINITIONS` z `main: false`, rozpoczynane rozmową, a nie `startsAfter`.
2. Warunek „albo” w krokach (`any` obok `all`), żeby krok kończył każdy z kilku sposobów (spłata, walka, oszustwo).
3. Nagroda zadania z przedmiotami (`QuestReward.items`), jak nagrody scen ulicznych.
4. Wariant rozkładu dnia i interakcji postaci zależny od flagi (dziś tylko obecność).
5. Test sesji na każde zadanie: każdy wybór doprowadza do zakończenia, a jego skutek widać w świecie (obecność, sklep, terytorium albo reputacja).

Koszt etapu 0: S–M. Zmienia kontrakt `core` (zadania) i `narrative` (funkcje zewnętrzne), więc idzie z ADR-em.

## Rekomendacja

1. Etap 0.
2. **„Dług Oyajiego”**: najtańsze, wszystko już stoi, sprawdza etap 0 na trzech typach rozwiązania.
3. **„Archiwum babci Ume”** albo **„Wierni hologramu”** jako drugie: oba dają skutek widoczny w mieście nocą. Archiwum mocniej łączy się z wątkiem głównym, hologram ma miejsce, którego nie ma nigdzie indziej.

**Decyzja użytkownika (28.11):** po etapie 0 pierwsze jest **„Wierni hologramu”**. Kolejność pozostałych do ustalenia.

**Decyzje do „Wiernych hologramu” (28.11 wieczór):** modele CC0 z zestawu gry dla kościelnej i hakera; osobny komunikat „nowe zadanie poboczne”; zmiana miejsca postaci po fladze tylko poza wzrokiem gracza. Etap 0: PR #1106 (ADR-0108).

Do decyzji użytkownika:
- kolejność pozostałych zadań;
- czy brat Mei wchodzi z modelem CC0 z obecnego zestawu (dla kościelnej i hakera: tak);
- czy ekran z archiwum Ume może pokazywać prawdziwe zdjęcia dawnego Lublina (licencja: tylko domena publiczna albo zdjęcia użytkownika, ADR-0063).
