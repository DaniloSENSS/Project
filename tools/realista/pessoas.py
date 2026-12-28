"""texturas das pessoas: python3 pessoas.py pasta_src pasta_dados pasta_saida Nome...
junta corpo, cabeça, transparências e equipamento numa imagem só e ajusta pele, cabelo e roupa ao personagem"""
import sys,json,glob,os,numpy as np,cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
src,dados,out=sys.argv[1:4]
hexa=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((np.maximum(c,0)+.055)/1.055)**2.4).astype(np.float32);sr=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055).astype(np.float32)
lum=lambda c:c@np.array([.3,.59,.11],np.float32);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# pele: cor média desejada; cabelo: (cor, força); roupa: cor nova da parte de cima
CFG={
 'Medical_Female_02':dict(pele='#b98a70'),
 'Business_Female_03':dict(roupa=('#5e1824',(.44,1.60)),claro=.56),
 'Male_Adult_05':dict(pele='#8a5f45',pele_corpo=.88),
 'Female_Adult_12':dict(pele='#8a5b42',cabelo=('#17100e',.92),roupa=('#c0761a',(.93,1.66)),claro=.36),
 'Sports_Male_01':dict(trapo=1),
 'Male_Adult_17':dict(semlogo=1),
 'Male_Adult_04':dict(),'Male_Adult_03':dict(),'Police_Male_02':dict(limpa=1),
 'Business_Female_02':dict(grisalho=1),
 'Medical_Female_01':dict(pele='#6e4735',cabelo=('#17110f',.7)),
 'Business_Male_07':dict(pele='#6b4635'),
 'Fire_Male_06':dict(suja=.35)}
def ler(p,s,m='RGB'):return np.asarray(Image.open(p).convert(m).resize((s,s),Image.LANCZOS)).astype(np.float32)/255
def mapa(V,tri,N,ox,oy,W):
    M=np.zeros((N,N,3),np.float32);ok=np.zeros((N,N),bool)
    for t in tri:
        p=V[t];X=p[:,3]*N-.5;Y=(1-p[:,4])*N-.5;x0,x1,y0,y1=max(0,int(X.min())-1),min(N,int(X.max())+3),max(0,int(Y.min())-1),min(N,int(Y.max())+3)
        d=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
        if abs(d)<1e-6 or x1<=x0 or y1<=y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));a=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/d;b=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/d;c=1-a-b;m=(a>=-.05)&(b>=-.05)&(c>=-.05)
        M[y0:y1,x0:x1][m]=(a[...,None]*p[0,:3]+b[...,None]*p[1,:3]+c[...,None]*p[2,:3])[m];ok[y0:y1,x0:x1][m]=True
    iy,ix=edt(~ok,return_distances=False,return_indices=True);return M[iy,ix],ok
def pele_de(C):
    r,g,b=C[...,0],C[...,1],C[...,2];return ss(.03,.10,r-b)*ss(.0,.03,r-g)*ss(.13,.24,lum(C))
