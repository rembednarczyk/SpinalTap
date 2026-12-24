## Co

ADR-0116, etap 8: czyny nielegalne przy policji (polecenie użytkownika 16.12). Zmiana dotyczy tylko dokumentacji.

- 8a: kradzież auta, którą widzi patrol, daje heat 1 i od razu pościg.
- 8b: radiowóz, który w trakcie pościgu zobaczy graczkę, zgłasza się do bazy i dołącza ponad `CHASE_UNITS`, do limitu `MAX_UNITS`.
- 8c, czyny w ruchu drogowym: strzelanie z auta, potrącenie i ucieczka, taranowanie radiowozu, niebezpieczna jazda.
- 8d, czyny pieszo: broń w ręku przy policji, ucieczka przed kontrolą, niszczenie mienia, włamanie do auta.
- Nowe `CrimeKind` w `core` to zmiana kontraktu, więc lista rodzajów trafi do ADR przed budową.
- Zakres zatwierdzania złotych hashy przez orkiestratora obejmuje też etap 8. Wpis jest w `docs/decyzje.md`.

## Sprawdzone

- Treść odpowiada poleceniu i wyborom użytkownika (wszystkie 8 propozycji).

## Czego nie sprawdzono

- Wartości heat to propozycje do strojenia.
