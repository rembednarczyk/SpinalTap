# ADR-0079 K2, domknięcie próby `?piksele=`: do gry jako przełącznik, domyślnie wyłączony
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Poprzedni brief (zakres i tło): S/brief-0079-mniej-pikseli.md. Gałąź feat/adr0079-mniej-pikseli, worktree piksele.

## Stan
Obraz przyjęty przy 0,85 `skala` (oceny 8, 7, 8, 7, 9); 0,7 traci drobne napisy i oczy, 0,6 odpada. O tym, czy i kiedy udział 0,85 stanie się domyślny, decyduje użytkownik. Ten PR niczego nie włącza: daje adres, którym użytkownik zmierzy czas klatki na telefonie (`?koszt=moc&piksele=0.85`).

## Zakres
1. Testy: bez parametru ta sama liczba przebiegów, ten sam rozmiar płótna i ten sam shader co na main; z parametrem rozmiar płótna i małego obrazu dla udziałów 0,85 i 0,7 (ułamki, nieparzyste wymiary, obrót telefonu, zmiana rozmiaru okna w trakcie, `setRenderResolution` razem z parametrem, utrata kontekstu); zły parametr = gra jak dziś; napis pomiaru podaje udział i sposób.
2. Udział 0,6 i sposób, który przegrał, wyjmij, jeśli nie są potrzebne do pomiaru; zostaw 1, 0,85, 0,7 oraz `skala` i `zwykle` (kontrola). Mniej kodu do utrzymania.
3. Mapowanie myszy i dotyku, zrzut ekranu z gry (tryb zdjęć, miniatura zapisu), skaner i lalka w ekwipunku przy udziale poniżej 1: sprawdź w kodzie, że nic nie zakłada rozmiaru płótna równego rozmiarowi obrazu.
4. ADR-0079: wiersz K2 i akapit z wynikiem ocen, liczby przebiegów, czego nie wiadomo (ms na telefonie, migotanie przy 0,85 w dłuższym ruchu). Nota licencji AMD FSR 1 (MIT) w pliku i w `credits.ts` zgodna z tym, co faktycznie użyto.
5. Mutacje `docs/mutacje/adr0079-piksele.json`, opis PR S/pr-0079-piksele.md (do 1500 znaków), wpis w `changelog.d/` zbędny (gracz nic nie widzi bez parametru).

## Kolizje
#2271 (C4) zmienia `boot-params.ts`, `babylon-renderer.ts`, `outline.ts` i wejdzie na main w trakcie: na końcu `git fetch origin main` i scal, gdy #2271 już tam jest; gdy nie, napisz to w raporcie. Równolegle działają prace nad kucaniem i ciałem Seki: jedna przeglądarka naraz, dysku ok. 3,7 GB, sprzątaj po sobie (`dist` w worktree też).
