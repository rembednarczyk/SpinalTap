p='/root/.claude/stan-orkiestratora.md'
t=open(p).read(); m='- **27.12 00:45: UŻYTKOWNIK ODSZEDŁ'
n="- **27.12 22:58: TUŁÓW, trzecia ocena NIE PRZYJĘTE** (tylko ubrania: Kurosawa bieg przód, skóra uda przez spodnie 11/45 klatek; przechodząca chód tył, białe punkty na spódnicy 20/63; nowe wady z rundy 3, przyczyna przypuszczalnie cloth-under.ts). Ruch 8/8/8/8. Pokazane użytkownikowi, pytanie: jedna wąska runda. NIE zaczynać bez odpowiedzi. HEAD a445828ea. Ciężkie miejsce wolne: ściany p3a3-a po scaleniu #2138. Pytanie o K1 po Morim też czeka.\n"
assert t.count(m)==1; open(p,'w').write(t.replace(m,n+m))
