# Nadbudowy 2077: projekt (ADR-0143, krok P3b)

Arkusze: `ark-1.png` (dziś i projekt: ulica, pierzeje, z góry, noc i dzień), `ark-2.png` (typy, sylwetki z 20 i 50 m, poziomy szczegółu). Bryły szkicu: `szkic/typy.mjs`, `szkic/zestaw.mjs`, kontrola: `szkic/licz.mjs`.

## 1. Co jest dziś (pomiar na danych mapy)

- 1229 budynków, 500 ma `rise`, 392 mają nadbudowę na obrazie (760 warstw).
- **Warstwa szersza od niższej: 245 warstw w 173 domach. Warstwa wystająca poza niższą bez żadnej podpory: 282 w 184 domach. Razem 187 z 392 domów (48%).**
- Oś warstwy przesunięta o ponad 0,25 m: 183 warstwy w 126 domach. W 43 domach ściana ulicy jest skręcona o ponad 3° względem pudełka, z którego dziś liczy się nadbudowa.
- 108 domów ma `rise` i bryłę zderzeń, a na obrazie nic (94 „nie mieści się”, 11 zabytek obok, 3 za wąskie).
- Trójkąty dziś: blisko 58 548, daleko 7 600.

| Dom | front × głęb., m | dach / rise, m | trójkąty dziś blisko/daleko | sąsiedzi stykający się | co się zaczepia |
|---|---|---|---|---|---|
| w67499280 | 19,0 × 14,2 | 11,5 / 12 | 188/20 | 3 | kable, CEBULARZ, talerz |
| w67499274 Pachinko | 7,3 × 15, zwęża się | 12,4 / 6 | 50/10 | 2 | kable |
| w67499276 Ramen | 7,6 × 28 | 12,4 / 6 | 114/20 | 4 | kable |
| w67499277 Klinika | 9,3 × 14, tył 7,6 | 13,3 / 9 | 80/20 | 4 | kable, LUBLIN 2077 |
| w67499278 Sieć Plaster, róg | 10,7 (dalej 16,7) × 24 | 9,3 / 18 | 192/40 | 2 | kable |
| w66330644 Neon Koi | 21,3 × 16,5 | 12,2 / 18 | 154/30 | 2 | kable, talerz, szczyty P3a, karp P4 |
| w66330638 Hotel Vanilla | 8,8 × 42, bok otwarty | 13,0 / 9 | 278/30 | 3 | kable |
| w67498760 | 18,0 × 26–30, boki otwarte | 11,2 / 12 | 160/20 | 1, z tyłu zabytek | kable, talerz |
| r1156579 | 12,3 × 37 | 11,2 / 6 | 30/10 | 2 | kładka 1,6 m pod dachem, talerz |

**Zaczepy.** Kable i kładki trafiają zawsze poniżej dachu (na dziewiątce najwyżej 1,02 m pod nim), więc nowe bryły ich nie ruszają. Od nadbudowy zależą `stackAd`, `dish-big` i sprzęt dachowy.
**Dostęp.** Bryła zderzeń to cały obrys do dachu + `rise`. Gracz nie wejdzie pod nadbudowę, przy tych domach nie ma drabin. Prześwity (Jarzmo, Akwedukt) są więc tylko obrazem.

## 2. Zasady konstrukcji

1. Układ liczony od **frontu**: u wzdłuż ściany ulicy, v w górę od dachu, w ku ulicy. Prostokąt nadbudowy jest wpisany w obrys w tym układzie, nigdy przycięty.
2. Kolejność: ciemna **połać** od gzymsu, **ruszt** albo filary, **pomost**, ściana, dach. Połać i cień pod pomostem oddzielają światło ulicy od światła góry.
3. Piętro wyżej równe albo węższe. Wyjątek ma nazwę i podporę: Nawis (zastrzały), Jarzmo (pręty).
4. Dom ma jedną rodzinę, dwa materiały i jeden akcent. Świeci jeden motyw, reszta okien jest ciemna.
5. Osie okien z podziału frontu, środek nadbudowy na osi frontu. Cofnięcie od gzymsu, wysięg do 0,95 m tylko pomost i czoło Nawisu.

## 3. Zestaw części

Główne części, suma trójkątów na dziewięciu domach, blisko / telefon. Daleko części znikają, zostaje sylwetka z 10–76 trójkątów z oknami z shadera.

