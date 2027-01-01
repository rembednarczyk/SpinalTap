Dla gracza: rano auto dostawcze nie staje na dobre przed posterunkiem Hebi na Grodzkiej. Gdy stoi przed Seki, przechodnie idą dalej obok niego. Kto utknie między autem a donicą, wychodzi przed maskę.

- G-2305: `hebi-grodzka-bridge-2` stoi 0,2 m bliżej środka kręgu (`territory-groups.ts`). Auto potrzebuje 1,755 m od linii, miało 1,65. Skład, siła i reszta grupy bez zmian. Linia auta zostaje, bo jej zmiana ruszała kafle mapy z #2246. `van-posts.test.ts` sprawdza wszystkie stałe miejsca postaci w godzinach dostaw.
- G-2307: kto 1,5 s nie rusza z miejsca, idzie do przodu, a potem na drugą stronę maski (`van-way.ts`).
- G-2306: gdy auto stoi przed Seki ponad 4 s, przechodzień idzie wzdłuż niego w stronę swojej trasy. Auto nadal czeka na Seki.

Pomiar (`S/dostawy-postoje/przed.json`, `po.json`): 20 linii, ziarna 1-12, 240 przejazdów: postoje ponad 20 s 12 → 0, dojechało 228 → 240, dotknięć 0. Seki stoi 100 s, ziarna 1-4: ludzie stojący ponad 20 s 20 → 2 (73 i 74 przejazdy).
Sonda z człowiekiem wstawionym przy masce (`klin-*.jsonl`, 557 ustawień): postoje 116 → 40, w tym 29 tam, gdzie przed zmianą auto jechało (część na Olejnej s 118-124), i jedno dotknięcie na Olejnej s 96. Do wyjaśnienia przed scaleniem.
Dowód: `van-posts` i `van-wedge` padają bez zmiany. Mutacje 60 z 62, dwie nic nie zmieniają (`S/dostawy-postoje-mut3`).
Złote ślady i tablice mapy bez zmian.
Nie sprawdzono: kosztu kroku, wyglądu w przeglądarce.

Naprawia: G-2305, G-2306, G-2307

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
