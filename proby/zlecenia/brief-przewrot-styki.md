# Zlecenie: przewrót na styku z innymi ruchami (G-2301, G-2302, G-2303, G-2300)

Zasady: `S/brief-rules.md` (S = /tmp/claude-0/s/999399459739/scratchpad). Baza: aktualny origin/main. Praca LEKKA: bez przeglądarki, podgląd areny tylko przez /home/user/bin/seki-heavy z timeout w środku (`S/podglad-zywo.md`). Najpierw `pnpm install --offline --frozen-lockfile`.
Pełne wpisy: `docs/glitches.md` na gałęzi rejestr-1374. Poprzednia zmiana w tym miejscu: #2240 (przejście między klipami po przerwanym przewrocie i osłonie).

Każdy glitch: osobny commit, test, który pada bez poprawki, i pomiar przed i po (największy skok stawu w jednej klatce, głębokość pod ziemią).
1. **G-2302 (sim):** `takedownCandidate` w `packages/sim/src/systems/takedown-system.ts` nie sprawdza przewrotu. W trakcie przewrotu chwytu nie da się zacząć, a podpowiedź chwytu też się nie pokazuje. Po przewrocie działa od pierwszego kroku. Sprawdź tak samo ogłuszenie i twarde lądowanie.
2. **G-2303 (engine):** głowa do 0,39 m pod ziemią w przewrocie po twardym lądowaniu w biegu. Cel: żaden staw głębiej niż w zwykłym przewrocie.
3. **G-2301 (engine):** najpierw ustal, czy gracz może zacząć cios dokładnie w klatce końca przewrotu. Jeśli nie, oddaj dowód i nie zmieniaj kodu. Jeśli tak: skok głowy jak w innych przejściach z #2240, bez opóźnienia ciosu i bez zmiany chwili trafienia.
4. **G-2300 (engine):** potrącenie autem w osłonie przestawia ciało o 0,57 m. Cel: najwyżej tyle, co ze stania (0,13 m), dla Seki, gangera i policjanta.

**Nie wolno:** zmieniać kształtu ruchu rąk i dłoni poza samym przejściem (zgoda użytkownika potrzebna), czasu, długości, okna bez trafień i odnowienia przewrotu, obrażeń ani złotych śladów. Gdy ślad się zmieni: lista wartości i przyczyna w raporcie.
**Sondy:** przewrót przy krawędzi, na schodach i przy ścianie; przewrót → cios, strzał, osłona, skok, chwyt; potrącenie w osłonie z obu stron; 30 i 60 klatek; stary model i modele z generatora.
**Kolizje, nie ruszaj:** seki-gra (model, włosy, ubrania Seki: `renderer/garment*`, `seki*`), cien2 (`npr/toon-*`), dostawy i skręty (`packages/sim` ruch uliczny i przechodnie).
**Oddaj:** opis PR `S/pr-przewrot-styki.md` (ok. 1500 znaków, linia „Naprawia: …”), changelog.d, mutacje z `--auto-linie --base origin/main` (`S/mutacje-ci.md`), raport do 1500 znaków z listą tego, czego nie sprawdzono.
