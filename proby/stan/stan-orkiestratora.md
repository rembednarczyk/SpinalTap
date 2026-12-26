# Stan orkiestratora (po kompakcji przeczytaj to najpierw)
Historia: stan-orkiestratora-dziennik.md (tylko grep). Kopia obu plików: gałąź proby/generator-22-12, proby/stan/. Limit 12 KB.

## Teraz (26.12, 11:58; wyzwalacz 13:20)
- Kontener wymieniony 22:18; wszystko odtworzone z kopii 21:45. S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad (dowiązanie do nowego katalogu).
- origin/main 70ce015fd (#2095). Rejestr: następny G-2110, T-446.
- **NOWY TRYB (użytkownik 26.12: „Tak, wprowadź wszystkie pięć zmian, zacznij od lampionów”):** najpierw obraz, testy raz po przyjęciu; mutacje na GitHubie; --po; najwyżej 2 ciężkie prace + 2 lekkie; jedna widoczna cecha na PR. PR #2096 (worktree mutacje, S/pr-mutacje.md): `pnpm mutate --ci`. PO SCALENIU: próba `node tools/dowod/src/mutate.ts S/mut-narz.json --ci --out S/mut-ci` w checkoucie main, potem poprawić S/mutacje-ci.md. Wspólny skrypt S/etap-workflow.js, args = pozycja z S/porcje.json (kolejność i warunek „po” w środku). Do zmierzenia na lampionach: czas rundy wobec 5 h, powiedzieć użytkownikowi.
- Praca (4/4, kolejność użytkownika: nadbudowy, farba, ręce, pomiar):
  - P3b-2 nadbudowy: SCALONE 10:04 (#2094, zgoda użytkownika), wdrożone 10:05. after-merge, rejestr (G-2109) i tablica zrobione; luki testów greenRoom w toon-panes.ts (`lz < hit.x`, `z0 > rows[0]`), opaski dniem za liliowe, smugi żeber oranżerii (do P3a-3).
  - P3b-3 lampiony W NOWYM TRYBIE od 11:48: wu4k46gm4, wf_c6e2d1c4-b1a, S/p3b3-v2-workflow.js, worktree lampiony. Brak zgody na scalenie.
  - P1d-1 farba, runda 2 (f82846ffc) obraz: plama 6,5, kolor 8, kontrast 6, tusz 8, postacie 9, ruch 8, dzień 7, zgodność 6 (cień bez pędzla, bruk Rynku urywa się linią); kod runda 2 NIE PRZYJĘTY tylko przez braki testów i opis kosztu (na low malunek ściany droższy od pędzla), błędów w obrazie brak; runda 3 (ostatnia) trwa od ok. 07:00, main z #2094 wciągnięty (a781dc55c), autor: ostatni e2e i mutacje, potem kadr obok wizji do użytkownika: wd39enuph, wf_56c99544-930, worktree farba.
  - Ręce: autor skończył (c257c0da4), kontrola ruchu NIE PRZYJĘTE (ranny w staniu: dłoń w spodniach i szarpnięcia, szew pętli palenia, siad Hany i Kurosawy), autor poprawia, 7f2fe79ae, ostatni e2e: wyi4c0xat, wf_be29042c-531, worktree rece. Arkusz dla użytkownika PRZED scaleniem.
  - Pomiar 0b: SCALONY #2093 (8f7498dc3), wdrożony 03:40. Czeka na wiersz z telefonu użytkownika: https://seki-senshi.onrender.com/?koszt=karta (prośba wysłana 03:45). Potem decyzja o GpuPacer, G-2103 i E3d.
  - Fartuch E3f część 3: wtflj8apt, wf_da3d88e5-3d2, worktree gen-fartuch (od 03:03).
- Następne: porcje.json: nogi-1, nogi-2 (po rękach), p1d2-a, -b, -c (po farbie), p1c, p3a3-a, -b, -c → P2. Najwyżej 2 ciężkie naraz.
- Przepadło: arkusze ocen, tablica /root/.claude/tablica (odtworzy `pnpm board plan`), Mixamo FBX (źródła; w razie potrzeby z Dysku, folder w docs/animacje-mixamo.md, do /root/mixamo), zdjęcia S/pm.
- Kopia: pętla `$S/kopie-petla.sh` co 10 min (od 26.12 08:20, PID w kopie-petla.pid, log kopie-petla.log); co rundę sprawdź, że żyje, po wymianie kontenera uruchom od nowa (setsid nohup). Zawiera gałęzie (bundle), niezapisane zmiany, nowe pliki (*.nowe-pliki, końcówka .txt), skrypty robocze (proby/robocze). Odtworzenie sprawdzone 26.12 dla 4 gałęzi. Wyzwalacz trig_01LECn32iCZqvGJeSxJTQQZZ co ok. 1 h.
- Szkic „mrok 1” odzyskany od użytkownika 25.12: S/wizja/shots/mrok/, kopia na gałęzi kopii; wzór P1d-2 w brief-0143-p1d.md (dopisek).
- Mori odtworzony 25.12 z main (head.py --hair A + garmentbuild koszula,spodnie,fartuch lancuszki-rzad; wymaga pip scipy): kopia proby/gen22/mori/. Seki po zmianach: gen22/stroj/talia-3/.
