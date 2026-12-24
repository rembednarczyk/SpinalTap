Weryfikacja zmiany (change-verifier): ADR-0125 etap 4a, NPC bez broni w walce wręcz (pięści gangera z pustym magazynkiem, nowy osiłek hebi_thug). Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a23e3f35a544b665d, gałąź worktree-agent-a23e3f35a544b665d, HEAD c5f77f8d, baza 29f609cb8a6b1c8d85587595244116049730de95. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0125-4a-raport.md, bramki autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0125-4a-gates (lint poprawiony po bramkach w bf44eaaa; orkiestrator puści pełne bramki przed PR-em).
Specyfikacja: ADR-0125 sekcja „Etap 4a (plan, 20.12)” i „Etapy”. Szukaj powodów, by NIE przyjąć:
1. Dowód: mutacje docs/mutacje/adr0125-4a.json (12/12 według autora) z obu stron progów zasięgu 1,2 m i wysokości 1,2 m; puść kilka sam.
2. Jedna ścieżka: meleeWeaponOf (world/bare-fists.ts) w zamachu, trafieniu i gardzie; czy broń biała graczki i NPC z bronią białą działa jak przed zmianą (regresja ADR-0125 E1–E3).
3. Przeładowanie przerywane ciosem: czy NPC nie utyka bez końca w pętli cios–przeładowanie i czy w końcu strzela, gdy Seki odejdzie.
4. Garda NPC na zamach Seki: czy nie daje nieśmiertelności (garda zawsze w górze) i czy cios kończący/powalenie z E3 dalej działa na NPC.
5. Zapis i wczyt w trakcie bijatyki; złoty hash bez zmian według autora, sprawdź.
6. Nowy typ hebi_thug w core: czy nie łamie granic pakietów (ADR-0001), i18n w en i pl.
Decyzje autora do oceny (nie blokują, jeśli zgodne z ADR): cywil nie oddaje, NPC nie paruje, prowokacja w 4b, hebi_thug nierozstawiony.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE z uwagami zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0125-4a.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora; sondy we własnym worktree w scratchpadzie. Limit ok. 15 min.
