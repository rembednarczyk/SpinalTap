import sys; from PIL import Image
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'; S=[a.split(':') for a in sys.argv[1:]]
im=Image.new('RGB',(424*len(S),1920))
for i,(s,k) in enumerate(S):
    for j,d in enumerate(('klatki2','klatki3','klatki-w9')):
        try: im.paste(Image.open(f'{O}{d}/{s}/{int(k):04d}.jpg'),(424*i,640*j))
        except OSError as e: print(e)
im.save(O+'p1.png')
