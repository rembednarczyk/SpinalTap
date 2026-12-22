import sys; from PIL import Image
D=__file__.rsplit('/',1)[0]+'/tmp/kafle/'; W=(1,2,3,4,0) if len(sys.argv)<3 else [int(c) for c in sys.argv[2]]
r=[]
for d,k in ((3,1),(10,3),(25,8)): r.append([(lambda i:i.resize((i.width*k,i.height*k),0))(Image.open(D+'daleko-%d-%dm.png'%(n,d))) for n in W])
im=Image.new('RGB',(sum(i.width+4 for i in r[0]),sum(x[0].height+4 for x in r))); y=0
for x in r:
    X=0
    for i in x: im.paste(i,(X,y)); X+=r[0][0].width+4
    y+=x[0].height+4
im.save(sys.argv[1])
