**Gracz widzi:** obraz i gra te same. Klatka kosztuje mniej procesora, największy zysk jest na postoju.

**Jak działa**
- Strumień kafli mapy pyta co klatkę, które kafle trzymać wokół gracza. Pierścień treści liczył się przy tym 5 razy na klatkę, pierścień ruchu 3 razy, także gdy gracz stoi.
- Teraz trzy wyniki są pamiętane osobno: treść, ruch do wczytania i ruch do zwolnienia. Każdy liczy się od nowa dopiero, gdy zmieni się miejsce (liczby x i z) albo kafle, z których powstał (`ring-memory.ts`).
- Co jest wczytane, w drodze, trzymane przez kogoś i co czeka na ponowienie, sprawdza się co klatkę jak dotąd.

**Pomiar** (Node, kafle miasta z gry, stary i nowy kod na przemian w tym samym miejscu, 41 par po 240 klatek, wspólna maszyna z load ok. 10)

| Scena | Przed | Po | Zmiana (mediana par) |
|---|---|---|---|
| postój, start gry | 1,04 ms | 0,03 ms | −97% |
| postój, nabrzeże | 0,89 ms | 0,01 ms | −98% |
| bieg 6 m/s | 1,14 ms | 0,71 ms | −36% |
| jazda 20 m/s | 0,84 ms | 0,51 ms | −37% |

| Liczeń na klatkę | Treść | Ruch do wczytania | Ruch do zwolnienia |
|---|---|---|---|
| przed, postój i marsz | 5 | 2 | 1 |
| po, postój | 0 | 0 | 0 |
| po, marsz | 1 | 1 | 1 |

**Ryzyko:** nieaktualna lista zatrzymałaby grę na ekranie wczytywania. Pilnują tego testy:
- 2,5 km trasy (start gry, nabrzeże i kawałek z powrotem) z kaflami spóźnionymi i nieudanymi: te same prośby, zwolnienia i kolejność w każdej klatce co przy liczeniu za każdym razem.
- Postój: nieudany kafel ponawiany po 30, 60 i 120 klatkach, kafel znika po zdjęciu blokady, kafel wychodzący albo wchodzący w środku klatki jest widziany od razu.

**Niezależna kontrola:** przyjęte. Stary i nowy kod dały to samo w każdej klatce: 4 ziarna po 1200 klatek z teleportami, blokadami i nieudanymi kaflami. Własny pomiar: postój −97%, bieg −35%, jazda −41%.

**Pomiar telefonu:** adres `?koszt=miasto`, pozycja „kafle” wobec 1,12 ms z drugiego pomiaru. Telefonu nie zmierzono.

**Bez zmian:** wygląd, liczba ludzi, aut i dronów, schemat zapisu, złote hashe, kontrakty.

**Testy**
- Bramki zielone (typecheck, lint, depcheck, code-health, testy powiązane, hashe, build). Dowód: testy padają na starym kodzie, przechodzą na nowym.
- 19 mutacji w `docs/mutacje/adr0079-kafle.json`: w pełnym przebiegu padło 16 z 17, na ostatnią doszedł test. Dwie kolejne dopisane po niezależnej kontroli (klucz listy do zwolnienia), z poprawionym testem padają. Zmiana nie wprowadza progu liczbowego.
- Specy e2e z repozytorium nie były puszczane lokalnie, sprawdza je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
