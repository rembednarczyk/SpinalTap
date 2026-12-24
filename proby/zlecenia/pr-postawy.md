Naprawia: G-2035, G-2051, G-2052

**G-2035: klipy stania mężczyzn**
- Przyczyna: zły dobór plików. „idle (4)” i „idle (5)” z paczki Adventure to stanie plecami przy ścianie, a „idle” ogląda się przez ramię. Biodra były liczone od średniej, więc ugięte kolana zostawiały stopy w powietrzu.
- Trzy klipy podmienione, wszystkie stoją według pozy stojącej (`hipsFrom: "stand"`). Celując, tułów i głowa wracają do celu, a nogi stoją jak w klipie.
- Klatka w postoju najwyżej 45 stopni od przodu (było 171), głowa przy celowaniu 0 (było do 79), stopa 0-0,3 cm od ziemi (było 2,4-47,4).

- Broń w rękach bez celowania i strzelec w niskiej osłonie (W-3, `w3-cover`): klipy osłony są nagrane plecami do niej, z klatką o 36 stopni w jedną i głową o 42 w drugą stronę. Dopóki klip stania sumował się pod nimi, skręt był przypadkowy: strzelec z testu miał w tej klatce głowę 85 stopni w bok, inne klipy klatkę do 153 stopni od przodu. Bez klipu stania zostawał sam skręt klipu: klatka 48, głowa -42, stopy 12-13 cm nad ziemią (main 9-14).
- Teraz klipy osłony są obrócone przodem do niej: klatka 12 stopni (sam chwyt karabinu), głowa 1, stopa 0, biodra na wysokości pełnego kucnięcia, tak samo dla każdego klipu stania i dla Seki. Głowa 1,20-1,21 m; na main ten strzelec miał średnio 1,20, od 1,17 do 1,27.
- Buty za osłoną: stopa modelu była sztywna na podudziu, pochylonym w osłonie o 32-42 stopnie, więc kostka stała na ziemi, a przód buta był 10 cm pod nią. `levelToes` zadziera palce w kostce o to pochylenie. Najniższy punkt siatki w ukryciu: ganger -10,3 -> ok. -2 cm, Seki -7,8 -> ok. -2 (stojąc -3,0 i -3,4), wejście i wyjście najwyżej -3,4 (było do -11,0). Poza osłoną stopy bez zmian. Pudełkowe buty figury bez modelu dalej są sztywne.
- Z karabinem bez celowania idleM3 skręcał klatkę o 57 stopni (na main też), teraz najwyżej o 44.

**G-2051: postawa pięści**
- Przyczyna: biodra „Fight Idle” od średniej i klip stania sumowany pod postawą.
- Stopa w postawie 0-0,6 cm (było 14,8-21,4), kucanie i wstawanie od -1,0 cm (było -4,8), chód w kucki 0 (było do -8,4). Dotyczy też Seki w TPP.
- Kucanie z postawy idzie od razu w dół: biodra schodzą razem z kucaniem, a różnicę długości nóg biorą kolana (`crouchStance`). W pierwszej wersji tej gałęzi stopa na ziemi wypychała głowę o 11,5 cm w górę, na main podskoku nie było. Teraz zdrowa postać nie wychodzi ponad postawę ani kucając, ani wstając, a biodra idą najwyżej 2 cm na klatkę.
- Pięściarz stoi bokiem jak w klipie: klatka 39-51 stopni od celu, głowa na celu, tak samo dla każdego klipu stania.

- Mężczyzna w kucki stał na tej gałęzi 1,3 cm za wysoko, bo długość nóg była liczona w skali 1; teraz stopa 0 i głowa 1,262 m jak na main.

**G-2052: ogłuszenie w trakcie ciosu**
- Przyczyna: `startStagger` zeruje cios i cały klip znikał w jednej klatce.
- Figura przechodzi z ostatniej pozy w 0,1 s, ale żaden staw nie idzie szybciej niż 14 cm na klatkę (było do 174 cm). Strzelec i kopnięcie potrzebują przez to do 0,18 s: stopa ma 1,3 m do przejścia, w 0,1 s byłoby to ponad 20 cm na klatkę.
- Odrzut przy lekkim ogłuszeniu (0,3-0,45 s) trwa co najmniej 0,14 s, bo sam przesuwał nadgarstek o 36 cm w klatce.

**Luki testów 4b2b1**: broń opuszczona w 80%, powrót do celu 10% później, prawa ręka bez klipu, biodra bez przesunięcia, cios w powietrzu. Każda z tych pięciu mutacji teraz pada.

