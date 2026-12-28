"""texturas do Caio realista: python3 tex.py pasta_src referencia.png caio_cor.webp(estampas) saida"""
import sys,json,numpy as np,cv2
from PIL import Image
src,ref,est,out=sys.argv[1:5];d=json.load(open('verts.json'));V=np.array(d['v'],np.float32);N=2048
op=lambda n,s=N:np.asarray(Image.open(f'{src}/{n}.tga').convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32)/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.3,.59,.11],np.float32)
lin=lambda c:np.where(c<=.04045,c/12.92,((np.maximum(c,0)+.055)/1.055)**2.4).astype(np.float32);sr=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055).astype(np.float32)
def mapa(g): # posição e normal 3D de cada texel
    M=np.zeros((N,N,6),np.float32);ok=np.zeros((N,N),bool)
    for t in np.array(d['g'][g]).reshape(-1,3):
        p=V[t];X=p[:,3]*N-.5;Y=(1-p[:,4])*N-.5;x0,x1,y0,y1=max(0,int(X.min())-1),min(N,int(X.max())+3),max(0,int(Y.min())-1),min(N,int(Y.max())+3)
        den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
        if abs(den)<1e-6 or x1<=x0 or y1<=y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));a=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/den;b=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/den;c=1-a-b
        e=-.04;m=(a>=e)&(b>=e)&(c>=e);q=np.concatenate([p[:,:3],p[:,5:8]],1);M[y0:y1,x0:x1][m]=(a[...,None]*q[0]+b[...,None]*q[1]+c[...,None]*q[2])[m];ok[y0:y1,x0:x1][m]=True
    # sangria: estende para fora das ilhas
    from scipy.ndimage import distance_transform_edt as ed
    dist,(iy,ix)=ed(~ok,return_indices=True);M=M[iy,ix];return M,ok,dist
TAN=lin(np.array([0xb4,0x7e,0x5e],np.float32)/255)
# ================= corpo =================
M,ok,_=mapa(0);x,y,z=M[...,0],M[...,1],M[...,2];nx,ny,nz=M[...,3],M[...,4],M[...,5];ax=np.abs(x)
C=op('m173_body_color');NM=op('m173_body_normal');SP=lum(op('m173_body_specular'));L=lum(C);sat=C.max(-1)-C.min(-1)
pele=((C[...,0]>.42)&(C[...,0]-C[...,2]>.10)).astype(np.float32);pele=cv2.GaussianBlur(cv2.morphologyEx(cv2.morphologyEx(pele,cv2.MORPH_CLOSE,np.ones((15,15))),cv2.MORPH_OPEN,np.ones((9,9))),(0,0),1.5)*(y<1.27)
bota=(np.mgrid[0:N,0:N][0]/N>.70).astype(np.float32)*(y<.30)
pano=(1-pele)*(1-bota)
# etiquetas do uniforme original
marca=((L>.27)|((C[...,2]-C[...,0]>.09)&(L>.16)))&(pano>.6)&(y>1.2);marca=cv2.dilate(cv2.morphologyEx(marca.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9))),np.ones((17,17)));
C8=cv2.inpaint((C*255).astype(np.uint8),marca,9,cv2.INPAINT_TELEA).astype(np.float32)/255;NM=np.where(marca[...,None]>0,cv2.GaussianBlur(cv2.inpaint((NM*255).astype(np.uint8),marca,9,cv2.INPAINT_TELEA),(0,0),1).astype(np.float32)/255,NM)
# correias do coldre: copia a outra perna espelhada
from scipy.spatial import cKDTree
fx=ok&(y>.545)&(y<.80)&(x<0)&(pano>.5);bom=ok&(pano>.5)&(y>.50)&(y<.86)&(x>.002);iy,ix=np.nonzero(bom);T=cKDTree(M[iy,ix][:,:3]*np.array([-1,1,1]));jy,jx=np.nonzero(fx);_,k=T.query(M[jy,jx][:,:3]);w=(ss(.545,.565,M[jy,jx,1])*ss(.80,.78,M[jy,jx,1]))[:,None];C8[jy,jx]=C8[jy,jx]*(1-w)+C8[iy[k],ix[k]]*w;q=NM[iy[k],ix[k]].copy();q[:,0]=1-q[:,0];NM[jy,jx]=NM[jy,jx]*(1-w)+q*w
L=lum(C8);media=np.median(L[ok&(pano>.8)]);rel=np.clip(L/media,.35,2.4)
AZ=np.array([0x15,0x21,0x3b],np.float32)/255
cor=AZ*(rel[...,None]**.75);rug=np.full((N,N),.86,np.float32)
def poe(c,m,r=None):
    global cor,rug
    m=np.clip(m,0,1);cor=cor*(1-m[...,None])+c*m[...,None]
    if r is not None:rug=rug*(1-m)+r*m
