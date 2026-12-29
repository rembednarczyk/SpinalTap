from PIL import Image
import sys,os
T='/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/'
v=[w for w in('dzis','e4','e6') if os.path.exists(T+f'kl-{w}-k10.png')]
a=Image.new('RGB',(1600,300*len(v)))
for r,w in enumerate(v):
    for i,k in enumerate(('k06','k12','k3','k10')): a.paste(Image.open(T+f'kl-{w}-{k}.png').convert('RGB').resize((400,300),Image.LANCZOS),(i*400,r*300))
a.save(T+'kl-ark.jpg',quality=92)
