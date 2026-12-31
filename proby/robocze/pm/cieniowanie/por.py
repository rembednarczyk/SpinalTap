import sys
exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/skl.py').read().split("if __name__")[0])
S='/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/'
B={'slonce':(300,180,940,600),'cien':(280,0,920,420),'klinika':(500,180,1140,600),'noc':(300,80,940,500),'noc2':(300,80,940,500)}
cells=[]
for a in sys.argv[2:]:
    kat,plik=a.split('/'); n=plik.split('-')[0]; bx=B.get(n) if 'm15a' in plik else None
    cells.append((a,S+a+'.png',bx))
k=int(sys.argv[1])
ark(S+'pod.png',[('',cells[i:i+k]) for i in range(0,len(cells),k)])
