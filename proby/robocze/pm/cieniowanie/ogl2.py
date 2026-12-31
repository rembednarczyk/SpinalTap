# ogl2.py out kolumna1prefiks,kolumna2prefiks kadr...
import sys
exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/skl.py').read().split("if __name__")[0])
out,pref,*ks=sys.argv[1:]
ark(out,[(k,[(p,f'{p}{k}.png',None) for p in pref.split(',')]) for k in ks])
