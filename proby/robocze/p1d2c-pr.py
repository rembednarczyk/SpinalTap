P="/tmp/claude-0/s/999399459739/scratchpad/pr-p1d-2c.md"
s=open(P).read()
def sub(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
sub("""- **Nieruchomi ludzie z siatki mebli go nie dostają.** Leżą w jednej siatce z meblami i nie mają własnego środka ani krawędzi, którą światło mogłoby zastąpić.
""","""- **Nieruchomi ludzie z siatki mebli go nie dostają.** Leżą w jednej siatce z meblami i nie mają własnego środka ani krawędzi, którą światło mogłoby zastąpić.

## Znane wady obrazu
Z trzeciej oceny, w której obraz przyjęto (oceny 9, 8 i 7); zostają w tej wersji:
- na łopatce barwna krawędź ma 11 px szerokości;
- na piersi pas światła ma 8 px;
- włosy są cięte kreską tuszu, więc krawędź na nich się rwie;
- mieszkaniec z tłumu jest z klocków, więc światło leży na całych ściankach, a nie na obrysie.

Z kontroli kodu:
- przy klinice barwa zmienia się na krótkim odcinku: przeciwnik stojący 1,1 m od Seki ma krawędź zieloną, a ona turkusową;
- gdy szyld gaśnie, barwa krawędzi w ostatniej sekundzie blednie do bieli. Po 0,67 s jest już wyraźnie bledsza, ale siła wynosi wtedy 0,15, a po 1 s 0,06, więc prawie tego nie widać.

## Jasność krawędzi i sylwetki
**Krawędź wobec tkaniny pod nią**, policzona z shadera z 2 m przy pełnej sile, dla różu, turkusu, bursztynu i czerwieni:

| Tkanina (szara) | Krawędź / tkanina |
| --- | --- |
| ciemna, 0,1 | 4,5–8,2 raza |
| średnia, 0,5 | 1,02–1,20 |
| jasna, 0,7–1,0 | 0,96–1,06 |
| ciemna farba oświetlona do 0,8 | 0,91–1,08 |

Na ciemnym ubraniu krawędź jest więc wyraźnie jaśniejsza. Na jasnym różni się głównie barwą, a różowa i czerwona bywa do 9% ciemniejsza.

**Sylwetka wobec tła**, nocą przy klinice, różnica jasności krawędzi i tła z `?look=full` i z `?look=full,postacie`, po jednym zdjęciu z kontroli:

| Odległość | Bez światła | Ze światłem |
| --- | --- | --- |
| 5 m, przeciwnik | 0,108 | 0,119 |
| 5 m, Seki | 0,142 | 0,184 |
| 15 m, razem | 0,155 | 0,155 |
| 30 m, razem | 0,170 | 0,162 |

Z 30 m wyszło 5% mniej. Tło też się tam zmieniło (0,407 i 0,397), a szumu tego kadru nie mierzono, więc nie wiadomo, czy to prawdziwy spadek.
""")
sub("Od tamtej pory `packages/engine/src` się nie zmienił.","Od tamtej pory w `packages/engine/src` zmieniły się tylko dwa komentarze w `figure-neon.ts`.")
i=s.index("- **Mutacje** (`docs"); j=s.index("- **`pnpm dowod`",i)
s=s[:i]+"""- **Mutacje** (`docs/mutacje/adr0143-p1d2c.json`): 158 z 158 zgodnych. 157 ma paść i pada, a jedna jest równoważna (wcześniejsze wyjście z funkcji przy braku światła). Cztery doszły po kontroli: barwa zapamiętana między pytaniami, wygładzanie u mieszkańców oraz wysokość, na której stoi mieszkaniec i postać z siatką. Stałych do `--auto-progi` zmiana nie ma.
"""+s[j:]
i=s.index("- Kontrastu sylwetek z 5, 15"); j=s.index("🤖",i)
s=s[:i]+"""- Kontrastu sylwetki policjanta; pozostałe liczby są z jednego zdjęcia na wersję.
- Skanera i obrysu wroga na zdjęciu z włączonym światłem. Z kodu: ustawiają je `scan-highlight.ts` i osobna nakładka, których ta zmiana nie dotyka.
- Ruchu: nie ma filmu 60 kl./s z Seki mijającą KLINIKĘ i RAMEN ani miary migotania kropek na spódnicy i linii na włosach.

"""+s[j:]
open(P,"w").write(s)
