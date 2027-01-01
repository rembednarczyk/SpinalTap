exec(open(__file__.replace('g.py','b.py')).read().split("def cr(")[0])
def A(p,b): return np.asarray(Image.open(p).convert('RGB').crop(b),float)
def s(n,p,b):
    a=A(p,b);l=a@[.299,.587,.114]/255;sat=(a.max(2)-a.min(2))/np.maximum(a.max(2),1)
    print(n,'L p10/50/90',np.round(np.percentile(l,[10,50,90]),2),'sat',round(np.median(sat),2),'rgb',a.mean((0,1)).round(),'top5% rgb',a[l>np.percentile(l,95)].mean(0).round())
for n,b in(('tel mgla koniec',(0,540,100,640)),('tel cale tlo',(0,430,130,680))):
    for k,p in(('przed',B),('po',P)): s(n+' '+k,p+'tel-zdobienia.png',b)
for k,p in(('wzor',W),('przed',B),('po',P)):
    s('prog odb akwarium '+k,p+'prog.png',(360,640,790,718) )
    s('zdob bruk '+k,p+'zdobienia.png',(400,655,1100,718))
    s('mega mgla '+k,p+'mega.png',(600,520,760,580))
for k,p in(('przed',B),('po',P)):
    for q in('dzien-prog','dzien-zdobienia'): s(q+k,p+q+'.png',(0,500,1280,720))
    s('grodzka '+k,p+'grodzka.png',(200,560,900,720)); s('wsch srodek '+k,p+'ulica-wsch.png',(400,560,900,720))
    s('pas koi'+k,p+'koi.png',(160,592,1200,618))
