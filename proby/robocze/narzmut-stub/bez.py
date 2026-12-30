"""Uruchamia klasę testu ze scipy, które daje się zaimportować, a pada przy użyciu."""
import sys, types, runpy, importlib.abc, importlib.machinery
class Brak:
    def __init__(s, n): s.n = n
    def __call__(s, *a, **k): raise RuntimeError('SCIPY ' + s.n)
    def __getattr__(s, k):
        if k.startswith('__'): raise AttributeError(k)
        return Brak(s.n + '.' + k)
class M(types.ModuleType):
    def __getattr__(s, k):
        if k.startswith('__'): raise AttributeError(k)
        return Brak(s.__name__ + '.' + k)
class F(importlib.abc.MetaPathFinder, importlib.abc.Loader):
    def find_spec(s, n, p, t=None):
        if n.split('.')[0] == 'scipy': return importlib.machinery.ModuleSpec(n, s, is_package=True)
    def create_module(s, spec): return M(spec.name)
    def exec_module(s, m): m.__path__ = []
sys.meta_path.insert(0, F())
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
