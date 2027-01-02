import json,sys,numpy as np
# lewa.py <kat...>: lewa dłoń od linii lufy (cm) przed wylotem (ujemne: dłoń za wylotem nie liczona)
for k in sys.argv[1:]:
    for n in('seki-karabin-stoi','kurtka-karabin-stoi','pol-karabin-stoi'):
        r=json.load(open(f'{k}/{n}.json'))['out']; o1=[]
        for o in r:
            if not('long' in o and o['long']['on']): continue
            g=np.array(o['long']['at']); m=np.array(o['long']['mz']); h=np.array(o['hl']); a=(h-g)@m; d=np.linalg.norm(h-g-m*a)
            if a>.48: o1.append((round(100*d),o['i']))
        print(k,n,'najblizej przed wylotem',min(o1) if o1 else '-', 'klatek<12cm',sum(x[0]<12 for x in o1))
