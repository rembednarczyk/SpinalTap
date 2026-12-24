# ADR-0132 E3e: moduł ubrań, element, ubranie, warstwa

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
ADR: docs/adr/0132-generator-postaci-z-szesciu-widokow.md, „Stroje, ubrania z ekwipunku i modyfikacje” (punkt „Ubranie z elementów”), „Parametry postaci”, wiersze E3e, E4, E10. Umiejętność generator-postaci, README w tools/blender/characters. Wcześniejsza próba kroju: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ (kroj.py, krawiec.py, tylko do wglądu).
Gałąź feat/adr0132-e3e-ubrania, worktree /home/user/SpinalTap/.claude/worktrees/gen-ubrania, od main po scaleniu E3c albo od gałęzi E3c.

## Cel
Każde ubranie to zbiór elementów połączonych w ubranie, a na postaci każda część garderoby jest osobną warstwą z grubością i głębią (użytkownik, 23.12). Gra się w tym etapie nie zmienia: nic nie wchodzi do manifestu.

## Zakres
1. Element: karta z częścią ciała, krojem, luzem, grubością, brzegiem, szwem, rolą koloru i materiału. Biblioteka startowa: przód, plecy, rękaw, mankiet, kołnierz, kieszeń, listwa z guzikami, pasek, klamra.
2. Ubranie `garments/<klucz>.json`: lista elementów i połączeń (szew, zakładka, zapięcie), miejsce w ekwipunku (głowa, tors albo nogi; miejsc nie przybywa).
3. Warstwy: kolejność od skóry, luz do warstwy pod spodem, wycięcie powierzchni, których nie widać. Eksport osobno albo połączony w jedną siatkę (dla tłumu) o tym samym wyglądzie.
4. Próba: koszula i fartuch Moriego na ciele z jego karty oraz ta sama koszula na ośmiu ciałach z E3c. Kołnierz z E3b (`collar.py`) staje się elementem biblioteki, bez zmiany wyglądu.
5. Arkusze: rozłożone elementy, złożone ubranie, warstwy na postaci, zbliżenie szwów; zdjęcia także w rendererze gry.

6. Trzy wady koszulki podstawowej z oceny E3c, do rozwiązania krojem i z miarą w clothcheck (kąt między sąsiednimi trójkątami, próg z obu stron): ostra fałda pod biustem (najmocniej Ume: przód ma iść prostą linią od biustu do brzucha), pognieciony przód rąbka kobiet w biegu (klatka 8, wagi uda i miednicy na szerszym pasie), fala na środku tyłu rąbka w chodzie (klatki 6 i 16). Kadry: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-e3c-4/. Mutacja DRAPE = 0 ma padać.
7. W kadrach i arkuszach głowy manekinów, luźne kryjące ubranie, wszyscy czytelnie dorośli.

## Warunki przyjęcia
- Punkty szwu mają to samo położenie, normalną i wagi po obu stronach; w staniu, chodzie, biegu, siadzie i kucaniu szew się nie rozchodzi.
- Żadna warstwa nie przebija wyższej w tych klipach na ośmiu ciałach; podaj najgorszą klatkę i liczbę w cm.
- Wycięcie nie odsłania dziury z 18 stron i trzech wysokości.
- Wersja połączona daje ten sam obraz co osobne warstwy.
- Brzeg ma widoczną grubość z 1,5 m. Trójkąty i materiały w limitach z tabeli „Wartości”; podaj podział na warstwy.
- Te same bajty z dwóch procesów. Testy czytają zapisany plik; po jednej padającej mutacji dla szwu, wag, normalnych, luzu, kolejności warstw i wycięcia.
- `pnpm gates` raz na końcu.

## Poza zakresem
Ekwipunek i zapis gry, pliki dla ekwipunku (E10), strój Seki (E8s), dłonie i reszta ciała Moriego (E4), ruch tkanek (E3d).

## Wynik
Arkusze w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e3e/, opis PR w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0132-e3e.md. Raport do 2000 znaków.
