# Radiowóz przy przeszkodzie: domknięcie rodziny drobnych zderzeń (G-2203, G-2234, G-2235, G-2232, G-2233, G-2271, G-2272)
Zasady: S/brief-rules.md, umiejętność glitch-triage, wpisy grepem w docs/glitches.md (sekcja „### G-NNNN”, łącznie z dopiskami). S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz, gałąź fix/radiowoz-domkniecie od origin/main. Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA (sama symulacja, bez zdjęć i przeglądarki).

## Stan
Poprzednie poprawki: #2175 (objazd wraku), #2181 (mijanie osobówki na końcu pasa), #2209 (cofanie, zawracanie, pchnięcia Seki). Kod: `packages/sim/src/world/police-{beside,turn,stages}.ts` i sąsiednie `police-*.ts`. Dawna próba dla szerszego auta: S/rad7/proba-szersze.patch (nie weszła, przeczytaj, czemu). Wycofana próba: pełzanie 1 m/s przy 0,12 m odstępu dała 2 zderzenia w 117 ustawieniach.

## Kolejność i zakres (osobny commit, test i dowód na glitch)
1. Zacznij od **jednego pomiaru wszystkich miejsc** z siedmiu wpisów (te same ustawienia i ziarna, które podają wpisy), wynik w pliku S/radiowoz/przed.json. Ten sam skrypt mierzy „po”.
2. **G-2232 z G-2203:** goBy liczy odstęp od linii, a wóz jest od niej odsunięty do 0,3 m i znosi go pochyłość jezdni do 0,25 m. Licz z położenia wozu, nie z linii, po obu stronach (mijane auto i pas z naprzeciwka). Potem szersze auto (połowa szerokości od 0,975 m) na Słowikowskiego S 20 i przy powrocie (896;625).
3. **G-2272:** łączna granica cofania na jedno wezwanie i odczyt mapy za wozem (ściany, auta), test warunków hunt przy backUp i sweepClear.
4. **G-2271, G-2233, G-2234, G-2235:** sprawdź, ile z nich znika po punktach 2 i 3, i napraw resztę wspólną przyczyną: obrys wozu w zawracaniu i cofaniu wobec słupka, auta z naprzeciwka i stojącej Seki.
Nie dokładaj wyjątków dla jednego miejsca ani osobnego trybu jazdy. Jeżeli reszta któregoś glitcha wymagałaby nowego mechanizmu, zostaw ją z liczbą i zdaniem, co by było potrzebne. To już czwarta runda tej rodziny, więc wolno oddać częściowo; nie wolno pogorszyć dojazdów.

## Warunki przyjęcia
- Uderzenia ponad 2 kJ w miejscach z wpisów: 0. Wezwania na Słowikowskiego: 8 z 8 dojeżdża.
- Pchnięcia Seki ponad 0,3 m: mniej niż 21 ze 104 (ustawienia, w których sonda stawia Seki w bryle wozu, policz osobno).
- Czas dojazdu na wezwania i w pościgu nie rośnie średnio o więcej niż 3 %, żadne dziś udane wezwanie nie przestaje się udawać (cały zestaw wezwań z testów i sond #2209).
- Złote ślady: `police-unit-golden`, `traffic-golden`, `determinism`. Nie wpisujesz ich, podajesz wartości i przyczynę.
- Zatrzymana w kajdankach, auta G-1851 i G-1869 poza zakresem, zachowanie policji wobec gracza się nie zmienia.
- `pnpm mutate --auto-linie --base origin/main --ci` przed oddaniem (S/mutacje-ci.md).

## Kolizje
`dostawcze` (#2226, zaraz wejdzie) zmienia linie dostaw w traffic-net i `lane-clear`, po których jeżdżą też radiowozy w pościgu: gdy wejdzie do main przed oddaniem, scal main i powtórz pomiar. Nikt inny nie pracuje w `packages/sim/src/world/police-*`. Rejestru nie edytujesz.
