import sys
exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/skl.py').read().split("if __name__")[0])
S='/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/'
out,kat,q,*ks=sys.argv[1:]
ark(S+out,[(k,[(w+' '+q,f'{S}{kat}/{w}-{q}-{k}.png',None) for w in ('dzis','nowe')]) for k in ks])
