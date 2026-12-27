Nocą szyldy, witryny i latarnie barwią też bruk i mgłę, a nie tylko ściany. Całość jest za `?look=neony` i wchodzi do `?look=full`. Bez parametru gra się nie zmienia. To porcja P1d-2b (ADR-0143).

Decyzja użytkownika z 27.12: „domknąć światło na bruku w obecnej wersji i scalić je za ?look=full, a braki poprawić razem z mokrą ulicą”. Trzecia ocena obrazu dała:

| Bruk | Mgła | Głębia | Postacie | Ruch | Dzień | Zgodność z wizją |
| --- | --- | --- | --- | --- | --- | --- |
| **6** | 7 | 7 | 9 | 8 | 9 | **6** |

Bruk i zgodność z wizją są poniżej progu 7 z ADR-u. Dziesięć braków z tej oceny przechodzi do P1c (lista niżej).

## Co widać
- **Bruk** jest między światłami fioletowy, a przy szyldzie albo witrynie przechodzi w jej barwę. Fugi i płyty zostają narysowane.
- **Mgła** ma barwę świateł, przez które się patrzy, do 96 m. Nie leży na postaciach, na tym, co trzymają, ani na tym, co świeci.
- **Światło witryny** ma jej własną barwę, a spuszczona roleta nie świeci.
- **Para z kratek** bierze kolor świateł obok.
- **Po starcie i po skoku** światło wschodzi od gracza na zewnątrz, zamiast czekać na całe okno.

## Jak to działa
- `npr/neon-field.ts`: ta sama siatka co przy ścianach, z dwiema nowymi warstwami. `street` to światło tuż nad ulicą (jeden odczyt na piksel bruku), `mist` to średnia z komórek 4 m.
- `npr/neon-air.ts`: kolor bruku i mgła. Mgła to 8 odczytów na drodze do oka, na `low` 4. Bez nowego przebiegu.
- `npr/shop-fronts.ts`: barwa i roleta witryny losowane w liczbach całkowitych, tak samo w shaderze i w siatce. Bez `neony` witryny losują się po staremu.

## Poprawki przy domykaniu
- Nowy śliwkowy kolor nieba nad dachami działał też przy samym `?look=mrok`. Teraz wymaga neonów, a sam `mrok` ma niebo z main.
- Usunięte powtórzone ustawianie uniformów ściany w `toon-material.ts`. Obrazu nie zmienia.

## Koszt
Maszyny GitHuba bez karty graficznej, `?look=full` na main i na tej gałęzi, ta sama maszyna. Liczy się stosunek, nie wartość. Mediany z dwóch przebiegów na wersję.

| Jakość | Klatka przy klinice | Klatka na deptaku | Wywołania |
| --- | --- | --- | --- |
| `high` | 3848–3855 → 4541–4546 ms (**+18%**) | 2735–2748 → 3147–3184 ms (**+15%**) | bez zmian (315 i 218) |
| `low` | 1121–1134 → 1235–1239 ms (**+10%**) | 1131–1155 → 1259–1272 ms (**+11%**) | bez zmian (185 i 151) |

- **Pamięć siatki:** 10,49 → 10,91 MB na `high`, 1,31 → 1,54 MB na `low`, raz w pamięci i raz na karcie.
- **Światło po skoku** (Node, miasto przy klinice, okno liczone od zera; klatki, w których działa siatka):

| | Światło do 32 m | Do 112 m | Praca procesora razem | Najdłuższa klatka siatki |
| --- | --- | --- | --- | --- |
| `high` | 257–267 → 21–22 klatki | 273–284 → 127–131 klatek | ok. 790 → 980 ms | 3,9 → 8,6 ms |
| `low` | 44–52 → 7 klatek | 61–69 → 24 klatki | ok. 115–135 → 170 ms | 3,6 → 8,1 ms |

- Szybsze wschodzenie kosztuje: dopóki światło nie wzejdzie, siatka ma 7,5 ms na klatkę zamiast 3 ms. Przy 60 kl./s to ok. 2 s na `high` i 0,4 s na `low`. Zwykłe przejście 16 m to 40–73 ms na `high` (przed 30–61) i 12–20 ms na `low` (przed 8–16), po 3 ms na klatkę.
- **Telefonu nie mierzono**, prawdziwej karty graficznej też nie, a `medium` nie był mierzony w tej porcji. Gdy telefon nie wyrobi, najpierw ujmuje się mgłę na `low`.

