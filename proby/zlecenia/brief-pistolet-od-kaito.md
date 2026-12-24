Zadanie: decyzja użytkownika (5.12): gra zaczyna się bez broni, a pistolet Seki dostaje przy pierwszym zleceniu, z klimatyczną linią dialogową. Dziś Unity-9 (12 w magazynku, 48 naboi 9 mm) jest w `starterKit()` (`packages/core/src/items/inventory.ts:76`), w slocie `secondary`.

Miejsce w fabule: pierwsze zlecenie to `m0_first_contract` (`packages/core/src/quest/definitions.ts`), krok `find_fixer`, rozmowa `fixer.first_meeting` w Neon Koi (`packages/narrative/ink/{en,pl}/m0.ink`), która ustawia `met_fixer`. Kaito daje tam zlecenie na kuriera Hebi i tam daje pistolet.

Przeczytaj:
- ADR-0005 (automat questów: struktura w `core`, treść w ink), ADR-0108 (nagrody kroków, `QuestReward`, `when`), ADR-0034 (nagrody przedmiotami, `grantItems` w `packages/sim/src/world/domain-ops.ts`), ADR-0038 (start w klinice, prolog), ADR-0056 (i18n), ADR-0059 (przedmioty, poziomy), ADR-0046 (testy), ADR-0031;
- `docs/pomieszczenia/neon-koi.md`, `docs/pomieszczenia/clinic.md`, `docs/lokacje/deptak-krakowskie.md` (opis prologu; zaktualizuj o pistolet);
- docs/agenci-zasady.md.

