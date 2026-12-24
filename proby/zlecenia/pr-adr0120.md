ADR-0120 ustala jeden model styku nadwozia auta z gruntem, według którego idą G-1254, G-1256, G-1225 i G-1235 (decyzja użytkownika 12.12). Sam dokument, kod bez zmian.

**Kontekst.** Przepływ podkroku z odnośnikami: zawieszenie, odbój, `groundContacts`, `pushOut`, `block`. Cztery glitche wynikają ze słabości twardego kontaktu punktowego:
- rzadki odczyt gruntu z heurystyką końców (G-1254);
- korekcja na pełną głębokość bez limitu (G-1254, G-1256);
- blok LCP na pozycjach z progiem o trzy rzędy luźniejszym niż w Box2D (G-1256);
- sztywny impuls samotnego narożnika (G-1235).

**Wzorce:**
- granica zachowawcza przed testem dokładnym (Ericson rozdz. 4) i maximum mipmaps (Tevs i in. 2008);
- soft step Box2D v3 i ERP/CFM z ODE;
- warunek bloku, pozycje punkt po punkcie i `b2_maxLinearCorrection` z Box2D v2.4;
- kontakt spekulacyjny jako sonda porównawcza.

**Propozycja:**
- `CarGround.highestIn` (maksimum w prostokącie, port zostaje w `sim`) i przejście poziomu bryły w dół;
- próg uwarunkowania 1000 z regułą pary przeciwnej;
- limit korekcji 0,2 m;
- miękki kontakt nadwozia z częstością z sondy.

**Etapy:** E1 G-1254, E2 G-1256 i test k12, E3 G-1225, E4 G-1235. Każdy etap to osobny PR z testem przyjęcia i mutacjami. Żaden nie zmienia złotego hasha determinism ani wersji zapisu.

**Do decyzji:** 8 pytań z wariantami i rekomendacją w sekcji „Pytania do użytkownika”.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
