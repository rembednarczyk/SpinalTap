import sys
S='/tmp/claude-0/s/999399459739/scratchpad/sprint/'
r=lambda p:{tuple(l.split('|')[:6]):l.strip().split('|')[6:] for l in open(S+p+'.txt')}
m,n=r(sys.argv[2] if len(sys.argv)>2 else 'main'),r(sys.argv[1])
for k in sorted(n): print('|'.join(k).ljust(38),*(' '.join(x.rjust(6) for x in d[k][:6])+'  #' for d in (m,n) if k in d))
