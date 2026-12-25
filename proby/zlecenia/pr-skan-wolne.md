Na wolnych maszynach CI skan `sidewalk-surface-patch` trwał do 17,8 s przy limicie 20 s, a `kerb-fit-sparse` do 11,5 s. Limity zostają bez zmian, krótsza jest praca.

- **Profile chodników** (`sidewalk-profile.ts`): punkt w poprzek ulicy jest czytany dopiero wtedy, gdy jest potrzebny. Bok bez chodnika kończy się po 0,5 m, a pas po budynku albo jezdni. Czas z 2,2–2,5 s spadł do 1,65–1,69 s (pięć przebiegów na przemian).
- **Jezdnie bez podanej szerokości** (`FITTED`): odcinek porównuje się tylko z chodnikami w swoim zasięgu, wcześniej z każdym w mieście. Czas z 2,6 s spadł do 1,2 s.

**Sprawdzone:** stary i nowy kod dały na całym mieście identyczne wyniki (33 300 profili, cała lista jezdni). Testy skanów przechodzą, bazy skanów bez zmian, lint i typy czyste.

**Niesprawdzone:** czas na maszynach CI, pokaże go ten PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
