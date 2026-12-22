# ADR-0054: Proces glitchy end to end: orkiestrator, łowcy, naprawiacze, weryfikator, rejestr i skan z zapadką

Status: Przyjęty, reguła stała: proces działa, liczby aktualizuje rejestr. Bez etapów do zrobienia.

## Kontekst
Glitche mapy naprawiał dotąd jeden agent w przerwach między zadaniami. Szukał ich na oko, zrzutami i jednorazowymi testami `zz-*`, które potem usuwał. Działało to, ale miało słabości:
- wiedza o tym, co już sprawdzone, ginęła razem z sesją;
- jednorazowe pomiary nie chroniły przed powrotem tego samego rodzaju glitcha;
- nie było kolejności (co naprawiać najpierw) ani drugiej pary oczu przed merge;
- czerwone CI bywało mylone z niestabilnością.

Plan (§11–13) przewiduje orkiestratora i specjalistów, ale nie opisuje procesu dla glitchy.

## Decyzja

### Zespół (`.claude/agents/`)
| Agent | Rola | Pisze |
|---|---|---|
| `orchestrator` | prowadzi rejestr, triage, przydział, integrację, PR i merge; główny agent sesji (`claude --agent orchestrator`) | rejestr, ADR, bazę skanu |
| `glitch-hunter` | szuka w jednym obszarze, zgłasza z dowodem | nic poza tymczasowymi `zz-*` |
| `glitch-fixer` | jedna paczka zależnych glitchy (zmiana 22.12), test najpierw, osobny worktree | kod pakietu właściciela |
| `change-verifier` | niezależna kontrola poprawki albo etapu funkcji (dawniej `fix-verifier`), werdykt PRZYJĘTE / NIE PRZYJĘTE | nic |
| `feature-builder` | jeden etap funkcji z ADR-u w osobnym worktree, z samoweryfikacją (dodany 31.10) | swój pakiet |
| `topography-curator` | wierność topografii Lublina: przegląd zmian mapy, audyty dzielnic, rejestr `docs/topografia.md` (dodany 31.10) | rejestr odstępstw, zgłoszenia |

Specjaliści pakietów z rosteru (plan §12) to role, które przyjmuje naprawiacz według własności z `CLAUDE.md`.

### Triage (umiejętność `glitch-triage`)
- Ważność: S1 blokujący, S2 łamie świat, S3 widoczny, S4 kosmetyczny.
- Priorytet: ważność, zasięg (szeroki, lokalny, rzadki) i koszt (mały, średni, duży).
- Statusy: `zgłoszone` → `przyjęte` → `w naprawie` → `weryfikacja` → `naprawione (#PR)`, albo `odrzucone`, `później`, `duplikat`, zawsze z powodem.

### Rejestr (`docs/glitches.md`)
Jedno miejsce na:
- zgłoszenia z dowodem;
- decyzje triage;
- statusy z numerami PR;
- mapę pokrycia: które obszary i rodzaje sprawdzono, kiedy i czym.

Rejestr przetrwa sesje.

### Skan z zapadką (`tools/glitch-scan/test/glitch-scan.test.ts`)
- Każdy rodzaj glitcha, który da się policzyć w całym mieście, ma kontrolę, np.:
  - trasy aut poza jezdnią;
  - trasy przez budynki;
  - piesi na pasach aut;
  - meble na pasach i w ścianach;
  - auta zaparkowane w meblach;
  - rekwizyty nad i pod gruntem;
  - mosty bez pomostu.
