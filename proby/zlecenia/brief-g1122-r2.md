Zadanie: druga runda G-1122 (PR #1408, gałąź `fix/latarnia-na-murku`, HEAD 54d2b4be). Kurator topografii przyjął regułę (latarnia na koronie niskiego murku, murek ciągły), ale cokół wprowadzony w tym PR-ze wygląda jak pudło położone na murku. Naprawiamy to w tym samym PR-ze.

Przeczytaj najpierw (w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad):
- raport autora rundy 1: g1122-raport.md; brief rundy 1: brief-g1122.md;
- przegląd kuratora: k1408-raport.md (uwagi 1–4, proponowane kontrole skanu), zbliżenia topo-k1408-crop-n.png i topo-k1408-crop-s.png, pary topo-k1408-shots/pair/;
- `docs/zasady-lokacji.md` (komiksowy realizm: kształt i proporcje jak w rzeczywistości, bez brył zastępczych; rysunek i bryła o tym samym kształcie), docs/agenci-zasady.md.

Gałąź z origin, nowe commity na wierzchu:
`git fetch origin fix/latarnia-na-murku main && git checkout -b fix/latarnia-na-murku origin/fix/latarnia-na-murku && pnpm install --offline`
Jeśli main poszedł do przodu, scal `git merge -m "..." origin/main` ze stopką (nie `pnpm merge:main`, który nie dodaje stopki). Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina zmieniający meble ulicy per chunk w `packages/sim/src/content/lublin`). Nie pushuj.

## Do naprawy
1. **Cokół (uwaga 1 i 4 kuratora, wada z tego PR-u).** Dziś czapa cokołu ma 0,56–0,78 m na murku grubości 0,30 m, wystaje 0,13–0,24 m poza każde lico bez podparcia, zawsze w kolorze betonu, a kandelabr wielokloszowy stawia na nim jeszcze własny postument (dwa postumenty jeden na drugim). W rzeczywistości latarnia na balustradzie stoi na filarze (pilastrze) w materiale muru, który wyrasta z ziemi jako część balustrady i jest najwyżej trochę szerszy od murku, z cienką czapą. Zrób tak:
   - jedna podstawa, nie dwie: albo filar balustrady w materiale i kolorze murku (szerokość murku + najwyżej kilka cm na stronę, od ziemi do korony, z cienką czapą), na którym stoi latarnia bez własnego postumentu, albo własny postument kandelabra skrócony i osadzony na koronie, bez dodatkowego cokołu; wybierz to, co bliższe prawdziwym latarniom na balustradach schodów pod zamkiem (opisz źródło: zdjęcia, ortofoto, OSM, jeśli dostępne; jeśli nie, typowa balustrada schodów z filarami), uzasadnij;
   - nic nie wystaje poza lico bez podparcia; rysunek NPR i bryła kolizji tego samego kształtu;
   - kontrola skanu `lamp-plinth-overhang` (podstawa latarni na murku wystaje poza lico więcej niż ok. 5 cm albo stoją dwa postumenty jeden na drugim): baza 5 przed poprawką, 0 po.
2. **Mury-zabytki (uwaga 3).** Wyłącz z reguły mury miejskie (`city-wall`) i fundamenty zabytków (np. Fary): latarnia nie staje na zabytku. Kontrola skanu `lamp-on-monument-wall`, baza 0, z testem, który pada, gdy reguła obejmuje zabytek (sonda).
3. **Zasięg przyciągania (uwaga z liczb kuratora).** Raport rundy 1 podawał przesunięcie do ok. 0,38 m, kurator zmierzył do 0,56 m (pastorał 791,7; 201,3), teoretycznie do 0,85 m. Popraw opis w raporcie i w kodzie (komentarz, stała) albo ogranicz zasięg z uzasadnieniem; latarnie z planu i reguł mebli (żadna nie jest węzłem OSM), więc ruch nie odsuwa od OSM.
4. Grobla Zamkowej (uwaga 2: dwa pastorały 0,63–0,70 m od osi murku, tuż poza zasięgiem) zostaje bez zmian w tym PR-ze; opisz w raporcie, a kontrolę `lamp-near-low-wall` (baza 2) dodaj tylko, jeśli jest tania.

## Testy
- Testy rundy 1 zielone. Nowe testy, które padają na 54d2b4be: podstawa latarni na murku nie wystaje poza lico więcej niż ok. 5 cm; jedna podstawa (bez postumentu na cokole); latarnia nie stoi na `city-wall` ani na fundamentach zabytku.
- Zrzuty przed (54d2b4be) i po: schody pod zamkiem z bliska (jak topo-k1408-crop-n) i pastorał (jak k1408-pastoral-bliska); obejrzyj je przed commitem. Jeśli zmienia się migawka NPR, obejrzyj ją.
- Złote hashe, `hashes:check`, skan bez nowych miejsc (`pnpm scan:diff origin/main report`).

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy core, sim, engine; `tools/glitch-scan`; `pnpm exec vitest run tools/code-health`; skan i18n. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem poprawka); każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1122-r2-raport.md: wybrana podstawa z uzasadnieniem i źródłem, kontrole skanu z liczbami przed i po, testy z dowodem, zrzuty przed i po (ścieżki), zasięg przyciągania, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
