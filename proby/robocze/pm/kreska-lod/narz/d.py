p='docs/adr/0079-urzadzenie-docelowe-i-apk.md'; s=open(p).read()
a=" WebGL1 nie ma podanego poziomu i czyta jak dawniej."; assert s.count(a)==1
s=s.replace(a," Ta sama scena przesuwana 8 razy co 1/8 piksela: kreska z kadru na kadr skacze o 18,3 % swojego tuszu zamiast 19,0 % (Krakowskie) i 29,1 zamiast 29,7 % (zdobienia), a samotnych punktów na kadr jest 70 zamiast 169 i 131 zamiast 164. W kilku miejscach linia blednie, najdłużej na rurze na Krakowskim (ok. 80 pikseli), a na Rynku jedna ma przerwę ok. 10 pikseli: tam rysował ją dotąd rozmyty odczyt."+a)
open(p,'w').write(s)
p='/tmp/claude-0/s/999399459739/scratchpad/pr-kreska-poziom.md'; s=open(p).read()
s=s.replace("@RUCH@","\n**Ruch:** scena przesunięta 8 razy o 1/8 piksela, skok kreski z kadru na kadr: Krakowskie 19,0 → 18,3% tuszu, zdobienia 29,7 → 29,1% (`spokoj-*.log`).\n")
s=s.replace("@BRAMKI@","Bramki zielone (`S/kreska-poziom-gates3`), mutacje @MUT@ (`S/kreska-poziom-mut3`).")
open(p,'w').write(s)
