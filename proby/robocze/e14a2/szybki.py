"""Sam rysunek ciała od zapisanego stanu: pliki podglądu bez pełnej budowy."""
import sys;sys.argv=sys.argv
from lib import *
import wholebody,colours,time
t=time.time();f,a=stan();b=wholebody.painted(f,*a);colours.filmed([b[0]]);print('czas',time.time()-t)
b[0].image.convert('RGB').save('c.png');b[0].shade.convert('RGB').save('m.png')
pickle.dump(b,open('cialo.pkl','wb'))
