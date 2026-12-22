# DZIŚ: co tworzy klimat obecnej gry

Źródło: SpinalTap `origin/main` @ 9b894db7, zrzuty z 22.12, dzielnica `shinsekai-7` (Krakowskie), 22:00. Współrzędne gry, z na północ (three: z → −z). Kolory z kodu to barwy wejściowe; na ekranie zmienia je korekcja barw.

## Zrzuty (`shots/dzis/`, 1280 × 720, bez HUD-u)
| plik | co widać | kamera |
|---|---|---|
| `mega.png` | deptak na wschód, OBRĄCZKI I SYGNETY, SETKA KROTEK, kurtyna neonów; na osi pusto | kadr kitu 1:1, mżawka |
| `zdobienia.png` | klinika, RAMEN, PACHINKO, Seki przed drzwiami, Ume po prawej | PRZESUNIĘTA: poz (327,6; 0,9; −83,2), cel (320,3; 1,9; −72,6), fov 65, przes 0,27; deszcz |
| `prog.png` | Seki od tyłu, Neon Koi, wieże za dachem | przesunięta o 1,2 m: poz (321,5; 0,75; −73,3), cel (316,4; 1,7; −93,6), fov 62, przes 0,24; deszcz |
| `dachy.png` | dachy na wschód, wieże po bokach, stożek wieży i kościół w środku | kadr kitu 1:1, deszcz |
| `zdobienia-kadr-kitu.png`, `prog-kadr-kitu.png` | dokładne kadry kitu; w pierwszym korona drzewa zasłania środek, w drugim latarnia przecina szyld NEON KOI | 1:1, deszcz |
| `zdobienia-front.png`, `ref-seki`, `ref-ume`, `ref-mori`, `ref-brama`, `ref-kusuri` | zbliżenia do odczytu wyglądu | pomocnicze |

Kamera lata swobodnie, z przesunięciem obiektywu jak w `scene.js`. Gracz stoi z okiem 1,5 m (kucając 1,13 m) i ma poziome fov 80°, więc tych kadrów sam nie zobaczy. Dachu na 29 m gracz w tym miejscu raczej nie osiągnie (nie sprawdzano dojścia).

## Klimat w jednym zdaniu
Prawdziwe lubelskie kamienice jako płaskie, farbowane neonem plansze anime, czarny tusz, nisko wiszące kolorowe lampiony, ciepła latarnia w fioletowej nocy, a nad dachami drugie, ciemne miasto z hologramami.

## 1. Światło i cień (`npr/toon-shader.ts`, `npr/lighting.ts`)
- Dwa twarde progi: 55% od N·L ok. 0,05, pełnia od ok. 0,45 (`smoothstep 0.03–0.07`, `0.42–0.47`). Bez gradientów.
- Lampy też mają progi, dlatego na ścianach i bruku widać KOŁA światła o ostrej krawędzi (turkus pod KLINIKĄ, bursztyn pod RAMEN). To znak rozpoznawczy.
- Cień księżyca twardy, skośny; na tynk i bruk padają cienie latarni, kabli i lampionów. Bardzo silny nośnik klimatu.
- Księżyc #4d5f86, ambient #3b3550, barwa cienia #7d7ab2, wypełnienie postaci #b9c6e0.
- Rim: próg fresnela 0,66–0,70; postacie #9ff6ff, włosy Seki #7fa6ff, dzielnica #ff8ad6 (waga 0,55). Dolne 9 m elewacji dostaje poświatę rim × 0,22.

## 2. Kolor nocy na Krakowskim (`npr/district-palette.ts`)
- Mgła #1a1627, ambient #433658; cienie ku 272° (fiolet), światła ku 325° (róż), nasycenie −12.
- Kontrast 1,18, ekspozycja 1,08, winieta 2,2, ziarno 6, bloom 0,55 od progu 0,85.
- Wrażenie: podstawa śliwkowo-granatowa, światła bursztyn i róż, akcenty turkus i cyjan. Każda kamienica ma własny kolor: szaroniebieska klinika, łososiowy sąsiad, fioletowa SIEĆ PLASTER, granatowy STARY BUKS, bordowe Koi.
- Pomiar baza/światło/akcent: mega 76/21/3, zdobienia 44/50/6, prog 69/24/6, dachy 90/9/1 (cel projektu 60/30/10).

