"""python3 -I objetos.py pasta_src pasta_saida: junta peças, texturas (cor + relevo+brilho) e grava <nome>.json para o simplifica.mjs"""
import sys,json,os,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from junta import ler
R=lambda e,a:(lambda c,s:np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[e]))(np.cos(np.radians(a)),np.sin(np.radians(a)))
# nome: (origem, triângulos, lado da cor, opções)
O={'carro':('covered_car',3800,768,{}),'barril':('Barrel_01',700,512,{}),'barreira':('concrete_road_barrier_02',900,512,{'esc':[1.22,1,1.35]}),
'caixa1':('old_military_crate',800,512,{'so':['crate_a','lid_a','latch_a','loop_a'],'meio':1}),'caixa2':('wooden_military_crate',900,512,{}),'mesa':('metal_office_desk',1100,512,{}),'tv':('Television_01',500,384,{}),'cadeira':('plastic_monobloc_chair_01',800,384,{}),
'estante':('worn_metal_rack',1700,512,{}),'papelao':('cardboard_box_01',350,384,{}),'banco':('painted_wooden_bench',630,512,{'esc':[1.45,1,1.1]}),'saco':('trashbag',600,384,{}),
'lixeira':('metal_trash_can',900,512,{'fora':['rust']}),'pneu':('old_tyre',450,384,{}),'gerador':('portable_generator',2200,640,{}),'kit':('medical_box',700,512,{}),'municao':('ammo_box',600,512,{'gira':[('y',90)],'esc':[1.3]*3}),
'pecas':('metal_toolbox',800,512,{}),'pistola':('service_pistol',1500,512,{'so':['pistol_a','slide_a','hammer_a','trigger_a']}),'fuzil':('bolt_action_rifle_7_62',2000,512,{'fora':['bullet']}),
'rodas':('wheelchair_01',2600,512,{}),'mala':('vintage_suitcase',700,384,{'so':['suitcase_01']}),'quadro':('utility_box_02',500,512,{})}
def img(d,g,t,m='RGB'):return Image.open(d+'/'+g['images'][g['textures'][t['index']]['source']]['uri']).convert(m)
for n,(src,tri,lado,op) in O.items():
    if len(sys.argv)>3 and n not in sys.argv[3:]:continue
    d,g,o=ler(sys.argv[1],src,op.get('so'),op.get('fora'));mats=sorted({x[1] for x in o});k=len(mats);cor=Image.new('RGB',(lado*k,lado));rel=np.zeros((512,512*k,3),np.float32);met=[]
    for i,m in enumerate(mats):
        M=g['materials'][m];p=M.get('pbrMetallicRoughness',{});c=np.asarray((img(d,g,p['baseColorTexture']) if 'baseColorTexture' in p else Image.new('RGB',(64,64),tuple(int(255*v) for v in p.get('baseColorFactor',[.1,.1,.1,1])[:3]))).resize((lado,lado),Image.LANCZOS)).astype(np.float32)/255
        a=np.asarray(img(d,g,p['metallicRoughnessTexture']).resize((512,512),Image.LANCZOS)).astype(np.float32)/255 if 'metallicRoughnessTexture' in p else np.dstack([np.full((512,512),v,np.float32) for v in(1,p.get('roughnessFactor',.5),0)])
        nm=np.asarray(img(d,g,M['normalTexture']).resize((512,512),Image.LANCZOS)).astype(np.float32)/255 if 'normalTexture' in M else np.dstack([np.full((512,512),v,np.float32) for v in(.5,.5,1)])
        met.append(float(a[...,2].mean())*p.get('metallicFactor',1));ao=np.asarray(Image.fromarray((a[...,0]*255).astype(np.uint8)).resize((lado,lado)))/255. if 'occlusionTexture' in M else 1.
        c=c*(.45+.55*np.asarray(ao))[...,None] if 'occlusionTexture' in M else c;c=c*(1-.35*met[-1]) if met[-1]>.4 else c # metal sem mapa próprio: escurece a cor
        cor.paste(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)),(lado*i,0));rel[:,512*i:512*(i+1),:2]=nm[...,:2];rel[:,512*i:512*(i+1),2]=a[...,1]
    P=[];N=[];U=[];I=[];b=0
    for _,m,v,nn,uv,t in o:P.append(v);N.append(nn);U.append(np.c_[(np.clip(uv[:,0],0,1)+mats.index(m))/k,np.clip(uv[:,1],0,1)]);I.append(t+b);b+=len(v)
    P,N,U,I=np.vstack(P),np.vstack(N),np.vstack(U),np.vstack(I)
    for e,a in op.get('gira',[]):P,N=P@R(e,a).T,N@R(e,a).T
    if n in('pistola','fuzil'): # cano para +z, punho para baixo, origem no punho
        P,N=P@R('y',-90).T,N@R('y',-90).T;print(n,'z',P[:,2].min().round(3),P[:,2].max().round(3),'y',P[:,1].min().round(3),P[:,1].max().round(3))
    P=P*np.array(op.get('esc',[1,1,1]))
    if n=='mala' or op.get('meio'):P[:,0]-=P[:,0].mean()
    if n=='lixeira':P[:,0]-=(P[:,0].min()+P[:,0].max())/2
    out=sys.argv[2];cor.save(f'{out}/obj_{n}_cor.webp',quality=80,method=5);Image.fromarray((np.clip(rel,0,1)*255).astype(np.uint8)).resize((min(512*k,1024),512 if k<3 else 341),Image.LANCZOS).save(f'{out}/obj_{n}_relevo.jpg',quality=82,subsampling=0)
    json.dump({'n':n,'tri':tri,'met':round(float(np.mean(met)),2),'p':np.round(P,5).ravel().tolist(),'nn':np.round(N,3).ravel().tolist(),'u':np.round(U,5).ravel().tolist(),'i':I.ravel().tolist()},open(f'{out}/{n}.json','w'))
