async function x(){
const meta = {
  name: 'tulow-ostatnia',
  description: 'Tułów: ostatnia wąska poprawka po kontroli (prawdziwe liczby, dwa brakujące testy, film kurtki) bez zmiany ruchu, potem kontrola tylko tego',
  phases: [{ title: 'Poprawka' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/tulow'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
let uwagi = [], r = '', k = null
for (let i = 1; i <= 2; i++) {
  r = await agent(`Dokończ gałąź feat/tulow-z-klipow (gra Seki Senshi, G-2110) w worktree ${W}. Zasady: ${S}/brief-rules.md, mutacje: ${S}/mutacje-ci.md. Wynik ostatniej kontroli kodu: ${S}/tulow-kontrola2.json (przeczytaj całość), jej sondy: ${S}/v-tulow3, opis PR: ${S}/pr-tulow.md.

Zakres jest zamknięty, RUCH I OBRAZ BEZ ZMIAN: użytkownik przyjął ruch, więc nie zmieniasz kątów, dopasowania rąk ani geometrii. Kolejność ustawiania płci chodu w \`fitUpper\` zostaje, będzie osobnym wpisem w rejestrze.
1. Uwagi 0 i 2: \`packages/engine/test/arm-clip.test.ts\` czyta dłoń w ciele w każdej klatce kroku (1/60 s) i obejmuje \`ganger\`, \`fixer\` i \`ripperdoc\`. Dla tej trójki próg w chodzie wynika z Twojego pomiaru i jest opisany jako znana wada (dopasowanie liczone na klipie kobiet), reszta ma 0. Jeśli przy gęstszym czytaniu wyjdzie coś u kogoś jeszcze, zapisz prawdziwą liczbę, niczego nie ukrywaj. Każdy przypadek ma się mieścić w połowie limitu czasu, w razie potrzeby osobne przypadki it.each.
2. Uwaga 3: test, że postać z plecakiem rysuje dokładnie jeden plecak (filtr \`bag\` w model-dress.ts); pada po usunięciu filtra.
3. Uwaga 4 i 6: zdanie o płynnym przejściu przy lekkiej ranie i chodzie tyłem po skosie oraz poprawione liczby w opisie PR i w ADR-0090. W tabeli „Pomiary rąk” prawdziwe zakresy, z podaniem, kogo objął pomiar. Przejrzyj cały opis PR: każda liczba ma mieć źródło w pliku pomiaru; czego nie umiesz potwierdzić, usuń.
4. Uwaga 5: testy tylko tam, gdzie dają się dopisać krótko do istniejących plików; resztę wymień w opisie jako nieobjętą testem. Zbędnego \`hasBag\` w arms-free.ts nie ruszaj, wymień.
5. Film dla użytkownika: Seki i gangster w zielonej kurtce \`hebi_jacket\`, chód i bieg, z boku skosem i od przodu, po lewej dzisiejszy main, po prawej gałąź, ta sama faza kroku; 12-20 s, H.264 yuv420p, podpisy po polsku („dziś” i „po zmianie”), do 8 MB: ${S}/tulow-dom2/kurtka-porownanie.mp4. Narzędzie: tools/character-preview (podglad:postac, src/film.ts). Obejrzyj klatki przed oddaniem i napisz uczciwie, co widać.
Zmiana dotyczy testów, dokumentacji i opisu, więc wystarczą: testy zmienionych plików, typecheck, lint, code-health, mutacje dopisane do docs/mutacje i puszczone --ci tylko dla nowych. Pełnych bramek nie powtarzaj, jeśli nie zmienisz kodu produkcyjnego. Małe commity z zakończeniem z ${S}/stopka.txt, bez pusha gałęzi. Ciężkie polecenia przez /home/user/bin/seki-heavy (timeout w środku), VITEST_MAX_WORKERS=2.${i > 1 ? `\n\nTo druga runda. Popraw uwagi kontroli:\n- ${uwagi.join('\n- ')}` : ''}

Oddaj raport do 1200 znaków po polsku: commity, liczby, co sprawdzone i czego nie.`, { label: `poprawka ${i}`, phase: 'Poprawka' })
  k = await agent(`Sprawdź niezależnie ostatnią wąską poprawkę gałęzi feat/tulow-z-klipow (gra Seki Senshi) w ${W}. Baza: c6bd5ead3, przyjęta przez poprzednią kontrolę poza uwagami z ${S}/tulow-kontrola2.json. Sprawdzasz TYLKO różnicę od c6bd5ead3 i to, czy dwie uwagi blokujące są zamknięte; reszty gałęzi nie oceniasz od nowa.
(1) git diff c6bd5ead3..HEAD: czy w packages/*/src nie zmienił się ruch ani geometria; (2) własny pomiar dłoni w ciele w każdej klatce chodu dla ganger, fixer, ripperdoc i dwóch innych postaci (sondy w ${S}/v-tulow3) wobec liczb w ${S}/pr-tulow.md; (3) usuń filtr \`bag\` w model-dress.ts na własnej kopii: nowy test ma paść; (4) wylosuj osiem innych liczb z opisu PR i znajdź ich źródło w plikach pomiaru; (5) testy zmienionych plików, czas każdego przypadku do połowy limitu; (6) obejrzyj klatki filmu ${S}/tulow-dom2/kurtka-porownanie.mp4: czy strony „dziś” i „po zmianie” naprawdę pochodzą z main i z gałęzi, czy faza kroku jest ta sama i czy nie widać przebić. Pracuj na własnym worktree, worktree autora nie zmieniaj, nie pushuj, po sobie posprzątaj. przyjete=true, gdy obie uwagi są zamknięte, a różnica nie wnosi nowego błędu. Raport autora: ${r}`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  if (!k || k.przyjete) break
  uwagi = k.uwagi
}
return { r, k }
}