rnd=np.random.default_rng(3);gr=cv2.GaussianBlur(rnd.normal(0,1,(N,N)).astype(np.float32),(0,0),1.1);gr/=gr.std();gm=cv2.GaussianBlur(rnd.normal(0,1,(N,N)).astype(np.float32),(0,0),14);gm/=gm.std()
braco=(ax>.150)&(y>.8)&(y<1.45)&(ax>.165-.0*y)
PR=np.array([.075,.077,.082],np.float32);pre=lambda f=1:PR*f*(rel[...,None]**.5)
E2=.0011;fa=lambda v,a,b,e=E2:ss(a-e,a+e,v)*ss(b+e,b-e,v)
tor=(ax<.172)&(y>.99)
# alças por cima dos ombros
linha=np.where(y>1.33,.118,.118+(1.33-y)*.42);alca=fa(ax-linha,-.0185,.0185)*tor*(y>1.19)*(pano>.5)
poe(pre(1.0),alca,.9);poe(pre(.45),(fa(ax-linha,-.0165,-.0150,.0006)+fa(ax-linha,.0150,.0165,.0006))*tor*(y>1.19)*(pano>.5))
CZ=np.array([.66,.68,.69],np.float32);refl=(CZ+gr[...,None]*.02)*np.clip(rel[...,None],.75,1.25)**.45
def faixa(m,borda):poe(AZ*.55,borda);poe(refl,m,.38)
# faixas: mangas, laterais, costas e canelas
fm=braco*(pano>.5);faixa(fa(y,1.268,1.300)*fm,fa(y,1.265,1.303)*fm)
poe(cor*.62,fa(y,1.236,1.239,.0012)*fm)
fr=(nz>.05)*tor;xl=.128;faixa(fa(ax-xl,-.0095,.0095)*fa(y,1.045,1.185)*fr,fa(ax-xl,-.012,.012)*fa(y,1.045,1.187)*fr)
co=(nz<-.05)*tor;faixa(fa(ax-.090,-.0095,.0095)*fa(y,1.06,1.40)*co,fa(ax-.090,-.012,.012)*fa(y,1.058,1.402)*co)
pn=(y<.85)*(pano>.5);faixa(fa(y,.318,.352)*pn,fa(y,.315,.355)*pn)
# filete vermelho na lateral da calça
xp=.1;poe(np.array([.62,.07,.07])*np.clip(rel[...,None],.6,1.4)**.5,fa(z-(-.004),-.0065,.0065)*(ax>xp)*(nx*np.sign(x)>.35)*((fa(y,.26,.314)+fa(y,.356,.90))*(pano>.5)),.8)
# joelheiras
kx=ax-.103;kn=(fa(kx,-.047,.047,.002)*fa(y,.425,.575,.002))*(nz>.15)*(pano>.5);poe(pre(1.1)*(1+.10*gr[...,None]),kn,.62);co2=(fa(kx,-.043,.043,.001)*fa(y,.430,.570,.001)-fa(kx,-.0405,.0405,.001)*fa(y,.4325,.5675,.001))*(nz>.15)*(pano>.5);poe(pre(.35),np.clip(co2,0,1))
for h in(.468,.500,.532):poe(pre(.4),fa(y,h,h+.0022,.0006)*(np.abs(kx)<.040)*(nz>.15)*(pano>.5))
# estampas
E=np.asarray(Image.open(est).convert('RGBA')).astype(np.float32)/255;esc=E[516:900,4:388].copy();let=E[516:900,396:780].copy()
def estampa(im,u,v,cu,cv_,s,m,forro=None):
    U=((u-cu)/s+.5)*383;Vv=(.5-(v-cv_)/s)*383;q=cv2.remap(im,U.astype(np.float32),Vv.astype(np.float32),cv2.INTER_LINEAR,borderValue=(0,0,0,0));d2=np.maximum(np.abs(u-cu),np.abs(v-cv_))/s
    if forro:poe(AZ*.60,(d2<forro+.03).astype(np.float32)*m);poe(AZ*.88*(1+.05*gr[...,None]),(d2<forro).astype(np.float32)*m,.9)
    poe(q[...,:3]*(1+.035*gr[...,None])*np.clip(rel[...,None],.7,1.3)**.3,q[...,3]*m,.75)
