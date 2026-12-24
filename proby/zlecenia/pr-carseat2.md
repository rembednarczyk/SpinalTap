## Co
Test `pulled: a street car's driver…` w `packages/engine/test/car-seat-model.test.ts` dzielę na dwie połowy klipu, każdą na świeżej scenie. Krok 0,05 s i próg zostają bez zmian, a obie połowy razem sprawdzają te same klatki co dawniej (0–35 i 36–72).

## Dlaczego
Po #1329 ten test wciąż przekroczył połowę limitu na wolnym shardzie CI #1328: 16,0 s, czyli 12,7 s przy tempie main. Cały plik szedł tam 99,8 s, a w przebiegu #1329 13,5 s. Jest najcięższą pętlą pliku i jako jedyny zostaje blisko progu.

## Dowód równoważności
Poza w danej chwili klipu nie zależy od klatek przed nią. Scena posadzona od nowa w 1,8 s daje co do bitu te same wartości nad dachem co przebieg od 0. Posadzona w 0,9 s różni się do 0,1 mm (sprężyny włosów), przy zapasie testu 47 mm. Granicę połów ustawiłem na 1,8 s.

## Sprawdzone
- Plik testów lokalnie: 9/9.
- Każda połowa trwa 0,8 s; cały test wcześniej trwał 1,3 s.
- ESLint i `tsc` dla engine czyste.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
