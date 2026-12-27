Naprawia: G-1940, G-576, G-591, G-1946

Jedno zerwane pobranie nie zostawia już postaci tła ani broni bez modelu do końca sesji. Plik, który nie przyszedł, jest pobierany ponownie, a po nieudanej próbie nic nie zostaje w punkcie (0, 0, 0).

## Wspólna zasada
Każdy plik modelu ma jeden zegar ponowień (`model-retry.ts`, `ModelRetries` w `ModelLibrary`): 5, 10, 20, 40, potem co 60 s. Korzystają z niego postacie, dawcy ubrań i broń. Gdy plik przyjdzie z innego powodu (ekran ładowania), czekający ruszają od razu.

## G-1940: postacie tła
- `donorsOf` zapamiętywało odrzuconą obietnicę. Teraz ją zapomina, a gotowy egzemplarz z nieudanej próby wraca do puli i służy następnej.
- **Ten sam wygląd, to samo ubranie (G-560).** Gdy brakuje choć jednego dawcy, postać z pożyczanym ubraniem stoi jako figura zastępcza do ponowienia; dotąd ubierała się po cichu z krótszej listy, czyli inaczej.
- **Skutek, gdy dawca nie wróci nigdy:** postacie z pożyczką zostają figurami do końca sesji. Postacie bez pożyczki ubierają się normalnie.

## G-576 i G-591: zmiana manifestu
- Dawcy i modele wczytane dla starego manifestu nie wchodzą do nowego; postać w trakcie wczytywania ubiera się według nowego.
- Pliki starego manifestu schodzą z pamięci zwykłą regułą (30 s bez postaci albo nowa scena), ale nie wcześniej niż postać, która z nich pożyczyła.
- W grze manifest przychodzi raz, więc gracz nie widzi różnicy.

## G-1946: broń
`WeaponMounts.mount` czeka na zegar pliku i pyta ponownie, dopóki uchwyt istnieje i manifest nazywa plik. Dotyczy dłoni, kabury, pleców i widoku z oczu.

## Liczba żądań
- Ponowienia: jedno na plik na zegar, bez względu na liczbę czekających (dotąd każda postać miała własny).
- Pierwsze pytanie nowej postaci o własny plik i nowego uchwytu o broń idzie od razu, jak dotąd.
- Nowe są ponowienia dawców i broni, których wcześniej nie było: najwyżej raz na minutę na plik po rozbiegu.

## Dowód
DOWOD
- Bez awarii: istniejące testy wczytywania (kolejność i liczba pobrań, wygląd) przechodzą bez zmian.
- `pnpm gates`: 0 z 7 padło. Wszystkie `model-*` i `character-*` w `packages/engine` razem z testem broni: 220 z 220.
- Niesprawdzone: prawdziwe zerwanie sieci w przeglądarce, podgląd postaci w menu.

Schemat zapisu, złote hashe i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
