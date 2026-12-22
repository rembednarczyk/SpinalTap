# Seki: trzy wersje dojrzalszego stroju (22.12)

Katalog: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/`. W repo nic nie zmieniono.
Podstawa: karta `WYMAGANIA.md` i twarz Seki 2 (`seki/po/v2.vrm`). Modele: `A.vrm`, `B.vrm`, `C.vrm`.

## Arkusze

| Plik | Co pokazuje | Źródło obrazu |
|---|---|---|
| `arkusz_glowny.png` | dziś, A, B, C: przód, trzy czwarte, tył, ta sama skala | rysunek z modelu, cieniowanie arkuszowe |
| `arkusz_rozmowa.png` | kadr do pasa obok nowego Moriego | rysunek z modelu |
| `arkusz_porty.png` | kark z bliska | rysunek z modelu |
| `arkusz_gra.png` | dzień i noc | prawdziwy silnik gry |
| `arkusz_ruch.png` | stanie, chód, bieg, kucanie, pistolet, karabin | prawdziwy silnik gry |
| `arkusz_odleglosci.png` | 3, 10, 25 m, dzień i noc | prawdziwy silnik gry |
| `arkusz_ekwipunek.png` | kurtka Hebi, kamizelka, komplet z hełmem i karabinem | prawdziwy silnik gry |
| `arkusz_fpp.png` | rękawy w widoku z oczu | prawdziwy silnik gry |

„Prawdziwy silnik” to kopia strony podglądu w `gra/` z niezmienionym kodem z repo. Seki stoi tam na pustym placu, nie w mieście.

## Wersje

- **A. Ostatni kurs.** Granatowa skórzana kurtka kurierska, koszula z rozpiętym górnym guzikiem, proste płócienne spodnie, buty za kostkę. Z tyłu pomarańczowy pas przez barki i nadpalony znak z paczką. Ślad pasa bezpieczeństwa z przodu, zszyte cięcia na lewym rękawie.
- **B. Pasy z wraku.** Dzianina z podciągniętymi rękawami, szerokie robocze spodnie z wysokim stanem i łatami, szelki z pasów auta spięte z tyłu pomarańczową klamrą, rzemień na lewym nadgarstku, ciężkie buty.
- **C. Kurs dachami.** Krótka żółta kurtka na deszcz, czarny podkoszulek do bioder, wąskie spodnie z nakolannikami, wysokie buty. Kołnierz z tyłu wycięty w V, od niego czarny panel z pomarańczowym zamkiem.

Rekomendacja zostaje przy A: opis przedmiotu „Kurtka Seki” pasuje do niej bez zmian, a znak na plecach wiąże strój z nocą wypadku. C jest najlepiej czytelna z 25 m (ocena okiem). B wymaga nowego opisu przedmiotu.

## Zmierzone

| | Dziś | Seki 2 | A | B | C |
|---|---|---|---|---|---|
| Trójkąty razem | 34 395 | 34 778 | 39 495 | 39 887 | 39 522 |
| Materiały | 17 | 10 | 10 | 10 | 10 |
| Plik, MB | 7,05 | 5,65 | 5,60 | 5,55 | 5,40 |
| Dół góry stroju, m (biodro 0,91, granica 0,76) | | | 0,881 | 1,010 | 0,862 |
| Kołnierz z tyłu, m (granica 1,355) | | | 1,353 | 1,331 | 1,334 |
| Odstęp kołnierza od niższego portu, cm | | | 1,2 | 3,4 | 3,1 |
| Luz tułowia od ciała, mm: mediana / 95 proc. | | | 15,8 / 27,6 | 11,1 / 19,6 | 14,7 / 40,7 |
| Luz rękawa, mm: mediana / 95 proc. | | | 17,7 / 23,1 | 14,1 / 18,1 | 19,6 / 23,0 |

- Wzrost o ok. 4,7 do 5,1 tys. trójkątów względem Seki 2, mimo usunięcia ponad 4 tys. zakrytych trójkątów skóry.
- Miny (mrugnięcie i pięć samogłosek) oraz sprężyny włosów silnik wykrywa we wszystkich trzech plikach. Lista błędów strony jest pusta poza ostrzeżeniami sterownika o odczycie obrazu.

**Karta niespełniona:** luz miał być do ok. 15 mm. Mediana przekracza to w A (tułów i rękaw) i w C (rękaw), a górne 5 procent przekracza we wszystkich.

## Ocenione okiem

- Na 11 kadrach ruchu na wersję nie widać dziur ani skóry przebijającej przez ubranie. To wybrane klatki, bez pomiaru przenikania i bez całych animacji.
- Jasna plamka między nogami w „Bieg, tył” jest też w dzisiejszym modelu; wygląda na dłoń widoczną za udami.
- Porty widać z tyłu w każdej wersji, także w kurtce Hebi i w kamizelce. W silniku gry to dwie ciemne kropki.
- Kurtka Hebi i kamizelka zakładają się na każdy strój, a strój przez nie nie przebija. Czarne kropki na kurtce Hebi są też na dzisiejszej Seki.
- Szelki i klamra B znikają pod kamizelką z przodu i z tyłu.

## Obiegi: co było źle

**A (11 wersji, `obiegi/A_0` do `A_10`)**
- 0: dziury w barkach, krój jak dziecięca kurtka przeciwdeszczowa, zlane nogawki, otarcie jak szarfa.
- 1: buty zlane między nogami, kołnierz koszuli bez rogów, pas na plecach urwany, znak wygląda jak samolot.
- 2: kołnierz kurtki jak kaptur, prosta plama zamiast rogów koszuli.
- 3: kołnierz kurtki jak dwa prostokąty, pas nadal się urywa.
- 4: skóra obojczyka przebija przez kołnierz koszuli.
- 5: biały materiał koszuli przebija przez karczek.
- 6: pierwszy obraz z gry: barwy zbyt nasycone, w widoku z oczu pusty rękaw.
- 7: barwy za ciemne, rękaw nadal poszarpany przy łokciu.
- 8 i 9: domknięcie rękawa w innym odcieniu; dziura w kurtce pod kołnierzem z tyłu.
- 10: wersja końcowa.

**B (8 wersji)**
- 0: szelki sterczą nad barkami, odsłonięty kark z dziurą, zlane buty i nogawki, fałdy kroku zbyt mocne.
- 1: buty nadal złączone, dzianina wystaje falą nad pasek.
- 2: fałdy z tyłu bez oparcia w szwach (poprawione wspólnie), płaskie buty.
- 3: prześwit skóry pod ściągaczem szyi.
- 4 do 6: jak w A: barwy w grze, szelki wchodzą w dzianinę, pusty rękaw z oczu.
- 7: wersja końcowa.

**C (6 wersji)**
- 0: zlane cholewki, spodnie przebijają przez podkoszulek, dół jedną ciemną plamą.
- 1: paski nakolanników rwą się z tyłu, linie kieszeni i błyski skupiają wzrok na kroku.
- 2: zamek na plecach znika w materiale podczas ruchu.
- 3 i 4: barwy w grze, pusty rękaw z oczu.
- 5: wersja końcowa.

## Co nie działa albo nie jest sprawdzone

1. **Łokieć w widoku z oczu.** Przy gardzie z pałką w prawym dolnym rogu widać koniec rękawa: zamknięty, ale ciemniejszy i kanciasty, w A z ząbkiem. Gra tnie rękę przy łokciu; u dzisiejszej gołej ręki końca w kadrze nie widać.
2. **Barwy zależą od dzisiejszego shadera.** Gra odczytuje tekstury ciemniej, więc pliki VRM mają tekstury rozjaśnione (`zloz.py`: `GAM`, `JAS`, dobrane na oko). Po poprawce cieniowania z `cien/` trzeba je złożyć ponownie z `GAM=1`, `JAS=1`. W słońcu barwy są nadal żywsze niż na karcie: granat A idzie w błękit, żółć C w cytrynę.
3. **Drobny detal ginie w grze.** Otarcie pasa, szwy, popękana powłoka i lamówki słabo widać już z 3 m. Kontur gry strzępi krawędzie szelek B i dodaje pojedyncze ciemne kropki na spodniach B i C.
4. **Sylwetka.** Biodra są szersze niż barki w A i B; ciało VRoid zostało bez zmian.
5. **Kurtka Hebi** bywa w podglądzie raz ciemna, raz jasna, zależnie od klatki, także na dzisiejszej Seki. Przyczyny nie ustalono.
6. **Hełm i karabin na plecach** nachodzą na siebie tak samo jak dziś.
7. Nie sprawdzono: miasta, samochodu, siedzenia, płynności i wydajności na prawdziwym sprzęcie, bramek repo ani wczytania zapisu gry.
8. „Kurtka Seki” nie barwi stroju (w `loadout.ts` jej kolor to `null`). Zdjęcie jej w ekwipunku nie zmienia wyglądu, bo kurtka jest częścią modelu, tak jak dziś kamizelka mundurka.
9. Nowy Mori jest szkicem popiersia, więc na arkuszu rozmowy kończy się na piersi.

## Odtworzenie

`bash py.sh obieg.py A 11` składa wersję i jej arkusze robocze, `bash gra/wszystko.sh "dzis A B C"` renderuje w silniku, `bash py.sh arkusze.py glowny` (także `rozmowa`, `porty`, `gra`, `ruch`, `odleglosci`, `ekwipunek`, `fpp`) składa arkusze, `bash py.sh pomiar.py` podaje liczby.
