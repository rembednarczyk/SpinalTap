import glob,os,shutil,re
shutil.rmtree('film3',ignore_errors=True); os.makedirs('film3')
for s in ('obrot','rozmowa','tlum','strzal'):
    for f in glob.glob(f'film2/{s}-dzis-*.jpg'): shutil.copy(f,'film3/')
fs=glob.glob('f3/**/*.jpg',recursive=True); print(len(fs)); print(fs[:1])
H={'obrot':48,'cien':42,'rozmowa':36,'noc':48,'tlum':36,'strzal':30}
for f in fs:
    m=re.search(r'(\w+)-(nowe|dzis)-(\d+)\.jpg$',f)
    if not m: continue
    s,w,i=m[1],m[2],int(m[3]); b=f'f-{s}-{w}-b' in f
    if b==(i>=H[s]): shutil.copy(f,'film3/')
print(len(os.listdir('film3')))