fp=(nz>.1)*tor*(y>1.1);estampa(esc,x,y,.076,1.350,.058,fp,.56);estampa(let,x,y,.076,1.281,.064,fp,.54)
ct=(nz<-.1)*tor;estampa(esc,-x,y,0,1.375,.118,ct);estampa(let,-x,y,0,1.250,.128,ct)
for s in(1,-1):estampa(esc,-(z+.004)*s,y,-.012*s,1.355,.060,(x*s>.17)*(nx*s>.2)*(pano>.5),.56)
# botas pretas
b=pre(.95);cor=cor*(1-bota[...,None])+np.clip(C8*.95,0,1)*bota[...,None];rug=rug*(1-bota)+.42*bota
# pele dos braços e luvas
sk=lin(C8);md=np.median(sk[ok&(pele>.9)&(y>1.0)],0);sk=sr(sk*(TAN/md)*(1+.03*gm[...,None]));cor=cor*(1-pele[...,None])+sk*pele[...,None];rug=rug*(1-pele)+.58*pele
luva=ss(.934,.932,y)*(y>.6)*(ax>.13)*(z>-.2)*(pele>.3);rl=np.clip(lum(sk)/np.median(lum(sk)[ok&(pele>.9)]),.5,1.5)[...,None];poe(PR*.95*rl**1.6*(1+.10*gr[...,None]),luva,.42+.05*np.clip(gr,-1,1));poe(PR*.3,fa(y,.901,.904,.0008)*(ax>.17)*(pele>.3));poe(PR*1.6,fa(y,.9315,.934,.0006)*(ax>.17)*(pele>.3))
aob=1.0;cor=np.clip(cor*aob,0,1)
Image.fromarray((cor*255).astype(np.uint8)).save(f'{out}/corpo_cor.png');Image.fromarray((np.clip(NM,0,1)*255).astype(np.uint8)).save(f'{out}/corpo_relevo.png');Image.fromarray((np.clip(rug-(SP-SP.mean())*.35,.2,1)*255).astype(np.uint8)).save(f'{out}/corpo_brilho.png')
# ================= equipamento =================
Q=op('m173_equipment_color');QS=lum(op('m173_equipment_specular'));Q=np.clip(Q*np.array([.98,1,1.03]),0,1);Q[int(.79*N):int(.89*N),int(.25*N):int(.31*N)]=.055;Q[int(.79*N):int(.89*N),int(.31*N):int(.37*N)]=(.74,.76,.78);r=np.clip(.72-QS*.6,.25,1);r[int(.79*N):int(.89*N),int(.31*N):int(.37*N)]=.25;r[int(.79*N):int(.89*N),int(.25*N):int(.31*N)]=.5
qn=op('m173_equipment_normal');qn[int(.79*N):int(.89*N),int(.25*N):int(.37*N)]=(.5,.5,1)
Image.fromarray((Q*255).astype(np.uint8)).save(f'{out}/equipo_cor.png');Image.fromarray((qn*255).astype(np.uint8)).save(f'{out}/equipo_relevo.png');Image.fromarray((r*255).astype(np.uint8)).save(f'{out}/equipo_brilho.png')
# ================= cabeça =================
M,ok,_=mapa(2);x,y,z=M[...,0],M[...,1],M[...,2];nx,ny,nz=M[...,3],M[...,4],M[...,5];ax=np.abs(x);C=lin(op('m175_head_color'));SP=lum(op('m175_head_specular'))
gy,gx=np.mgrid[0:N,0:N]/N;face=~((gx<.37)&(gy>.56+.42*gx));P=np.asarray(Image.open(ref).convert('RGB')).astype(np.float32)/255
bo=ok&face&(ax<.06)&(z>.05)&(y>1.66)&(y<1.69)&(ax>.03);md=np.median(C[bo],0);H=C*(TAN/md);H[~face]=C[~face]
esc_=ss(.10,.035,lum(C));ch=esc_*face;lb=cv2.GaussianBlur(lum(H),(0,0),6);H=H*(1-ch[...,None])+np.clip(H+(lum(H)-lb)[...,None]*1.3,.001,1)*np.array([.80,.78,.78])*ch[...,None]
am=lambda im:cv2.resize(lin(im),None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC);F,Lp=am(P[541:878,551:797]),am(P[541:878,802:1016])
yy=[1.50,1.588,1.6345,1.661,1.707,1.721,1.781,1.84];fy=np.interp(y,yy,[900,730,572,493,368,333,178,20]);fxx=352.5+x*np.interp(y,[1.60,1.6345,1.68],[2592,2640,2676])
nt=z[ok&face&(ax<.01)].max();s0=np.interp(y,yy,[860,690,550,490,365,330,180,16]);el=ok&face&(ax>.082)&(y>1.66)&(y<1.71);ze=z[el].mean() if el.any() else -.01;kx=(615-262)/(nt-ze);sx=np.clip(615-(nt-z)*kx,30,612);print('nariz',nt,'orelha',ze,'px/m',kx)
A=cv2.remap(F,fxx.astype(np.float32),fy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);B=cv2.remap(Lp,sx.astype(np.float32),s0.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
A,B=np.maximum(A,.002),np.maximum(B,.002)
wf=ss(.45,.80,nz/np.maximum(np.hypot(nx,nz),.01))*ss(.074,.058,ax);ov=ok&face&(wf>.25)&(wf<.75)&(y>1.66)&(y<1.70);B*=np.clip(A[ov].mean(0)/B[ov].mean(0),.6,1.6)
R=A*wf[...,None]+B*(1-wf[...,None])
# tira a luz da foto comparando com a pele original do modelo em baixa frequência
def suave(c,m,s):return cv2.GaussianBlur(c*m[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(m,(0,0),s),1e-3)[...,None]
mm=(ok&face).astype(np.float32);lr=suave(R,mm,70);t=lum(lr);R*=(np.clip(t/np.median(t[bo]),.4,1.7)**-.5)[...,None];R*=TAN/np.median(R[bo],0)
t=lum(R);loc=lum(suave(R,mm,14));R*=(np.minimum(t,loc*1.22)/np.maximum(t,1e-4))[...,None]
g=sr(R);g=np.clip(g+.45*(g-cv2.GaussianBlur(g,(0,0),3)),0,1);R=lin(g)
# onde a foto entra: rosto e barba; ficam do modelo cabelo, orelhas, nuca e as bordas dos olhos
orel=ze+.030;mk=ss(1.768,1.750,y-.0*ax)*ss(1.578,1.592,y+.10*np.maximum(0,.03-ax)*0+np.clip((.05-z)*.12,0,.02))*ss(orel-.002,orel+.012,z)*face*ss(1.782,1.758,y+np.clip(ax-.052,0,1)*2.0)
olho=np.exp(-(((ax-.0353)/.0200)**2+((y-1.7065)/.0078)**2)**2);mk=mk*(1-np.clip(olho*1.3,0,1))
nar=ss(.030,.023,ax)*ss(1.654,1.660,y)*ss(1.712,1.690,y);mk=mk*(1-nar);H=H*(1-mk[...,None])+R*mk[...,None]
# sombra de barba embaixo do queixo
sob=ss(1.560,1.585,y)*ss(-.15,-.55,ny)*ss(orel,orel+.02,z)*face*(1-mk);H*=(1-(sob*(.55+.18*gr))[...,None]*np.array([.9,1,1.05])*.9)
ol=np.clip(olho*1.3,0,1)*face*(nz>.0);H=np.maximum(H,(TAN*.42)*ol[...,None])
# olhos castanhos
ir=(gx>.2)&(gx<.36)&(gy>.84);hc=C.copy();hs=sr(hc);cinza=ir&(lum(hs)<.55)&(gy>.90)&(gy<.96)&(np.hypot(gx-.264,gy-.934)<.018);H[cinza]*=np.array([.62,.42,.30])
Hs=np.clip(sr(H),0,1);r=np.clip(.62-(SP-np.median(SP[bo]))*.5,.3,.95);r=r*(1-ch)+np.clip(.80-(lum(H)-lb)*4,.6,.95)*ch;r=np.where(ir,.12,r);r=r*(1-mk)+(.60+.15*np.clip((.35-lum(Hs))*3,0,1))*mk
Image.fromarray((Hs*255).astype(np.uint8)).save(f'{out}/cabeca_cor.png');Image.fromarray((op('m175_head_normal')*255).astype(np.uint8)).save(f'{out}/cabeca_relevo.png');Image.fromarray((r*255).astype(np.uint8)).save(f'{out}/cabeca_brilho.png')

# ================= atlas do jogo =================
from PIL import Image as I
def cel(n,s,b=None):
    im=I.open(f'{out}/{n}.png').convert('RGB');return im.resize((s,s),I.LANCZOS)
C=I.new('RGB',(2560,1536));R=I.new('RGB',(2560,1536),(128,128,200))
for n,x,y,s in(('corpo',0,0,1536),('cabeca',1536,0,1024),('equipo',1536,1024,512)):
    C.paste(cel(n+'_cor',s),(x,y));nr=np.asarray(cel(n+'_relevo',s)).copy();nr[...,2]=np.asarray(cel(n+'_brilho',s))[...,0];R.paste(I.fromarray(nr),(x,y))
C.save(f'{out}/socorrista_cor.webp',quality=86,method=6);R.save(f'{out}/socorrista_relevo.jpg',quality=88,subsampling=0)