**Dowód**
- `idle-stance`, `fists-stance` i `blow-cut` padają bez zmiany i przechodzą z nią (`pnpm dowod`).
- Mutacje `docs/mutacje/postawy-walki.json` z progami z obu stron, razem z automatycznymi 77 z 77 pada.
- Arkusze przed i po obejrzane: ganger, kaito, civilian, mori, seki; przód i bok; postój, pistolet, karabin, pięści, kucki, cios, ogłuszenie w ciosie i kopnięciu (kadr ogłuszenia z pistoletem i kopnięcia bez Seki). Po poprawce kucania osobno kucanie i wstawanie z pięściami, wszystkie pięć postaci.
- Bramki: `pnpm gates` 7/7 zielone, `hashes:check` zgodne
- `held-stance` (58 testów): klatka, głowa, stopy i biodra z karabinem i pistoletem bez celowania, stojąc, w kucki i w niskiej osłonie, wejście i wyjście z niej; pada bez zmiany. Wyjście: klatka od -3 do 22 stopni od chwytu, głowa do 4, biodra od wysokości kucnięcia do +14,7 cm po 0,5 s i +31 po 0,85 s.
- `cover-boots` (2 testy): najniższy punkt siatki butów gangera i Seki w ukryciu, wejściu i wyjściu, z obu stron, stopa płasko, a po osłonie, także przerwanej, jak w modelu; pada bez zmiany.
- e2e lokalnie tylko `w3-cover`: migawka `w3-gunner-cover-low` nowa (strzelec kuca przodem do taśmy i do gracza, oba buty całe i płasko na podłodze), próg bez zmian. Resztę da CI.

**Zmienione testy, które już były**
- `fist-clips`: wysokość pięści liczona od bioder, bo cała postać stoi niżej. Próg 0,1 m bez zmian.
- `npc-blows`: wyjątek dla wiszącej postawy usunięty, stopa ma być na ziemi przez cały cios.
- `clip-variants` i `finger-model`: nowe klipy i ich kąty palców zmierzone z plików źródłowych.

**Karta Moriego**
- Najdalej sięga teraz klip terminala (port 1 na 14,24 cm, port 2 na 15,95), a nie idleM4 (15,72 i 17,29). Poprawione liczby w `test_card.py`, `test_head.py` (rozciągnięcie 22 % zamiast 33 %), karcie i dzienniku; długość kabla i głowa bez zmian.
- Bramki tego nie złapały, bo `test_card.py` czyta klipy jako tekst w Pythonie i graf importów do niego nie prowadzi, a e2e nie jest bramką lokalną. Karta jest teraz dopisana w `tools/test-related/data/far.json`.

**Znane**
- Osłona wysoka (gra jej nie używa, tylko podgląd `?cover=high`): stopy 12-13 cm nad ziemią i głowa 67 stopni w bok, jak na main.
- Postawa z pałką i ostrzem wisi 12-14 cm nad ziemią z tej samej przyczyny (biodra od średniej). Poza tą paczką.
- Ogłuszony, który nie bił i ma wolne ręce, przesuwa nadgarstek o ok. 22 cm w pierwszej klatce, bo ręce wychodzą z klipu stania od razu. Poza tą paczką.
- Ciężki cios Seki i cios NPC w trakcie kucania unoszą biodra do ok. 9 cm (Seki) i 8 cm (NPC) ponad ten sam cios na stojąco (na main do 27 i 18,5 cm; pomiar weryfikatora). Poza tą paczką.
- Bardzo ciężko ranny z pięściami przesuwa biodra o ok. 5 cm w klatce, gdy zaczyna klękać. Poza tą paczką.
- Celując z karabinu w trakcie wyjścia z osłony klatka dochodzi na ok. 0,2 s do 55 stopni (chwyt 37 i skręt klipu 19), głowa zostaje na celu.
- Wyjście z osłony przerwane w połowie przeskakuje w jednej klatce o 64-72 cm (main 64-95); trafienie w ukryciu wciska kostkę 2-3,5 cm pod ziemię na ułamek sekundy. Oba do rejestru.
- idleM3 dalej rozgląda się w bok i pochyla (klatka do 45 stopni, głowa do 98).

Tabela ciała +16,6 KB razem z 4b2b1 (budżet 45 KB), palce 14 975 B po gzip (limit 15 000 B bez zmiany). Symulacja, zapis i złoty hash bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
