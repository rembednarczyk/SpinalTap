from PIL import Image;import sys
d=sys.argv[1]
def s(n,w):
    i=Image.open(d+'/'+n+'.png').convert('RGB');return i.resize((w,int(i.height*w/i.width)))
a=[s('miny',1200),s('rozmowa',1200),s('szereg',1200)]
f=[s(f'odleglosci-{i}',400) for i in (1,2,3)]
row=Image.new('RGB',(1200,f[0].height)); [row.paste(x,(400*i,0)) for i,x in enumerate(f)]
a.insert(2,row)
o=Image.new('RGB',(1200,sum(i.height for i in a)));y=0
for i in a:o.paste(i,(0,y));y+=i.height
o.save(d+'/_razem.png')
