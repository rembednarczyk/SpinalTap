# KIT ORNAMENT i MEGA

Lubelska sieć stiukowa w trzech skalach. Pliki: `src/kit/ornament.js` (+ `ornament/*`), `src/kit/mega.js` (+ `mega/*`). Metry, y w górę, lico ku +z. Wszystko z ziarnem, bez pobrań.
Podgląd: `preview/s.sh [--w 960 --h 540] nazwa "co=attyka&az=0.3&o_szer=9"` → `preview/shots/nazwa.png`. Opcje z przedrostkiem `o_`, dla brył `mega=1` (mgła) albo `kontra=1` (sylwetka), kamera `oko=x,y,z&patrz=x,y,z`.

## Jak to działa: Zestaw
Każdy element zwraca `Zestaw` (zbiór geometrii wg roli). Wiele elementów w jednym zestawie = mało rysowań.
```js
const { ornament: O, mega: M } = ctx;
const z = new O.Zestaw('fasada');
O.attyka({ szer: 14, wys: 4, z, m: O.mac(0, 15.2, 0.2) });          // z: dopisz tu, m: macierz (x,y,z, rx,ry,rz, skala)
for (const x of okna) O.opaska({ szer: 1.1, wys: 2.1, naczolek: 'muszla', z, m: O.mac(x, 5, 0) });
const f = z.gotowe({ stiuk: mojStiuk, zloto: mojeZloto });           // rola → materiał, brakujące dostają domyślny
scene.add(f.group);  // f.czesci.stiuk (Mesh), f.trojkaty, f.ustawMaterialy({ rola: mat, '*': reszta }), f.dispose()
```
Role ornamentu: `mur stiuk kamien zloto zelazo zielen grona tarcza koziol oko szklo`. Wierzchołki mają `position, normal, uv` (na listwach uv = metry wzdłuż, 0..1 w poprzek: dobre pod pociągnięcie pędzla i złocenie). `z.wstaw(inny, macierz, { stiuk: 'zloto' })` wkleja zestaw i podmienia role.

## Sieć
```js
const s = O.siec({ kol: 6, rzad: 2, modul: 0.8, wzor: ['gwiazda', 'serca'], ziarno: 3 }); // wzor też 'losowy'; kafle: gwiazda serca kolo kwadrat owal romb
O.naloz(z, s, { szer: 0.06, wys: 0.03, macierz: O.mac(0, 3, 0.02), rolaRozet: 'zloto', perelki: true });
O.naloz(z, s, { mapa: O.mapy.kolebka(2.2), krok: 0.12 });   // sklepienie; też walec(r), wklesla(r), czasza(r), zFunkcji((u,v,o) => ...)
const r = O.siecPromienista({ r: 1.5, ramion: 12 });         // rozeta, plafon, ażurowe koło
const p = O.przytnij(s, (x, y) => Math.hypot(x, y) > 1.2);   // pachwina, tympanon, dowolny kształt
```
Rysunek jest zwykłymi danymi: `s.linie[].p` ([[x,y]...], `zamk`, `w`), `s.wezly[]` ({x,y,r,typ}); można go obrysować pędzlem na canvasie. `O.uproscSiec(s, tol)` na daleko, `O.przesun(s, dx, dy)`.

Tekstury (CPU, ok. 0,3 s dla 512², 1024² proporcjonalnie dłużej):
```js
const t = O.teksturySieci(O.siecKafel({ wzor: ['gwiazda','serca','kolo','owal'] }), { rozmiar: 1024 }); // bez szwów, 1 powtórzenie = t.szerokoscM metrów
mat.normalMap = t.normalna;  // t.dane: R wysokość, G maska listew, B pole odległości (0 oś, 0.5 krawędź, 1 daleko), A numer rozety
const maska = O.kanal(t, 'maska');  // 'wysokosc' | 'maska' | 'odleglosc' | 'rozety'
```

## Detal (trójkąty high / phone)
| funkcja | ważne opcje | high | phone |
|---|---|---|---|
| `attyka` | szer, wys, gl, grzebien `woluty/serca/muszle`, tresc `koziol/rozeta/maszkaron/null`, plecy | 159 tys. (12 m) | 40 tys. |
| `portal` | szer, wys (światło), tresc | 106 tys. | 28 tys. |
| `kartusz` | h, tresc `koziol/gladki/rozeta/maszkaron`, winoroslPoBokach | 68 tys. | 20 tys. |
| `godlo` | h, relief, winna | 35 tys. | 8 tys. |
| `balkon` | szer, gl, h, konsole, wzor `serce/esy` | 30 tys. | 10 tys. |
| `opaska` | szer, wys, naczolek `zwoje/trojkat/luk/muszla`, siecBok | 28 tys. | 9 tys. |
| `maszkaron` | r, obiektyw (jedno oko to soczewka, rola `szklo`) | 24 tys. | 5 tys. |
| `winorosl` | p (linia), skala, grona, mapa, role | 4 tys./m | 0,8 tys./m |
| `konsola`, `sterczyna` | szer/h/gl, h/rodzaj `obelisk/wazon` | 4 tys., 1,2 tys. | 0,9 tys., 0,3 tys. |
| `siec` 6 × 3 | | 80 tys. | 13 tys. |

`jakosc: 'phone'` jest prawie nie do odróżnienia od ok. 10-15 m: high tylko przy kamerze. Powtarzalne okna: złóż raz i instancjuj `z.geometria(rola)`.
Pojedyncze klocki: `muszla, akant, lisWinny, rozeta(typ), toczone, gzyms(profil, rzut), profilGzymsu(w, h), plyta, wytlocz, rura, zwoj(a, b, {rodzaj:'S'|'C'|'J', obrA, obrB, ostr, lustro}), przeciagnij(linie, {szer, wys, profil: O.PROFILE.zebro})`.
Koziołek: `sylwetkaKozla()` (kontury 2D 0..1: wycinanka, szyld, stempel), `plytaKozla(gr)`, `rzezbaKozla({splaszcz})`, `sdfKoziol()`.

