from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
G=S+'fragment/zdj1/po/';V=S+'wizja/shots/pelna-moc-';O=S+'fragment/ocena-c/'
def g(n):return Image.open(G+n+'.png').convert('RGB')
def v(n):return Image.open(V+n+'.png').convert('RGB')
def row(ims,out,h=None,gap=6):
    h=h or max(i.height for i in ims)
    ims=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in ims]
    W=sum(i.width for i in ims)+gap*(len(ims)-1);c=Image.new('RGB',(W,h),(255,255,255));x=0
    for i in ims:c.paste(i,(x,0));x+=i.width+gap
    c.save(O+out)
def col(ims,out,w=None,gap=6):
    w=w or max(i.width for i in ims)
    ims=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in ims]
    c=Image.new('RGB',(w,sum(i.height for i in ims)+gap*(len(ims)-1)),(255,255,255));y=0
    for i in ims:c.paste(i,(0,y));y+=i.height+gap
    c.save(O+out)
