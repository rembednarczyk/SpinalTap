exec(open('rabek.py').read().split("for k,nr,n in((")[0])
for k,nr,n in(('gE',1,'Nawis'),('gD',8,'Wodociąg'),('gA',5,'Jarzmo')):
    for w,o in(('P','łuna 1,7'),('N','niebo gry'),('C','niebo 0,4')):f(f'{n}, {o}',f'../kadry4/{w}-{k}.png',f'../kadry4/mP-{k}.png',nr)
