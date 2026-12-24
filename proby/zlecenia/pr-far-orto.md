## Co
`tools/test-related/data/far.json` dostaje nowy daleki zależny: kafle mapy (stoją za nimi `tools/osm-import/src/tile-tables.ts`) uruchamiają teraz `tools/orto/test/sections.test.ts`.

## Dlaczego
PR #1920 (G-1724) przeliczył mapę. Test podwórzy był 98. z 104 kandydatów i odpadł na limicie `--max 40`, więc lokalne bramki były zielone, a CI czerwone. Na plikach #1920 ten test jest teraz 3. na liście.

## Dowód
`pnpm gates` zielone. `test:related --list` na plikach #1920 pokazuje test na 3. miejscu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