## 3. Kreska
- Tusz #0b1016, krycie 0,92, 1 px przy 720p, z głębi i normalnych; zanika od 38,5 do 70 m.
- Postacie: obrys #07080c z odwróconej bryły, stała grubość (0,018 m, modele VRM 0,006 m).
- Grube czarne słupki okien i kable działają jak kreska, choć są geometrią albo malunkiem.

## 4. Architektura
- Kamienice 3–4 kondygnacje, okna 2 × 2 w jasnych opaskach, gzyms jako wiązka czarnych linii, rynny, klimatyzatory pod oknami, rolety, bonie w parterze.
- Klinika w67499277: tynk #bcb2a0, dach #3d4048, okap 12,2 m. Koi w66330644: tynk #e0a96d, dach #7a3b2e, linia neonu #00e5ff pod gzymsem.
- Na 85% domów nadbudowy 2077: skrzynie po 3 m na kondygnację, pasy okien, wsporniki, neonowe krawędzie, maszty z czerwonym światłem, zbiorniki, panele.
- Okna: zapalone 34–62%, ciepłe #ffb86b, 6% chłodne, 4% różowe, zasłona na pół okna. Ciemne szkło prawie czarne.
- Witryny: pełne plansze ciepłe, cyjan, róż, limonka, z paskami „półek”.

## 5. Szyldy (napisy prawdziwe z gry)
- Dodane przez grę, czarna tablica i świecąca rama: **KLINIKA** #39ffd0 (321,4; −73,6), **NEON KOI** #ff2e88 (315; −92,9), **RAMEN** #ffb000 (314; −72,8), **PACHINKO** #39ff8a (306,5; −72), **KUSURI** #b46cff pionowy, migający (298,4; −93,4).
- Lokale z mapy, cienka ramka: WARZELNIA NA STOKU (na kamienicy kliniki, zakryta), KEBAB TENDENCJA, ALIGATOR LODY, SIEĆ PLASTER, BANK POWSZEDNI (na Koi), STARY BUKS KAWA, SETKA KROTEK, SREBRNA KROPLA, OBRĄCZKI I SYGNETY, LEWANTYŃSKI RUSZT.
- Wysięgniki i reklamy: ホテル, KINO i 24H przy klinice, 薬局, BAR, 居酒屋 i ホテル przy Koi, dalej カラオケ i ラーメン; duże LUBLIN 2077 ルブリン #ffb000 albo różowe, CEBULARZ 玉葱パン #ffb000, w zestawie też SEKI 関重工 i KOZIOŁEK COLA コーラ.
- Neony: #ff2e88 #00e5ff #ffb000 #b46cff #39ff8a #ff4040.

## 6. Nad deptakiem (`canyon-plan.ts`)
- 3–5 czarnych kabli na przęsło, 5–10 m nad brukiem, zwis 0,25 m + do 5% rozpiętości, wachlarzem od pierzei do pierzei.
- Lampiony: PUDEŁKA 0,2 × 0,26 × 0,2 m co ok. 1,6 m, zwykle jeden kolor na kabel (róż, cyjan, bursztyn, czerwień, fiolet). Najbardziej zapamiętywalny element kadru.
- Kurtyny pionowych pasków neonu co 0,45 m, długości 1,2–4,4 m, cyjan/fiolet/róż/zieleń.

## 7. Latarnie i meble
- Pastorał żeliwny #17191d, czworoboczna latarnia #ffd48a z ciepłą aureolą #ffc978, pod nią pierścień holo #38e4ff, kamera z czerwoną diodą. Na części kosze pelargonii.
- Ławki z desek na betonowych klockach, donice, kosze, słupki z łańcuchami, ogródek z parasolem.

## 8. Dalekie miasto
- `renderer/far-city.ts` jest w grze WYŁĄCZONE (ADR-0045). W kadrze jest `renderer/mapcity/skyline.ts`: smukłe wieże 300–520 m w odległości ok. 560–1300 m, sylwetka #141b2a, drobne ciepłe okna, świecące kładki z kapsułami, zielone i czerwone światła na szczytach.
- Hologramy na wieżach, trzy wzory: kolumny znaków, pierścień, popiersie; w ramce, paskowane, zmieniają się.
- Nad deptakiem ku wschodowi wież z poziomu ulicy nie widać; z progu kliniki na południe widać je dobrze.
- Niebo: zenit #03060b, chmury od spodu #3a3442, łuna #2c2a33.

