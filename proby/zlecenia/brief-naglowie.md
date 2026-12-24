# Paczka: nakrycia głowy (G-2027, G-2028, G-2029, G-2030, G-2031), kontynuacja G-2015
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wpisy: python3 -I tools/rejestry/rej.py show G-NNNN w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Start po scaleniu #2035, gałąź fix/naglowie od świeżego origin/main; zanotuj sha.
Osobny commit i test, który pada, na każdy glitch. Niepotwierdzony glitch odpada, napisz to w raporcie.
- G-2030: scanTargets oddaje też siatki -under; test: wróg w hełmie ma podświetlone włosy, po zdjęciu hełmu nic nie zostaje.
- G-2031: siatki dodane w trakcie zanikania dostają bieżącą wartość; sprawdź też inne ubrania z dodatkami.
- G-2027: pod hełmem znika nakrycie z wariantu wyglądu, wraca po zdjęciu.
- G-2028: chusta Kiku: najpierw sprawdź, czy wystarczy cięcie z hair-under.ts.
- G-2029: rozmiar skorupy z obwodu głowy modelu (liczony raz na model), z zapasem na każdą głowę z manifestu; Kaito bez szpary z tyłu, Seki bez zmian na oko.
Przy okazji: cięcie pamiętane raz na plik modelu zamiast na postać, jeśli nie rozdyma kodu (weryfikator: 4–29 ms na założenie).
Kolizje: rig dłoni (G-2017, gałąź fix/g2017-palce-z-klipow) i npr (feat/adr0143-pelna-moc) są cudze.
Arkusz przed i po, 8 stron: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/naglowie/ark.png; opis PR-a /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-naglowie.md. Bramki raz na końcu, w tle, VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates. Bez pusha. Raport do 1500 znaków.
