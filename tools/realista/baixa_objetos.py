import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor as T
def get(u,tries=3):
    for i in range(tries):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'model-fetch/1.0'}),timeout=60).read()
        except Exception as e:err=e
    raise err
def um(n):
    try:
        g=json.loads(get(f'https://api.polyhaven.com/files/{n}'))['gltf']['1k']['gltf'];d=f'src/{n}';os.makedirs(d,exist_ok=True);L=[(g['url'],n+'.gltf')]+[(v['url'],k) for k,v in g['include'].items()]
        for u,k in L:
            assert u.startswith('https://dl.polyhaven.org/') and '..' not in k and not k.startswith('/')
            p=f'{d}/{k}';os.makedirs(os.path.dirname(p),exist_ok=True)
            if not os.path.exists(p):open(p,'wb').write(get(u))
        return n,'ok',sum(os.path.getsize(f'{d}/{k}') for _,k in L)//1024
    except Exception as e:return n,'FALHA',repr(e)[:100]
with T(12) as t:
    for r in t.map(um,sys.argv[1:]):print(*r,end='; ')
