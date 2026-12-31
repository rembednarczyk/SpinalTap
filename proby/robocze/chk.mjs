async function x(){
const meta = {
  name: "druga-kontrola-wiatru",
  description: "Druga kontrola wiatru: czy kreska idzie za liściem i czy poprawki po pierwszej kontroli działają w grze",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
return await agent(`Zweryfikuj niezależnie PR #2243 w repozytorium rembednarczyk/SpinalTap (ADR-0143 P3g-2: wiatr, płynne przejścia, słońce przez liście) i szukaj powodów, by go nie przyjąć. S = ${S}.
Zasady: S/brief-rules.md i docs/agenci-kroki/bramki.md. Worktree zmiany /home/user/SpinalTap/.claude/worktrees/wiatr (tylko czytaj); do mutacji własny worktree w S, usuń go po pracy pełną ścieżką. Baza origin/main (zawiera #2242). Pełne testy liczy CI na PR: przeczytaj wynik, nie powtarzaj bramek. Opis: S/pr-wiatr.md.
To druga kontrola. Pierwsza (wynik: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/tasks/wepwu89qx.output) odrzuciła zmianę; poprawki są w commicie 40d4c8091. Zacznij od nich: a) gl_Position w buforze głębi (sonda w WebGL i kadr gry, kreska przy liściu, siatki bez wiatru co do piksela jak przedtem), b) wiatr zeruje się w grze krokowanej, zdjęcia powtarzalne, c) słońce przez liście w rzuconym cieniu, d) testy podłączeń w leaf-wind-wiring.test.ts. Nie powtarzaj pomiarów, które pierwsza kontrola zrobiła i których poprawki nie dotyczą. Punkty niżej są z pierwszej rundy.
Sprawdź:
1. Wiatr (npr/leaf-wind.ts, leaf-wind-clock.ts, toon-shader-vertex.ts, prop-batch.ts): czy ruszają się wyłącznie liście. Znacznikiem jest długość normalnej między 0,5 a 0,98, a tę samą flagę DRESS_FLAGS mają wszystkie meble ulicy: znajdź meble, których normalna po upieczeniu albo po skali niejednostajnej ma taką długość (zmierz na upieczonych blokach kilku miejsc miasta, także ławki, latarnie, płotki, szyldy, drzewa bez pełnego wyglądu i na low). Czy światło na liściu się nie zmieniło przez krótszą normalną.
2. Bufor głębi i normalnych: podmiana shadera Babylona jest globalna. Czy nie psuje innych scen (podgląd postaci, menu), postaci z kośćmi i instancji; czy uniform wind trafia do każdego programu, także po utracie kontekstu i dla meshy zrobionych później; czy cień drzew zostaje spójny z opisem.
3. Zegar: skok co 20π s, pauza, ekran ładowania, zdjęcia i migawki bez wiatru, deszcz narastający i malejący.
4. Przejście (tile-fade.ts, detail-tiles.ts): brak klatki bez korony i z podwójną, znoszenie bloku w trakcie, skok kamery, wiele kafli naraz, koszt setIndices przy marszu przez gęste miejsce (968; 637), bufor głębi podczas rastra (czy kreska nie rysuje obu wersji).
5. Słońce przez liście: noc bez zmian, krzewy, żywopłoty i liście na ziemi w dzień bez przepalenia.
6. Nagranie: S/drzewa-gen/wiatr3/{skwer,pod}/000..035.png (po poprawce) (deszcz, 12 kl./s), dzień S/drzewa-gen/wiatr2-slonce/*/000.png. Zdjęcia przed i po: S/drzewa-gen/zdj-wiatr/{przed,po} (log S/drzewa-gen/zdj-wiatr.log). Oceń, czy ruch wygląda naturalnie i czy kreska nie miga.
7. Najwyżej 8 własnych mutacji na miejscach, których nie obejmuje docs/mutacje/wiatr-w-lisciach.json.
8. Teksty: ADR-0143, changelog.d, opis PR.
Najwyżej jeden proces testów naraz, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku. Niczego nie wypychaj, nie edytuj rejestru. Odrzuć tylko za błąd widoczny w grze albo test, który nie pilnuje tego, co obiecuje; błędy tekstu wpisz w poprawki_tekstu.`, {
  label: 'kontrola wiatru', phase: 'Kontrola', agentType: 'change-verifier',
  schema: { type: 'object', properties: {
    przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } },
    poprawki_tekstu: { type: 'array', items: { type: 'object', properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } }, required: ['plik', 'jest', 'ma_byc'] } },
    sprawdzone: { type: 'string' }, niesprawdzone: { type: 'string' },
  }, required: ['przyjete', 'uwagi', 'poprawki_tekstu', 'sprawdzone', 'niesprawdzone'] },
})
}
