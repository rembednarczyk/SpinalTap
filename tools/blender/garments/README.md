# tools/blender/garments: ubrania z elementów (ADR-0132 E3e)

Ubranie składa się z elementów krawieckich, a postać z warstw ubrań. Pliki trafiają dziś tylko do podglądu i testów: gra ich nie bierze (podpięcie: E10).

```
python3 -I tools/blender/garments/gcard.py                      # karty biblioteki, zwykły Python, także w CI
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/<id>/karta.json \
    --ubrania koszula,spodnie[,fartuch] --out postac.vrm [--baza glowa.vrm] [--polaczone] [--bez-wyciec]
python3 -I tools/blender/garments/garmentcheck.py --pozy pozy.json postac.vrm …
python3 -I tools/blender/garments/garmentsheet.py --out katalog --card … --ubrania … [--pozy pozy.json] postac.vrm …
python3 -I tools/blender/garments/test/test_garments.py [Sewn|Poses]   # numpy, scipy, Pillow, Node; ok. 6 min
```

## Karty

- **Element** `elements/<klucz>.json`: część ciała, rodzaj (jak się go szyje), krój w milimetrach, luz, grubość, brzeg, szew (`sciegi_mm`: odległość ściegu od brzegu), rola koloru i materiał `Tops` albo `Bottoms`. Dziesięć elementów: przód, plecy, rękaw, mankiet, kołnierz, kieszeń, listwa, pasek, klamra, nogawki.
- **Ubranie** `garments/<klucz>.json`: miejsce w ekwipunku (`glowa`, `tors`, `nogi`), numer warstwy, elementy z własnymi zmianami, połączenia (`szew`, `zakladka`, `zapiecie`), kolory ról i limit trójkątów.
- **Postać** może zmienić krój elementu u siebie: `postac.ubranie.kroj` w `karta.json`, klucz `<ubranie>.<element>` (Mori: `koszula.kolnierz` z fasonem `mori`, czyli kołnierz z E3b).

## Jak powstaje ubranie

1. `tailor.py` bierze skórę szablonu przesuniętą polem karty (E3c), więc postać z dziurą w skórze pod ubraniem (Mori) ubiera się jak każda inna. Koszula i spodnie wiszą krojem `basewear.py`, dół koszuli wchodzi pod pasek i ma tam wagi spodni.
2. Dopiero powieszona koszula jest cięta w szwach. Cięta wcześniej pękała pod pachą (tlum-tega: krawędź 29 cm). `panels.sewn` daje punktom po obu stronach szwu jedno miejsce, jedną normalną i jeden zestaw wag, więc szew nie ma jak się rozejść.
3. Drobne elementy (`pieces.py`) biorą miejsce i wagi z tkaniny pod nimi. Kieszeń fartucha leży na punktach jego płachty.
4. `layers.py` wycina to, czego nie widać: skórę pod ubraniem z zapasem 6,5 cm od dekoltu, 14 cm od mankietu i 32 cm od nogawki (w głąb rury widać dalej), wyspy skóry zamknięte tkaniną z czterech stron oraz koszulę pod karczkiem fartucha. Spodni pod fartuchem nie wycina, bo płachta odchodzi od nóg.
5. Kolory i ściegi rysuje jeden obrazek 128 × 128, kolumna na rolę; wysokość w kolumnie to odległość od brzegu.

## Miary

`garmentcheck.py` mierzy zapisany plik w pozach silnika (`tools/character-preview/src/poses`, siad i kucanie z `SEKI_POZY_SIAD=1`):
- **warstwa nad warstwą:** o ile centymetrów miejsce niższej warstwy wystaje przed wyższą. Liczy się tylko to, co widać od zewnętrznej strony tkaniny i czego nie zakrywa druga fałda tej samej warstwy;
- **szew:** największa odległość punktów, które w pliku leżą w jednym miejscu;
- **dziury:** piksele z 18 stron i 3 wysokości, w których widać by było wycięty trójkąt, a w pliku po wycięciu widać tam lewą stronę tkaniny.
