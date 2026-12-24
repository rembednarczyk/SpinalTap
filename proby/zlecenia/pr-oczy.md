Oczy Seki z jej modelu (G-1095, ADR-0097 „Oczy Seki”).

Po zmniejszeniu Seki do 1,68 m (#1315) oczy gracza zostały na 1,62 m, czyli na wysokości dawnej, wyższej postaci. Kamera, celowanie i strzał szły więc z punktu nad jej głową.

Co zmienia:
- oczy gracza z modelu: stoi 1,50 m, kuca 1,13 m (`EYE_HEIGHT`, `CROUCH_EYE_HEIGHT`);
- oczy NPC zostają osobno, 1,62 i 1,14 m (`NPC_EYE_HEIGHT`, `NPC_CROUCH_EYE_HEIGHT`). `eyeOf` wybiera według `player`, wzorzec Unreal BaseEyeHeight/CrouchedEyeHeight na postać;
- kamera: `FIGURE_HEIGHT` 1,68 i `FIGURE_CROUCHED` 1,30 (hitscan, nav, przenikanie ciała, punkt celowania);
- testy liczą oczy ze stałych sim zamiast kopii 1,62, a skan wejść do metra sprawdza oczy gracza i NPC;
- w rejestrze G-1098–G-1100 ze znalezisk weryfikatora i G-1097 w archiwum (#1322).

Dowody:
- `seki-eyes.test.ts` pada na main i przechodzi z poprawką;
- złoty hash podłogi testowej bez zmian (`c1cf8709`);
- weryfikator: przyjęte poza drobiazgami, które poprawiłem w tym PR (kopie 1,62, zdanie o hashu w ADR);
- lokalnie zielone: typecheck, lint, depcheck, test:related (337 testów), pełny skan glitchy (328 testów).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
