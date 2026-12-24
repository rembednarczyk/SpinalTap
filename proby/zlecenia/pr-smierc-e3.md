## Co
ADR-0119 E3 część 1: broń z ręki zabitego wroga leży obok ciała jako przedmiot w sim i da się ją podnieść interakcją.

- core/sim: pojemnik `weapon:<klucz>` (`LootContainer.style: "weapon"`), 0,6 m obok ciała, 300 s, osobne limity po 12. `takeHandWeapon` wyjmuje z torby wylosowaną kopię broni (bez podwójnej broni); bez kopii broń zwykła z własnego strumienia `loot:<klucz>:hand`.
- Ogłuszenie bez zmian wobec main (G-918): torba trzyma wszystko; śmierć po ogłuszeniu nie kładzie drugiej broni.
- Kontrakt `RenderKind loot` z `style: "weapon"` (`look`, `holder?`), engine `FallenWeapons`.
- Zapis v60 → v61 z migracją i testem. Tekst `prompt.weapon` en/pl. changelog.d.
- Złoty hash determinism e8bf4678 → 65883eba (zgoda użytkownika 13.12; reguła w commicie), skróty reinforcement-sidestep przez numer wersji.

## Sprawdzone
- Weryfikacja vE3 (NIE PRZYJĘTE: ogłuszenie gubiło broń) i vE3b po poprawce: PRZYJĘTE. Dowód: testy padają bez zmiany, przechodzą z nią. Hash zmienia wyłącznie reguła i numer wersji.
- `pnpm gates` u autora zielone (poza hashem przed wpisaniem).

## Niesprawdzone
- Wygląd broni w przeglądarce (e2e smoke lokalnie pada także na main, środowisko).
- Do decyzji użytkownika: wróg bez kopii broni w torbie po zabiciu daje dodatkowo zwykłą broń, po ogłuszeniu nie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
