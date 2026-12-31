from PIL import Image
B='/tmp/claude-0/s/999399459739/scratchpad/'
G=B+'fragment/zdj1/po/';W=B+'wizja/shots/pelna-moc-';O=B+'fragment/ocena-b/'
def pair(n):
    a=Image.open(W+n+'.png').convert('RGB');b=Image.open(G+n+'.png').convert('RGB')
    c=Image.new('RGB',(1280,1450));c.paste(a,(0,0));c.paste(b,(0,730));c.save(O+'p-'+n+'.png')
for n in ['zdobienia','prog','dachy','mega']: pair(n)
