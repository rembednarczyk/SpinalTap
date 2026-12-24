# Weryfikacja paczki G-1391, 1893, 1896, 1868, 1294, 1892, 1295 (załoga radiowozu, zapis v70)
Najpierw przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Worktree autora (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/agent-ad16a7f2d5b0d38ef, gałąź fix/g1391-zaloga-radiowozu, HEAD 0fa18f24. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1391-raport.md (twierdzenia do sprawdzenia). Wpisy: python3 -I tools/rejestry/rej.py show G-NNNN w /home/user/SpinalTap/.claude/worktrees/rejestr-1374, tylko odczyt.
Własny worktree pod /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad (usuń po pracy, tylko swój). VITEST_MAX_WORKERS=2, jeden przebieg naraz, polecenia krótkie, bez pełnych bramek i bez przeglądarki. Maszyna obciążona.
Osobny werdykt PRZYJĘTE albo NIE PRZYJĘTE dla każdego z siedmiu glitchy. Szukaj powodów, by nie przyjąć:
1. Każdy test pada bez swojej poprawki (cofnij plik źródłowy w swoim worktree) i przechodzi z nią.
2. Zapis v70: stary zapis v69 z autem z załogą, z jednym żywym i z martwą załogą wczytuje się tak, że miejsca zgadzają się ze stanem policjantów. Zapis w środku wsiadania i wysiadania. Walidacja odrzuca błędne seats i doors.
3. Miejsca nie rozjeżdżają się ze stanem policjantów: śmierć, ogłuszenie, chwyt, ragdoll, zniknięcie auta, taranowanie, radiowóz tnący drogę, kolumna Tessen, drugie wezwanie tej samej załogi. Własna sonda: przez kilka minut pościgu na dwóch ziarnach nikt nie siedzi w aucie i na ulicy naraz, żadna załoga nie wychodzi dwa razy.
4. Auto bez załogi stoi i znika tylko poza wzrokiem graczki; nie blokuje drogi ani miejsca w puli jednostek na zawsze.
5. Hashe: potwierdź, że determinism i reinforcement-sidestep zmienia wyłącznie numer wersji (z 69 wracają stare). Dla determinism-cars potwierdź na obecnym HEAD, że jedyną przyczyną jest pole seats w hashowanym stanie: po wycięciu seats z obiektu wraca 6aed1fa6, a przebieg (pozycje, prędkości, zdarzenia) jest ten sam. Ten test ma być czerwony do decyzji użytkownika; to nie jest powód odrzucenia, a wartości nie zmieniaj.
6. Próbne scalenie z origin/main (04aed628, jest tam #2021): konflikty, tsc dotkniętych pakietów, testy dotkniętych plików.
7. Test alchemia-market przekroczył 20 s: sprawdź, czy to obciążenie, porównując czas na main i na gałęzi w tych samych warunkach.
Raport do 1500 znaków, też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wer-g1391.md.

DOPISEK 22.12 14:50: użytkownik zgodził się na determinism-cars 6aed1fa6 -> 82bcf976 pod warunkiem, że potwierdzisz punkt 5 (jedyna przyczyna to pole seats, przebieg ten sam). Napisz ten punkt w raporcie osobno i jednoznacznie.
