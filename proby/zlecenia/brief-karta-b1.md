# Odchudzanie karty, etap B1: zaparkowane auta bez pustych trójkątów i pomiar, który rozdzieli koszt kreski
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Worktree /home/user/SpinalTap/.claude/worktrees/karta, gałąź perf/auta-indeksy od origin/main. Próba (tylko do wglądu, nie scalaj): commit e4b2d0515 na gałęzi perf/kreska-karta; raport S/karta-k1/raport.md. Plan: docs/plany/odchudzanie-miasta.md, pomiar: ADR-0079 „Czwarty pomiar”, G-2103.

## Co wiemy (próba i niezależny krytyk)
- Siatka `parked` ma 1,654 mln trójkątów, z czego 1,648 mln złożonych w punkt (auta niepokazane), i rysuje się trzy razy: bufor geometrii, obraz, poświata. Miejsca: `vehicle-fleet.ts:463-473` i `:482`. Rysowanie tylko pokazanych aut: Krakowskie 11,4 → 6,3 mln trójkątów na klatkę, dach 11,1 → 6,0, Rynek bez zmian (aut tam nie widać). Obraz i bufor geometrii bez zmian (0 pikseli ponad próg, bufor bit w bit). Przejazd 210 m: 63 podmiany indeksów, najwyżej 5,3 ms każda (PC bez karty), indeksy ok. 20 → 0,5 MB.
- Kafle mebli 64 m: 0,9-1,7 mln trójkątów mniej, ale 52-56 wywołań więcej na klatkę (kilka scen stoi na limicie), przebudowa 72-213 ms w próbie i szacowany zysk na telefonie ok. 1 ms. NIE w tym etapie: czekają na pomiar z telefonu.
- Drogi 2-4 odpadają (zmieniają kreskę).

## Zakres
1. **Auta:** rysowane są indeksy tylko pokazanych zaparkowanych aut, we wszystkich trzech przebiegach. Bez nowych wywołań, bez zacięcia przy podmianie: zmierz najdłuższą podmianę w przejeździe i trzymaj ją nie dłuższą niż w próbie; test na liczbę indeksów i na to, że każde pokazane auto jest narysowane, a schowane nie (także z bliska, gdy auto przechodzi w pełny model, przy kradzieży i po wczytaniu zapisu). Sprawdź, czy ten sam błąd ma `vehicles` (auta w ruchu, 5,1 mln razem z `parked`) i napraw go tak samo, jeśli tak.
2. **Pomiar `?koszt=karta`:** okno „bufor geometrii stoi, kreska rysuje” zamiast podwójnej liczby pikseli (gotowe w próbie), żeby rozdzielić 6,4 ms na geometrię i same przebiegi. Drugie okno: meble bez bufora geometrii albo bez dalekich mebli, jeśli da się to pokazać bez zmiany obrazu na stałe; ma ocenić, ile dadzą kafle (szacunek ok. 1 ms przy szumie 2,2 ms: okna na przemian, kilka razy w jednym biegu). Cały pomiar najwyżej 5 minut, pytania i teksty w i18n PL i EN, wynik czytelny na zrzucie ekranu jak dotąd. Miejsce pomiaru z zaparkowanymi autami w kadrze: `?koszt=karta,ulica` na Krakowskim obok dzisiejszego Rynku.
3. **Plan i ADR:** do `docs/plany/odchudzanie-miasta.md` tabela kosztu według rodzaju i odległości z S/karta-k1/raport.md i z danych próby, wynik czterech dróg, warunki dla kafli od krytyka (podział raz przy wypiekaniu, limit czasu przebudowy, kolejność mebli zachowana, wywołania w scenach w3-zewnatrz, zielona-budowa-tpp, alchemia-p2 i phone-low zmierzone przed decyzją o limicie). W ADR-0079 wiersz o B1.

## Dowód
- Piksele przed i po na trzech kadrach, dziś i `?look=full`, przez GitHub (S/zdjecia-ci.md): 0 ponad szum. Trójkąty i wywołania przed i po.
- Mutacje na GitHubie (S/mutacje-ci.md), `pnpm gates` raz na końcu. Budżetów nie podnoś; gdy trójkąty spadną, zaproponuj niższy limit.
- Kolizje: `npr/*` i `mapcity/*` zmieniają agenci światła (worktree swiatlo); w `line-art.ts` najwyżej to, czego potrzebuje okno pomiaru. `boot-params.ts` jest wolny po farbie (#2106 w CI): zmiana najwyżej jednego wiersza.
## Oddajesz
Commity, opis PR S/pr-karta-b1.md, changelog.d, prosty adres do pomiaru dla użytkownika.
