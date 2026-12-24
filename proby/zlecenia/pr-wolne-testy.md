## Test: dwa wolne testy sim rozbite na przypadki (jak #1712)

W CI dawały czerwone joby niezwiązane z PR-ami: `contract-raid` raid_east na podeście P3 trwał 20,5 s (#1711), a cisza przy Oyajim 14,5–16,2 s. `police-call` miał 15–18 s na main.

**Zmiana (tylko testy):**
- **`police-call.test.ts`:** `it.each` po ziarnach 3, 5 i 9 oraz osobny przypadek mediany z tym samym progiem. Przypadek uruchomiony sam przez `-t` dogrywa brakujące ziarna.
- **`contract-raid.test.ts`:** helper `staged` prowadzi każdy nalot przez etapy: bieg, cisza w trzech częściach po 5 s, kontakt. Kroki są te same co w jednym długim przebiegu.
- Asercje, ziarna i progi bez zmian. Bez podnoszenia limitów, bez wyjątków `tools/test-time`.

**Czasy lokalne:**
- nalot: najdłuższy przypadek 3,9–7,8 s → 0,6–2,3 s;
- radiowóz: 4,1–10,4 s → najwyżej 2,6–4,3 s (ziarno 5, ok. 8 s w CI wobec limitu 20 s).

Mutacje 6/6. Bramki sim 7/7. Złoty hash bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
