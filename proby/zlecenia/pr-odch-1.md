**Gracz widzi:** nic nowego. Włosy i spódnice ruszają się tak samo co do bitu, a klatka kosztuje mniej procesora.

**Jak działa**
- Pliki VRM powtarzają te same kule w wielu grupach: Seki ma 694 sprawdzenia kul na klatkę, a różnych środków 28.
- Kule o tym samym węźle i przesunięciu mają teraz jeden środek, promień zostaje osobno. Środek liczy się raz na klatkę.
- Pamięć środków czyści się razem z obrotami kości: na początku klatki i przy teleporcie w połowie liczenia.
- Kula na kości sprężyny albo pod nią rusza się w trakcie liczenia, więc idzie po staremu, bez pamięci. W dzisiejszych plikach modeli takich kul nie ma; ten przypadek sprawdza test na zbudowanym szkielecie.

**Pomiar** (samo `SpringBones.update` w Node, prawdziwe pliki modeli, bieg 4,2 m/s, 60 par okien po 60 klatek na przemian stary i nowy wzór, mediana par)

| Model | Sprawdzeń kul | Środków | Przed | Po | Zmiana |
|---|---|---|---|---|---|
| `seki.vrm` | 694 | 28 | 0,54 ms | 0,13 ms | −76% |
| `civilian.vrm` | 1083 | 28 | 0,87 ms | 0,23 ms | −78% |
| `mori.vrm` | 828 | 28 | 0,66 ms | 0,17 ms | −74% |
| `kaito.vrm` | 547 | 22 | 0,44 ms | 0,08 ms | −79% |
| `kurosawa.vrm` | 174 | 22 | 0,12 ms | 0,05 ms | −66% |
| `base-female.vrm` | 36 | 6 | 0,018 ms | 0,014 ms | −24% |
| razem | 3362 | 134 | 2,75 ms | 0,72 ms | −74% (kwartyle −77 i −72) |

Pierwszy bieg dał razem to samo −74%. Po pomiarze obroty kości obu wersji były równe co do bitu na każdym pliku. `ganger.vrm` nie ma sprężyn.

To pomiar samej funkcji na współdzielonej maszynie (load 7–10), bez reszty gry. Wcześniejsza próba w grze (Chromium, 4 postacie ze sprężynami na klatkę) dała od 37% do 61% mniej. W grze i na telefonie ten kod nie był jeszcze mierzony; plan zakłada tam 35% mniej w pozycji „sprężyny”.

**Niezależna kontrola:** przyjęte. 18 przebiegów po 400 klatek na 7 modelach z manifestu (teleport, zmiana skali, powrót z puli, dołożone kule na kości sprężyny) bez jednej różnicy; własny pomiar też −74%; 8 własnych mutacji pada.

**Kolejność:** scalić po pomiarze telefonu z etapem 0a, który jest punktem odniesienia (plan w `docs/plany/odchudzanie-miasta.md`).

**Bez zmian:** wygląd, schemat zapisu, złote hashe, kontrakty.

**Testy**
- `engine/test/spring-bones-same.test.ts`: porównanie co do bitu ze starym wzorem (kopia w `spring-bones-old.ts`) przez 300 kroków, z teleportem w połowie liczenia, kulą na kości sprężyny i pod nią oraz grupami, które dzielą kule. Osobno plik bez danych VRM i liczba liczeń środka na klatkę: po jednym na parę (węzeł, przesunięcie), w klatce teleportu po dwa.
- Bez zmiany pada test liczby liczeń. Porównania ze starym wzorem przechodzą po obu stronach, bo wynik ma być ten sam; ich czułość pokazują mutacje.
- Mutacje: `docs/mutacje/adr0079-sprezyny.json`, 10 z 10 pada. Zmiana nie ma progów liczbowych.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
