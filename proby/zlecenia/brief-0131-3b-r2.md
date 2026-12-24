# ADR-0131 3b, runda 2: Porsche i uwagi weryfikatora
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Werdykt weryfikatora r1: PRZYJĘTE z zastrzeżeniami, /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0131-3b.md (przeczytaj).
Decyzja (docs/decyzje.md w rejestrze, „ADR-0131 3b: Porsche odchudzone w wypieku przed scaleniem 3b”): bramka „zero znalezisk przed scaleniem 3b” obowiązuje dla wszystkich trzech wyglądów. Porsche nie idzie do osobnego etapu.
Do zrobienia w tej samej gałęzi (nowe commity):
1. Porsche: odchudź model w wypieku o ok. 300 trójkątów (części niewidoczne z zewnątrz i z fotela), dołóż płyty z tego samego wypieku, limit 12000 bez zmian. Test vehicle-glass-plates sprawdza zero dziur dla Porsche jak dla Datsuna i radiowozu (usuń opis otwartych dziur 499/499). Pokaż, że ujęcia zewnętrzne Porsche się nie zmieniły (zrzuty przed/po, obejrzane).
2. Radiowóz: czarne odłamki płyt w ujęciu wnetrze-bok (vehicle-shots, lewy górny róg) usuń albo wyjaśnij z dowodem, że to nie płyty.
3. ADR-0131 „Konsekwencje”: przyrost wywołań to +1 na pulę wyglądu w kadrze, nie +2 na klatkę. Podaj pomiar noc-ruch.
4. Nowa migawka e2e/npr-perf, jeśli wygląd się zmienił; obejrzana przed commitem.
Poza zakresem: ciemny pas nad deską radiowozu (G-1853, sprzed 3b).
Bramki: pnpm gates (VITEST_MAX_WORKERS=2, limit ≥ 3500 s); nie kończ, dopóki każda nie da wyniku. Bez pusha, bez amend, nie edytuj rejestru.
Raport do 1500 znaków: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0131-3b-raport-r2.md.