## 9. Postacie
- **Seki** (tak wygląda na ekranie na starcie, `ref-seki`): 1,68 m, smukła, krótki granatowoczarny bob z grzywką i niebieskim rimem, czerwona spinka, różowofioletowe oczy; biała bluzka z krótkim rękawem, czarna kamizelka, pomarańczowoczerwona kokarda, czarna plisowana spódniczka, czarne podkolanówki, brązowe mokasyny. Zwykłe ręce. Kurtka i broń dochodzą później. Presety z cyberręką (kość #e2d8bb, miedź #b8733c) i spodniami dotyczą modelu proceduralnego, na zrzutach ich nie ma.
- **Ume**: drobna (skala 0,86), siwy gładki kok lub upięcie, śliwkowa chusta #3e2f3a, ciemna góra, długa ciemna spódnica do kostek; miotła i wiadro przy (330; −73). Młoda twarz mimo wieku.
- **Mori** (w klinice): krótkie brązowe włosy, prostokątne okulary, szara kamizelka, biała koszula z krótkim rękawem, czerwony krawat, biały fartuch od pasa, czarne spodnie.
- Przechodnie: część anime (VRM), część prosta low-poly, bez twarzy.

## 10. Deszcz i mokry bruk
- 2600 cienkich, jasnych, skośnych kresek w pudle ±18 m wokół kamery, 16–22 m/s, prawie białe.
- Bruk z dużych płyt, ściemniony × 0,64; odbicia tylko w kałużach, w 6 stopniach, plus pionowe, schodkowe smugi lamp i neonów. Para z włazu (312; −83).

## Co zostaje w wersji podkręconej (rdzeń klimatu)
Twarde progi światła i koła lamp; czarna kreska; śliwkowa noc z bursztynem, różem i turkusem; lampiony na kablach; polskie szyldy obok japońskich; latarnia pastorał z pierścieniem holo; cienie kabli na tynku; czarna sylwetka Seki na tle różowej witryny; wieże z hologramami nad dachem Koi; proporcje i kolory prawdziwych kamienic.

## Dziesięć miejsc, w których obraz cierpi przez technikę
1. **Okna i witryny to naklejki** (`zdobienia`, `prog`): jednolite plansze na płaskiej ścianie, bez ościeża, szyby, wnętrza i odbicia. Powinny mieć głębię i pokój w środku.
2. **Detal kamienic jest malowany** (`zdobienia`): gzymsy, bonie i opaski nie rzucają cienia i znikają pod kątem; brak balkonów, konsol, ornamentu.
3. **Drzewa są gładkimi wielościanami** (`zdobienia-kadr-kitu`, `prog`, `ref-brama`): z 4 m korona wygląda jak głaz, z kołami światła na sobie. Uwaga: ten wariant zostawiono w miksie też z decyzji użytkownika (20.11).
4. **Neony nie barwią otoczenia** (`prog`, `mega`): najwyżej 8 świateł na piksel; lampiony, kurtyny i witryny świecą same, bruk pod nimi zostaje szary.
5. **Mokry bruk prawie nie odbija** (`mega`, `prog`, `ref-ume`): sonda 128 px raz na dzielnicę, smugi z kwadratowych schodków, brak odbić witryn, szyldów i postaci.
6. **Oś deptaka jest pusta** (`mega`): po 70 m kreska znika, wszystko tonie w czerni; Brama 130 m dalej niewidoczna, brak planów mgły i megabudowli.
7. **Dalekie wieże to szum** (`dachy`, `prog`): okna jako kropki, hologramy z nieczytelnych kratek, podstawy ucięte równą linią nad pasem mgły, więc wieże wiszą.
8. **Nadbudowy to gładkie skrzynie** (`dachy`, `zdobienia-front`): jednolity kolor, prostokątne otwory, brak konstrukcji, tarasów, instalacji.
9. **Kreska ma jedną grubość i się rwie** (`mega`, `ref-ume`, `prog`): przerywane linie gzymsów i cokołów, zlepione czarne plamy na kablach i odległych meblach, brak kreski cienkiej i grubej.
10. **Tłum i drobiazg są uproszczone** (`ref-ume`, `mega`, `prog`): bezbarwni low-poly przechodnie obok anime Seki, lampiony jako jednobarwne kostki bez światła w środku, deszcz bez koloru szyldów, para jak pionowa smuga.
