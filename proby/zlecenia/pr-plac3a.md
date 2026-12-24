## Co
ADR-0111 etap 3a: kino na placu przed Centrum Kultury (etap 3 podzielony na 3a i 3b, plan w ADR).

- **sim:** widownia kina siedzi (`stageStop` daje `sit` zamiast `watch`, tylko gdy gra kino; zmiana w treści placu).
- **engine i app:** nowy widok `renderer/ck-stage`: cztery leżaki, projektor na wózku, snop, film na fasadzie (8 cm przed linią fasady z OSM) i światło sceny. App podaje akty programu co klatkę przez `feedCkStage`. Film świeci tylko w czasie seansu, scena tylko przy swoich aktach po zmroku (daylight < 0,5). Kto siedzi do 0,5 m od leżaka, siada bez stołka; po zbudowaniu siatek renderer przypisuje siedzisko także postaciom, które usiadły wcześniej (`CharacterActivities.seatOnScene`).
- Kontrakty `core/ports` bez zmian.

## Dowód
- `pnpm dowod`: sim `ck-stage.test.ts` (2 testy) i engine `ck-stage-seat-facade.test.ts` padają bez zmiany, przechodzą z nią.
- Mutacje: progi STAGE_DARK, LOUNGER_REACH, BUILD_REACH ×0,5 i ×3 (6/6) oraz poprawka siedziska 4/4.
- Bramki 7/7, złoty hash bez zmian. Migawka NPR i budżety bez zmian: najbliższa scena npr-perf jest ok. 417 m od placu, siatki budują się od 200 m.
- Weryfikacja: pierwsza runda NIE PRZYJĘTE (stołki pod leżakami, gdy widownia siada przed zbudowaniem siatek), druga PRZYJĘTE. Zrzuty obejrzane: snop, leżaki z siedzącymi postaciami, film na fasadzie, światło sceny wieczorem.

## Znane
- Etap 3b (dźwięk ze źródła, detal z Blendera, holo-wystawa, animacje, FPP na leżaku) w ADR; uwaga do 3b: film na pasie podświetlonych witryn robi się prawie biały.
- G-1830: leżaki stoją cały dzień na płycie sceny obok grajka i sztukmistrza.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
