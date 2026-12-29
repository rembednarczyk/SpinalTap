Pełny nowy wygląd (`?look=full` i `?look=kreska`) rysuje kreskę lżej (ADR-0079, zgoda użytkownika 29.12 po arkuszu). Bez `?look=` program kreski jest co do znaku jak na main.

- Bufor geometrii czytany z podanym poziomem (`textureLod`), więc odczyt nie zależy od sąsiednich pikseli. WebGL1 czyta jak dawniej.
- Kafel mówi osobno o czterech kierunkach; pierścień w czystym kierunku odpada, a głębokość czytamy dopiero, gdy jest potrzebna.

**Dowód** (wejścia z gry, 1833 × 616, `S/pm/kreska-lod/bieg1.log`, `pary.log`, `ark.png`)

| kadr | inne piksele | odczyty kreski | kafle + kreska, rysowanie programowe |
|---|---|---|---|
| Rynek | 0,66% | 17,6 → 15,9 | 390 → 247 ms |
| Krakowskie | 1,15% | 27,1 → 24,5 | 489 → 292 ms |
| zdobienia | 1,27% | 25,6 → 23,2 | 612 → 372 ms |
| megabudynek | 1,85% | 26,5 → 24,4 | 679 → 386 ms |

Obraz jest co do piksela jak w przyjętej próbie, a pomijanie nie zmienia żadnego piksela.

**Ruch:** scena przesunięta 8 razy o 1/8 piksela, skok kreski z kadru na kadr: Krakowskie 19,0 → 18,3% tuszu, zdobienia 29,7 → 29,1% (`spokoj-*.log`).

**Do obejrzenia:** w kilku miejscach linia blednie, najdłużej na rurze na Krakowskim (ok. 80 px) i na megabudynku; na Rynku jedna ma przerwę ok. 10 px (`zgub.png`). Tak samo było w próbie, ale arkusz tych miejsc nie powiększał.

Bramki zielone (`S/kreska-poziom-gates3`), mutacje 42 z 42 (`S/kreska-poziom-mut3`).

**Nie sprawdzono:** zysku w ms na telefonie; 1080p tylko na Rynku.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
