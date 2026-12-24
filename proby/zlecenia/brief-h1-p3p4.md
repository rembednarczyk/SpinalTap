# H1 P3 i P4: paczka czterech glitchy wczytywania (G-1520, G-1990, G-1993, G-1994)
Zasady: brief-rules.md (ten sam katalog). Plan: docs/plany/plan-h1-reset-22-12.md, wiersze P3 i P4, akapity pod tabelą, linie 67-70 i 86, §5-7. Numery linii w planie są z 22.12, sprawdź je na dzisiejszym main. Wpisy: grep po G-NNN w docs/glitches.md.
Worktree: /home/user/SpinalTap/.claude/worktrees/h1-p3p4, gałąź fix/h1-p3p4-wczytywanie, od świeżego origin/main (git worktree add z /home/user/SpinalTap, potem `pnpm install --offline --frozen-lockfile`).

- **P3, G-1520:** po wczytaniu pościgu wraca czerwona poświata. Rodzaj `heat` w `EffectDescriptor`, zdarzenie i wczytanie idą przez `RenderPort.playEffect`, po wczytaniu wysyła go `HudSync.reset` jak dopalacz. Wzór testu: overdrive-load-session.test.ts. Każdy pozostały moment (`GameplayFxEvent`) gaśnie sam bez `clear()`, pilnuje tego test silnika. Zmiana portu w core/src/ports: jedno zdanie w ADR, który opisuje te efekty.
- **P4, G-1990, G-1993, G-1994:** wyjście do tytułu i nowa gra są ostateczne. Testy z wolnym portem zapisu: wczytaj, wyjdź, dokończ odczyt, ekran zostaje na tytule; dwa szybkie wczytania dają jedną podmianę; zapis startowy, a w jego trakcie nowa gra; bilet metra ze starej gry; nieudany autozapis starej gry podaje powód, a następny działa. `failed()`, `inFlight = false` i `busy: false` zostają bezwarunkowe.
- Osobny commit z padającym testem na każdy glitch, `docs/mutacje/h1-p3p4.json`, plik w changelog.d (gracz to widzi), bez zmiany schematu zapisu i złotych hashy. Nie dodawaj pól do `Controllers`, `CameraRig` ani `BabylonRenderer`.
- Obraz P3: zrzut albo test, który porównuje poświatę po wczytaniu z poświatą w trakcie gry; jeden zrzut do obejrzenia w $S/h1-p3p4/.
## Kolizje
`feat/adr0143-pelna-moc` (main.tsx, boot-params, babylon-renderer.ts), `proba/ktx2` (renderer-loading.ts, model-library.ts): nie ruszaj tych plików bez potrzeby, a jeśli musisz, podaj to w raporcie.
Nie kończ, dopóki każda bramka nie da wyniku. Opis PR: $S/pr-h1-p3p4.md (linia „Naprawia: G-1520, G-1990, G-1993, G-1994”). $S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
