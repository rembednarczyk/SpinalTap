import sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/'
A=sys.argv[1:]
exec(open('/tmp/claude-0/s/999399459739/scratchpad/v-p3b2/mig.py').read().split('for arg')[0]); suf=''
for n in A:
  for k in ('kurt50-','mega-'): print(n,k,m(P+n,k),'| wycinek',m(P+n,k,box=(430,240,870,460)).split('  ')[0])
