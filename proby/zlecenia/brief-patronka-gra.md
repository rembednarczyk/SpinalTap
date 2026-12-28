# P4: patronka „Bronka od szwów” jako mural na klinice (ADR-0143)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/patronka, gałąź feat/adr0143-p4-patronka z origin/main **po scaleniu ścian centrum**. Użytkownik 28.12: „Patronka 3 mural”. Przyjęty szkic: S/pm/p4/uz-patronka-3-mural.jpg, siatka i kod próby S/pm/p4/robocze2/ (mural.py, maluj.py, g/mural-*), raport S/pm/p4/raport2.md, uwagi oceny S/pm/p4/ocena2.txt. Nie projektuj od nowa: ta sama postać, poza, kadr i miejsce (klinika w67499277, trzecie przęsło, piętra 2-3).

## Poprawki wobec szkicu (obiecane użytkownikowi)
1. **Twarz:** usta prosto albo kącik lekko w dół, mocniejsza zmarszczka między brwiami, nieco węższa żuchwa, wyraźniejsza powieka; skóra gładka, dwutonowy cień jak u Moriego, kropki rastra najwyżej na fartuchu i tle. Dorosła kobieta ok. 50 lat, inna osoba niż Mori i Seki.
2. **Dłoń:** igła trzymana między palcem-pęsetą a kciukiem, kciuk widoczny.
3. **Nić** biegnie z igły do prawdziwego pęknięcia tynku pod malunkiem i je zszywa; szwy nad dolnym oknem nie mogą wyglądać jak szwy na ręce.
4. **Tło** granatowe albo ciemny fiolet, bez bordowego zacieku; brzeg malunku jak stara farba na murze, zgodny z nowym pędzlem ścian.
5. **Lampiony:** trzy kotwy poza postacią. Sznury nie przecinają twarzy, soczewki ani protezy z 10 m, z chodnika i z 40 m. Reguły lampionów i strażniki kabli zostają zielone.
6. **Z daleka:** świecący kontur protezy i linii włosów, tak by z 40 m w deszczu dało się poznać postać z ręką; światło razem najwyżej 2 % ściany, z diodami i szyldami, które już tam są.
7. **Reflektorek** na wysięgniku do ok. 1 m, światło w miejscu narysowanej lampy, najwyżej jeden z ośmiu punktów światła gry.

## Wpięcie
Za `?look=full,elewacje`, jak ściany. Malunek przez istniejący shader ściany albo jedną dodatkową teksturę (najwyżej 1024 px, mipmapy, na `low` mniejsza); do 700 trójkątów; bez dodatkowego rysowania na klatkę, jeśli się da. Farba (`farba`) i pędzel ścian nie malują po twarzy. Generator obrazu w repo z opisem odtworzenia i testem własnym. Gra omija okna, rynnę, wsporniki i goły kabel.

## Obraz i koszt
Kadry: 10 m w prawdziwym kącie gry, 40 m, z chodnika, z zachodu, twarz i ręka z bliska, 22:00 w deszczu i na sucho, 13:00, high i low, ruch kroku co 7 cm (migotanie). Koszt klatki, pamięć i trójkąty wobec main.

## Dowód
Testy: miejsce i brak kolizji, światło, pierwszeństwo malunku przed pędzlem, kotwy lampionów, mipmapy, wyłączenie poza `elewacje`. Mutacje docs/mutacje/patronka.json, `--ci`. Bramki przez seki-heavy. Opis PR S/pr-patronka.md, changelog.d, wiersz w ADR-0143. Bez pusha.

## Kolizje
`koi` (szyld i akwarium) i późniejsza porcja `koi-karp` zmieniają front w66330644; `plecak` zmienia postacie.
