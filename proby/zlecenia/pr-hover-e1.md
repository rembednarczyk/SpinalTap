## ADR-0116 etap 1: kontrakty i fizyka zawisu radiowozu Tessenu

Decyzje użytkownika: #1369 i ADR-0116 (#1370, „Przyjmuję całość”). Radiowozu jeszcze nie ma w świecie. Wygląd, przejęcie, patrol i pościg to etapy 2–6.

Wzorce:
- raycast vehicle (Bullet), w którym repulsor zastępuje koło;
- regulator PD zawisu z kompensacją ciężaru, wzięty z `HoverModel` PodRcr;
- nasycone tarcie anizotropowe zamiast Pacejki.

Różnice od wzorców i stałe przed i po dopasowaniu opisuje ADR-0116 w sekcji „Wykonanie (etap 1)”.

### Zmiana
- **core:**
  - nowy model `tessen-hover` (4,60 × 2,24 × 1,88 m);
  - `BodySpec` (rozszerza `VehicleSpec`, liczby bez zmian), `HoverSpec`, `TESSEN_HOVER`;
  - `DriveInput` bez zmian.
- **sim:**
  - wspólna bryła `body.ts`, całkowanie przeniesione z auta bez zmiany kolejności;
  - `hover.ts`: zawis 0,6 m, lot po paraboli, dobicie liczone na każdej gondoli;
  - ciąg z ograniczeniem mocy, tarcie boczne, przechył do środka łuku, wspomaganie odchylenia, hamulec powietrzny;
  - `waterAt`.

### Liczby
- Zawis 0,600 m.
- 0–100 km/h w 4,67 s, prędkość maksymalna 212,6 km/h, hamowanie ze 100 km/h na 41,6 m.
- Zakręt ze wspomaganiem 0,75 g przy poślizgu 4,4–7,0°.
- Przeszkody: krawężnik, schody, rampa 12% i uskok 3 m (dobicie 0,75 m/s).
- Koszt kroku w Lublinie: 54,0 µs dla radiowozu wobec 105,8 µs dla auta. Pytania o grunt: 81 wobec 143,9 na krok.
- Nad Bystrzycą radiowóz trzyma się lustra wody. Wyjątek to basen W-3, gdzie grunt to dno; zgłoszone osobno.

### Dowody
- Na `step.ts` z main pada 21 z 21 testów zawisu.
- Bez trymu w locie pada test uskoku.
- Bez `hover.hard` pada test `VehicleHit`.
- Złote hashe bez zmian, `hashes:check` zgodne, skan glitchy bez nowych miejsc.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
