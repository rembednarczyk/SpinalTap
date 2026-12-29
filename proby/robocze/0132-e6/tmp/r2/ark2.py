import re
s=open('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/ark.py').read()
R="T+'r2/"
s=s.replace("('po','po E6')): rzad(Image.open(T+f'{k}-{s}.png')","('r2/po','po E6, runda 2')): rzad(Image.open(T+f'{k}-{s}.png')")
s=s.replace("('e6','po E6')):\n    a=","('r2','po E6, runda 2')):\n    a=").replace("Image.open(T+f'kl-{k}-{f}.png')","Image.open(T+(f'r2/kl-e6-{f}.png' if k=='r2' else f'kl-{k}-{f}.png'))")
s=s.replace("rzad(Image.open(T+f'miny-{k}/miny.png'),f'miny po {k.upper()}')","rzad(Image.open(T+(f'r2/miny/miny.png' if k=='e6' else f'miny-{k}/miny.png')),'miny po E4' if k=='e4' else 'miny po E6, runda 2')")
s=s.replace("rzad(Image.open(T+'top-nowe.png'),'po E6, próba dress.top #8a2f2f')","""rzad(Image.open(T+'r2/top-nowe.png'),'po E6, runda 2, próba dress.top #8a2f2f')
for f,n in (('../../../../../r1-a.png',''),): pass
for f,n in (('r2/r1-a.png','runda 1, ujęcia z oceny (przed)'),('r2/fin-a.png','runda 2, ujęcia z oceny'),('r2/fin-b.png','runda 2: noski, pięta, spodnie, głowa, szelki')): rzad(Image.open(T+f),n)
fl=[Image.open(x).convert('RGB') for x in sorted(glob.glob(T+'klatki/02-1/*.jpg'))[::20]]
a=Image.new('RGB',(sum(x.width for x in fl),fl[0].height)); x0=0
for x in fl: a.paste(x,(x0,0)); x0+=x.width
rzad(a,'chód po E6, runda 2, klatki z filmu chod.mp4')""").replace("for f,n in (('../../../../../r1-a.png',''),): pass\n","").replace("ark1.png","ark2.png")
open('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/ark2-gen.py','w').write(s)
