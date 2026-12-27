Naprawia: G-1979, G-1980

Scena uliczna przerwana strzelaniną kończy się razem z rozmową. Następne sceny i zdarzenia ulicy ruszają od razu, a poprzedni rozmówca nie gra animacji rozmowy w cudzej scenie ani przy mailu z terminala.

## Przyczyna i zmiany
Przerwanie rozmowy miało własną listę pól do sprzątania: gasiło tylko `dialogueActive`. Resztę robił zwykły koniec (`end-dialogue`), a tej komendy aplikacja po przerwaniu nie wysyła (ADR-0016). Teraz oba końce idą przez jedną funkcję `finishTalk` w `end-talk.ts`.
- **G-1979:** przerwanie kończy też spotkanie (`street2.encounter`) i wysyła `EncounterEnded`.
- **G-1980:** przerwanie czyści `talkingTo`.

## Co z nagrodą i powrotem sceny
- Nagroda tylko za wynik, który gracz wybrał przed strzałem, i raz. Dotąd taką nagrodę wypłacała dopiero następna dowolna rozmowa, a zapis i wczytanie ją gubiły. Bez wyboru nie ma nic.
- Przerwana scena nie wraca, tak jak dotąd: ADR-0034 zapisuje ją przy starcie. Dopisane w ADR-0034.

## Drogi zamknięcia rozmowy
| droga | co zostawało | po zmianie |
|---|---|---|
| zwykły koniec (`end-dialogue`) | nic | bez zmian |
| ostrzał, cios (`threaten`) | scena i rozmówca | nic |
| potrącenie przez auto (`endTalk`, powód `struck`) | jeszcze nikt go nie woła | nic, gdy zacznie |
| bilet metra | nic: przy kiosku nie ma sceny | bez zmian |
| śmierć gracza od strzału | cała sesja, do wczytania | scena kończy się przed końcem gry (z nagrodą za wybór), dalej i tak jest tylko wczytanie zapisu |
| wczytanie zapisu | nic: `encounter` i `talkingTo` nie są w zapisie | bez zmian |
| wejście do auta | niemożliwe w rozmowie | bez zmian |
| śmierć albo odejście rozmówcy | rozmowa trwa, kończy ją gracz | bez zmian |
| aresztowanie | nie ma go w grze | bez zmian |

## Dowód
- `interrupted-scene.test.ts`: prawdziwe sceny z tabeli i strzelający ganger. Pada bez zmiany, przechodzi z nią. Obejmuje następną scenę, napad na ulicy, nagrodę, zapis tuż po przerwaniu, scenę i mail po rozmowie z Ume oraz ostrzał bez rozmowy.
- `end-talk` i `focus-state` zapisywały dotychczasowe zachowanie (rozmówca zostaje). Zmienione razem z regułą.
- Mutacje 10 z 10 padają (`docs/mutacje/przerwana-scena.json`); zmiana nie ma progów liczbowych. Jedenasta, z niezależnej kontroli (koniec sceny tylko przy obrażeniu), dopisana razem z testem i sprawdzona lokalnie.
- Niezależna kontrola: 14 scen przerwanych strzałem w różnych chwilach, następna scena rusza 42 na 42 (przed zmianą 0 na 42).
- 56 plików testów scen, rozmów, mikrozdarzeń i zapisu: 450 z 450, w tym `determinism`, `police-unit-golden` i `traffic-golden` bez zmian.
- `pnpm gates`: 7 z 7. Pełne testy pakietów puszcza CI.
- Niesprawdzone: gra w przeglądarce.

## Test modeli postaci (G-2118)
CI tej gałęzi padło na `model-donors.test.ts`, którego zmiana nie dotyka: test wczytuje całą obsadę i trwa w CI od 9 do ponad 20 s przy limicie 20 s. Poprawka jest tutaj, bo blokuje każdy PR. Oba testy wczytujące obsadę pomijają liczenie obrysu skóry, o który nie pytają (`skipSkinnedBounds`): 2 do 4 razy krócej na maszynie roboczej, limity i oczekiwania bez zmian. Kod gry bez zmian. Zepsuty zestaw dawców ubrań nadal je zatrzymuje.

Schemat zapisu i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