- Liczniki porównuje z `glitch-baseline.json`. Wzrost to czerwony test w zwykłym `pnpm test` (i w CI), spadek obniża bazę w tym samym commicie, więc zapadka działa tylko w dół. Od 13.11 (decyzja użytkownika, #493) baza to lista znanych miejsc w `tools/glitch-scan/test/baseline/`: czerwony test na każde nowe miejsce, nawet przy spadku sumy; `pnpm scan:update` tylko usuwa, `GLITCH_BASELINE=accept` dodaje świadomie.
- Miejsca znalezisk trafiają do `reports/glitch-scan.json`.
- Skan trwa około 4 s.

### Zrzuty (`e2e/glitch-shots.spec.ts`)
Spec do oglądania miejsc z gry. Działa tylko z `SHOTS` (katalog) i `GLITCH_SPOTS` (punkty). Pełny zestaw w CI go pomija.

### Cykl (prowadzi orkiestrator)
1. Stan: rejestr, PR-y, CI `main`, skan.
2. Polowanie, gdy brak gotowych pozycji: 1–3 łowców na rozłączne obszary.
3. Triage zgłoszeń.
4. Przydział: najwyżej 3 poprawki naraz w rozłącznych plikach.
5. Naprawa w worktree: test pada → poprawka → test przechodzi → DoD.
6. Weryfikacja: bez PRZYJĘTE nie ma integracji.
7. Integracja po jednej, z testami po każdej. Małe PR-y (1–3 poprawki z jednego obszaru).
8. CI i merge według `CLAUDE.md`. Czerwone CI to praca od razu: przyczyna, nie wyższy limit. Ponowienie zadania tylko raz i tylko po to, by potwierdzić przyczynę spoza PR.
9. Zamknięcie w rejestrze, kontrola do skanu, jeśli rodzaj jest policzalny.

### Zasady pracy z glitchami (przeniesione z `CLAUDE.md` 12.12, ADR-0121 (c))
- Rejestr otwartych spraw: `docs/glitches.md`, naprawione w `docs/glitches-archiwum.md`; triage: umiejętność `glitch-triage`; zespół: `.claude/agents/` (`orchestrator` jako główny agent sesji, `glitch-hunter`, `glitch-fixer`, `feature-builder`, `change-verifier`).
- Jedna zmiana, jedna gałąź i jeden PR; najwyżej 3 drobne poprawki z jednego obszaru mogą iść razem (p. 7, decyzja użytkownika 12.12); ryzykowne zmiany (symulacja, renderer, ruch, zapis) zawsze osobno.
- Skan `tools/glitch-scan/test/glitch-scan.test.ts` znajduje znane rodzaje glitchy w całym mieście i porównuje ich miejsca z bazą `tools/glitch-scan/test/baseline/` (lista znanych miejsc, #493): każde nowe miejsce to czerwony test, nawet gdy suma spada. Poprawka usuwa miejsca z bazy (`pnpm scan:update`) w tym samym commicie; dodanie miejsca tylko świadomie (`GLITCH_BASELINE=accept`) z uzasadnieniem w commicie. `pnpm scan:diff origin/main report` pokazuje przybyłe i ubyłe. Nowy policzalny rodzaj dostaje kontrolę w skanie.
- Poprawka glitcha: test pada bez niej i przechodzi z nią, jeden glitch na commit; wspólna przyczyna to jeden commit z wszystkimi ID.
- Zmiana 22.12 (decyzja użytkownika): jedno zlecenie i jeden PR obejmują całą paczkę zależnych glitchy, czyli wspólną przyczynę, te same pliki albo poprawkę, która zmienia test przyjęcia drugiej. Limit 3 drobnych poprawek dotyczy odtąd glitchy niezależnych. Zmiany ryzykowne z jednej paczki idą razem, z jednym weryfikatorem. Strażnik: `tools/brief/brief.py` nie składa briefu naprawiacza bez pola `paczka`.

## Konsekwencje
- Każda naprawiona klasa glitcha ma strażnika w CI. Regresja zatrzymuje merge zamiast wracać po cichu.
- Druga para oczu kosztuje jednego agenta na poprawkę. Przy małych zmianach orkiestrator może połączyć weryfikację kilku poprawek z jednego obszaru w jeden przebieg.
- Orkiestrator musi być głównym agentem sesji: agenci rozesłani narzędziem Agent nie rozsyłają dalej.
- Znany dług (ADR-0046): test migawki NPR trwa lokalnie około 60 s przy limicie 90 s. Prawie cały czas to oczekiwanie na kolejkę GPU pod SwiftShaderem po zbudowaniu miasta. Na wolnym runnerze test przekracza limit. To pozycja G-001 w rejestrze.
