**Gracz widzi:** obraz ten sam. Klatka kosztuje mniej procesora, a w marszu i w jeździe maleją skoki przy zaparkowanych autach.

**Jak działa**
- **Drony:** przeliczane są tylko te w kadrze, razem z plamą światła na bruku. Pyta o to sama scena, tymi płaszczyznami, którymi zaraz rysuje, więc dron wchodzący w kadr jest od razu. Wychodzący zwija się raz.
- Na kartę idą tylko użyte zakresy bufora, nie cały.
- **Auta:** 648 zaparkowanych aut ma jeden bufor, ok. 100 MB. Szedł cały, gdy jedno auto zmieniło wersję na bliską albo daleką, czyli ok. 2 razy na sekundę w marszu. Teraz idzie zakres tego auta. Tak samo auta jadące, unoszące się i zbliżenia.
- **Meble:** liczba sztuk narysowanych z detalem liczy się dopiero, gdy ktoś o nią zapyta (testy, podgląd), nie co klatkę.

**Pomiar** (Node, dane miasta z gry, stary i nowy kod na przemian na tej samej scenie, wspólna maszyna z load ok. 7)

| Scena | Przed | Po | Zmiana | Na kartę, KB na klatkę |
|---|---|---|---|---|
| drony, postój na Rynku z obrotem | 0,36 ms | 0,09 ms | −73% | 1158 → 50 |
| drony, marsz | 0,32 ms | 0,11 ms | −64% | 1158 → 95 |
| meble na Rynku | 0,21 ms | 0,007 ms | −97% | nic |
| zaparkowane, marsz 30 s, p99 klatki | 22,9 ms | 3,2 ms | | 3043 → poniżej 1 |
| zaparkowane, jazda 30 s, p99 klatki | 27,4 ms | 1,7 ms | | 6594 → 2 |
| 40 zaparkowanych, postój | 0,007 ms | 0,008 ms | bez różnicy | 0 → 0 |
| 20 jadących blisko kamery | 1,91 ms | 1,85 ms | bez różnicy | 3843 → 3459 |

Pierwsze trzy wiersze to mediana par okien. Przeliczanych na klatkę: dronów 13–20 → 5–7, sztuk mebli 4994 → 0.

**Ryzyka**
- **Auta jadące** nadal przeliczają się co klatkę, a wywołań wysyłki jest więcej (przy 20 autach 4 → 38). W pozycji „auta” na postoju telefon może nie pokazać zysku.
- Częściowa wysyłka do bufora zależy od sterownika karty. Rozstrzygnie pomiar telefonu.

**Kadry** (gra w przeglądarce, 10 widoków z dronami, patrolem z plamą, unoszącym się autem i zaparkowanymi)
- W zatrzymanej scenie nowy zapis i zapis wszystkich dronów z całymi buforami aut dają ten sam obraz: 0 różnych pikseli w każdym widoku. Oba zapisy w nowym buildzie. Dwa widoki z Krakowskiego liczone bez cząsteczek, bo z nimi kłąb pary zmieniał 1703 piksele.
- Stary i nowy build osobno różnią się deszczem i ziarnem, w podobnej skali co stary build z samym sobą. Wywołania rysowania takie same w 9 z 10 widoków, w dziesiątym 63 → 61, bo bez drona w kadrze ich siatka nie jest rysowana.

**Pomiar telefonu:** `?koszt=miasto` liczy zapis dronów do „drony” także wtedy, gdy dzieje się w trakcie rysowania. Pozycje „drony”, „auta” i „inne” porównać z drugim pomiarem (1,04, 1,39 i 1,70 ms). Telefonu nie zmierzono.

**Bez zmian:** wygląd, liczba dronów i aut, schemat zapisu, złote hashe, kontrakty.

**Testy**
- Bramki zielone (typecheck, lint, depcheck, code-health, testy powiązane, hashe, build). Dowód: testy padają na starym kodzie, przechodzą na nowym.
- 31 mutacji w `docs/mutacje/adr0079-drony.json`: w pełnym przebiegu padło 27, na cztery pozostałe doszły testy i w powtórce padły.
- Specy e2e z repozytorium nie były puszczane lokalnie, sprawdza je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
