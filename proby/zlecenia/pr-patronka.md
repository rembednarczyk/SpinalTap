Na ścianie kliniki jest mural jej patronki, „Bronki od szwów”: kobieta z soczewką zamiast oka, w zielonym fartuchu, mechaniczną ręką zszywa świecącą nicią prawdziwe pęknięcie tynku. Pod gzymsem świeci na nią reflektorek. Porcja P4 z ADR-0143.

**Tylko pod `?look=full,elewacje`.** Bez parametru i pod samym `?look=full` ściana kliniki na zdjęciu z 10 m jest co do piksela jak przedtem.

**Co jeszcze się zmienia pod `elewacje`**
- Haki sześciu kabli lampionów zeszły poniżej postaci albo obok niej. Z 10 m, z chodnika i z 40 m nic nie przecina twarzy, soczewki ani protezy.
- Światła na jednej ścianie może być najwyżej 2%, więc korona kliniki świeci słabiej: linia na szczycie o 33%, żar o 25%, cała korona z krzyżem o 19%. Krzyż bez zmian. Z 40 m linię nadal widać.
- Pod fartuchem zamiast pola ornamentu jest gładki tynk.

**Koszt**
| | main | teraz | limit |
|---|---|---|---|
| wierzchołki 14 frontów | 35 617 | 35 911 | 36 000 |
| trójkąty 14 frontów | 17 517 | 17 731 | 18 000 |
| trójkąty na telefonie | 2493 | 2497 | 2500 |
| światło na ścianie kliniki | 1,75% | 1,82% | 2% |

Zapas jest mały: 88 wierzchołków i 2 trójkąty na telefonie. #2173 zmienia front obok i liczy się do tych samych limitów, więc po scaleniu jednego trzeba puścić `facade2077.test.ts` na drugim.

Czas klatki w SwiftShaderze (bez karty graficznej) nie wyszedł poza szum: z 10 m 2280 ms na main i 2360 ms teraz, z bliska 2437 i 2289 (mediana z 24 klatek, `pm/patronka/koszt.log`). Tekstura: 1024 px z mipmapami, na telefonie 512 px, w plikach 541 i 191 kB.

**Dowód:** `wall-mural`, `mural-texture`, `facade2077-mural`, `facade2077-crown`. Mutacje na GitHubie: z listy `docs/mutacje/patronka.json` i progów zostały tylko równoważne (`patronka-mut3/mutate.txt`).

**Nie sprawdzono:** prawdziwego telefonu i karty graficznej.
