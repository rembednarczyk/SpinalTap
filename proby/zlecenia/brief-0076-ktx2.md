# ADR-0076, próba przed 5b: tekstury postaci skompresowane w karcie graficznej
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Rola Rendering. Świeży worktree od origin/main, commity bez pusha. Decyzja użytkownika 23.12: „dobry plan”; rozmiar gry na razie nie wstrzymuje.
Dziś cała obsada (7 plików) to 299,0 MiB surowych RGBA8 z mipmapami (model-textures.test.ts). Cel: najwyżej 100 MiB bez zmniejszania rozdzielczości.
Zrób kolejno, z wynikiem po każdym kroku:
1. Sprawdź w dokumentacji Babylona 9.32, jak czyta KHR_texture_basisu i skąd bierze dekoder. Dekoder i transkoder mają być w paczce gry, nie z CDN. Import Babylona tylko w packages/engine/src/babylon.ts.
2. Narzędzie wypieku w tools (gltfpack -tc albo toktx/basisu, dozwolone decyzją 20.11): UASTC dla twarzy i oczu, ETC1S do porównania dla ubrań. VRM: rozszerzenia, morphy i nazwy materiałów mają przetrwać; porównaj układ siatek i materiałów z oryginałem.
3. Parametr ?tekstury=ktx2, bez niego gra bez zmian. Brak wsparcia albo błąd: dzisiejszy plik i wpis w konsoli.
4. Pułapki do sprawdzenia: G-560 (ubranie od dawcy bierze inną teksturę), przebarwianie ubrań i skóry na płótnie albo w shaderze, zwalnianie EyeExtra, readPixels z tekstury skompresowanej, sRGB, próbkowanie koloru do kreski, mipmapy.
5. Pomiar: MiB według formatu, który wybrała karta, rozmiar plików, czas wczytania i czas transkodowania. SwiftShader może wybrać RGBA32; wtedy policz z formatu docelowego i napisz to wprost.
6. Obraz: twarz ośmiorga w zbliżeniu rozmowy, przed i po, oraz różnica ×8. Szukaj bloków na policzkach, pasów na gradientach i poszarpanych konturów rzęs. Arkusz /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ktx2/ark.png, obejrzyj sam i napisz, co jest gorsze.
Bramki: VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates w tle; najpierw pgrep -fa tsc. Nie kończ, dopóki każda bramka nie da wyniku. Kolizje: E0 (cast.ts) już w main; worktree palce i G-2015 zmieniają renderer postaci, omijaj ich pliki. Raport do 2000 znaków: przyjąć czy nie, z liczbami.
