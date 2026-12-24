Łańcuchy rzędów słupków z bryłą dla ciał (G-1034). Gracz przechodził między słupkami w 23 z 24 prób.

**Wzorzec:** kolizja pojedynczych prymitywów (box collider) dla cienkiej przeszkody, jak barierki w silnikach gier. W imporcie reguła przecięcia odcinków (segment intersection), jak pasy zebr w tej samej regule rzędów.

- **Bryła łańcucha** (commit z 29.11, scalony z main): cienki pryzmat wzdłuż każdego odcinka, pół szerokości 0,04 m, wysokość do 0,85 m. Trafia tylko do `furnitureProps`, czyli brył symulacji. Indeks mebli tłumu (`solidPrisms`) go nie dostaje: tłum omija meble okręgami, a okręgi 2,7 m wokół słupków zawijały trasę placu krakowskie-2-0-square-1 w pętle. Żadna trasa tłumu nie przecina łańcucha (0 z 1608).
- **Import:** łańcuch nie wisi w poprzek drogi pieszej (`footWays`, kąt ≥ 30°). Ubyło 5 łańcuchów:
  - kładka przy metrze (2484,5; 407,6);
  - trzy na deptaku (266–275; −147…−155), gdzie uciekający przechodzień wahał się przy nowym łańcuchu (G-326);
  - (361,3; −171,5).
  
  Słupki z ich końców ułożyły się w nowe rzędy.
- **Alchemia:** punkty rajdu `raid_east` stały na linii rzędu słupków przy Lubartowskiej; przesunięte 0,9 m na zachód, obok słupa trakcyjnego.
- **Testy:**
  - `bollard-chain-solid.test.ts`: bryła i próba ruchu w poprzek, z obu stron;
  - `tools/osm-import/test/chains-footways.test.ts`: zero łańcuchów w poprzek drogi pieszej; na starej tablicy pada (5).

**Bramki lokalnie:** typecheck, lint, depcheck, `pnpm test:rerun sim app tools core` OK.

**Przegląd kuratora topografii:** w toku, zmiana `props.generated.ts`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
