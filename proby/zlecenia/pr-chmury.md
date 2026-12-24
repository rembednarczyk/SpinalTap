Chmury na niebie według pogody (ADR-0112 etap 2b) i poprawka G-1050 (ławice chmur niewidoczne na kopule).

**Wzorzec:** chmury proceduralne z fbm na kopule nieba (rzut kierunku na płaszczyznę, jak w niebach shaderowych typu Inigo Quilez „clouds”), z pokryciem sterowanym progami `smoothstep`, tak jak suwak „coverage” w niebach silników (np. Unreal Volumetric Cloud). Różnica: bez wolumetrii, jedna warstwa 2D w shaderze nieba, bo NPR i telefon.

- `atmosphere.ts`: progi `coverLo`/`coverHi` z `cloudBanks(cloud)`; przy typowym zachmurzeniu (`SKY_CLOUD` 0,85) progi [0,42; 0,62], mniej chmur podnosi progi. Skala uv 1,4 zamiast 0,35 i wyraźniejszy kontrast ławic (przyczyna G-1050 z raportu łowcy: skala, progi powyżej średniej fbm, kontrast).
- `BabylonRenderer.setWeather` woła `atmosphere.setCloud(weather.cloud)`, bez nowej metody fasady (zapadka god objectów).
- Test `packages/engine/test/sky-cloud.test.ts`: progi przy typowym zachmurzeniu i monotoniczność.
- Changelog `2026-11-30-chmury.md`.

**Migawka NPR:** nie aktualizowana lokalnie. Lokalny przebieg pod SwiftShaderem daje przesunięty kadr także dla części bez nieba (beforeAll ponad 90 s jak na main), więc migawka z tej maszyny zaczerwieniłaby CI. Kadr `reference` ma niebo tylko w małym rogu; CI pokaże, czy chmury mieszczą się w tolerancji 2%. Jeśli nie, aktualizacja z obrazu CI.

**Zrzuty pogodnie, pochmurno i burza:** w drodze, dołączę w komentarzu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