| Część | blisko / tel. | Uwagi |
|---|---|---|
| ruszt, wsporniki, nogi | 598 / 426 | słupy na osiach, tężniki X |
| zastrzały, głowice | 118 / 118 | tylko Nawis |
| słupy, kratownica, pręty | 296 / 152 | tylko Jarzmo |
| pomost z krawędzią neonu | 64 / 64 | neon to 2 trójkąty |
| balustrada | 1620 / 96 | największy koszt; telefon: jedna płyta |
| arkada: filary, łuki okien, pilastry | 690 / 148 | łuk = okno shadera + rogi |
| łuki nośne, okno „księżyc” | 338 / 118 | Akwedukt |
| oranżeria (łupina, szyby, kalenica) | 232 / 112 | żebra to przerwy między szybami |
| kapsuły, regał, okna | 680 / 248 | blisko 8 na froncie i 12 na boku |
| zbiorniki, obręcze | 986 / 395 | Wodociąg i małe na dachach |
| taras: pergola, zieleń, lampki | 244 / 196 | |
| dachy (szedowy, dwuspadowy), połać | 101 / 101 | |
| maszty, kominy, suwnica, reklamy | 514 / 232 | maszt i mały zbiornik mogą przekroczyć `rise` jak dziś |

## 4. Osiem typów

**Wpasowane**
- **Arkada**: kupcy z parteru dobudowali galerię, żeby mieć własny taras nad tłumem. Wariant z oranżerią (zielarnia kliniki) i z tarasem pod pergolą.
- **Gołębnik**: poczta kurierska postawiła na czterech nogach wieżę dla gołębi i dronów, zostawiając dach gospodarzowi.
- **Warsztat**: rodzina mechaników przykryła halę dachem szedowym dla dziennego światła i wciąga części suwnicą prosto z ulicy.
- **Kapsuły**: hotel dostawia pokoje jak skrzynki do regału; pusta klatka w rogu czeka na następną. Do tyłu schodzi stopniami.

**Przytłaczające**
- **Nawis**: wspólnota, w której każde nowe piętro chciało okna nad ulicą, rosła ku niej jak odwrócone schody, aż trzeba było ją podeprzeć stalą.
- **Jarzmo**: korporacja kupiła powietrze nad domem, który nie uniósłby bloku, więc cztery słupy trzymają ramę, a blok wisi na prętach.
- **Akwedukt**: bractwo kupieckie postawiło salę zebrań na łukach, bo prawo zabraniało zabrać światło tarasowi; okrągłe okno pali się, gdy trwa narada.
- **Wodociąg**: spółdzielnia po awarii sieci postawiła trzy zbiorniki dla kwartału, a świecące wskaźniki mówią ulicy, ile zostało wody.

## 5. Przydział

| Dom | Typ | Materiały i akcent | blisko / telefon / daleko |
|---|---|---|---|
| w67499280 | Nawis | cegła, stal; #ffd9a0 | 652 / 361 / 34 |
| w67499274 Pachinko | Gołębnik | drewno, stal, patyna dachu; #39ff8a | 398 / 138 / 18 |
| w67499276 Ramen | Warsztat | rdza, ciemna blacha; #ffb000 | 293 / 185 / 23 |
| w67499277 Klinika | Arkada z oranżerią | patyna, zieleń; #57f0c0 | 840 / 319 / 22 |
| w67499278 Sieć Plaster | Jarzmo | stal, szary panel; #7fe9ff | 554 / 342 / 28 |
| w66330644 Neon Koi | Akwedukt | wiśniowy tynk, ciemna stal; #ff3d8b | 1304 / 402 / 48 |
| w66330638 Vanilla | Kapsuły | krem, grafit; #ffd9a0 | 810 / 347 / 30 |
| w67498760 | Wodociąg | miedź, stal; #ff7a2f | 1316 / 421 / 76 |
| r1156579 | Arkada z tarasem | oliwka, brąz; #ff8a3c | 1058 / 441 / 20 |
| **Razem** | | | **7225 / 2956 / 299** (dziś 1246 / – / 200) |

Karp z P4 wypada przed ciemnym prześwitem łuków i pod okrągłym oknem. Reklamy zostają: CEBULARZ między zastrzałami Nawisu (7,2 × 3,6 m, mniejsza niż dziś), LUBLIN 2077 pionowo obok oranżerii. Nowy jest mały szyld KOI.

## 6. Reszta miasta

Wejście: wpisany prostokąt W × D (front × głębokość, 5 m od zabytku), liczba kondygnacji n = rise / 3, dzielnica, typy sąsiadów do 22 m.

1. W lub D < 3,4 m: sam osprzęt (maszt, zbiornik, skrzynki).
2. n = 1: taras z pergolą, przy W < 5 m osprzęt.
3. n = 2–3: typ wpasowany. Arkada W ≥ 6 i D ≥ 6, Warsztat W ≥ 5 i D ≥ 5, Kapsuły W ≥ 5 i D ≥ 4, inaczej Gołębnik.
4. n ≥ 4: typ przytłaczający. Akwedukt W ≥ 13, Nawis W ≥ 11 (n 4–6), Wodociąg W ≥ 9 (n 4–5), Jarzmo W ≥ 8,5; za wąsko: Kapsuły albo Gołębnik.
5. Dzielnica ustala kolejność: Shinsekai-7 Kapsuły i Jarzmo; targ Warsztat, Nawis, Akwedukt; doki, kanał, Czechówka Gołębnik, Warsztat, Wodociąg; Podwale, Niecała, Chopina Arkada i Akwedukt.
6. Elewacja: `order` i `lace` biorą najpierw Arkadę i Akwedukt, `comb` i `capsule` Kapsuły, Jarzmo i Warsztat, `wave` Nawis. Materiał to przyciemniony tynk domu, akcent z elewacji.
7. Sąsiad ma ten sam typ: następny z listy. Rynek bez nadbudów.

