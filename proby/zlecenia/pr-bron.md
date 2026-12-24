## Co
Przy śmierci postaci broń wypada z ręki i ląduje płasko na ziemi obok ciała, zamiast zostać sztywno w dłoni zwłok (prośba użytkownika 13.12).

- nowy `packages/engine/src/renderer/dropped-weapons.ts`: krótki lot broni z ręki na ziemię;
- `Loadouts.letGo` odpina broń od ręki, `letFall` w `character-views.ts` uruchamia upadek;
- `death-clips.ts` eksportuje `lastHitOf` (kierunek odrzutu od ostatniego trafienia).

## Dowód
- test `packages/engine/test/dropped-weapons.test.ts`: 6 przypadków, 0,4 s; 4 z 6 padają bez zmiany;
- bramki engine u autora: 0 z 7 padło;
- zrzuty przed i po (3 s po śmierci): przed broń w dłoni zwłok, po broń płasko na ziemi obok ciała.

## Ryzyka
- ciało martwe od wczytania dostaje broń z aktywnego slotu obok siebie;
- `loadout.ts` 491/500 linii, `CharacterViews` na limicie 20 metod.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
