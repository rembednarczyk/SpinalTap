import hashlib,glob,os
T='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
for v in('po','dzis'):
  n=d=b=0
  for f in glob.glob(T+f'k12/{v}/*/*/*.jpg'):
    g=f.replace('k12','m1');n+=1
    if not os.path.exists(g): b+=1
    elif open(f,'rb').read()!=open(g,'rb').read(): d+=1
  print(v,n,'rozne',d,'brak',b)
