# feat: nowa Seki wchodzi do gry (ADR-0132 E8s)

Seki ma nowy model według wzoru użytkownika: bob, szare oczy, wszczepy na głowie, krtani i karku, szerokie spodnie z ochraniaczami, nowe buty. Stara wychodzi z gry razem z ikoną. Mori po przebudzeniu mówi o jej portach, płycie na krtani i czujnikach.

Zmienia się też: włosy w biegu unoszą się łagodniej, kamizelka to osobna bryła (także u strażników), ubranie Seki wgniata się pod ręką, długa broń przy biodrze omija pierś. Zapis i złoty hash bez zmian.

**Koszt** (main → gałąź): wywołania 417 → 401, tekstury 346 → 320, czas klatki w szumie.

**Luźniejsze, za zgodą użytkownika z 1.01:** `garment-assets` 0,97 (było 0,99), `fpp-hands` od 300 punktów i 2 siatki (500 i 1), `model-textures` i `preview-textures` ponad 4 tekstury (5), `arm-flung` do 8 cm, `arm-limp` lewa dłoń 62 i 66 mm (57; zmierzone 60,5 i 64,3).

**Inne zmienione miary:** ręce Seki mierzone od wgniecionego ubrania; `arm-clearance` bez przedramienia we własnym luźnym rękawie (wszyscy); `hair-under` hełm 0,871 (0,902); `model-start` 39 MiB (42); `model-holes` dopuszcza wycięcie w oku z pliku Seki; `ustawienie.json` (14 ruchów) i `wiernosc.json` (7) zapisane na nowo; bez `seki-skirt` i `model-shorts`.

**Dowód:** mutacje 60 z 60, po uwagach kontroli 30 z 31 zmienionych miejsc (53121826923), ostatnią zamyka dopisany test. Typy i lint 0. Próg wstawania dotyczy tylko Seki, `cast-moves` zielone.

**Zostaje:** kropki i kreska pod pachą w kurtce Hebi w sprincie, drobniejsze żółte łatki na jej rękawie. **Nie sprawdzono:** telefon.
