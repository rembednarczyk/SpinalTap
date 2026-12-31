from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
def L(p): return Image.open(p).convert('RGB')
z=S+'pm/fokna/zdj1/'
for k in ['zdobienia','prog','mega']:
  a=L(S+f'wizja/shots/pelna-moc-{k}.png');b=L(z+f'po/{k}.png');print(k,a.size,b.size)
  o=Image.new('RGB',(1280,1450));o.paste(a.resize((1280,720),3),(0,0));o.paste(b.resize((1280,720),3),(0,730));o.save(f'{k}.png')
