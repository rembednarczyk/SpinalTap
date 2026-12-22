# KIT-PLAC: deptak od Placu Litewskiego po Bramę Krakowską

Układ three.js w metrach: X wschód, Y góra, **Z południe** (północ = −Z). Z gry: `three = (x, y, −z)`. Patrząc na wschód klinika Moriego jest po LEWEJ, Koi po PRAWEJ.

## Szybki start
```js
const p = plac.buildPlac(THREE, { jakosc: ctx.quality });          // 'high' | 'phone'
scene.add(p.siatki({ domyslny: tynk, dach, szyba, zloto, kute, wnetrze }));   // rola -> materiał; null pomija rolę
scene.add(p.siatki((rola, grupa) => grupa === 'klinika' && rola === 'tynk' ? mojTynk : reszta[rola] ?? tynk)); // albo funkcja
const m = mega.ikonostas({ jakosc: ctx.quality }); mega.postaw(m.group, ...plac.MIEJSCA.mega, 340, 95); scene.add(m.group);
```
Opcje: `jakosc`, `nadbudowy: true`, `postacie: true`, `zasieg`, `liscie: 0..1`. `siatki(mat, { grupy: ['klinika','koi'], cien: true, zPostaciami: true })`. Siatka ma `userData.rola`, `userData.grupa` i nazwę `grupa/rola`. Budowa trwa ok. 3-5 s (high) i 2-3 s (phone) na maszynie roboczej.

## Co zwraca buildPlac
- `grupy.{ulica,klinika,koi,front,brama,nadbudowa,reszta,dal}[rola]` = BufferGeometry. `dal` to zmyślone proste domy i grunt poza danymi, żeby horyzont nie wisiał w pustce.
- `budynki[]`, `budynek(id)`, `klinika`, `koi`: `id, nazwa, numer, obrys [[x,z]], podstawa, okap, kalenica, kondygnacje, front, pierzeja, sciany, elewacje, styl, nadbudowa`.
- `elewacje[]` (41 w high, 33 w phone): `rama, szer, wys, wysAttyki, styl, osie, rozstaw, kondygnacje, otwory, gzymsy, pilastry, kotwice, szyldy, budynek, glowna, normalna, punkt(u,v,w), macierz(u,v,w,skala)`.
- `brama`: `srodek, wierzch, ramaFrontu, ramyWiezy[], zegary[4], nisza, luk, nadPrzedbramiem`.
- `postacie.{seki,ume}`: `geometrie[rola], pozycja, kat, wzrost`. Stopy w y = 0, przodem do +Z.
- `teren(x, z)` = wysokość gruntu, `wBudynku(x, z)`, `os.punkt(s, t)` (oś deptaka), `swiatla[]` (14 kloszy latarni), `latarnie, lawki, drzewa, donice, ulice, miejsca, trojkaty, atrybucja`.

## Fasada: układ i kotwice
`u` w prawo (patrząc z ulicy), `v` w górę od gruntu, `w` na zewnątrz od lica. Ozdoba ma lokalne X = u, Y = v, Z = ku widzowi:
```js
for (const k of p.klinika.elewacje[0].kotwice) if (k.typ === 'pole') { const o = ozdoba(k.szer, k.wys); o.matrixAutoUpdate = false; o.matrix.copy(k.macierz); scene.add(o); }
```
Kotwica: `typ, u, v, w, szer, wys, macierz, srodek, normalna`. Typy (sztuk w high): podokno 467, fryz 244, tympanon 185, pole 168, klucz 119, balkon 14, attyka 14, medalion 10, fryzPortalu 3, kartusz 3. Liczba kotwic w phone jest mniejsza, więc nie licz na stałe indeksy.
Klinika: fasada ok. 9,4 m, okap 13,3 m n.p. sceny, attyka 2,9 m, drzwi x 321,4 z 72,5. Koi: 21,3 m, 12,5 m do okapu, szczyt do 5,7 m wyżej, środek x 315,2 z 94.

## Szyldy (puste miejsca, tekst maluje wariant)
`p.szyldy[]`: `id, nazwa, typ 'poziomy'|'wysiegnik', szer, wys, macierz, srodek, normalna, strona`. Wysięgnik występuje dwa razy (strona ±1). Rola `szyld` ma uv 0..1 i `dane.w` = id szyldu (`dane.x` = numer budynku); `szyldRama` to oprawa. Nazwy: KLINIKA, NEON KOI, KOI, KUSURI, APTEKA KUSURI, RAMEN, PACHINKO, LOMBARD, PIWO I LINY, PRZEPISYWANIE WSPOMNIEŃ, SZEWC, ZEGARMISTRZ, CHLEB POWSZEDNI, KAWA I SADZA (poza kliniką i Koi zmyślone).

