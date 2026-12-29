Pełny nowy wygląd (`?look=full`) rysuje się lżej przy tym samym obrazie (ADR-0079). Gracz bez `?look=` ma kreskę bez zmian.

- **Kreska malowana** pyta kafel 4 × 4, czy jest tam co rysować. Odczyty na piksel (kreska + rozmycie cienia + kafle), 1833 × 616:

| kadr | przed | po | mniej o |
|---|---|---|---|
| Rynek | 70,7 | 27,9 | 61% |
| Krakowskie | 73,3 | 40,4 | 45% |
| zdobienia | 63,1 | 33,8 | 46% |
| megabudynek | 65,6 | 35,2 | 46% |

Cel „o połowę” spełnia tylko Rynek.
- **Trzecia klatka w locie** zostaje tylko tam, gdzie skraca klatkę; dotyczy każdego wyglądu.
- **`?koszt=moc`** mierzy cenę kreski, okien, mokrej ulicy, mroku i neonów: 11 okien, ok. 5 minut.

**Dowód.** Stary i nowy shader na wejściach zapisanych z gry: 0 innych pikseli w 4 kadrach (`S/pm/lzejsza/odczyty.log`) i na Rynku w 1080p (`hd.log`). `pnpm dowod`: pada bez zmiany, przechodzi z nią. Bramki zielone (`S/lzejsza-gates2`, `-gates3`). Mutacje 74 z 75 (`S/lzejsza-mut4`); ostatnia podmienia stałą Babylona równą 0 na 0. Narzędzie bierze najwyżej 40 linii, 130 możliwych mutacji pominęło.

**Nie sprawdzono.** Zysku w ms na telefonie. Krakowskiego w 1080p (przeglądarka padła). Gdy karta jest prawie równa procesorowi, trzecia klatka zostaje i na atrapie opóźnia drążek nawet o ok. 35 ms.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
