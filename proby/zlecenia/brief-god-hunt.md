# God object i god hook hunt per obszar gry (tylko odczyt)
Polecenie użytkownika z 22.12: „Puść jednego agenta robiącego God Hook/God object Hunt w kodzie per obszar gry”. Pracujesz sam, obszar po obszarze.
Kod: /home/user/SpinalTap (main, HEAD odłączony; zanotuj sha). Nic nie edytujesz, nie commitujesz i nie zmieniasz rejestru. Piszesz tylko w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/god-hunt/ (raport.md na bieżąco, po każdym obszarze; skrypty pomiarowe w pomiary/).

## Co już jest, nie powtarzaj
- docs/adr/0031-rozbicie-god-objectow.md: metoda, poprzedni podział, co uznano za poprawne (Entity jako worek ECS, Simulation jako fasada, wąskie selektory).
- tools/code-health: zapadka (plik 500 linii, funkcja 120, klasa 20 metod) i god-objects-baseline.json (dozwolone wyjątki). Przeczytaj README, źródło i konfigurację max-lines w ESLint.
- Szukasz głównie tego, czego zapadka NIE łapie: skupienia odpowiedzialności mimo rozmiaru w limicie, wyjątków z bazy, które urosły, obejść limitu (klasa pocięta na pliki, które wspólnie trzymają i zmieniają jeden stan; funkcje wolne z wielkim obiektem kontekstu).

## Obszary gry (w tej kolejności, każdy przez wszystkie pakiety, których dotyka)
1 walka i broń · 2 AI i skradanie · 3 policja i przestępstwa · 4 jazda i ruch uliczny · 5 ruch postaci (parkour, drabiny, pływanie, windy) · 6 hacking i wszczepy · 7 misje, kontrakty, dialog, fabuła · 8 ekwipunek, sklep, łup, rozwój · 9 miasto, mapa, GPS, metro · 10 render, NPR, pogoda, efekty · 11 postacie i animacje · 12 kamera, wejście, audio · 13 UI, HUD i ich hooki · 14 sesja, zapis, wczytanie, rdzeń aplikacji. Narzędzia (tools/) tylko jednym akapitem na końcu.

## Miary (policz skryptem AST przez kompilator TypeScript, nie na oko)
- Klasa i moduł: linie, metody, pola, zapisywalny stan na poziomie modułu, liczba importów (fan-out), liczba importujących (fan-in), liczba różnych obszarów gry w zależnościach.
- Obiekty kontekstu i zależności (ctx, deps, hooks, porty): liczba pól, ile z nich używa typowy odbiorca, kto w nie pisze.
- Hook React i sklep: liczba selektorów, efektów, stanów i intencji w jednym hooku lub komponencie; hooki zwracające cały obiekt; selektory zwracające szeroki stan; subskrypcje szyny zdarzeń.
- Stan wspólny: pola Entity i sklepu UI zapisywane z więcej niż dwóch systemów lub prezenterów (kto, gdzie).
- Historia: git log z ostatnich 30 dni, liczba zmian pliku i liczba różnych tematów (ADR, G). Plik zmieniany przez wiele niezależnych tematów to mocny sygnał.
Sama miara bez skutku to za mało. Kandydat trafia do raportu, gdy umiesz wskazać konkretny koszt: błąd z rejestru (G-…), który z tego wynikł (np. stan nieodtworzony po wczytaniu, klasa G-1515), konflikty scaleń, funkcja, której nie da się przetestować osobno, dopisywanie w tym miejscu przy każdej nowej funkcji. Duży, ale spójny moduł (tabela danych, jeden algorytm) wpisz do „duże, ale w porządku” z powodem.

## Próba obalenia
Dla każdego kandydata przeczytaj kod w całości i spróbuj go obronić: czy to fasada, kompozycja albo czysty rozdzielnik? Zostaw tylko te, których obronić się nie da.

## Wynik: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/god-hunt/raport.md
1. Podsumowanie do 10 zdań.
2. Tabela kandydatów od najpoważniejszego: ID (H1…), obszar gry, plik:linia, liczby, jakie odpowiedzialności łączy, konkretny koszt, propozycja podziału, rozmiar pracy (mały, średni, duży), ryzyko (złoty hash, NPR, zapis), pakiet właściciela.
3. Sekcja na każdy obszar gry: co zmierzono, kandydaci, co w porządku. Obszar bez kandydatów też opisz.
4. Kolejność podziału: 3 do 5 pierwszych, z krokami, które da się zrobić osobnymi małymi PR-ami bez zmiany zachowania; zaznacz kolizje z otwartymi pracami: fix/g1873-zapis-policja, feat/adr0133-p2b2 (ruch uliczny), fix/g1875-stan-po-wczytaniu, PR #1991 (szyby aut).
5. Co dopisać do strażnika tools/code-health, żeby łapał znalezione wzorce, i jaki byłby stan początkowy bazy.
6. Nieprzejrzane i niepewne.

## Maszyna
4 rdzenie, trwają trzy ciężkie prace. Tylko czytanie i lekkie skrypty (jeden proces naraz, do ok. minuty). Bez testów, bramek, builda i przeglądarki. Nie zatrzymuj procesów, których nie uruchomiłeś.
Raport końcowy do mnie: po polsku, do 2500 znaków: liczba kandydatów, pięć najważniejszych z liczbami i kosztem, od czego zacząć, czego nie sprawdzono.
