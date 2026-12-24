# Paczka okien i HUD: G-1951, G-1952, G-1955, G-1876, G-1877, G-1883, G-1956, G-1977, G-1978 (packages/app i packages/ui)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Umiejętność glitch-triage. Baza origin/main; zanotuj sha.
Źródła: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/audyt-app-ui/raport.md (U1, U2, U5) i wpisy G-1876, G-1877 w docs/glitches.md na gałęzi rejestr-1374 (`python3 -I tools/rejestry/rej.py show G-1876` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374, tylko odczyt). Sondy: /root/.claude/audyt-kodu/app-ui/.
1. G-1951: HackingHud.reset() oddaje ram z domeny (wholeRam, ramMaxOf). 2. G-1952: interruptDialogue() obejmuje kiosk metra. 3. G-1955: reset() składa premię z aktywnego kontraktu i tally.bonusLost. 4. G-1876: dźwięk auta w pauzie. 5. G-1877: ekran końcowy po F9.
Strażnik klasy G-1515: test, który przechodzi po wszystkich częściach HUD i pada, gdy po wczytaniu część pokazuje stan poprzedniej gry.
Kolizje: G-1875+G-1898 (gałąź fix/g1875-stan-po-wczytaniu) i G-1873+G-1874 (fix/g1873-zapis-policja) też dotykają wczytywania. Obejrzyj ich diff przed zmianą session-loop, session-flow i kontrolera zapisu; te pliki zmieniaj tylko, gdy musisz, i napisz o tym w raporcie.
Zmiana widoczna dla gracza: plik w changelog.d/. Dowód: `pnpm dowod`. Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, ≥ 3500 s); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Nie kończ, dopóki każda bramka nie da wyniku. Tylko nowe commity, bez pusha, nie edytuj rejestru.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1951-raport.md.

Paczka (zasada 22.12): dochodzi G-1883 (`rej.py show G-1883` w worktree rejestr-1374), bo siedzi w tym samym CarAudio.frame co G-1876. Osobny commit z testem na każdy glitch. Rejestr paneli: packages/app/src/panels.ts (H10): G-1877 to endScreen.closesOnLoad, G-1952 to metro.closesUnderFire; przeczytaj też raport h10-raport.md i werdykt v-h10.md.

Dopisane 22.12 po weryfikacji H10: do paczki dochodzą G-1977 (telefon i menu postaci nad oknem czekania) i G-1978 (radio pod oknami). W packages/ui/src są cztery własne listy okien poza rejestrem panels.ts: game-ui.tsx:54, phone/phone.tsx:101, radio/radio.tsx:12, menus/character-screen.tsx:96. UI nie importuje app: przekaż gotowy warunek przez model widoku (store), żeby UI nie trzymało własnej listy. Szczegóły w v-h10.md.
Dochodzi też G-1956 (Enter na Anuluj w oknie czekania), ten sam plik okna czekania i ta sama obsługa klawiszy co G-1977.

Stan 22.12 10:35: H10 (#2003), G-1873+G-1874 (#2002) i G-1875+G-1898 są na main, więc te gałęzie już nie kolidują. Pracuj od świeżego origin/main, gałąź fix/g1951-okna-hud.
Otwarte zmiany w tym obszarze: #2011 i gałęzie refactor/h8-* (podział packages/app/src/main.tsx: hotkeys.ts, boot-params.ts, debug-wiring.ts, reference-mode.ts, presenters/gameplay-fx.ts). Nie zmieniaj main.tsx, jeśli się da; jeśli musisz (np. dźwięk auta w pauzie), jedna mała zmiana i wzmianka w raporcie.
G-1978 nie jest odtworzony: zacznij od testu. Jeśli się nie odtwarza, napisz to z dowodem i zostaw bez poprawki.
Commity z „Refs: G-NNN” według brief-rules. Maszyna obciążona: jeden przebieg naraz.
