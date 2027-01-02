# ADR-0147 E1 i E2: nowy HUD na piechotę (spokój, rozpoznanie, walka)
Najpierw `brief-rules.md` (ten sam katalog) i `docs/adr/0147-nowy-hud.md` z gałęzi `origin/rejestr-1374` (na main jeszcze go nie ma: `git show origin/rejestr-1374:docs/adr/0147-nowy-hud.md`). Wybór jest użytkownika: układu nie zmieniasz, odstępstwo zgłaszasz w raporcie.
## Wzór
- Plansze `/tmp/claude-0/s/999399459739/scratchpad/pm/hud/hud-final3-telefon.jpg` (telefon, obowiązuje) i `hud-final2-komputer.jpg` (komputer, bez znaczników rozpoznania: te jak w dzisiejszej grze), pojedyncze kadry `/tmp/claude-0/s/999399459739/scratchpad/pm/hud/fin-{tel,pc}-{spacer,skradanie,walka,walka2}.png`.
- Rysunek linii, pędzla, zębów, pierścienia, ikon i mapy: `/root/wzor-hud/praca/{hud.js,hud-fin.js,render-fin.mjs}` (nasz kod, wolno przenosić). Pozycje na telefonie: `sceny-fin.json`, kadr 1800x810 = 900x405 px CSS x2. Katalogów `/root/wzor-hud/{artykul,ref}` nie używasz, nic z nich nie trafia do repo.
## Zakres
1. Przełącznik `?hud=nowy` w `packages/app/src/boot-params.ts`; bez niego HUD i istniejące testy bez żadnej zmiany.
2. Nowe pliki w `packages/ui/src/hud2/` (małe komponenty, plik <500 linii), kolory z `hud/tokens.ts` z trybami dla daltonistów, teksty w `i18n/{en,pl}`.
3. Spokój: linia, żółta strzałka z kierunkiem celu i metrami, pierścień ze znakiem czynności przy osobie albo rzeczy, na telefonie linia prowadzi do dużego przycisku. Minimapa bez napisów i ramki, dotknięcie otwiera mapę.
4. Rozpoznanie: dzisiejszy `DetectionRing` bez zmiany koloru i kształtu (dochodzi cienka ciemna obwódka), także bez wyjętej broni. Po pełnym wykryciu łuk z `!` stoi ok. 1,2 s i gaśnie, a na linii wyrasta czerwony ząb, bez przerywanej linii między nimi; przy szukaniu ząb wraca do łuku z `…`. Jeden wróg nigdy nie ma dwóch znaków naraz. Przy ograniczonych błyskach przejście bez ruchu.
5. Walka: zdrowie, broń z wyszarzonymi sąsiadami, naboje i zapas, zęby wrogów. Broń biała: zamiast nabojów kondycja albo nic, zgodnie z tym, co model widoku już ma. Magazynek powyżej 30: grupuj kreski, nie zagęszczaj.
6. Akordeon broni: dotknięcie rozsuwa, koła z polem 44 px CSS i małą ikoną, wybór dotknięciem, zamknięcie po 2,5 s, przytrzymanie chowa; na komputerze sam na 1,2 s przy 1-3 i kółku.
7. Przyciski na telefonie wg tabeli ADR: skok nad kucnięciem, te same miejsca w spokoju i w walce; małe przyciski na jednym okręgu wokół dużego, równo co 31° (liczby w ADR, test sprawdza równy odstęp); apteczka przy zdrowiu oraz zryw i zdolność (tylko z wszczepem) po stronie broni to małe błękitne koła na końcach linii, pole dotyku 44 px; minimapa w prawym górnym rogu także na komputerze, menu na lewo od niej z licznikiem (w tej porcji dotknięcie otwiera obecne menu postaci, przytrzymanie dojdzie w E4, ale telefon i pauza muszą pozostać dostępne).
8. Dane spoza UI (wrogowie z kątem, bliskością i celowaniem; kąt do celu; miejsce rzeczy na ekranie) przez widok w `packages/app` i port w `core`; UI nie importuje `engine` ani `sim`. Nowy port albo pole: nazwij w raporcie, dopiszę do ADR.
## Poza zakresem
Samochód (E3), warstwa „na żądanie” (E4), usunięcie starego HUD (E5). W aucie przy `?hud=nowy` zostaje stary HUD.
## Sprawdzenie
- Obraz z prawdziwej gry, nie makieta: telefon 900x405 i 667x375 z dotykiem, komputer 1600x900; spokój, `?`, `!`, walka, akordeon, zdrowie <35%, FPP, dzień, daltonizm, skala 0,8. Przeglądarka przez `/home/user/bin/seki-heavy timeout 600 …`, najwyżej jedna naraz.
- Testy komponentów na zachowanie (ząb pojawia się i znika, jeden znak na wroga, akordeon wybiera i się zamyka, przytrzymanie chowa). Nowe przypadki `?hud=nowy` w `e2e/touch-layout.spec.ts` i `hud-layout.spec.ts`: cele >=44 px, bez nakładania; liczy je CI.
- Zmierz liczbę odświeżeń HUD na sekundę w walce, stary i nowy.
## Kolizje
Cieniowanie C4 zmienia `boot-params.ts`, dobycie broni `character-poses.ts`: dotykaj tam tylko swoich linii.
