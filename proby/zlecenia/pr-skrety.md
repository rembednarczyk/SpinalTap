Dla gracza: auto, które dojechało do końca ulicy, skręca w tę, przy której się kończy, i ustępuje jadącym. Dotąd stawało tam, dopóki Seki patrzyła. Turkusowa naklejka mówi „MOKRO ALE CIEPŁO”.

- G-2288: dalej jedzie 41 z 53 końców pasów (37 skrętów od 4 m, 4 przejścia prosto). 12 bez skrętu wymienia z przyczyną `traffic-turns-on.test.ts`. Jadący ulicą nie staje już przed autem, które stoi i mu ustępuje.
- G-2320: atlasy z generatora.

Pomiar (41 końców, 3 ziarna, po minucie; `S/skrety/stoi-przed.txt`, `stoi-po.txt`): auto z takiej trasy stało ponad 30 s w 32 ze 123 przebiegów, teraz w 3.
Najechania 13 → 20. Wszystkie 20 to auta przejeżdżające przez trolejbus stojący na końcu swojej trasy przy Lubartowskiej i rondzie Dmowskiego (nałożenie do ok. 2 m przez 1,5-2 s, tak samo jak przed zmianą, G-2326); wcześniej część tych aut tam nie dojeżdżała. Do osobnego glitcha.
Zator na rondzie Dmowskiego był i jest: ponad 40 s w 3 z 14 ziaren przed, w 5 po (`rondo-*.txt`).

Dowód: `traffic-turns-on` pada na starych kaflach. Mutacje: 4 przeżywają, żadna nie jest progiem (`S/skrety-mut3`).
Sceny w 8 plikach testów dostały inną minutę, ziarno albo punkt, bo rozkłady się przesunęły; progi bez zmian.

Złote ślady: 25 zmian. Trasa ze skrętem jest dłuższa o łuk 7-12 m, więc rozkład jazdy i liczba aut są inne; w PIT na Grafa trzeci radiowóz jedzie innym łącznikiem. Nowy kod na starych kaflach daje stare wartości. Scena objazdu wraku przesunięta z 400 na 360 m tej samej trasy, gdzie auto nadal wrak objeżdża.
Koszt kroku z kontroli: średnio 2,23 → 2,38 ms. Zostaje: na Cerkiewnej przy al. Tysiąclecia radiowóz na wezwaniu potrafi zderzyć się ze skręcającym autem i stać z nim, dopóki Seki patrzy (G-2328). Nie sprawdzono: wyglądu w przeglądarce, zakazów skrętu (w `data/osm` ich nie ma).

Naprawia: G-2288, G-2320

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
