# tools/kontekst: sonda kontekstu agenta

ADR-0121 (e). Sonda czyta transkrypt jednego agenta sesji i drukuje zwięzły raport. Orkiestrator puszcza ją po hand-backu, bo agent nie widzi własnego zużycia. Wzorzec: sonda telemetryczna nad logiem, czyli profilowanie po fakcie jak `pnpm car:probe` i `pnpm tiles:measure`. Sonda czyta zapis i liczy, w pracę agenta nie ingeruje. Python, tylko biblioteka standardowa, uruchamiany przez `python3 -I`.

```
pnpm kontekst <agentId albo ścieżka agent-<id>.jsonl> [--katalog <dir>] [--agenci <dir>] [--json]
pnpm kontekst --ostatnie N [--katalog <dir>] [--json]
```

- `agentId` z powiadomienia o zakończeniu agenta, z prefiksem `agent-` albo bez niego.
- `--katalog`: katalog `subagents` sesji. Kolejność wyboru: opcja, potem zmienna `KONTEKST_KATALOG`, potem najnowszy (po czasie zmiany) `~/.claude/projects/*/*/subagents`.
- `--agenci`: definicje agentów z budżetami startu, domyślnie `.claude/agents` tego repo.
- `--ostatnie N`: N ostatnich zakończonych agentów (`finished: true` w `.meta.json`, kolejność po czasie zapisu transkryptu). Daje mediany na typ i liczbę flag, czyli miarę E1 po ok. 20 agentach.
- `--json`: te same liczby jako JSON (tego używa test).

## Co drukuje
- Typ agenta (`agentType` z `agent-<id>.meta.json`) i opis zadania.
- **Tury.** Odpowiedzi modelu, czyli unikalne `message.id` z `usage`. Harness zapisuje jedną turę jako kilka linii, po jednej na blok.
- **Tokeny przetworzone.** Suma `input + cache_creation + cache_read + output` po turach.
- **Po wagach.** `1 × input + 1,25 × cache_creation + 0,1 × cache_read + 5 × output`. Wagi pochodzą z pomiaru do ADR-0121 i oddają względne koszty tych składników.
- **Czytane na starcie.** Kontekst (`input + cache_creation + cache_read`) w turze pierwszej pracy minus kontekst pierwszej tury, czyli to, co agent sam dołożył. Pierwsza praca to pierwsze z trojga:
  - edycja pliku poza scratchpadem (Edit, Write, `cat >`, `sed -i`, heredoc);
  - test albo bramka (`pnpm gates|test|lint|typecheck|build|e2e|scan|hashes…`, `vitest`, `playwright`, `tsc`, `eslint`);
  - sonda (`pnpm car:probe|tiles:measure|reach:equal|…` albo własny skrypt z `probe` lub `sonda` w poleceniu).

  Obok budżet roli z sekcji „Wejścia” definicji (`Budżet startu:** N tys.`) i **niesienie**: kontekst w chwili pierwszej pracy razy liczba tur do końca albo do kompakcji, jako udział w tokenach agenta. To ta sama formuła co w tabeli „Faza startu” ADR-u.
- **5 największych źródeł kosztu skumulowanego.** Każdy wynik narzędzia w tokenach mnożę przez liczbę późniejszych tur, które go niosą: do końca pracy albo do pierwszej kompakcji po nim. Wyniki sumuję po etykiecie: plik dla Read, Edit i Write, `<polecenie> <plik>` dla czytania Basha (`cat`, `sed`, `grep`…), wzorzec i katalog dla Grep i Glob, początek polecenia dla reszty Basha. Udział liczę od tokenów przetworzonych agenta.
- **Tury czekania.** Tury z wywołaniem `sleep`, pętlą `until` albo `while` albo z `sleep N; tail|cat|grep`. `pnpm gates --wait` to bramka, nie czekanie, bo tak zaleca rdzeń zasad.
- **Wyniki ponad 10 tys. tokenów** z turą i etykietą.
- **Pełne odczyty.** Read bez `offset`, `limit` i `pages` albo `cat <plik>` bez potoku i przekierowania, z wynikiem co najmniej 500 tokenów. Próg odcina pliki stanu (`*.exit`, krótkie podsumowania), które agent odpytuje w pętli: to czekanie, nie ponowne czytanie pliku.
- **Linia „Kontekst: …”.** Do notatki orkiestratora. Flagi zapala każdy z czterech progów ADR-u:
  - `start ponad budżet`: czytane na starcie ponad budżet roli (brak budżetu w definicji to brak flagi);
  - `wynik ponad 10 tys.`: którykolwiek wynik narzędzia ponad 10 tys. tokenów;
  - `czekanie ponad 5 tur`: więcej niż 5 tur czekania;
  - `pełny odczyt ponad 2 razy`: ten sam plik przeczytany w całości więcej niż 2 razy.

  Bez flag linia brzmi `Kontekst: w normie`. Wartość równa progowi flagi nie zapala. Test sprawdza obie strony każdego progu.

## Przelicznik i jego niepewność
Wyniki narzędzi liczę jako znaki / 2,0. Obraz w wyniku to 1500 tokenów. Przelicznik pochodzi z kalibracji wobec `usage` przy pomiarze do ADR-0121. Niepewność to ok. ±20% („Granice pomiaru”): kod i JSON mają mniej znaków na token, polska proza więcej. Tury, tokeny przetworzone, po wagach i czytane na starcie pochodzą wprost z `usage`, więc przelicznik ich nie dotyczy. Dotyczy źródeł, wyników ponad 10 tys. i progu pełnego odczytu.

## Gdy format transkryptu się zmieni
Format transkryptu harnessu nie jest publicznym kontraktem. Pola, z których sonda korzysta, wymienia nagłówek `transkrypt.py`. Gdy harness je zmieni:
1. Sonda zgłosi `transkrypt bez tur z usage` albo da zera. Sprawdź jedną linię prawdziwego transkryptu: `head -c 3000 <plik> | jq -c 'keys'`, a dla linii asystenta `jq -c 'select(.type=="assistant")|.message|keys'`.
2. Popraw odczyt w `transkrypt.py`. Reguły rodzajów wywołań są w `klasy.py`.
3. Gdy zmieniła się struktura, odtwórz plik wzorcowy `test/fixtures/agent-wzorzec.jsonl`. To syntetyczny transkrypt: struktura jak w harnessie, treść zastąpiona stubami, wyniki narzędzi zastąpione ciągami `x` tej samej długości. Zawiera 9 tur, kompakcję po turze 5, odczyt briefu w scratchpadzie przed pierwszą edycją i jedną turę czekania. Liczby oczekiwane przez test policzysz ręcznie z `usage` w tym pliku.

## Hook `SubagentStop` (ADR-0122 P6)
`hook.py` dostaje od harnessu JSON z `agent_id`, `agent_type` i `agent_transcript_path` (bez ścieżki składa ją z `transcript_path` sesji i `agent_id`) i dopisuje jedną linię do `~/.claude/kontekst-dziennik.md` (`KONTEKST_DZIENNIK` zmienia plik). Nic nie pisze na stdout i zawsze kończy kodem 0, a błąd zapisuje w dzienniku jako `błąd sondy`. Polecenie w `.claude/settings.json` ma `|| true` i limit 30 s. Test: `test/hook.test.ts`.

Sonda nie działa w CI, bo CI nie ma transkryptów. Test `test/kontekst.test.ts` biegnie w CI na pliku wzorcowym i na transkryptach generowanych w teście dla progów.
