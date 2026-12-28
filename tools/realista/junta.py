"""lê um .gltf da Poly Haven, junta as peças e monta uma textura só: python3 -I junta.py pasta_src nome saida lado_cor"""
import sys,json,os,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def ler(src,n,so=None,fora=None):
    d=f'{src}/{n}';g=json.load(open(f'{d}/{n}.gltf'));B=[open(f"{d}/{b['uri']}",'rb').read() for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*c
        r=np.ndarray((a['count'],c),t,B[v['buffer']],o,(s,t.itemsize)).copy();return r
    out=[];W={}
    def M(nd):
        if 'matrix' in nd:return np.array(nd['matrix'],float).reshape(4,4).T
        m=np.eye(4);x,y,z,w=nd.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);m[:3,:3]=R*np.array(nd.get('scale',[1,1,1]));m[:3,3]=nd.get('translation',[0,0,0]);return m
    def anda(i,P):
        nd=g['nodes'][i];T=P@M(nd);nm=nd.get('name','')
        if 'mesh' in nd and (not so or any(s in nm for s in so)) and not (fora and any(s in nm for s in fora)):
            for p in g['meshes'][nd['mesh']]['primitives']:
                A=p['attributes'];v=acc(A['POSITION'])@T[:3,:3].T+T[:3,3];nn=acc(A['NORMAL'])@np.linalg.inv(T[:3,:3]);nn/=np.maximum(1e-9,np.linalg.norm(nn,axis=1,keepdims=True));out.append((nm,p.get('material',0),v,nn,acc(A['TEXCOORD_0']).astype(float),acc(p['indices']).reshape(-1,3).astype(int)))
        for c in nd.get('children',[]):anda(c,T)
    for r in g['scenes'][g.get('scene',0)]['nodes']:anda(r,np.eye(4))
    return d,g,out
if __name__=='__main__':
    for n in sorted(os.listdir(sys.argv[1])):
        d,g,o=ler(sys.argv[1],n);V=np.vstack([x[2] for x in o]);print(n,len(o),'mat',len(g['materials']),'uv',np.round([min(x[4].min() for x in o),max(x[4].max() for x in o)],2),'min',V.min(0).round(2),'max',V.max(0).round(2),[(x[0][-22:],len(x[5])) for x in o][:9], 'ALPHA' if any(m.get('alphaMode') for m in g['materials']) else '')
