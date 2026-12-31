async function x(){
const meta = {
  name: "kontrola-flory-3",
  description: "Trzecia, wąska kontrola PR 2238: dopisane testy drzew, krzewów i żywopłotów",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
const k = await agent(`Zweryfikuj niezależnie PR #2238 repozytorium rembednarczyk/SpinalTap (ADR-0143 P3g, część pierwsza: generator flory). S = ${S}.
Zasady: przeczytaj S/brief-rules.md i docs/agenci-kroki/bramki.md. Worktree zmiany: /home/user/SpinalTap/.claude/worktrees/drzewa (gałąź feat/adr0143-drzewa, HEAD 79af3b4fb; tylko czytaj, niczego w nim nie zmieniaj). Jeśli musisz mutować kod, zrób własny worktree w S i po sobie go usuń (pełna ścieżka). Baza: origin/main.
Opis PR: S/pr-flora.md. Decyzja w ADR-0143, sekcja „P3g, część pierwsza”. Zmiana działa tylko w pełnym wyglądzie (?look=full) i nie na jakości low, poza trzema drzewami przy klinice.
To trzecia, wąska kontrola: tylko commit 79af3b4fb (git diff e6ec86df4..HEAD). Druga nie znalazła błędów w grze, odrzuciła zmianę za brak testów w czterech miejscach (podwójne rysowanie; wygląd z daleka; krzew w liściach do ziemi; grubość pnia). Jej wyniki: S/v2-flora-*.txt, sondy S/v2-flora-sondy. Autor puścił 12 mutacji z jej listy (S/mut-flora3.py), wszystkie padają. Sprawdź:
1. Czy nowe testy zamykają te cztery braki, bez progów na styk i bez testów, które przechodzą przypadkiem. Kilka własnych mutacji innych niż w S/mut-flora3.py.
2. Zmiana kodu gry w tym commicie (plants-grown.ts): rdzeń żywopłotu od końca do końca odcinka (czy sąsiednie odcinki nie migoczą na wspólnej ścianie i czy koniec wolnego żywopłotu ma nadal liście), pędy krzewu skrócone do kopuły (czy nie ma pędów wykrzywionych ani zagiętych), 215 liści na rdzeniu (limit trójkątów krzewu 2500, suma w opisie PR S/pr-flora.md).
3. Poprawki tekstu z drugiej kontroli w ADR-0143 i w opisie PR.
Zdjęcia: S/drzewa-gen/zdj7/{przed,po} (log S/drzewa-gen/zdj7.log, ok. 15 min; przed = e6ec86df4). Najwyżej jeden proces testów naraz. CI czytaj z GitHuba. Niczego nie wypychaj, nie edytuj rejestru. Odrzuć tylko za błąd widoczny w grze albo za test, który nie pilnuje tego, co obiecuje.
Oddaj: przyjete, uwagi (najważniejsze pierwsze, z miejscem w kodzie i liczbą), poprawki_tekstu, sprawdzone, niesprawdzone.`, {
  label: 'kontrola flory', phase: 'Kontrola', agentType: 'change-verifier',
  schema: { type: 'object', properties: {
    przyjete: { type: 'boolean' },
    uwagi: { type: 'array', items: { type: 'string' } },
    poprawki_tekstu: { type: 'array', items: { type: 'object', properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } }, required: ['plik', 'jest', 'ma_byc'] } },
    sprawdzone: { type: 'string' }, niesprawdzone: { type: 'string' },
  }, required: ['przyjete', 'uwagi', 'sprawdzone', 'niesprawdzone'] },
})
return k
}
