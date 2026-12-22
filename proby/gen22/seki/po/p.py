def edit(f,L):
    s=open(f).read()
    for a,b in L:
        assert a in s,(f,a); s=s.replace(a,b)
    open(f,'w').write(s)
edit('kob.py',[
("fx=[.90,.80,.69,.67,.67,","fx=[.88,.73,.61,.61,.65,"),("fx=[.88,.76,.65,.63,.66,","fx=[.86,.71,.59,.59,.64,"),
("EHW=1.52,up=.70,lo=.44","EHW=1.58,up=.80,lo=.48"),("MY=3.98,MHW=1.52","MY=4.02,MHW=1.38"),("IR=.82","IR=.88"),
("hol=.10","hol=.02"),
])
edit('buduj.py',[("v.setimg(v.tex(hm),lin(ht))","v.setimg(v.tex(hm),lin(ht,1.45))"),
("lin=lambda im:","lin=lambda im,G=2.2:"),("else Image.fromarray(((np.asarray(im.convert('RGB'))/255.)**(1/2.2)","else Image.fromarray(((np.asarray(im.convert('RGB'))/255.)**(1/G)"),
("(hx(st['h0'])**(1/2.2))","(hx(st['h0'])**(1/1.45))")])
