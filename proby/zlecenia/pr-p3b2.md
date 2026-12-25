Okna nadbudów przy klinice mają głębię jak okna fasad, a nad ulicą wiszą gęste kurtyny neonów z wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

Gałąź stoi na mroku (P1b), więc wchodzi po nim. Pliki mroku są bez zmian.

## Co widać
- **Okna nadbudów (G-2089):** szyba jest cofnięta o 16 cm. Widać ościeże z ciemnym nadprożem i jaśniejszym parapetem, ramę, szprosy z grubością i pokój za szybą. Oranżeria ma rośliny i lampy, kapsuły posłanie i półkę, warsztat, bar i biuro mają lampy, regały i ludzi.
- Okna jednej sali patrzą w ten sam pokój, a ciemne okna też mają wnękę i odbicie nieba.
- **Ściany:** płyty 1,15 × 1,70 m ze szwami, parapety, żebra i słupki.
- **Kurtyny neonów (G-2086):** okrągły pręt co 0,45 m na ciemnej, zwisającej lince, krótki nad środkiem ulicy, długi przy ścianach, w trzech kolorach dzielnicy na przemian.
- **Z G-2087:** kapsuła nie świeci już zza wazonu, lampa pod Jarzmem jest długą oprawą przy spodzie, dolny pas kratownicy ma rąbek światła.
- Telefon ma tę samą głębię szyb. Kurtyn na telefonie nie ma, tak jak dotąd.

## Jak to działa
- `npr/toon-panes.ts`: osobna funkcja `superPane` w tym samym materiale, a nie gałąź w `facadeRoom`. Fasada liczy okno z siatki ściany, a nadbudowa ma je zapisane w rogach wielokąta. Promień, pokoje, lampa i odbicie są wspólne (`toon-rooms.ts`). Uzasadnienie jest w ADR-0143.
- Wnęka, rama, szprosy i balustrada powstają w shaderze, bez nowych wierzchołków.
- `mapcity/neon-curtain.ts`: kurtyny pełnego wyglądu. `CURTAIN_CLEAR` i przerzedzanie zniknęły. Drony niskich patroli omijają kurtyny tam, gdzie są narysowane (`spanCurtain`).

## Pomiary
| | przed | po |
|---|---|---|
| trójkąty nadbudów z bliska (limit 8500) | 8378 | 8160 |
| trójkąty nadbudów na telefonie | 931 | 956 |
| wywołania rysowania, sześć zatrzymanych kadrów | bez zmian | te same siatki |
| czas klatki 20 m od kliniki (SwiftShader, 1280 × 720) | 1577 ms | 1560 ms |
| czas klatki 50 m, od wschodu | 2513 ms | 2511 ms |
| najniższy pręt kurtyny nad ulicą, całe miasto | 0,6 m | 3,40 m |

- **Paralaksa:** przy przesunięciu oka o 0,5 m tylna ściana przesuwa się względem ramy tak jak na fasadzie, z dokładnością do 7% (test po obu stronach progu).
- **Zasłonięcie szczytów kurtynami:** z 20 m 0% przed i po. Z 50 m od zachodu Koi 11,1% i 11,4%, od wschodu Koi 0,5% i 0%, a Fala 0% i 9,0%. Fala z tego jednego kadru jest gorsza niż w #2072.
- **Migotanie** przy ruchu oka o 2 cm, na jednostkę krawędzi: nadbudowy z 20 m 0,78 i 0,74, dalekie kurtyny 0,53 i 0,49. W całym kadrze z 50 m jest go więcej (0,96 i 1,02), bo prętów jest więcej i są blisko kamery.
- **Bez parametru:** siatki wszystkich 1229 budynków mają ten sam skrót co przed zmianą. W czterech kadrach różnią się tylko lecące drony.

## Świadomie zostawione
- Nocą ściany nadbudów są prawie czarne. To mrok z P1b, a farba i światło neonów na ścianach są w P1d i P3a-3.
- Kolory prętów są z palety dzielnicy, więc przy klinice jest mniej zieleni i turkusu niż we wzorze.

## Sprawdzone
- `pnpm gates`: 7 z 7 zielone. Szersza regresja (nadbudowy, całe miasto, zabytki, drony, skan glitchy): 1198 testów zielonych.
- Trzy dowody: testy szyb, światła i kurtyn padają bez zmiany i przechodzą z nią.
- Mutacje w `docs/mutacje/adr0143-p3b2.json`: sześć ocalałych dostało testy.
- Migawka `nadbudowy-2077.png` jest nowa i obejrzana, zmienia się 12,2% pikseli.
- Nie sprawdzone: prawdziwa karta graficzna i prawdziwy telefon.

Zdjęcia porównawcze (wzór, przed, po): `pm/p3b2/ark.png`, `pm/p3b2/kurtyny.png`, `pm/p3b2/telefon.png` w scratchpadzie sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
