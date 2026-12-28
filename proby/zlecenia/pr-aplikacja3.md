Naprawia: G-2009, G-2010, G-2043, G-2044, G-2045, G-2154

Sześć drobnych usterek sesji, zapisu, metra i rozmowy z gangiem. Każda odtworzona testem, każda ma osobny commit.

## Zmiana
- **Efekty gry na ekranie tytułowym (G-2043).** Wyjście do tytułu idzie tą samą drogą co podmiana gry: renderer zdejmuje wszystkie efekty naraz (poświata pościgu, zwolniony czas, skaner, obrażenia), a widoki miasta wracają z następną klatką. Nowa albo wczytana gra pokazuje tylko to, co sama ma.
- **Ręczny zapis starej gry (G-2044).** Po podmianie gry albo wyjściu do tytułu zapis się udaje i trafia na listę, ale nie ma komunikatu ani dźwięku. Podmiana gry nie ucisza komunikatu o nieudanym zapisie, tak samo jak w autozapisie.
- **Drugi bilet metra (G-2045).** Bilet kupiony, gdy poprzedni czeka na kafle, zajmuje jego miejsce, a po wysłaniu rozkazu następny niczego nie zamawia: jedna opłata, jedna jazda, bez odmowy, kafle trzymane do przyjazdu. Prawdziwa odmowa działa jak dotąd i puszcza swoje kafle.
- **Panel spoza rejestru (G-2009).** Kontroler z `closeSilently` pominięty w `PANEL_TRAITS` daje błąd typów w tabeli `SESSION_PARTS`.
- **Uszkodzony stan rozmów (G-2010).** `NarrativeRuntime.loadState` rzuca, gdy brakuje `visitCounts` albo `turnIdx` (oraz `turnIndices`, `storySeed`, `previousRandom`, które ink gubił tak samo po cichu), i zostawia poprzednią historię.
- **Rozmowa z liderem gangu (G-2154).** Kończy się razem z przestępstwem przez `finishTalk`, a okno zamyka się na istniejącym zdarzeniu `EncounterEnded`. Powód mówi komunikat o końcu przestępstwa („Za późno”). Rozmowa z kimkolwiek innym trwa dalej. Warunek `g.ai.turf` w `sparesUnarmed` usunięty: przestępstwa ruszają dopiero od flagi `met_fixer`, a ta sama flaga kończy powściągliwość gangu, więc niczego nie zmieniał.

## Do wiadomości
- G-2045: gdy drugi bilet jest do innej stacji, liczy się ostatni. Jeśli jego kafle nie dojdą, jazdy nie ma (dźwięk odmowy, bez opłaty), nawet gdy kafle pierwszego doszły.
- G-2154: rozmowa zamyka się także wtedy, gdy graczka przyjęła robotę i ta właśnie się skończyła. Kontrakty `core` bez zmian: nie ma nowego powodu w `DialogueInterruptReason`.
- G-2010: wzorcowy zapis w `packages/persistence/test/fixtures.ts` ma w polu rozmów skrót `{"inkSaveVersion":10}`, którego ink nie wczytywał także przed zmianą; sprawdza on sam kodek.

## Testy
Testy wpisów padają bez zmiany i przechodzą z nią (`pnpm dowod`; dla G-2009 kompilator z panelem dodanym na próbę). Mutacje `docs/mutacje/drobne-sesja-metro.json`: 19 z 19, a po kontroli dopisane dwie (kursor po końcu rozmowy, bilet z poprzedniej gry), sprawdzone lokalnie. Tytuł po wyjściu z pościgu obejrzany w przeglądarce (854 × 480). `pnpm gates`: zielone. Wszystkie testy `packages/app` i `packages/narrative`: 2383, z tego 3 padły w `late-load-session` i po poprawce oczekiwania przechodzą. Złote hashe i schemat zapisu bez zmian.

Trzy starsze testy są zmienione: `session-order` i `late-load-session` (G-1990) znają jedno czyszczenie renderera w drodze do tytułu, a w `late-ticket-session` (G-1993) między odpowiedzią na pierwszy bilet a drugim zakupem mija krok gry; jego oczekiwania bez zmian.

Nie sprawdzono: prawdziwego telefonu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
