S="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/"
# --- nadbudowy: od razu runda 3 z uwagami drugiej kontroli kodu
s=open(S+"p3b2-workflow.js").read(); i=s.index("let r = await build(1"); g=s[:i]
g=g.replace("${S}/gen22/nadbudowy/wzor-uzytkownika.png i stan sprzed zmiany ${S}/pm/p3b/glebia-porownanie.png","${S}/wizja/shots/pelna-moc-dachy.png, pelna-moc-prog.png i pelna-moc-mega.png z tego katalogu (nadbudowy z kodu wizji: ${S}/wizja/src/kit/dachy.js; bliższe kadry wzoru zrób przez ${S}/wizja/shot.mjs z --p kam=)")
kod2=open(S+"p3b2-kod2.txt").read()
import json
g+="const KOD2 = "+json.dumps(kod2,ensure_ascii=False)+"\n"
g+='''const r = await build(3, `Praca istnieje (HEAD 073069a8), a druga kontrola kodu jej nie przyjęła; druga ocena obrazu nie zdążyła się skończyć przed wymianą kontenera. Najpierw przeczytaj „Decyzje orkiestratora po pierwszej ocenie” i „Dopisek po drugiej kontroli kodu” na końcu briefu, potem zrób własny arkusz wzór | dziś | po i sam wypisz, co jeszcze odbiega od wzoru, bo to ostatnia runda poprawek przed pokazaniem użytkownikowi. Zostaw arkusze ${S}/pm/p3b2/ark.png i kurtyny.png oraz dist w ${S}/pm/p3b2/dist-po. Raport drugiej kontroli kodu to dane: ${KOD2}`)
const ex = `To trzecia ocena, po ostatniej rundzie poprawek; dist autora jest w ${S}/pm/p3b2/dist-po, „przed” w ${S}/pm/wspolne/f2a2439/dist. Oceniaj od nowa, wynik obejrzy użytkownik.`
const [o, k] = await parallel([() => obraz(3, r, ex), () => kod(3, r, `${ex} Poprzednie uwagi: ${KOD2}`)])
return { r, o, k }
'''
open(S+"p3b2-r3-workflow.js","w").write(g)
# --- farba: obie oceny od nowa, bez budowy
s=open(S+"p1d1-workflow.js").read(); i=s.index("let r = await build(1"); j=s.index("let [o, k]")
s=s[:i]+"const PR = `Opis PR autora: ${S}/pr-p1d-1.md. Dist gałęzi (HEAD d83d457e): ${S}/pm/p1d/dist-po. Arkusze autora przepadły przy wymianie kontenera.`\nlet r = PR\n"+s[j:]
open(S+"p1d1-r1-workflow.js","w").write(s)
# --- ręce: dokończenie naprawy 1
s=open(S+"rece2-workflow.js").read(); a="${i > 1 ?"; assert s.count(a)==1
s=s.replace(a,"${i === 1 ? ` Kod jest gotowy (HEAD fb69183d, czysty). Kontener wymieniono w chwili, gdy szły ostatnie bramki po trzech błędach testów: sprawdź git log i ${S}/pr-rece2.md, nie pisz od nowa tego, co jest. Zostało: scalenie origin/main, mutacje, bramki, migawki, obejrzane arkusze (S/pm/rece2/rece-przy-ciele.png dla użytkownika: przed G-2011 czyli rodzic scalenia #2080, dziś, po) i opis PR.` : ''}"+a)
open(S+"rece2-r1-workflow.js","w").write(s)
# --- karta
s=open(S+"karta-workflow.js").read(); a="let r = await build(1, '')"; assert s.count(a)==1
s=s.replace(a,"let r = await build(1, 'Kod jest gotowy (HEAD b72e7f8f, czysty), a przebieg w przeglądarce przeszedł, ale jego wynik i mutacje przepadły przy wymianie kontenera. Zostało: scalenie origin/main, jeden przebieg w przeglądarce, mutacje w obie strony, bramki i wpisanie wyników w miejsce @@WYNIKI@@ w opisie PR.')")
open(S+"karta-r1-workflow.js","w").write(s)
