p='/tmp/claude-0/s/999399459739/scratchpad/pr-interfejs.md'
s=open(p,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
r("Czeka więc na pierwszą całą klatkę.","Trzecia: samo wejście do miejsca prosi o zapis, a ten szedł przed rysowaniem klatki, która padała jako pierwsza. Zapis czeka na całą klatkę narysowaną po kroku, który o niego poprosił, więc stan, którego nie da się narysować, nie trafia do autozapisu.")
r("próbują wrócić 3 razy co 1 s, potem dopiero w nowej grze albo po wczytaniu.","próbują wrócić 3 razy co 1 s, potem dopiero w nowej grze albo po wczytaniu. Próby liczą się na całą grę i nie odnawiają się po udanym powrocie: czwarty przejściowy błąd zdejmuje HUD do nowej gry albo wczytania.")
r("- **Pauza**, która padła,","- **Sterowanie dotykiem** ma te same 3 próby, a po nich zostaje sam przycisk pauzy. Bez niego telefon nie miał drogi do menu, zapisu ani wyjścia.\n- **Pauza**, która padła,")
r("Zostaje do odegrania po wczytaniu.","Zostaje do odegrania po wczytaniu. Tak samo ekran końca: nie liczy się jako obejrzany.")
open(p,'w',encoding='utf8').write(s)