## Role i atrybuty
Role: `grunt plyty krata szczelina kostka drewno zeliwo lampa kamien liscie kora tynk cegla zendrowka oscieze stolarka szyba opaska bonie drzwi metal cokol wnetrze sprzety stal gzyms kute attyka pole dach blacha komin ceramika rynna szyld szyldRama zloto tarcza miedz zebra pomost nadbudowa zbiornik zielen`.
Postacie: `skora wlosy kurtka akcent koszula chrom spodnie buty podeszwa torba chustka sweter spodnica fartuch drewno rozgi sznurek`.
- `uv` w metrach (szyba i szyld 0..1), `uv1` 0..1 przez całą fasadę (malowidło przez elewację), `dane` Int16×4: (x) numer budynku, (y) los×1000, (z) kondygnacja, (w) oś. Światło w oknie losuj z `dane.y`, gęściej od jednego progu na piętro, żeby nie wyszła szachownica.

## Kadry (scene.js) i parametry adresu
| kadr | oko | cel | fov | shift | pion |
|---|---|---|---|---|---|
| mega | 340.2 0.7 92.9 | 420 9.5 95.4 | 55 | 0.20 | 342.6 0.7 95.1, fov 76 |
| zdobienia | 314.9 0.9 83.9 | 322.3 1.9 72.6 | 65 | 0.27 | 322.6 0.8 85, fov 78 |
| prog | 322.7 0.75 73.3 | 317 1.7 93.6 | 62 | 0.24 | 321.4 0.8 73.3, fov 80 |
| dachy | 282 29 82 | 440 20 92.5 | 62 | 0.24 | 270 32 80, fov 78 |

Grunt przy klinice leży na y ok. −0,5, więc y 0,7 to ok. 1,2 m nad płytami. Nadpisanie: `views: { mega: { fov: 60 } }` w wyniku `create`. `przes` to przesunięcie obiektywu (`setViewOffset`): piony zostają pionowe, więc postprocessing ma brać `camera.projectionMatrix`, nie samo fov.
Adres: `?w=&k=&t=&q=&czysty=1`, `&kam=x,y,z,cx,cy,cz,fov,przes` (własne ujęcie). Glina: `spod=1` (tylne ściany na czerwono), `bezmega=1`, `bezn=1`.
```
nice -n 10 node shot.mjs glina mega shots/x.png --w 640 --h 360 --q phone --p "kam=317,1.2,79,321.4,1,72.6,35"
node build.mjs --w glina --out /tmp/x    # bez --w: wszystkie warianty prócz gliny, do dist/
```

## Trójkąty i pamięć (bez megabudowli)
| | ulica | klinika | koi | front | brama | nadbudowa | reszta | dal | postacie | razem | geometria |
|---|---|---|---|---|---|---|---|---|---|---|---|
| high | 254 tys. | 26 | 68 | 638 | 84 | 269 | 297 | 70 | 134 | **1,84 mln** | 111 MB |
| phone | 146 tys. | 13 | 24 | 338 | 55 | 117 | 176 | 35 | 59 | **0,96 mln** | 60 MB |

## Odstępstwa od danych i od BIBLII
- Brama Krakowska: w danych gry ma 10 m. Tu wieża do 19,5 m, ośmiobok do 28,4 m, hełm do ok. 41 m, przedbramie 9,9 × 11 × 10,6 m. Proporcje z pamięci, bez pomiaru zabytku.
- Kadr mega stoi na środku ulicy przy x 340, dalej na wschód niż w BIBLII: spod północnej pierzei koło kliniki kościół Św. Ducha zasłania Bramę.
- Miejsce megabudowli: `MIEJSCA.mega = [1060, 95]`. Oś łuku ikonostasu bierze Bramę w ramę w kadrze mega. `naTle(x, z)` w plac.js trzyma korytarz widoku bez drzew, latarni i donic.
- Podział fasad, attyki, nadbudowy, szyldy i wnętrza są zmyślone. Obrysy, wysokości, teren i meble uliczne pochodzą z danych.
- W stopce strony umieść atrybucję: `p.atrybucja` (OpenStreetMap ODbL, GUGiK CC BY 4.0).
