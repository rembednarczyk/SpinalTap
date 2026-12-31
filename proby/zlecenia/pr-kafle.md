## Co się zmienia
Test `traffic-order.test.ts` sprawdzał trzy kolejności wczytania kafli naraz, w trzech procesach. Na zajętej maszynie przekraczał limit 20 s i zapalił na czerwono przebieg kontrolny `main` po #2226 (na GitHubie trwał 4,9 s). Każda kolejność ma teraz własny przypadek i porównuje się z tym samym wzorcem z całego miasta. Limit i sprawdzane dane bez zmian.

Pomiar przy obciążeniu 9-10: 8,1, 5,6 i 6,3 s na przypadek.

Zmiana tylko w teście, gracz nic nie zobaczy.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
