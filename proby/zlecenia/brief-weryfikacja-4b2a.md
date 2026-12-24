# Weryfikacja PR #2028 (ADR-0125 etap 4b2a, obraz kopnięcia, ciężkiego ciosu i uniku)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Worktree autora (tylko odczyt, nic nie zostawiaj): /home/user/SpinalTap/.claude/worktrees/agent-a96120aa9f6eb84b0, HEAD ff15eeb4 (main scalony). Opis: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0125-4b2a-body.md, obrazy /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0125-4b2a/arkusz-*.png, wymagania: docs/adr/0125-walka-wrecz-z-klipow-mixamo.md. Opis to twierdzenia do sprawdzenia.
Szukaj powodów odrzucenia. Najważniejsze:
1. Symulacja: obrażenia, zasięg, czas trafienia i złoty hash bez zmian; EvasiveMoves/dodge odtwarza się po wczytaniu zapisu w środku uniku i ciosu; Transform 26 pól bez obejścia zapadki.
2. Przerwania ciosu i klipu: ogłuszenie, śmierć, chwyt, drabina, auto, nieprzytomność, potrącenie, zmiana broni, wczytanie zapisu, zmiana kamery TPP/FPP w środku kopnięcia. Żadnej pozy zawieszonej na stałe.
3. FPP: kolano poniżej ćwierci kadru przy różnych proporcjach ekranu (telefon pionowo i 21:9) i kątach patrzenia; noga i ręce znikają po ruchu; celownik widoczny.
4. Szorty: wariant tłumu na seki.vrm ich nie dziedziczy; zmiana ubrania z ekwipunku (spodnie, kurtka Hebi); wycieki siatek przy wielokrotnym zakładaniu; koszt (jedna siatka). Uwaga: PR #2027 zmienia model-library.ts, manifest.json i shader wycięć, wejdzie pierwszy; powiedz, czy ręczne połączenie jest oczywiste.
5. Klipy: rozmiar tablic, stopy na ziemi, NPC z bronią w rękach.
6. 5 własnych mutacji innych niż w docs/mutacje/adr0125-4b2a.json; powtórz 3 z listy autora. Autor nie powtórzył pełnego przebiegu po poprawkach (28 z 77): wybierz do powtórki także 5 z pozostałych 49.
CI czytaj z gh api (commit ff15eeb4), bramek nie powtarzaj. Znane i poza zakresem: G-2011, zasięg kolana 1,9 m (etap 4b2b).
Maszyna: 4 rdzenie, pracują inni, drugi weryfikator robi #2027; jedna przeglądarka naraz, bez pkill i killall. Werdykt PRZYJĘTE albo NIE PRZYJĘTE, uwagi z wagą, do 1500 znaków.
