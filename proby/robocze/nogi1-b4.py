D={'A':{},'B':{}}
for l in open('/tmp/claude-0/s/999399459739/scratchpad/nogi1-b4.txt'):
    s,*r=l.split()
    for x in r:
        n,v=x.split('=');D[s][n]=min(D[s].get(n,9e9),float(v))
print(' '.join('%s %.1f%+.2f'%(n,D['A'][n],D['B'][n]-D['A'][n]) for n in D['A'])); print('suma %+.1f%%'%(100*(sum(D['B'].values())/sum(D['A'].values())-1)))
