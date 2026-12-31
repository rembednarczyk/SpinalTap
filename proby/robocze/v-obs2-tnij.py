import re
S='/tmp/claude-0/s/999399459739/scratchpad/'
s=open(S+'v-obs-tnij.py').read()
W='wstawanie po ogłuszeniu'
N={0:(f'Kaito: {W}',90),1:(f'Goro: {W}',90),2:(f'Mori: {W}',90),3:(f'Ume: {W}',90),4:(f'Sachiko: {W}',90),5:('Kaito: śmierć w chodzie',72),6:('Przechodzień: śmierć w chodzie',72),
7:('Ume: chód',51),8:('Ume: bieg',39),9:('Sachiko: chód',51),10:('Sachiko: bieg',39),11:('Kiku: chód',51),12:('Kiku: bieg',39),13:('Setsuko: chód',51),14:('Setsuko: bieg',39),15:('Ganger: nagłe zatrzymanie, 2 razy wolniej',78),16:('Przechodząca z plecakiem: chód',45),17:('Przechodząca z plecakiem: bieg',36),
18:('Kaito: po powaleniu',78),19:('Goro: po powaleniu',78),20:('Mori: po powaleniu',78),21:('Ume: po powaleniu',78),22:('Sachiko: po powaleniu',78),23:('Kaito: śmierć w biegu',72),24:('Ume: śmierć w chodzie',72),25:('Sachiko: śmierć w biegu',72)}
a=s.index('N={');b=s.index('def cut')
s=s[:a]+'N='+repr(N)+'\n'+s[b:]
open(S+'v-obs2-tnij2.py','w').write(s); print(sum(N[i][1] for i in range(18))/30)
