**Dla gracza:** strój Seki leży bliżej ciała (węższe barki, rękawy, biodra, nogawki), a kołnierz kurtki to teraz stójka, która nie wcina się w kark przy celowaniu ani w biegu. Krój przyjęty przez użytkownika („Nowa wersja tej Seki jest super”), kołnierz poprawiony po jego uwadze z gry.

**Zmiany**
- `closer.py`: krok budowy, który przybliża spodnie, kurtkę, pas i szarfę do ciała. Luz na barku 21 → 9 mm, na rękawie 20–22 → 8–12, na biodrach 11–14 → 8.
- `cloth-room.ts`: tkanina wokół szyi nie ugina się pod ręką, u żadnej postaci. To była główna przyczyna: przedramiona przy celowaniu wciskały kołnierz w kark.
- `jacket.py`, `standcollar.py`: stójka stoi na samej klatce (było 40 % wag barków, 34 % szyi), z tyłu ma równy brzeg i gładki szew, karczek kurtki jest podniesiony.
- `podglad:postac --arkusze kolnierz`: celowanie z czterech stron, chód, bieg, postój.

**Zmienione przypięcia po zmierzeniu:** `arm-lean`, `upper-fit`, `seki-trousers`, `test_wardrobe.py` (rękaw i talia leżą bliżej skóry), `ustawienie.json` (łokieć do 10 mm, dłoń do 15 mm; tułów i nogi 0).

**Nie sprawdzono:** telefon.

Naprawia: G-2405
