# Weryfikacja PR #2027 (ADR-0132 E0, obsada)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Worktree autora (tylko odczyt, nic nie zostawiaj): /home/user/SpinalTap/.claude/worktrees/agent-ab7a4eed641b89338, HEAD b07c4f4d, baza 948343fe.
Opis PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0132-e0-body.md, raport /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e0-raport.md, obrazy /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e0-obsada/przed-po-*.png. Opis to twierdzenia do sprawdzenia.
Szukaj powodów odrzucenia. Najważniejsze:
1. Dzieci: każdy wpis child i każda postać z puli child, na każdym pliku VRM, ma zakryte nogi od talii do butów w staniu, chodzie, biegu, siadzie i z dołu; sprężyny ciała wyłączone; pula dzieci nie bierze pliku dla dorosłych bez zakrycia. Sprawdź własnym przykładem spoza testów autora.
2. Wycięcia (G-493): kolor, kontur, G-bufor i cień wycinają te same piksele; żaden materiał miejski, roślinność, siatka ogrodzeń ani włosy nie straciły widocznych części (alfa blisko 0,5).
3. Głębia Kaito (G-2006): kolejność rysowania, włosy, okulary, dodatki na twarzy; brak nowych dziur u pozostałych plików.
4. Legginsy malowane shaderem: czy maskę da się przenieść na innych (ta sama zmienna, wspólny materiał, warianty, tłum, pula rysowania), dorośli bez zmian; liczba programów i rysowań.
5. Koszt klatki po legginsach i podszewce: autor go nie zmierzył (przed nimi +7,7% czasu CPU w SwiftShader na 6 osobach z bliska). Zmierz tę samą scenę na main i HEAD, co najmniej 3 pary na przemian, podaj rozrzut.
6. CAST_KEYS + archivist: zapis gry, testy wyczerpujące, i18n w obu językach.
7. 5 własnych mutacji innych niż w docs/mutacje/adr0132-e0.json; powtórz 3 z listy autora.
CI czytaj z gh api (commit b07c4f4d), bramek nie powtarzaj. Znane i poza zakresem: G-2011 (dłoń przez ubranie w chodzie).
Maszyna: 4 rdzenie, pracują inni; jedna przeglądarka naraz, bez pkill i killall. Werdykt PRZYJĘTE albo NIE PRZYJĘTE, uwagi z wagą, do 1500 znaków.
