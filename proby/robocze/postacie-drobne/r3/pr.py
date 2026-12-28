f='/tmp/claude-0/s/999399459739/scratchpad/pr-postacie-drobne.md'
s=open(f).read()
i=s.index('- **Telefon w dłoni (G-2032).**'); j=s.index('- G-2033: na wskazanej postaci')
s=s[:i]+'''- **Telefon przy pisaniu (G-2032).** Telefon leży na palcach, a kciuk rusza się nad ekranem jak w klipie, tylko jego nasada zgina się najwyżej do połowy. Zmieniają się tylko palce prawej dłoni i miejsce telefonu; nadgarstki i łokcie idą jak na main.

| Pomiar | przed | po |
|---|---|---|
| Prawa dłoń w telefonie, pisanie | 6,0 mm | dorośli najwyżej 1,0 mm, dziecko 1,9 mm |

6 mm to połowa grubości telefonu.

## Do wiadomości
- W rozmowie telefon jest jak dotąd i wchodzi w głowę (902 z 3360 chwil): klip prowadzi dłoń zbyt blisko policzka i potrzebna jest osobna praca nad pozą, G-2174. Położenie telefonu i palce w rozmowie są takie same jak na main (11 osób w obu klipach, po 48 chwil: 0 różnicy).
- G-2032: przy pisaniu lewa dłoń z klipu bywa w miejscu telefonu: u dziecka w 9 z 48 chwil (do 4 mm), u dorosłych najwyżej w 4 z 48 (do 6 mm); pisanie zmierzone na 10 osobach. Bez zmiany ruchu rąk nie da się tego usunąć.
'''+s[j:]
open(f,'w').write(s)