Próba skryptem `przydzial.ts` (punkty 1–5 i 7, punkt 6 jeszcze nie) na 500 domach: taras 100, Arkada 78, Kapsuły 73, Gołębnik 63, Warsztat 62, Akwedukt 40, Jarzmo 36, Nawis 30, Wodociąg 10, osprzęt 8. **Powtórek u sąsiadów 0.** 103 domy dziś puste mimo bryły zderzeń dostają formę, 3 schodzą do osprzętu. 44 domy z n ≥ 4 są za wąskie na typ przytłaczający.

## 7. Budżet: pełny szczegół wszędzie się nie zmieści

- Pełna wersja na 500 domach to ok. 308 tys. trójkątów (ok. 0,5 mln wierzchołków więcej niż dziś). Zapas testu miasta to 32 830 wierzchołków.
- Propozycja: pełny szczegół na dziewięciu domach, taras do 60 trójkątów, reszta w wersji **średniej do 140** (sylwetka daleka, ruszt od ulicy, jeden świecący motyw, neon). Razem ok. 67 tys. blisko i 12 tys. daleko, czyli ok. +26 tys. wierzchołków. Zostaje ok. 7 tys. zapasu.
- Telefon: dziewiątka w wersji telefonu, reszta średnia. Bez nowych wywołań rysowania, wszystko w obecnych `MeshSink`.

## 8. Wejście do kodu

- `vertical-plan.ts` zostaje fasadą; nowe pliki `superstructure/{frame,parts,types,assign}.ts`, każdy do 500 linii. `rise`, sim, zapis i złoty hash bez zmian.
- Każdy typ oddaje `adWall` (prostokąt dla `stackAd` albo brak) i `roofPad` (płaski dach dla `dish-big` i sprzętu). Talerz mieści się na dachu Nawisu (18 × 13 m), na Akwedukcie i Wodociągu trzeba go przenieść na połać za nadbudową. Test `roof-dish` (ponad 20 w mieście) musi zostać zielony.
- Testy: (a) próbki co 0,5 m pod każdą warstwą mają podporę; (b) rzut w obrysie, wysięg ≤ 0,95 m; (c) wysokość ≤ `rise` poza masztem i zbiornikiem; (d) oś warstwy = oś frontu; (e) sąsiad ma inny typ; (f) limity trójkątów typu.

## 9. Wynik kontroli i oględzin

- `licz.mjs` na dziewięciu domach: poza obrysem 0, ponad `rise` 0 (poza masztami i zbiornikami), bez podpory 0 z 11 679 próbek.
- **Warstwy ze wzoru:** kadr Neon Koi dziś 3 z 6, projekt 5 z 6; strona północna 6 z 6; **kadr dachów 4 z 6, poniżej progu 5** (kable ledwo widać, gzyms poza kadrem). Do naprawy: drugi neonowy gzyms na Akwedukcie albo rząd lampionów wyżej.
- **Sylwetki** (moja ocena): z 50 m czytelnych 9 z 9, z 20 m 7 z 9. Słabe z 20 m: Akwedukt i Kapsuły.
- **Światło:** 36 świecących pól, w tym 9 małych w Gołębniku; dziś ok. 50 okien nad dachami, liczone na oko ze zrzutów. Pola są większe (razem 189 m² ze wszystkich stron), więc jasność trzeba zmierzyć w grze.

Poprawione po obejrzeniu kolejnych wersji: Nawis cofnięty do obrysu i podparty z boków; kominy obniżone do `rise`; boki oranżerii domknięte; Kapsuły z długiego klocka na stopnie z otwartą klatką; oranżeria Koi podniesiona na ciemny cokół (z ulicy była niewidoczna); świecący spód Jarzma z 56 m² do dwóch listew; szyld KOI odsunięty od dachu; daleki plan z 1158 do 299 trójkątów.

## 10. Czego nie sprawdzono

Niczego nie uruchomiono w grze. Wersja średnia i taras jako osobny typ są tylko oszacowane. Poza dziewiątką przydział policzono bez rysowania, a za front brana jest tam najdłuższa ściana ulicy (przy wąskich domach bywa nią bok). Kable w szkicu są umowne, karpia P4 nie ma. Ocenę głębi i sylwetek powinien wystawić krytyk.
