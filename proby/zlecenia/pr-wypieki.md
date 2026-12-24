## Co
- Drzwi Porsche 930 i Datsuna 240K wypieczone od nowa po linii auta: drzwi to osobna część źródła, całe kawałki idą do drzwi albo zostają na nadwoziu. Boczek kabiny z uszczelką idzie po krawędzi drzwi.
- Pierwsze auto nazywa się Kozioł GT (klucz wyglądu `veh-koziol`, wpis w autorach, i18n en i pl).
- Sonda `doorFaults` i test w `vehicle-look-models`, nowy rodzaj skanu `vehicle-closeup-door`, ujęcia drzwi w `vehicle-shots`.
- ADR-0058 (sekcja), `changelog.d`.

## Wzorzec
Podział siatki po krawędzi części źródła (Porsche, Datsun) i przycinanie trójkątów obrysem (Kozioł GT, nadwozie z jednego kawałka), jak cięcie paneli w potokach modeli aut.

## Dowód
- Test drzwi pada na starych plikach (Porsche 3 paski, Datsun 2), przechodzi na nowych.
- Skan `vehicle-*` 14/14 na bazie; 6 kluczy `vehicle-closeup-door` przyjętych świadomie (Kozioł GT, hover Tessenu), osobne zgłoszenia w rejestrze.
- `veh-porsche-hi` 11 867 → 11 350 trójkątów, `veh-datsun-hi` 11 734 → 11 383; LOD bliska, telefon i daleka bez zmian bajtów.
- Lokalnie: typecheck, lint, depcheck, code-health, i18n-scan, build, 4104 testy pakietów.

## Nie sprawdzono
- Migawka `npr-perf` (sprawdzi CI), telefon na żywo.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