Gałąź `feat/start-bez-broni` od origin/main:
`git fetch origin main && git checkout -b feat/start-bez-broni origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina). Nie pushuj.

## Zakres
1. **Najpierw ustal i opisz w raporcie:** kto zakłada, że gracz ma broń od startu (podpowiedzi samouczka o celowaniu i strzelaniu, HUD amunicji, ręce FPP, dobycie broni bez broni, testy sesji w `packages/app/test`, testy sim, e2e: `smoke-play`, `fpp-hands`, celowanie, walka, `hud-layout`, `touch-layout`), co się dzieje, gdy gracz bez broni naciska dobycie lub strzał, oraz czy przed `met_fixer` gracz może trafić na walkę (spotkania i zdarzenia ulicy ruszają dopiero po `met_fixer`, sprawdź resztę: przestępstwa, Hebi przy klinice, policja).
2. **Start bez broni:** `starterKit()` bez Unity-9 i bez naboi 9 mm (kurtka, spodnie, apteczka zostają). Opis Unity-9 w katalogach przestaje mówić „pistolet, z którym się obudziłaś”: ten sam przedmiot wypada też z Hebi, więc opis ogólny, np. EN „Cheap, common and stubborn: it doesn't jam. Accurate and predictable.”, PL „Tani, pospolity i uparty: nie zacina się. Celny i przewidywalny.” (polski katalog zmieniasz tu świadomie, bo zmienia się treść, nie tłumaczenie).
3. **Pistolet przy pierwszym zleceniu, jako dane questa:** nagroda kroku `find_fixer` (wypłacana, gdy rozmowa ustawi `met_fixer`): Unity-9 z pełnym magazynkiem (12) i 48 naboi 9 mm, założony do pustego slotu `secondary`. `RewardItem` zna dziś tylko stosy, więc dodaj rodzaj nagrody na egzemplarz (broń z nabojami w magazynku, plus naboje do sakwy) albo uzasadnij inny sposób; zmiana typu w `core/quest` to kontrakt, opisz go krótko jako dopisek do ADR-0108. Zdarzenie `ItemAdded` jak przy innych nagrodach, żeby HUD pokazał nowy przedmiot.
4. **Zapisy:** stare zapisy sprzed `met_fixer` mają już pistolet ze startu. Nie dawaj im drugiego: albo nagroda pomija broń, gdy gracz ma już Unity-9, albo migracja. Wybierz wariant bez zmiany `SAVE_SCHEMA_VERSION`, jeśli się da (etap 3 ADR-0116 planuje v55 i nie chcemy kolizji numerów); jeśli migracja jest konieczna, podbij wersję z migracją i testem i dopisz jedną linię w ADR-0116 o przesunięciu numeru.
5. **Dialog (ink, oba języki, `packages/narrative/ink/{en,pl}/m0.ink`, `first_meeting`):** po zdaniu „Zdejmij go. Ma ochronę…”, przed „Potem wróć tutaj…” (przenieś to zdanie na koniec), wstaw:

PL:
```
Kaito sięga pod ladę i kładzie przed tobą pistolet zawinięty w barową ścierkę. Rękojeść oklejona taśmą, na zamku ktoś wydrapał rząd kresek.
KAITO: Unity-9. Nic pięknego, ale się nie zacina. Tego nie powiem o większości ludzi w tym barze.
KAITO: Poprzedni właściciel też był mi winien. Spłacił. Nie pytaj czym.
KAITO: Dopisuję do długu. Magazynek pełny, do tego pudełko naboi. Kule też liczę.
* [Weź broń. #tone:main]
    SEKI: Leży w dłoni, jakby pamiętała moją rękę.
    KAITO: Może pamięta. W tym mieście wszystko kiedyś do kogoś należało.
* [Do długu? Serio? #tone:main]
    SEKI: Dopisujesz mi do długu pistolet, którym mam ten dług spłacić?
    KAITO: Witaj w Lublinie. Tu nawet kula pracuje na procent.
- KAITO: Potem wróć tutaj, do Neon Koi. Będę przy ladzie.
```

EN:
```
Kaito reaches under the counter and sets a pistol in front of you, wrapped in a bar rag. Tape on the grip, a row of tally marks scratched into the slide.
KAITO: Unity-9. Nothing pretty, but it doesn't jam. I can't say that about most people in this bar.
KAITO: The last owner owed me too. He paid up. Don't ask with what.
KAITO: It goes on your tab. Full mag, plus a box of rounds. I count the bullets too.
* [Take the gun. #tone:main]
    SEKI: It sits in my hand like it remembers me.
    KAITO: Maybe it does. Everything in this city belonged to someone once.
* [On my tab? Really? #tone:main]
    SEKI: You're putting the gun I'm supposed to pay you back with on my tab?
    KAITO: Welcome to Lublin. Even bullets here work on interest.
- KAITO: Then come back here, to the Neon Koi. I'll be at the bar.
```
Pierwszy wybór łączy się z późniejszym „Pamiętam, jak się strzela. Nie pamiętam skąd” (`payday`); nie zmieniaj tamtej sceny. Sprawdź, że oba wybory dochodzą do `set_flag("met_fixer")`, że skrypty ink się kompilują i przechodzą testy narracji (zgodność gałęzi en i pl). Drobne poprawki brzmienia wolno, sens i kolejność zostają.
6. **Samouczek i HUD:** podpowiedzi o broni (dobycie, celowanie, przeładowanie) dopiero po otrzymaniu pistoletu; bez broni dobycie i strzał nic nie robią i nie sypią błędów. HUD amunicji bez broni jak przy schowanej broni albo pusty, bez „0/0” z zerem przez cały prolog (sprawdź, co jest dziś przy pustym slocie).
7. **Testy, które zakładały broń od startu:** napraw jawnie (pomocnik testu dający pistolet albo przejście `met_fixer`), nie wyłączaj i nie pomijaj testów. E2e, które strzelają od startu, dostają ten sam pomocnik.

## Testy i wzorce
- Testy, które padają bez zmiany: nowa gra ma pusty `secondary`, zero naboi 9 mm i brak broni w torbie; po rozmowie `fixer.first_meeting` (test sesji bez renderera, ADR-0046, wzór: test prologu z G-034 w archiwum glitchy) gracz ma Unity-9 w `secondary`, 12 w magazynku i 48 w sakwie, raz (drugi przebieg ewaluacji questa nie daje drugiego); zapis sprzed `met_fixer` z pistoletem ze startu po rozmowie ma jeden pistolet.
- Test narracji: oba wybory w obu językach prowadzą do `met_fixer`; nowe linie są w obu plikach.
- Symulacja się zmienia (ekwipunek startowy). Złoty hash podłogi w `packages/sim/test/determinism.test.ts` tylko ręcznie (`vitest -u`), jeśli się zmieni, z nazwą reguły w commicie. Przebieg Lublina: opisz, co się zmieniło; test dwóch równych przebiegów zielony.
- Wzorce: nagroda jako dane kroku questa (ADR-0005, ADR-0108; Type Object, Nystrom), w projektowaniu gier „gated progression” i oswajanie mechaniki dopiero wtedy, gdy fabuła daje narzędzie (np. pierwsza broń dana przez zleceniodawcę w prologu). Różnice opisz w dopisku do ADR-0108.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy core, sim, narrative, app, ui, persistence; `pnpm exec vitest run tools/code-health`; skan i18n (`tools/i18n-scan`) bez nowych polskich literałów poza katalogami.
- `hashes:check` (złoty hash tylko ręcznie, jak wyżej).
- e2e lokalnie najwyżej jeden spec zmiany (ten, który strzela od startu, po poprawce); pełne e2e w CI.
- Każdy nowy test poniżej ok. 5 s.
- Plik w `changelog.d/` (zmiana widoczna dla gracza).

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Repo nie ma konfiguracji formatera: nie puszczaj prettiera z domyślną szerokością, formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pistolet-raport.md:
- kto zakładał broń od startu i co z tym zrobiono;
- wybrany sposób nagrody i zapisów, odrzucone warianty;
- ostateczny tekst dialogu (en i pl), jeśli różni się od briefu;
- złoty hash i przebieg Lublina;
- testy i sondy;
- czego nie sprawdzono;
- gałąź i SHA.
