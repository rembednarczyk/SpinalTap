from datetime import datetime,timezone
s2='/root/.claude/stan-orkiestratora.md'; s=open(s2).read(); k='- **27.12 00:45: UŻYTKOWNIK ODSZEDŁ'
t=datetime.now(timezone.utc).strftime('%d.%m %H:%M')
s=s.replace(k,f"- **{t}:** MORI #2195 SCALONY (cabd4013f), after-merge b0cxcfptu kończy; usunięte 4 dist-* z 0132-e7. Pięć wyjątków dłoni wisi w G-2254 (zdjąć z poprawką łokcia po pełnym ruchu). #2201 CI biv46bmbr, #2202 CI b67jrs46n + kontrola w32oa0khl. Potem: docs PR, tablica.\n"+k); open(s2,'w').write(s)
