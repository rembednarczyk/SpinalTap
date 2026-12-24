# Brief: kroki dopasowane do bazowych parametrów postaci (feature-builder)

Prośba użytkownika 13.12: „Dźwięk kroków ma być dopasowany do bazowych parametrów postaci”.
Gałąź: feat/kroki-postaci. Tylko nowe commity, bez amend/reset. Nie pushuj. Testy z korzenia worktree, `pnpm exec` (bez npx). Nie zmieniaj gałęzi w innych worktree. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”. Raport do 2500 znaków.

## Stan dziś (rozpoznanie, sprawdź sam)
- Kroki: engine/src/audio/soundscape-clock.ts:115 → synth-voices.ts:60-70; tempo z footfalls animacji (engine/src/renderer/footfalls.ts) albo FootstepClock (engine/src/audio/footsteps.ts). Głośność tylko z prędkości, wysokość losowa ±0,07, 5 klipów step-concrete (audio-manifest.ts:141).
- Port: core/src/ports/audio-port.ts:30-40 AudioListenerPose {position, yaw, speed, footfalls}, ustawiany w app/src/main.tsx:255. Słychać tylko postać prowadzoną.
- Parametry postaci: core/src/character/stats.ts:43 BASE_STATS (moveSpeed 3.5, armor 2, maxHp); pancerz per strefa core/src/items/armor.ts; modyfikatory moveSpeed z ekwipunku; sprint ×1,7 i skradanie ×0,5 w sim/src/systems/player-control-system.ts:35-37. Masy, wzrostu, obuwia nie ma.

## Cel
1. Profil kroku liczony z bazowych parametrów postaci (bez nowych liczb „z sufitu” w audio): ciężar kroku z pancerza/ekwipunku, tempo i długość kroku z bazowej prędkości chodu, chód/bieg/skradanie z trybu ruchu (nie tylko z prędkości). Jedna czysta funkcja w core albo sim (np. `footstepProfile(stats, gait)`), z testem.
2. Profil dociera do audio przez kontrakt: nowe pole w AudioListenerPose (zmiana portu = ADR albo dopisek do istniejącego ADR-u audio, wpis w docs/decyzje.md). UI nie zna engine ani sim.
3. Audio używa profilu: głośność, wysokość (cięższy niżej), barwa/filtr i odstęp kroków; skradanie wyraźnie cichsze i miękkie, bieg mocniejszy. Bez nowych plików dźwiękowych (podmiana klipów to osobna praca po odsłuchu użytkownika).
4. NPC poza zakresem (dziś nie mają kroków): zapisz jako punkt w backlogu.

## Bramki i dowód
- Testy jednostkowe profilu (lekki vs ciężki pancerz, chód/bieg/skradanie) i mapowania na parametry głosu. Test pada bez zmiany.
- Mutacje w docs/mutacje/kroki-postaci.json, `pnpm mutate` zgodne.
- `pnpm gates` dla dotkniętych pakietów. Złoty hash bez zmian (zmiana nie dotyka symulacji); jeśli by się zmienił, zatrzymaj się i opisz w raporcie.
- changelog.d/ (zmiana słyszalna), i18n nie dotyczy, jeśli brak tekstu.
- Nie dotykaj plików sprzedawców, ogłuszenia i policji.