## Braki przekazane do P1c
Liczby docelowe są w ADR-0143, „Stan P1d-2b”.
1. Bruk pod różowymi witrynami OBRĄCZKI I SYGNETY nie ma różu (najważniejszy).
2. Szare plamy na bruku przy żółtych witrynach, przy OBRĄCZKACH i przed SREBRNĄ KROPLĄ.
3. Bruk przy drzwiach NEON KOI ma najsłabszą barwę tam, gdzie powinna być najmocniejsza.
4. Bruk przed RAMEN jest oliwkowobrązowy zamiast bursztynowego.
5. Dół kadru kliniki jest za jasny i za jednolity.
6. Bruk pod latarniami i środek deptaka to szeroka blada plama bez kształtu.
7. Mgła na `low` jest piaskowobrązowa.
8. Mgła na `high` nie ma jaśniejszych kłębów przy światłach.
9. Koniec deptaka i okolice Bramy Krakowskiej są w piaskowej mgle.
10. Po teleporcie i wczytaniu przez ok. 20 klatek widać ciemny płat mokrej jezdni o ostrych brzegach.

Światło na postaciach zostaje w porcji c.

## Zmienione wartości w istniejących testach
Wszystkie dotyczą obrazu za `neony` i wynikają z przyjętej wersji. Żadna nie jest poluzowanym progiem.

| Test | Było | Jest | Powód |
| --- | --- | --- | --- |
| `neon-look`: jasność ściany przy świetle | do +50%, beżowa +40%, od 0,18 do 0,95 | −14%, beżowa +70%, od 0,12 do 0,8 | druga runda obrazu: mury przy KLINICE i NEON KOI do liczb z oceny ścian |
| `neon-look`: przejście w barwę szyldu | 42% | 55% | druga runda obrazu: szyldy mają barwić mocniej |
| `neon-look`: bursztyn na zimnym domu | jak inne światła | ćwierć tego | poprawka z oceny ścian |
| `neon-look`: fiolet nieba na ścianie | 30% | 25% | wartość z przyjętej wersji; osobnego powodu commit nie podaje |
| `neon-look`: dom fioletowy, dom śliwkowy | 1,18; `#582f3e` | 1,28; `#542a52` | odcień i jasność sąsiadów KOI z oceny ścian |
| `neon-look`: światło witryny na ścianie | mierzone na wysokości 1,5 m | barwa i siła z `shopLight` | światło ma barwę swojej witryny |
| `neon-sources`: witryny | co 4 m, 0,5 m od ściany, siła 0,25, jedna barwa | co 3 m, 1,3 m od ściany, siła 2,2, barwa witryny, bez rolet | mają świecić na bruk, nie tylko na własną ścianę |
| `neon-wiring`: wschodzenie światła | po policzeniu całego okna, 3 ms na klatkę | od oka na zewnątrz, 7,5 ms do skutku, potem 3 ms | ciemna ulica przez kilka sekund po skoku |
| `neon-wiring`: gdzie jest siatka | same elewacje, jedna tekstura | elewacje i ziemia, mgła, trzy tekstury | zakres porcji |
| `neon-wiring`: poświata latarni | 0,53 | 0,30 | latarnia przed KOI była za jasna w ocenie ścian (cel L do 0,28) |
| `dusk-look`: niebo nad dachami | jeden wariant | z neonami i bez | poprawka wyżej |

## Testy
- **Bez `neony`:** tekst shadera ścian, ziemi i nieba jest ten sam co na main, sprawdzone jednorazowo na 2048 zestawach opcji. Na stałe pilnuje tego `neon-scene.test.ts`: w żadnym zestawie bez neonów nie ma ich kodu, tekstury ani siatki. Cztery kadry na main i na gałęzi (dwa bez parametru, dwa z `mrok`) mają tę samą medianę jasności, a różnice leżą na ruchomych szyldach, kurtynie neonów, kablach i smugach na mokrym bruku.
- **Obraz `?look=full`** przed domknięciem i po nim: trzy kadry (deptak, klinika, telefon na `low`), ta sama mediana jasności, 0,6–1,9% pikseli różnych o więcej niż 8 z 255, wszystkie na rzeczach w ruchu.
- **Mutacje** (`docs/mutacje/adr0143-p1d2b.json`): 345 z 345 pada. W pierwszym przebiegu przeżyło 6 i dostało testy, w drugim puszczono 118 dotkniętych zmianą testów.
- **`pnpm dowod`:** `dusk-look` i `steam-vents` padają z plikami z main, przechodzą ze zmianą. Testy nowych plików nie ładują się bez nich, więc tam czerwień pokazują mutacje.
- **`pnpm gates`:** 0 z 7 padło. Hash symulacji, budżety, schemat zapisu i migawki NPR bez zmian.
- **Nie sprawdzono:** telefonu, prawdziwej karty graficznej, `?look=neony` bez `mrok` w obrazie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
