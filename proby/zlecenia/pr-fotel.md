## Co i dlaczego
Uwagi użytkownika z 3.12:
- w aucie postać przebijała model;
- przy fotelu na 0,15 m nogi z klipu „Driving” wychodziły pod podwozie.

Pomiar:
- Seki miała 1,88 m przy skali modelu 1,15;
- auto zbliżenia ma 1,07 m wysokości, jak Countach, w którym mieszczą się kierowcy do ok. 1,80 m.

Decyzja użytkownika: Seki ok. 1,70 m (`docs/decyzje.md`).

- Model Seki w skali 1,04 (1,68 m), `DRIVER_HIPS` 0,33 m.
- Wzorzec: ułożenie kierowcy w niskim aucie sportowym (punkt H, SAE J1100/J826). Opis w ADR-0097, sekcja „Seki w niskim fotelu”. `car-seat-pose.ts` przerabia klip „Driving”:
  - tułów odchylony o 30°, głowa z powrotem do poziomu;
  - nogi do pedałów, ręce z klipu;
  - odchylenie ustępuje pochyleniu do przodu z klipu, więc wyciągany kierowca schyla się pod dachem jak na main.
- Ręce w widoku z oczu zostają w skali 1,15 (`VIEW_ARMS_SCALE`), jako osobny viewmodel. Chwyty broni wybrane przez użytkownika (G-770) dobrano do tej skali; w skali 1,04 palce wchodziły do 6 mm w broń.

## Testy
- `car-seat-model`: biodra pięciu postaci na fotelu w jeździe i przy wyciąganiu. Seki po skinningu cała między podłogą a dachem zbliżenia, stopy przy pedałach.
- `car-pulled-head`: głowa nad autem nie wyżej niż przy siedzeniu prosto. Bez `forwardLean` szła 6 cm ponad tę granicę.
- `fpp-hands` przechodzi, tak jak na main.
- Typecheck i lint czyste, `test:related` 66/66.
- Pełny przebieg testów silnika: padają tylko testy z przekroczeniem czasu przy obciążeniu.
  - Archikatedra pada tak samo na main.
  - Pozostałe osobno przechodzą.
- Testy symulacji osobno przechodzą, złoty hash bez zmian.
- Migawka NPR po `--update-snapshots`:
  - różni się o 0,4% pikseli, czyli w granicach tolerancji (2%);
  - postać w klatce to procedurowy zastępnik;
  - migawka zostaje bez zmian.

## Poza zakresem
- `EYE_HEIGHT` 1,62 w symulacji (oczy modelu na 1,51 m): osobny PR, bo zmienia złoty hash.
- Najwyżsi z tłumu przy wyciąganiu ok. 3 cm ponad dach: G-1089.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
