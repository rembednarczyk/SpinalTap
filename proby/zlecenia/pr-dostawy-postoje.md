Dla gracza: rano auto dostawcze nie staje na dobre przed posterunkiem Hebi na Grodzkiej. Gdy stoi przed Seki, przechodnie idą dalej obok niego.

- G-2305: `hebi-grodzka-bridge-2` stoi 0,2 m bliżej środka kręgu (`territory-groups.ts`). Skład, siła i reszta grupy bez zmian.
- G-2307: kto 1,5 s nie rusza z miejsca, idzie do przodu, a potem na drugą stronę maski (`van-way.ts`).
- G-2306: gdy auto stoi przed Seki ponad 4 s, przechodzień obchodzi auto razem z nią krótszą stroną i wraca na trasę za nimi (`van-round.ts`). Gdy drogę zamyka mebel, idzie tuż przy aucie, potem drugą stroną. Auto nadal czeka na Seki.

Pomiar sprzed obchodzenia (jazda i klin bez zmian w logice): 20 linii, ziarna 1-12, 240 przejazdów: postoje ponad 20 s 12 → 0, dojechało 228 → 240, dotknięć 0 (`S/dostawy-postoje/po.json`).
Pomiar teraz: Seki 1,2 m przed maską przez 120 s, 122 ustawienia, ziarna 31 i 32, main → teraz: stoi ponad 10 s 53 → 0, przy aucie ponad 20 s 51 → 9, najdłużej 34 s, ponad 3 zawrócenia 0 → 2 (Krakowskie s 110) (`S/dpost-r2/{w-main,k}-{31,32}.jsonl`).
Człowiek wstawiony przy masce, 557 ustawień (`k2-wynik.txt`): postoje ponad 20 s 118 → 6, żadnego nowego, dotknięć 0; przejazd 9 m nieskończony w 40 s 195 → 79, żadnego nowego.
Zostaje (osobny glitch, jest też na main): gdy ktoś napiera na tył auta, auto pełznie lub stoi (`lookAhead` w `traffic-yield.ts`).
Dowód: `van-posts` i `van-wedge` padają bez zmiany, test krążenia pada też na poprzedniej wersji (ziarna 21, 22, 23). Mutacje 119 z 125, sześć nic nie zmienia (`S/dostawy-postoje-mut5`). Złote ślady bez zmian.
Koszt kroku przy aucie stojącym przed Seki (Krakowskie s 425,5, ziarna 21-23, dwa przebiegi na przemian): mediana 481-641 µs, na main 477-628 µs (`S/v2-dpost-koszt.jsonl`). Nie sprawdzono: wyglądu w przeglądarce.

Naprawia: G-2305, G-2306, G-2307

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
