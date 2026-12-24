Zadanie: ADR-0116 etap 1, kontrakty i fizyka zawisu (`core`, `sim`). ADR-0116 jest przyjęty przez użytkownika („Przyjmuję całość”, 4.12) i scalony na main (#1370, c181616c).

Przeczytaj:
- ADR-0116 w całości, zwłaszcza §1–§2, §8 (testy) i „Etapy”, punkt 1;
- ADR-0097 (pojazd gracza, `VehicleSpec`, podkroki);
- docs/agenci-zasady.md.

Prototyp autora ADR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hovercar-adr-proto/hover-proto.test.ts. Pomiary: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hovercar-adr-pomiary.txt.

Źródło fizyki to PodRcr (/home/user/podrcr, tylko do odczytu): `src/physics/HoverModel.ts` i `PodDynamics.ts`.

Gałąź `feat/hover-e1-fizyka` od origin/main:
`git fetch origin main && git checkout -b feat/hover-e1-fizyka origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj.

## Zakres (tylko etap 1)
- **`core`:**
  - wartość `VehicleModel` `tessen-hover`;
  - `BodySpec` i `HoverSpec` według §1 ADR. To zmiana kontraktu w obszarze Architekta, ADR ją dopuszcza;
  - wpisy we wszystkich `Record<VehicleModel, …>`; TypeScript wskaże miejsca;
  - `DriveInput` bez zmian.
- **`sim`:**
  - komponent napędu i `hover.ts`: repulsor jako promień w miejscu koła;
  - regulator PD z kompensacją ciężaru, 1,2 Hz, 0,6 tłumienia krytycznego;
  - zawis 0,6 m, zasięg 1,8 m, powyżej lot po paraboli, twarde lądowanie;
  - nasycone tarcie anizotropowe zamiast Pacejki, mały przechył do środka łuku;
  - hamulec ręczny jako hamulec powietrzny;
  - wspomagania jak w ADR-0097;
  - podkroki jak auto;
  - grunt przez `groundAt` / `driveHeightAt`, kolizje z `SolidIndex` jak auto.
- Determinizm: bez `Math.random`, `Date.now` i `performance.now`, bez `any`. Złote hashe bez zmian, bo nic w świecie nie używa jeszcze `tessen-hover`.
- **Bez wyglądu, bez NPC, bez przejęcia i bez zapisu.** To etapy 2–6. Jeśli do testów potrzebujesz postawić radiowóz w świecie, rób to tylko w testach albo na podłodze testowej, nie w treści `lublin`.
- Ustal, czym w `driveHeightAt` jest wysokość nad Bystrzycą (lustro wody z NMT czy dno). ADR zostawił to niesprawdzone (pytanie 7: radiowóz unosi się nad wodą). Wynik zapisz w sekcji „Wykonanie (etap 1)”.

## Testy (§8 ADR) i dowody
- Na podłodze testowej sprawdź:
  - zawis w spoczynku;
  - przyspieszenie 0–100 km/h;
  - hamowanie ze 100 km/h;
  - zakręt ze wspomaganiem i bez niego;
  - krawężnik, schody, rampę 12% i uskok 3 m;
  - lot po paraboli i twarde lądowanie;
  - prędkość maksymalną w zakresie 190–220 km/h (pytanie 9).
- Dwa przebiegi muszą być bajt w bajt równe.
- Zmierz koszt kroku zawisu na podłodze Lublina (pytania o grunt w prawdziwym mieście), nie tylko na płaskiej podłodze. Bramka ADR: koszt kroku zawisu nie wyższy niż koszt kroku auta.
- Testy szybkie, każdy nowy lokalnie poniżej ok. 5 s.

## Wzorce
- Raycast vehicle (Bullet), w którym repulsor zastępuje koło.
- Regulator PD zawisu z kompensacją ciężaru (PodRcr `HoverModel`).
- Tarcie anizotropowe.

Różnice od PodRcr, wraz ze stałymi przed i po dopasowaniu, opisz w ADR-0116 w nowej sekcji „Wykonanie (etap 1)”.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy core, sim i app.
- `pnpm exec vitest run tools/code-health`, limity 500 i 120 linii.
- `hashes:check`; złoty hash podłogi bez zmian; test dwóch równych przebiegów Lublina.
- Skan glitchy bez nowych miejsc.

## Commity i raport
Commity: Conventional Commits po polsku, bez prefiksu `wip`, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Nie zmieniaj niczego w /home/user/podrcr.

Raport po polsku:
- liczby z testów: osiągi, koszt kroku na podłodze testowej i w Lublinie;
- stałe przed i po dopasowaniu;
- wynik z Bystrzycą;
- czego nie sprawdzono;
- gałąź i SHA.
