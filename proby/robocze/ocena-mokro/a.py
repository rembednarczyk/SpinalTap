from PIL import Image
Z='/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/zdj/'
def ark(n,fs,c):
    ims=[Image.open(f).convert('RGB') for f in fs]; w,h=ims[0].size; r=-(-len(ims)//c)
    o=Image.new('RGB',(w*c,h*r))
    for i,m in enumerate(ims): o.paste(m,((i%c)*w,(i//c)*h))
    o.save(n)
ark('low.png',[Z+f'{a}-low/{k}-22.png' for k in('klin','mega','prog','zdobienia') for a in('przed','po')],2)
ark('med.png',[Z+'po-medium/mega-22.png',Z+'po-medium/prog-22.png',Z+'po-medium/zdobienia-22.png',Z+'po-mzawka/prog-22.png',Z+'po-sucho/klin-22.png',Z+'przed-sucho/klin-22.png',Z+'po-sucho/mega-22.png',Z+'przed-sucho/mega-22.png'],2)
ark('dzien.png',[Z+f'{a}-dzien/{k}-13.png' for k in('mega','prog','zdobienia') for a in('przed','po')],2)
F=Z[:-4]+'film/po/'
ark('fa.png',[F+f's{x}{s}.png' for x in(316,324,332) for s in 'ab'],2)
ark('fb.png',[F+f'{i:03d}.png' for i in range(0,48,4)],3)