def faz(n):
    c=CFG.get(n,{});d=json.load(open(f'{dados}/{n}.json'));L=d['larg'];P=f'{src}/{n}';pre=os.path.basename(glob.glob(P+'/*_body_color.tga')[0]).split('_')[0]
    V=np.array(d['v'],np.float32);cor=np.zeros((1024,L,4),np.float32);cor[...,3]=1;rel=np.zeros((1024,L,3),np.float32);rel[:]=(.5,.5,.8)
    pecas=[('body',0,0,1024),('head',1024,0,1024),('opacity',2048,0,512)]+[(e.split('_',1)[1],2048+512*(i>0),512*(i==0),512) for i,e in enumerate(d['ext'][:2])]
    for q,(nm,ox,oy,s) in enumerate(pecas):
        if q<5 and not d['g'][q if q<3 else q]:continue
        f=f'{P}/{pre}_{nm}'
        cf=f+'_color.tga' if os.path.exists(f+'_color.tga') else f+'_opacity_color.tga'
        A=ler(cf,s,'RGBA');C=A[...,:3].copy();C0=C.copy();al=A[...,3] if nm=='opacity' or 'opacity' in cf else np.ones((s,s),np.float32)
        nr=ler(f+'_normal.tga',s) if os.path.exists(f+'_normal.tga') else np.dstack([np.full((s,s),v,np.float32) for v in(.5,.5,1)])
        sp=lum(ler(f+'_specular.tga',s)) if os.path.exists(f+'_specular.tga') else np.full((s,s),.12,np.float32)
        gy,gx=np.mgrid[0:s,0:s]/s
        if nm=='head':
            ros=~((gx<.37)&(gy>.56+.42*gx));k=pele_de(C)*ros;zona=ros&(gx>.38)&(gx<.62)&(gy>.28)&(gy<.46);md=np.median(lin(C[zona&(k>.6)]),0) if (zona&(k>.6)).sum()>50 else None
            if 'pele' in c and md is not None:
                G=lin(hexa(c['pele']))/md;C=C*(1-k[...,None])+sr(lin(C)*G)*k[...,None]
            r=np.clip(.66-(sp-np.median(sp[ros]))*.6,.32,.95);cab=(1-k)*ros*ss(.62,.50,lum(C)) if n!='Police_Male_02' else 0*gx;r=r*(1-cab)+.78*cab;r=np.where((gx>.2)&(gx<.36)&(gy>.84),.14,r)
        else:r=np.clip(.86-sp*.9,.3,.95);k=pele_de(C)
        if nm=='body' and ('pele' in c or 'roupa' in c or 'limpa' in c or 'trapo' in c or 'semlogo' in c):
            M,ok=mapa(V,np.array(d['g'][0]).reshape(-1,3),s,ox,oy,L);x,y=np.abs(M[...,0]),M[...,1];pl=k*np.clip(((x>.165)&(y<1.25))|(y>1.42)|(y<.62),0,1)
            if 'pele_corpo' in c:pl=((x>.165)&(y<c['pele_corpo'])).astype(np.float32)*ss(.10,.2,lum(C));print(n,'mao',np.median(C[ok&(pl>.6)],0))
            if 'pele' in c and (pl>.6).sum()>200:C=C*(1-pl[...,None])+sr(lin(C)*(lin(hexa(c['pele']))/np.median(lin(C[ok&(pl>.6)]),0)))*pl[...,None]
            if 'roupa' in c:
                h,(a,b)=c['roupa'];m=ss(a-.01,a+.01,y)*ss(b+.01,b-.01,y);m=m*(1-(k>.25)*(lum(C0)>c.get('claro',.5))*((x>.165)&(y<.95)|(y<.50)|(y>1.44)));l=lum(C);ref=np.median(l[ok&(m>.9)]);sat=C.max(-1)-C.min(-1);m=m*np.where(sat>.35,0,1);t=np.clip(l/max(ref,.02),.3,2.2)**.8;C=C*(1-m[...,None])+np.clip(hexa(h)*t[...,None],0,1)*m[...,None]
        if 'cabelo' in c and nm in('head','opacity'):
            h,f0=c['cabelo'];m=(np.ones((s,s),np.float32) if nm=='opacity' else (1-pele_de(ler(cf,s)))*ros*ss(.30,.24,gy-np.clip(np.abs(gx-.5)-.13,0,.4)*1.6))*f0;l=lum(C);t=np.clip(l/max(np.median(l[(m>.5*f0)&(al>.4)]) if (m>.5*f0).any() else .2,.02),.35,2.);C=C*(1-m[...,None])+np.clip(hexa(h)*(t[...,None]**.9),0,1)*m[...,None]
        if 'semlogo' in c and nm=='body':
            m=((M[...,0]>.03)&(M[...,0]<.17)&(M[...,1]>1.30)&(M[...,1]<1.47)&(M[...,2]>0)&(lum(C)>.22)&(C.max(-1)-C.min(-1)<.3)).astype(np.uint8);m=cv2.dilate(m,np.ones((7,7),np.uint8));print(n,'logo',m.sum());C=cv2.inpaint((np.clip(C,0,1)*255).astype(np.uint8),m,4,cv2.INPAINT_TELEA).astype(np.float32)/255
        if 'trapo' in c and nm=='body':
            m=(1-ss(.15,.5,k))*ss(.70,.74,M[...,1])*ss(1.10,1.06,M[...,1])*(np.abs(M[...,0])<.17);C=C*(1-m[...,None])+np.clip(hexa('#3a3128')*(.55+1.6*lum(C)[...,None]),0,1)*m[...,None]
        if 'grisalho' in c and nm in('head','opacity'):
            m=np.ones((s,s),np.float32) if nm=='opacity' else np.clip(1-ros*np.exp(-(((gx-.5)/.17)**4+((gy-.37)/.20)**4))-(1-ros),0,1)*np.maximum(ss(.60,.52,gy),ss(.27,.31,np.abs(gx-.5))*ros);l=lum(C);C=C*(1-m[...,None])+(l[...,None]*np.array([1.0,.985,.96],np.float32)*1.04)*m[...,None]
        if 'limpa' in c:
            am=((C[...,0]-C[...,2]>.16)&(C[...,0]>.3)).astype(np.uint8) if nm=='body' else np.zeros((s,s),np.uint8);am=am*(1-(k>.5)*0);am=cv2.dilate(am.astype(np.uint8),np.ones((7,7)));C=cv2.inpaint((np.clip(C,0,1)*255).astype(np.uint8),am,5,cv2.INPAINT_TELEA).astype(np.float32)/255
        if 'suja' in c:C=C*(1-c['suja'])
        # sangria das bordas transparentes: a cor continua para fora do fio
        if nm=='opacity' or 'opacity' in cf:
            iy,ix=edt(al<.5,return_distances=False,return_indices=True);C=C[iy,ix];r[:]=.72 if nm=='opacity' else .25
        cor[oy:oy+s,ox:ox+s,:3]=np.clip(C,0,1);cor[oy:oy+s,ox:ox+s,3]=al;rel[oy:oy+s,ox:ox+s,:2]=nr[...,:2];rel[oy:oy+s,ox:ox+s,2]=r
    im=Image.fromarray((cor*255+.5).astype(np.uint8),'RGBA')
    if not d['g'][2] and not any('glasses' in e for e in d['ext']):im=im.convert('RGB')
    im.save(f'{out}/{n}_cor.webp',quality=82,method=5,alpha_quality=80);im=Image.fromarray((np.clip(rel,0,1)*255+.5).astype(np.uint8)).resize((int(L*.625),640),Image.LANCZOS);im.save(f'{out}/{n}_relevo.jpg',quality=84,subsampling=0)
    print(n,os.path.getsize(f'{out}/{n}_cor.webp')//1024,os.path.getsize(f'{out}/{n}_relevo.jpg')//1024,'KB',d['ext'])
for n in sys.argv[4:]:faz(n)
