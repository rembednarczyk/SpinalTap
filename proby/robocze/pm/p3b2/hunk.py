import subprocess,sys,difflib
# hunk.py plik nowe_linie(a-b,...): do indeksu tylko zmiany, które zaczynają się w tych liniach nowego pliku
f,r=sys.argv[1:3]; R=[tuple(map(int,x.split('-'))) for x in r.split(',')]
run=lambda *a,**k:subprocess.run(a,capture_output=True,text=True,check=True,**k).stdout
old=run('git','show',':'+f).splitlines(True); new=open(f).read().splitlines(True); out=[];n=0
for t,a,b,c,d in difflib.SequenceMatcher(None,old,new,autojunk=False).get_opcodes():
    take=t!='equal' and any(x<=c+1<=y for x,y in R); n+=take
    out+=new[c:d] if take else old[a:b]
h=run('git','hash-object','-w','--stdin',input=''.join(out)).strip()
run('git','update-index','--cacheinfo','100644,'+h+','+f); print(f,n)
