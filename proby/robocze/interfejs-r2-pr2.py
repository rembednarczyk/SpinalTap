p='/tmp/claude-0/s/999399459739/scratchpad/pr-interfejs.md'
s=open(p,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
r("autozapis przed ukryciem strony i po nim jest ten sam.\n","autozapis przed ukryciem strony i po nim jest ten sam.\n- **Chromium, zapis i dotyk:** wejście do kliniki, której obraz pada od pierwszej klatki, kończy się oknem zatrzymania, a autozapis zostaje ten sprzed wejścia. Bez błędu prośba o zapis w grze i ukrycie strony piszą jak dotąd. W 740 × 360 z dotykiem po stałym błędzie sterowania zostaje przycisk pauzy i otwiera menu.\n")
r("46 z 46 zgodnych, razem z progami zmiany w obie strony (przed scaleniem main).","71 z 71 zgodnych, razem z progami zmiany w obie strony.")
r("zielone po scaleniu main (padło 0 z 7).","jedyne, co padło, to zapadka rozmiaru `main.tsx`: plik zmalał, baza obniżona ze 133 na 131. Po poprawce `code-health`, `typecheck` i `lint` zielone; pozostałych bramek po niej nie powtarzano.")
r("**Wszystkie testy `packages/app` i `packages/ui`:** 2263 z 2263 po scaleniu main.","**Wszystkie testy `packages/app` i `packages/ui`:** @@TESTY@@")
r("- Prawdziwego telefonu i prawdziwego pada.\n","- Prawdziwego telefonu i prawdziwego pada.\n- Miejsca, którego pierwszy obraz wychodzi cały, a dopiero późniejszy pada: taki stan autozapis przyjmie.\n")
open(p,'w',encoding='utf8').write(s)
