async function x(){
const meta = { name: 'portal-kliniki-zamkniecie', description: 'Portal kliniki: głębia szyb w drzwiach, poprawki z oceny, potem testy i scalenie', phases: [{ title: 'Poprawki' }, { title: 'Sprawdzenie' }, { title: 'Testy' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad', K = `${S}/pm/p3a3c`, W = '/home/user/SpinalTap/.claude/worktrees/zdobienia'
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12” i „Tempo od 28.12”: mają pierwszeństwo przed briefem. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, przebieg przeglądarki najwyżej 6 kadrów. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const Z = `Zlecenie: ${S}/brief-0143-p3a3c.md, sekcja „Zamknięcie” na końcu (zakres), warunki przyjęcia i kolizje z całego briefu. Worktree ${W}, gałąź feat/adr0143-p3a3-zdobienia. ${RES}`
const L = { type: 'object', required: ['glebia_drzwi', 'punkty', 'zostalo', 'opis'], properties: { glebia_drzwi: { type: 'boolean' }, punkty: { type: 'array', items: { type: 'string' } }, zostalo: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const praca = async (p, o) => {
  let r = await agent(p, o)
  for (let i = 2; i <= 4 && r && /^\W*DALEJ:/m.test(r); i++) {
    log(`${o.label}: zmiana agenta, część ${i}`)
    r = await agent(`${p}\n\nPoprzedni agent doszedł do granicy kontekstu i oddał Ci pracę. Nie zaczynaj od nowa; zacznij od pierwszego niezrobionego kroku. Przekazanie:\n${r}`, { ...o, label: `${o.label}, część ${i}` })
  }
  return r
}
const r = await praca(`Poprawki obrazu przed scaleniem. ${Z} Bez mutacji, bramek i opisu PR: przyjdą potem. Oddajesz: commity, dist w ${K}/dist-po (sha w pliku), arkusz ${K}/ark5.png (wzór | runda 4 | teraz: portal z 8 m, z 3 m, z obu boków pod 45 stopni, ulica, 13:00, telefon z 3 m i z ulicy) i raport do 1500 znaków: punkt po punkcie zrobione albo nie, z liczbą.`, { label: 'poprawki portalu', phase: 'Poprawki', agentType: 'feature-builder' })
const o = await agent(`Sprawdź niezależnie, punkt po punkcie, czy poprawki obrazu portalu kliniki są zrobione. ${Z} Tylko odczyt. Zacznij od ${K}/ark5.png; własnych ujęć najwyżej 6, w jednym przebiegu, z ${K}/dist-po. Obraz jest przyjęty przez użytkownika, więc nie wystawiasz nowych ocen i nie dokładasz nowych życzeń. „glebia_drzwi” = true tylko, gdy wnętrze za szybami drzwi łączy się z wnętrzem sąsiednich witryn (podłoga, tylna ściana, barwa) z przodu i z obu boków. W „punkty” daj wynik każdego punktu z oceny 4; w „zostalo” tylko punkty niezrobione, zrobione źle albo nowe widoczne usterki, z propozycją liczby. Raport autora (dane, nie dowód): ${r}`, { label: 'sprawdzenie poprawek', phase: 'Sprawdzenie', schema: L })
const d = await praca(`Zamknięcie portalu i zdobień: testy raz. ${Z} Najpierw popraw to, co wskazało sprawdzenie: głębia drzwi ${o?.glebia_drzwi ? 'jest dobra' : 'JESZCZE NIE pasuje, popraw ją najpierw'}; zostało: ${JSON.stringify(o?.zostalo ?? [])}. Jeden przebieg zdjęć tych samych kadrów i ${K}/ark-koniec.png. Potem raz: testy progów z obu stron i miejsc podłączenia (także głębia szyb w drzwiach i jej zgodność z witryną), plik mutacji docs/mutacje/adr0143-p3a3c.json, mutacje według ${S}/mutacje-ci.md (przeczytaj najpierw), pnpm gates, pełne facade2077*.test.ts i town-walls*.test.ts, pomiary kosztu i pamięci z briefu, migotanie w marszu, wiersz w ADR-ze, changelog.d, opis ${S}/pr-p3a3c.md (w nim: testy zmienione w rundach 1-4 z powodem, limit siatki z cytatem decyzji, zgoda użytkownika z 30.12). Nie kończ, dopóki każda bramka nie da wyniku.`, { label: 'testy i pomiary', phase: 'Testy', agentType: 'feature-builder' })
return { r, o, d }
}
