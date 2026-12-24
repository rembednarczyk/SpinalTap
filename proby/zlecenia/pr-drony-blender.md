ADR-0058: drony miejskie wypiekane od nowa przez Blendera z oryginału (decyzja użytkownika 17.12: „brzydko wypalone”) i szybki obrót śmigieł.

## Zmiany
- `tools/city_drones.py`, `tools/city_drone_rotors.py`: płatowiec przez `decimate.py` (ten sam tor co Porsche/Datsun/Tessen, #1789), budżet części według pola, rola trójkąta z najbliższych trójkątów źródła (bez kolców na szwach); drobne części (śruby, kable, soczewki nosa) wypadają.
- Wirniki: łopaty dwustronne i piasta na końcu modelu, oś i środek w `extras.rotors`.
- Gniazdo wieszaka paczki i słupków ekranu liczone w punktach z `drone-hung.ts` (po wypieku jeden promień trafiał w szczelinę, wieszak wchodził 17 cm w kadłub).
- Silnik: `kit-rotors.ts`, `drone-rotors.ts`; `DroneViews.place` obraca wirniki 3 obr./s, wentylatory w przeciwne strony, czas z zegara klatek (stopklatka trzyma wirnik). Sim, core, zapis i hash bez zmian.

## Pomiary (patrol/kurier/reklama)
| | przed | po | limit |
|---|---|---|---|
| trójkąty | 888/908/998 | 886/902/986 | 1000 |
| plik | 181 500 B | 125 940 B | 200 KiB |

## Sprawdzone
- `pnpm gates` 7/7 u autora; test `drone-rotors.test.ts` pada ze starym glb i starym `drone-views.ts`.
- Weryfikator: PRZYJĘTE (dowód przez `pnpm dowod`, wypiek deterministyczny bajt w bajt, testy dronów 77/77, wygląd: kanały i łopaty lepsze, bez dziur).

## Niesprawdzone
- Zrzut w samej grze (zrzuty z podglądu), dron reklamowy z bliska, telefon (nie rysuje dronów).
- Przy 30 kl./s łopaty mogą pozornie kręcić się wstecz.
- Przy scalaniu z #1798: slot scouta w `drone-views.ts` potrzebuje `spun: spinBuffers(watch.near)` (inaczej TS2741).
