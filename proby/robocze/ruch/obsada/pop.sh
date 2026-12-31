#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
for g in kaito,kurosawa,mori,ume,hana,genzo,ren,fumiko,kenta goro,oyaji,sachiko,tetsu,hideo,mei,sabu,hina,takumi tomo,nobu,koji,daigo,riko,kiku,akane,barman,koi-regular-1 koi-regular-2,salaryman,gull-guard,mika,setsuko,nao,archivist,seki ganger,corpo,ripperdoc,fixer,look1,look2,look3,look4; do
$O/sam.sh timeout 880 env KTO=$g TYLKO=${T:-nowe} V=3.5,1.4 OUT=$O/pop-${g%%,*}.json pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts zz-popr 2>&1 | grep -E " nowe| dzis|rror"; done; echo GOTOWE
