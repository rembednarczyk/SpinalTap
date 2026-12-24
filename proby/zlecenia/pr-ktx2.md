feat(engine): tekstury postaci w KTX2 za ?tekstury=ktx2 (ADR-0076, próba przed 5b)

Próba przed etapem 5b: ta sama obsada z teksturami, które karta graficzna trzyma skompresowane (ASTC 4 × 4 na telefonie, BC7 na komputerze), bez zmniejszania rozdzielczości. Bez parametru gra działa jak dziś i nie pobiera żadnego z nowych plików.

## Jak wypróbować
- `?tekstury=ktx2`: gra z lżejszymi teksturami postaci.
- `?quality=high&tlum=panel&tekstury=ktx2`: to samo z panelem pomiaru (klatki i pamięć). Bez `&tekstury=ktx2` ten sam panel pokazuje dzisiejsze pliki.

Konsola wypisuje przy każdym pliku `[ktx2] … MiB, ASTC 4x4` albo `BC7`, a gdy coś się nie uda, powód powrotu do dzisiejszego pliku.

## Wynik
| | dziś | KTX2 | próg |
|---|---|---|---|
| tekstury obsady w karcie, 7 plików | 224,25 MiB | 56,06 MiB | 100 MiB |
| panel w grze, obsada (6 wczytanych plików) | 195,3 MiB | 48,8 MiB | |
| panel w grze, wszystkie tekstury | 329,9 MiB | 158,5 MiB | |
| pliki obsady | 44,6 MB | 44,1 MB | |
| wczytanie 8 postaci naraz, mediana z 5 | 4,79 s | 3,96 s (BC7), 4,30 s (ASTC) | nie dłużej niż dziś |
| tekstury w karcie po utracie kontekstu WebGL | 0,5 s | 0,2–0,3 s | nie gorzej niż dziś |

- Czasy są ze SwiftShadera (bez karty graficznej), przebiegi na przemian przy load ok. 4. Jeden przebieg BC7 po 140,7 s z oceny obrazu nie powtórzył się ani razu (najdłuższy 4,60 s).
- Utrata kontekstu: podgląd z trzema postaciami, `WEBGL_lose_context`. Po powrocie obraz jest co do piksela taki jak przed utratą, z KTX2 i bez.
- Obraz: osiem twarzy w zbliżeniu, 99% pikseli różni się najwyżej o 5/255, bez bloków, pasów i poszarpanych rzęs. Zmieniają się pojedyncze piksele na krawędziach włosów.
- 299,0 MiB z `model-textures.test.ts` liczy mipmapy, których gra nie tworzy (próbniki VRoid mają filtr LINEAR).

## Zmiana
- `pnpm wypiek:ktx2` podmienia w plikach `.vrm` same obrazy na KTX2 (UASTC z Zstandardem). Siatki, morphy, materiały i rozszerzenia VRM zostają bez zmian.
- Wypieczone pliki są w repozytorium: `public/models/ktx2`, 42,0 MiB (decyzja użytkownika z 22.12: rozmiarem gry na razie się nie przejmujemy). Żaden próg rozmiaru ich nie obejmuje: limit 80 MiB liczy pliki z manifestu. `raport.json` ma skrót pliku źródłowego, a test pada, gdy `.vrm` zmieni się bez nowego wypieku. CI niczego nie wypieka.
- `?tekstury=ktx2` bierze plik z `models/ktx2/`. Brak ASTC i BC7, brak pliku, zepsuta tekstura albo dekoder dają dzisiejszy plik i wpis w konsoli.
- Dekoder (`public/ktx2`, 80 kB i licencja) pochodzi z przypiętego `@babylonjs/ktx2decoder` 9.32.0. Nic nie idzie do CDN.
- Panel próby tłumu liczy skompresowane tekstury po blokach. Wcześniej pokazałby je jak zwykłe, czyli cztery razy za duże.
- `pnpm podglad:postac … --ktx2 astc|bc7` rysuje arkusze z tymi teksturami.

## Nie sprawdzono
- Prawdziwy telefon i prawdziwa karta graficzna: czas, pamięć, wygląd.
- Utrata kontekstu w całej grze (tylko w podglądzie postaci).
- Karty z samym ETC2 albo S3TC dostają dzisiejsze pliki, więc nic nie zyskują.
- Paczka na Androida rośnie o te same 42 MiB, bo bierze cały `dist`.

Nowe pakiety narzędzi, tylko do wypieku: `ktx2-encoder` 0.6.0 (MIT, w środku Basis Universal, Apache-2.0) i `@babylonjs/ktx2decoder` 9.32.0 (Apache-2.0). `gltfpack` z npm nie koduje tekstur.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
