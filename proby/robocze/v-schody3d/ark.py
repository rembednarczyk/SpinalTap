from PIL import Image
n=['zakret-dol','zakret-gora','zygzak-taras','zygzak-zbocze']; W=Image.new('RGB',(1600,1800))
for i,k in enumerate(n):
    for j,d in enumerate(('przed','po')): W.paste(Image.open(f'zdj/{d}/{k}.png').convert('RGB').resize((800,450)),(j*800,i*450))
W.save('ark.jpg',quality=88)
