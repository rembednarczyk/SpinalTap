async function x(){
const meta = {
  name: 'dzwiek-piesci-kontrola',
  description: 'Kontrola nowych dźwięków walki na pięści: czy ostrze i pałka brzmią jak dotąd (G-2353)',
  phases: [{ title: 'Kontrola' }],
}
phase('Kontrola')
const S = '/tmp/claude-0/s/999399459739/scratchpad'
return await agent(`Zweryfikuj PR #2258 (G-2353), worktree /home/user/SpinalTap/.claude/worktrees/piesci, gałąź fix/dzwiek-piesci. Zasady: ${S}/brief-rules.md. Opis: ${S}/pr-piesci.md, wynik mutacji: ${S}/piesci/mut.
Użytkownik: „Zmień sam dźwięk walki na pięści - póki co mają dźwięk ostrza podczas uderzeń”.
Sprawdź: 1) każdą drogę, którą ktoś bije bez broni (Seki, kopnięcie, ciężki cios, osiłek Hebi, strażnik bez amunicji, policjant): czy look i bare są poprawne i czy nikt z bronią białą nie dostaje dźwięku pięści; 2) czy poza dźwiękiem nic się nie zmienia: kolejność i losowość w melee-system, złoty hash, zapis, obrażenia; 3) inne dźwięki ostrza, które mogą zostać w walce na pięści (obalenie, atak z ukrycia, uderzenie w zaparkowane auto, dobycie pięści): wypisz, które to nagrania; 4) pliki .ogg (długość, poziom, trzaski na początku i końcu), README, licencje CC0 na stronach źródeł i napisy; 5) grę w przeglądarce: w walce na pięści wczytują i grają się nowe pliki (wystarczy podsłuch audio.play albo żądań), a z pałką i ostrzem dawne.
Nie edytuj kodu. Najwyżej 15 minut, VITEST_MAX_WORKERS=1, ciężkie przebiegi przez /home/user/bin/seki-heavy. CI liczy GitHub, nie powtarzaj go.`, {
  agentType: 'change-verifier', label: 'kontrola dźwięku pięści',
  schema: { type: 'object', properties: { przyjete: { type: 'boolean' }, powod: { type: 'string' }, blokuje: { type: 'array', items: { type: 'string' } }, drobne: { type: 'array', items: { type: 'string' } }, niesprawdzone: { type: 'array', items: { type: 'string' } } }, required: ['przyjete', 'powod', 'blokuje', 'drobne', 'niesprawdzone'] },
})
}
