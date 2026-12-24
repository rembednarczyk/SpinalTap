`pnpm typecheck` startował wszystkie 39 pakietów naraz (`--parallel` nie ma limitu). Dwa takie biegi w jednym kontenerze dały 22.12 obciążenie 86 na 4 rdzeniach i ok. 1 GB wolnej pamięci. Teraz idą najwyżej trzy naraz.

**Sprawdzone lokalnie**
- 39 z 39 pakietów kończy się wynikiem `Done`.
- Błąd typu wstawiony na próbę w `packages/narrative` daje kod 2 i linię z plikiem i błędem.
- Bieg trwał 333 s na mocno zajętej maszynie, więc ta liczba nie nadaje się do porównań.

**Niesprawdzone:** czas kroku w CI względem poprzedniej wersji; pokaże go bieg tego PR-a.

Gracz nic nie widzi.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
