## Co
ADR-0111 etap 2b1: przy grajku albo żonglerze przed Centrum Kultury „Wrzuć kredyty” (raz na występ).

## Jak
- Nowy rodzaj interakcji `tip` (`world/components/interaction.ts`), `world/stage-tips.ts`: `syncStageTip` (oferta, gdy artysta gra na swoim miejscu i występ nie dostał jeszcze datku), `tipArtist` (5 kredytów z portfela, `EddiesChanged`, +1 reputacji `civilians`, zdjęcie interakcji).
- Raz na występ: `stageTipKey` (dzień, pora, akt, artysta) w `session.street2.tipped`, bez zapisu (ADR: zapis tylko portfela i reputacji).
- Teksty: `prompt.tip` en „Toss in a few eddies”, pl „Wrzuć kredyty”.
- Wzorzec: smart object z interakcją (jak pomoc przechodniowi w micro-events).

## Dowód
- `ck-stage.test.ts` „lets the player tip a busker at its place once an act”: prompt, −5 kredytów, +1 reputacji, drugi raz nic, następnego dnia znów.
- test:related + i18n (oba katalogi), routines, determinism, W-3: 64 pliki, 865 zielonych; typecheck, eslint zielone.

Etap 2b2 (bilet na kino z siadaniem gracza) osobno.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
