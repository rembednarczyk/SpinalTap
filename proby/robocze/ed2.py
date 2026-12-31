import re
D="/home/user/SpinalTap/.claude/worktrees/adr/docs/adr/"
for f,o,w in [("0136-auta-potracaja-seki.md","testy ADR-0118 bez zmian; leżący przed autem rzuconym w zwolnieniu traci tyle HP, co bez niego (G-2102)","testy ADR-0118 bez zmian; testy na luki z G-2102"),
("0136-auta-potracaja-seki.md","i G-2102 z lukami w testach, które wymienia rejestr","i G-2102 (auto rzucone w zwolnieniu mocniej rani leżącego; luki w testach wymienia rejestr)"),
("0116-hovercar-tessen-radiowoz.md","| `systems/crime-system.ts` (`tickHeat`, `runReinforcements`) |","| `systems/crime-system.ts` (`tickHeat`, `runReinforcements`) i pozostałe miejsca z wpisu w rejestrze |")]:
    t=open(D+f,encoding="utf-8").read(); assert t.count(o)==1,o; open(D+f,"w",encoding="utf-8").write(t.replace(o,w))
