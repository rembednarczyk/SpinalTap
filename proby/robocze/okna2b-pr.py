f='/tmp/claude-0/s/999399459739/scratchpad/pr-okna2.md'
s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("Rzędy sąsiedniej kolumny nie zatrzymują drogi w dół własnej (ekwipunek, karty sklepu). W bok","Karty sklepu stojące obok siebie, a w ekwipunku miejsca na postaci i plecak, mają osobne rzędy: strzałka idzie najpierw swoją kolumną, a do sąsiedniej przechodzi dopiero z jej końca. W bok")
r("Rzędy minięte strzałką w górę lub w dół: 2864 przed, 48 po. Te 48 to ruchy wzdłuż jednej kolumny ekwipunku albo jednej karty sklepu.","""Elementy minięte strzałką w górę lub w dół: 2864 ruchy przed, 130 po. Te 130 to ruchy w swojej kolumnie obok elementów sąsiedniej (karty sklepu, ekwipunek).

Osobno policzone ruchy w dół i w górę, które w tym samym pasie wysokości trafiają na element bardziej z boku niż przed zmianą, bo poprzednia miara ich nie pokazywała. Pierwsza wersja poprawki miała ich w sklepach 55: strzałka przeskakiwała na suwak sąsiedniej karty, gdy jego karta miała krótszy opis. Teraz w sklepach jest 0. W ekwipunku zostały 22: z plecaka w dół strzałka idzie na „Sortuj” w plecaku zamiast na broń boczną w sąsiedniej kolumnie albo z filtra na przedmiot zamiast na „Zamknij szczegóły”. Pomiar: 13 rozmiarów od 640 × 360 do 1920 × 1080, polski i angielski, 1170 układów, nieosiągalnych 0. Porównanie z bazą obejmuje 798 z nich.

Klinika Mori i yatai prawdziwymi klawiszami w Chromium (1920 × 1080, 1024 × 768, 854 × 480, en): sprawdzone ruchy w dół i w górę kończą tam, gdzie przed zmianą.""")
r("`docs/mutacje/okna-pad-klawiatura.json`: 39 z 39.","`docs/mutacje/okna-pad-klawiatura.json`: @MUT@.")
r("Wszystkie testy `packages/ui`: 580 z 580.","Wszystkie testy `packages/ui`: @UI@.")
r("## Do wiadomości\n","""## Do wiadomości
- Na klawiaturze podpowiedź o braku miejsca ma przed sobą klawisz („[E] Brak miejsca, by wysiąść”), bo HUD dokłada go do każdej podpowiedzi. Bez poprawki tutaj.
- Telefon oraz zakładki mapa, dziennik, karta i postępy nie mają wspólnej nawigacji strzałkami, tak samo jak przed zmianą. Wniosek z kodu, bez próby w przeglądarce.
""")
open(f,'w').write(s)
