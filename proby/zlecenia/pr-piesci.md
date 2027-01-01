## Co i dlaczego
Zgłoszenie użytkownika z 1.01: „Zmień sam dźwięk walki na pięści - póki co mają dźwięk ostrza podczas uderzeń” (G-2353).

**Przyczyna:** `MeleeStrike` nie mówił, czym zadano cios, więc każdy odtwarzał zamach z nagrania noża i trafienie z nagrania tasaka, także pięść i kopniak. Cios na gardzie z gołych rąk dzwonił jak garnek.

**Zmiana:** zdarzenie niesie broń ciosu (`look`, jak w `ShotFired`), a `AttackBlocked` znak `bare`, gdy któraś ze stron ma gołe pięści. Pięści i kopniaki, Seki i przeciwników, mają trzy własne dźwięki: `swing-fist`, `impact-fist` (cztery nagrania na zmianę) i `block-fist`. Nagrania CC0 z OpenGameArt: „37 hits/punches” (Independent.nu) i „Swishes Sound Pack” (artisticdude), 46 KB, opisane w README i w napisach.

Bez zmian: dźwięki ostrza i pałki, dzwonek udanego parowania (mówi, że przeciwnik jest ogłuszony), obrażenia, czasy ciosów, złoty hash, schemat zapisu.

## Sprawdzone
- Testy zdarzeń i dźwięków: pięść Seki i cudza, kopniak, pałka, garda pięści na pałkę i na pięść; żadne nagranie broni nie gra dla pięści.
- Pomiar nagrań: zamach noża ma ponad 90% energii powyżej 2,5 kHz, nowy poniżej 1%. Głośność trafienia w granicach 2 dB od dawnej.

## Nie sprawdzone
Odsłuch w grze i na telefonie; użytkownik dostał próbkę przed i po.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
