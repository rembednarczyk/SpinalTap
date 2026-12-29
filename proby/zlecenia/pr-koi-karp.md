Pod `?look=full` nad szyldem Neon Koi wisi karp z blachy i neonowych rurek, który powoli rusza ogonem i płetwami. Od zmierzchu do świtu, co 45 do 75 s, wypływa z niego hologramowa ryba. Przez 14 s płynie nad deptak, zawraca przed kliniką i rozsypuje się w łuski światła, a jej poświata idzie po ścianach i mokrym bruku. W pauzie ryba stoi. W dzień jest sama rzeźba. ADR-0143 P4, porcja koi-karp; zwykła gra bez zmian. Dźwięku nie ma.

**Przelot przyjęty przez użytkownika 29.12** po filmach z deptaka i z dachu; wersja po drobnych poprawkach wysłana przed scaleniem.

**Dowód**
- Mutacje na GitHubie: 202 z 203 zgodne, ostatnią zamknął potem test sprawdzony lokalnie (`S/karp-mut3/mutate.txt`). Po kontroli: zdjęcie szyldu (nowa gra) nie zabiera ścianom wspólnego materiału, 4 z 4 (`S/karp-r2-mut/`).
- Testy karpia, frontów, szyldu, muralu i lampionów: 311 zielonych. Migawka `nadbudowy-2077` bez zmian. `pnpm gates` zielone na 85efde64e (`S/karp-gates3`).
- Rurki z szyldem: 1,88% ściany (limit 2%). Rzeźba 1494 trójkąty, hologram 1358.
- Tor: 0,71 m od ścian, ponad 2,5 m od patroli dronów.
- Czas klatki wobec main (`S/karp-koszt/`, maszyny bez karty graficznej, najkrótsza klatka): w locie `high` +2,0%, `medium` +1,7%, `low` -0,4%. Bez lotu `medium` +1,3%, `low` +1,0%; na `high` maszyna zwolniła w połowie pomiaru i liczby nie ma. Rzeźba dodaje 5 wywołań rysowania (3 na `low`), hologram jedno, tylko w locie.

**Nie sprawdzono**
- telefon i prawdziwa karta graficzna
- mgła i śnieg podczas lotu

`S` = `/tmp/claude-0/s/999399459739/scratchpad`.
