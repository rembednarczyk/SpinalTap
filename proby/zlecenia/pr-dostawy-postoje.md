Dla gracza: rano auto dostawcze nie staje na dobre przed posterunkiem Hebi na Grodzkiej. Gdy stoi przed Seki, przechodnie idą dalej obok niego. Kto utknie między autem a donicą, wychodzi przed maskę.

- G-2305: `hebi-grodzka-bridge-2` stoi 0,2 m bliżej środka kręgu (`territory-groups.ts`). Skład, siła i reszta grupy bez zmian. `van-posts.test.ts` sprawdza wszystkie stałe miejsca postaci w godzinach dostaw.
- G-2307: kto 1,5 s nie rusza z miejsca, idzie do przodu, a potem na drugą stronę maski (`van-way.ts`).
- G-2306: gdy auto stoi przed Seki ponad 4 s, przechodzień idzie wzdłuż niego w stronę swojej trasy. Auto nadal czeka na Seki.

Pomiar (`S/dostawy-postoje/przed.json`, `po.json`): 20 linii, ziarna 1-12, 240 przejazdów: postoje ponad 20 s 12 → 0, dojechało 228 → 240, dotknięć 0. Seki stoi 100 s, ziarna 1-4: ludzie stojący ponad 20 s 20 → 2 (73 i 74 przejazdy).
Człowiek wstawiony przy masce, 557 ustawień (`k2-wynik.txt`): postoje ponad 20 s 118 → 6, żadnego nowego, dotknięć 0; przejazd 9 m nieskończony w 40 s 195 → 79, żadnego nowego.
Zostaje (osobny glitch, jest też na main): gdy ktoś napiera na tył auta, auto pełznie lub stoi (`lookAhead` w `traffic-yield.ts`). To 74 z tych 79 ustawień i przejazd Grodzka d/0, ziarno 8, s 87-94: 7 m w ok. 140 s.
Koszt kroku bez mierzalnej zmiany: p10 1,25 → 1,26 ms, 6 par na przemian (`koszt-*.txt`).
Dowód: `van-posts` i `van-wedge` padają bez zmiany. Mutacje 60 z 62, dwie nic nie zmieniają (`S/dostawy-postoje-mut3`).
Złote ślady i tablice mapy bez zmian.
Nie sprawdzono: wyglądu w przeglądarce, innych ziaren niż 1 w ustawieniach z wstawionym człowiekiem.

Naprawia: G-2305, G-2306, G-2307

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
