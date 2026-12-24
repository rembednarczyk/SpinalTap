Weryfikacja paczki okien i HUD: G-1951, G-1955, G-1952, G-1877, G-1876, G-1883, G-1956, G-1977, G-1978 (change-verifier). Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Szukaj powodów, żeby NIE przyjąć. Werdykt osobno dla każdego glitcha.
Worktree autora, tylko do odczytu: /home/user/SpinalTap/.claude/worktrees/agent-a74410bc0adfad245, gałąź fix/g1951-okna-hud, HEAD 2319b1a8. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1951-raport.md. Na main doszły od tego czasu #2011 (H8b: efekty gry z main.tsx do presenters/gameplay-fx.ts), #2012 (H9a) i #2007.
1. Dowód: pnpm dowod na testach paczki, jeden przebieg.
2. Scalenie z aktualnym origin/main w jednorazowym worktree: brak konfliktu, typecheck app i ui, testy paczki zielone, przeniesione wywołanie w main.tsx dalej we właściwym miejscu klatki.
3. Wczytanie (1951, 1955, 1883, 1877): slot, F9, nowa gra, śmierć i powrót, wczytanie w aucie i pieszo. Czy HUD po wczytaniu równa się HUD gry granej dalej, a nie tylko polom z testu.
4. Okna (1952, 1977, 1978, 1956): każda para otwartego okna i klawisza, także na dotyku i padzie. Uwaga autora: po kliknięciu „+” myszą w oknie czekania Enter naciska „+” zamiast zatwierdzić. Oceń, czy to gorsze niż przed zmianą dla gracza z myszą, i co jest właściwe.
5. G-1876: cisza, gdy zegar stoi: pauza, menu, dialog, czekanie, tytuł, i czy dźwięk wraca po wznowieniu bez skoku.
6. Zmienione stare testy (3 wiersze tabeli H10, 7 testów UI): czy zmiana opisuje naprawiony błąd, czy ukrywa inny.
7. changelog.d: zrozumiały dla gracza, zgodny z tym, co się dzieje.
Maszyna obciążona: VITEST_MAX_WORKERS=1, jeden przebieg naraz. Werdykt w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1951.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 20 min.