## Megabudowle
```js
const m = M.ikonostas({ jakosc: ctx.quality });                        // 'high' | 'phone' | 'dal'
M.postaw(m.group, x, z, naX, naZ);                                      // lico patrzy z (x,z) na (naX,naZ), układ three.js
m.ustawMaterialy({ listwy: zlocenie, nisze: fresk }); m.update(t, camera); // ruch wagoników, ptaków, źrenic
```
| bryła | wymiary | high | phone | dal |
|---|---|---|---|---|
| `ikonostas` | 985 × 636 m, wklęsły, łuk 1000 m | 577 tys. | 189 tys. | 160 tys. |
| `koziolek` | 868 × 837 m z linami, kozioł 700 m + cokół 34 m | 307 tys. | 75 tys. | 62 tys. |
| `zyrandol` | maszty 900 m, żyrandol od 285 do ok. 710 m | 581 tys. | 198 tys. | 188 tys. |

Wspólne role: `korpus stropy listwy zloto okna swiatla szklo liny pojazdy ptaki drzewa domy dachy zielen`. Części mają nazwy (`m.czesci`): klucz w `ustawMaterialy` to nazwa części albo rola, nazwa ma pierwszeństwo. Okna świecące są osobno (`oknaSwiecace`, rola `swiatla`), w skupiskach; `okna`, `domy`, `krysztaly`, `grona` mają atrybut instancji `aLos` 0..1. Dodatkowe mocne światło wariantu: `m.kotwice`.

**ikonostas**: `szer, wys, promien, postacie, godlo, galerie, domy, kolejka, cele: Vector3[]` (liny do miasta, w układzie bryły).
- `czesci.nisze`: jedna siatka, uv 0..1 na niszę (u od lewej, v od dołu; tondo jak koło w kwadracie), atrybut wierzchołka `aId` = numer niszy: atlas fresków to `uv` + `aId`. `kotwice.nisze[]`: { id, rzad, kolumna, rodzaj 'nisza'|'tondo', szer, wys, promien, gleb, macierz }.
- Freski zamiast rzeźb: `{ postacie: false, galerie: false }`. Rzeźby: `patron_<rodzaj>`, `nimby`, `nimbyTarcze` (też z `aId`). Rodzaje: chirurzka, kurier, piekarka, trolejbusiarka, winiarz, linoskoczek; pojedynczo `M.patron(rodzaj)` (wysokość 1).
- `kotwice.brama` (przejazd 82 m z lubelską kolebką), `kotwice.gloria` (ażurowe koło z kozłem), `kotwice.rzedy`. Grupa ma skalę, więc punkty przeliczaj `group.localToWorld`.

**koziolek**: `wys, lustro, skretGlowy, pochylenie, winorosl, kolejka`. Patrzy w lewo (−x), głowa skręcona ku widzowi i w dół. W źrenicy siedzi ktoś przy lampie. `update(t, camera)` wodzi wzrokiem, `wodz(x, y)` steruje ręcznie (−1..1), `wodz(null)` oddaje kamerze. Dodatkowe role: `glowa pien grona oko postacie`; części `liscieTarasy grona gronaOkna gronaObrecze okoPrawe okoLewe`. Rozwinięcie grzbietu pod własny wzór: `kotwice.powierzchnia(u, v, h, wektor)`; to układ rzeźby, dodaj 34 m w górę. Tak samo dla `kotwice.rog1/rog2/grono1..5`.
- Role dla oczu w `materialy` podaj przy tworzeniu; późniejsze `ustawMaterialy({ okoPrawe: mat })` nadpisze całe oko jednym materiałem. Klucz '*' też zamaluje oczy: podaj wtedy materiały przy tworzeniu i nie używaj '*'.

**zyrandol**: `maszty: [[x,z]×n], srednica, spod, trolejbusy, girlandy, krysztaly (0..1)`. `kotwice.obrecze, korona, maszty, srodekSwiatla` (tu światło na dachy). Role lamp: `szklo` (klosze i `krysztaly`), `swiatla` (`lampy`, `oknaSwiecace`). Maszty mają hełmy jak Brama Krakowska.

## Wskazówki
- Kamera: `near` co najmniej 0,3 przy `far` 3000 albo logarytmiczny bufor głębi, inaczej okna będą migotać (odstają 0,1-0,2 m).
- Megabudowla żyje dopiero z mgłą i bocznym światłem: `listwy` i `zloto` jaśniejsze od `korpus`, inaczej sieć zginie.
- `ikonostas` i `koziolek` najlepiej 350-600 m od kamery. Z ulicy dolne 100-150 m zasłonią dachy, więc bohaterem jest góra. Brama Krakowska w osi przejazdu ikonostasu.
- Żyrandol wieszaj nad Starym Miastem z odsuniętymi masztami (`maszty`), żeby żaden nie wszedł w oś ulicy.
- Cienie: megabudowla niech nie wchodzi do mapy cieni deptaka (`castShadow = false`), własny cień zapiecz światłem kierunkowym z osobną mapą albo pomiń na telefonie.
- Generowanie blokuje wątek: 0,5-2 s na bryłę (bez GPU, wolna maszyna). Rób to na ekranie ładowania.
- Domyślne materiały to glina do oceny bryły, nie gotowy wygląd.
