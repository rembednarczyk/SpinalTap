## Kroki bohaterki zależą od jej statystyk, ubrania i trybu ruchu

Prośba użytkownika 13.12: dźwięk kroków dopasowany do bazowych parametrów postaci.

**Zmiana:**
- **Kontrakt** (`core/ports/audio-port.ts`): `AudioListenerPose.step?: FootstepProfile` (gait, speed, stride, mass, pace). Dopisek 13.12 do ADR-0013 i wpis w `docs/decyzje.md`.
- **sim** (`presentation/footstep-profile.ts`): czysta funkcja `footstepProfile(stats, worn, gait)`.
  - Prędkość: `moveSpeed` × mnożnik trybu (skradanie z perkiem Prowler, sprint).
  - Kadencja: 171 kroków/min w chodzie. Długość kroku rośnie jak prędkość^0,6.
  - Masa: 1 + średni pancerz ubrań.
  - Tryb ruchu z postawy encji, nie z prędkości.
- **engine** (`audio/footstep-voice.ts`):
  - głośność = masa × tempo;
  - wysokość = 1/√masa;
  - filtr dolnoprzepustowy rośnie z tempem;
  - odstęp kroków = długość kroku / prędkość.
  Bez profilu działa jak dotąd.
- **app:** `main.tsx` przekazuje profil.
- Kroki NPC w backlogu („Później”).

**Liczby (głośność, filtr, kroki/min):**
| Tryb | Głośność | Filtr | Kroki/min |
|---|---|---|---|
| Skradanie | 0,40 → 0,29 | 1,7 kHz | 130 |
| Chód | 0,54 → 0,59 | 6,9 kHz | 171 |
| Sprint | 0,92 → 1,0 | pełne pasmo | 211 |

Pancerz Tessen: masa 1,47, kroki niższe o ok. 17% i głośniejsze.

**Testy:**
- `pnpm dowod`: testy padają bez zmiany i przechodzą z nią.
- Mutacje 12/12.
- Bramki 7/7. Złoty hash i zapis bez zmian.

**Do odsłuchu przez użytkownika:** brzmienie filtra przy skradaniu na nagraniach `step-concrete`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
