Dla gracza: auto, które dojechało do końca ulicy, skręca w tę, przy której się kończy, i ustępuje jadącym. Dotąd stawało tam, dopóki Seki patrzyła. Turkusowa naklejka mówi „MOKRO ALE CIEPŁO”.

- G-2288: dalej jedzie 41 z 53 końców pasów (37 skrętów od 4 m, 4 przejścia prosto). 12 bez skrętu wymienia z przyczyną `traffic-turns-on.test.ts`. Jadący ulicą nie staje już przed autem, które stoi i mu ustępuje.
- G-2320: atlasy z generatora.

Pomiar (41 końców, 3 ziarna, po minucie; `S/skrety/stoi-przed.txt`, `stoi-po.txt`): auto z takiej trasy stało ponad 30 s w 32 ze 123 przebiegów, teraz w 3.
Najechania 13 → 20. Wszystkie 20 to auta ocierające się o trolejbus stojący na końcu swojej trasy przy Lubartowskiej i rondzie Dmowskiego; wcześniej część tych aut tam nie dojeżdżała. Do osobnego glitcha.
Zator na rondzie Dmowskiego był i jest: ponad 40 s w 3 z 14 ziaren przed, w 5 po (`rondo-*.txt`).

Dowód: `traffic-turns-on` pada na starych kaflach. Mutacje: 4 przeżywają, żadna nie jest progiem (`S/skrety-mut3`).
Sceny w 8 plikach testów dostały inną minutę, ziarno albo punkt, bo rozkłady się przesunęły; progi bez zmian.

**Przed scaleniem:** złote ślady do wpisania (25 śladów, `S/skrety/slady.txt`, łatka obok) i przegląd kuratora (`kurator-41.txt`).
Nie sprawdzono: wyglądu w przeglądarce, kosztu kroku, zakazów skrętu (w `data/osm` ich nie ma).

Naprawia: G-2288, G-2320

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
