// uso: node bake.mjs pasta_src saida.bin  -> junta corpo (Police_Male_04) e cabeça (Police_Male_06) do Microsoft Rocketbox (MIT) no esqueleto do jogo
globalThis.window=globalThis;globalThis.self=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
import fs from 'fs';import * as THREE from 'three';import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';console.warn=()=>{};
const CORTE=JSON.parse(process.env.CORTE||"[]");const V=(...a)=>new THREE.Vector3(...a),dir=process.argv[2],load=(n)=>{const b=fs.readFileSync(`${dir}/${n}`);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');g.updateMatrixWorld(true);return g};
const parte=(n,mats)=>{const g=load(n);let m;g.traverse(o=>{if(o.isSkinnedMesh)m=o});const J={};m.skeleton.bones.forEach(b=>{J[b.name]=V().setFromMatrixPosition(b.matrixWorld).multiplyScalar(.01)});return{m,G:m.geometry,J,mats}};
const corpo=parte('Police_Male_04_facial.fbx',{0:0,2:1}),cab=parte('Police_Male_06_facial.fbx',{1:2});
// juntas do jogo
const JG={quadril:V(0,.95,0),AL:V(.185,1.42,0),FL:V(.215,1.14,0),ML:V(.22,.86,.02),LL:V(.095,.92,0),SL:V(.1,.49,0),PL:V(.1,.09,-.004)},esp=(v,s)=>V(v.x*s,v.y,v.z);
const T0=V(0,.022,.012); // tronco
function mats(J){const M={},tr=(d)=>new THREE.Matrix4().makeTranslation(d.x,d.y,d.z);
 const seg=(a,b,A,B,estica=1)=>{const u=b.clone().sub(a),U=B.clone().sub(A),k=U.length()/u.length();u.normalize();U.normalize();const q=new THREE.Quaternion().setFromUnitVectors(u,U);const S=new THREE.Matrix4();if(estica){const e=k-1,x=u;S.set(1+e*x.x*x.x,e*x.x*x.y,e*x.x*x.z,0,e*x.x*x.y,1+e*x.y*x.y,e*x.y*x.z,0,e*x.x*x.z,e*x.y*x.z,1+e*x.z*x.z,0,0,0,0,1)}return tr(A).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(S).multiply(tr(a.clone().negate()))};
 M.tronco=tr(T0);
 for(const [l,s] of [['L',1],['R',-1]]){const j=(n)=>J[`Bip01_${l}_${n}`],g=(n)=>esp(JG[n],s);
  const ombro=j('UpperArm').clone().add(T0);ombro.x=lerp(ombro.x,.185*s,.6);ombro.y=lerp(ombro.y,1.42,.6);ombro.z=lerp(ombro.z,0,.6);
  M['cl'+l]=tr(ombro.clone().sub(j('UpperArm')).lerp(T0,.5));
  M['ua'+l]=seg(j('UpperArm'),j('Forearm'),ombro,g('FL'));M['fa'+l]=seg(j('Forearm'),j('Hand'),g('FL'),g('ML'));
  { // mão: mesma volta do antebraço, dedos para baixo
   const dedos=j('Finger2').clone().sub(j('Hand')).normalize(),q=new THREE.Quaternion().setFromUnitVectors(dedos,V(-.04*s,-1,.06).normalize());M['ma'+l]=tr(g('ML')).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(tr(j('Hand').clone().negate()))}
  M['th'+l]=seg(j('Thigh'),j('Calf'),g('LL'),g('SL'));M['ca'+l]=seg(j('Calf'),j('Foot'),g('SL'),g('PL'));
  const f=j('Foot'),t=j('Toe0').clone().sub(f),y=Math.atan2(t.x,t.z);M['pe'+l]=tr(g('PL')).multiply(new THREE.Matrix4().makeRotationY(-y+.10*s)).multiply(new THREE.Matrix4().makeScale(1,.885,1)).multiply(tr(f.clone().negate()));}
 return M}
const smo=(t)=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};const lerp=(a,b,t)=>a+(b-a)*t;
// osso do Rocketbox -> [matriz, osso do jogo]
const mapa=(n)=>{const s=n.includes('_L_')?'L':n.includes('_R_')?'R':'',L=s==='L';
 if(/Clavicle/.test(n))return['cl'+s,2];if(/UpperArm/.test(n))return['ua'+s,L?4:6];if(/Forearm/.test(n))return['fa'+s,L?5:7];
 if(/Finger0/.test(n))return['ma'+s,L?5:7];if(/Finger/.test(n))return['ma'+s,L?17:16];if(/Hand/.test(n))return['ma'+s,L?5:7];
 if(/Thigh/.test(n))return['th'+s,L?8:10];if(/Calf/.test(n))return['ca'+s,L?9:11];if(/Foot|Toe/.test(n))return['pe'+s,L?18:19];
 if(/Spine[12]/.test(n))return['tronco',2];if(/Spine/.test(n))return['tronco',1];if(/^Bip01$|Pelvis/.test(n))return['tronco',0];return['tronco',3]};
const MORF=[['AK_09_EyeBlinkLeft','AK_10_EyeBlinkRight'],['AK_25_JawOpen'],['AA_VI_13_O'],['AK_01_BrowDownLeft','AK_02_BrowDownRight'],['AK_03_BrowInnerUp']],nm=MORF.length;
const out=[[],[],[]],verts=[],key=new Map();
for(const {m,G,J,mats:mm} of [corpo,cab]){const eCab0=mm[1]===2,M=mats(J),B=m.skeleton.bones.map(b=>[...mapa(b.name),b.name]),P=G.attributes.position,N=G.attributes.normal,U=G.attributes.uv,I=G.attributes.skinIndex,W=G.attributes.skinWeight,D=m.morphTargetDictionary,mt=MORF.map(l=>l.map(k=>G.morphAttributes.position[D[Object.keys(D).find(x=>x.endsWith(k))]]));
 const PUN={};for(const [l,s] of [['L',1],['R',-1]]){const j=(n)=>J[`Bip01_${l}_${n}`].clone().applyMatrix4(M['ma'+l]),k=j('Finger1').sub(j('Finger4')).normalize(),d=j('Finger2').sub(j('Hand')).normalize(),palma=V().crossVectors(k,d).normalize();if(palma.x*s>0)palma.negate();
   const gira=(c,ax,a)=>new THREE.Matrix4().makeTranslation(c.x,c.y,c.z).multiply(new THREE.Matrix4().makeRotationAxis(ax,a)).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z)),sg=d.clone().applyAxisAngle(k,.5).dot(palma)>0?1:-1;
   for(let f=1;f<5;f++){const A=gira(j('Finger'+f),k,1.05*sg),B=gira(j(`Finger${f}1`),k,1.45*sg),C=gira(j(`Finger${f}2`),k,.75*sg);PUN[`Bip01_${l}_Finger${f}`]=A;PUN[`Bip01_${l}_Finger${f}1`]=A.clone().multiply(B);PUN[`Bip01_${l}_Finger${f}2`]=A.clone().multiply(B).multiply(C)}
   const e0=j('Finger01').sub(j('Finger0')).normalize(),ek=V().crossVectors(e0,palma).normalize(),A=gira(j('Finger0'),ek,.55),B=gira(j('Finger01'),ek,.45),C=gira(j('Finger02'),ek,.5);PUN[`Bip01_${l}_Finger0`]=A;PUN[`Bip01_${l}_Finger01`]=A.clone().multiply(B);PUN[`Bip01_${l}_Finger02`]=A.clone().multiply(B).multiply(C);
   if(!eCab0)console.log(l,'palma',palma.toArray().map(x=>x.toFixed(2)),'nós dos dedos',j('Finger2').toArray().map(x=>x.toFixed(3)),j('Finger1').toArray().map(x=>x.toFixed(3)))}
 const W0=m.matrixWorld.clone(),N0=new THREE.Matrix3().getNormalMatrix(W0),t=V(),u=V(),eCab=mm[1]===2;
 for(const g of G.groups){const o=mm[g.materialIndex];if(o===undefined)continue;
  for(let i=g.start;i<g.start+g.count;i+=3){
   if(o===1&&descarta([0,1,2].map(k=>[U.getX(i+k),U.getY(i+k)])))continue;
   for(let k=i;k<i+3;k++){const p=V().fromBufferAttribute(P,k).applyMatrix4(W0).multiplyScalar(.01),n=V().fromBufferAttribute(N,k).applyMatrix3(N0).normalize(),np=V(),nn=V(),w={},pu=V();
    let tot=0;for(let q=0;q<4;q++)tot+=W.getComponent(k,q);
    for(let q=0;q<4;q++){const v=W.getComponent(k,q)/tot;if(!v)continue;const [mk,b0,bn]=B[I.getComponent(k,q)],b=b0===16?7:b0===17?5:b0;np.addScaledVector(t.copy(p).applyMatrix4(M[mk]),v);if(PUN[bn])t.applyMatrix4(PUN[bn]);pu.addScaledVector(t,v);nn.addScaledVector(u.copy(n).transformDirection(M[mk]),v);w[b]=(w[b]||0)+v}
    nn.normalize();const e=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),md=mt.map(l=>{const d=V();if(eCab)for(const a of l){const x=V().fromBufferAttribute(a,k);d.add(x)}return d.transformDirection?d.applyMatrix3(new THREE.Matrix3().setFromMatrix4(W0)).multiplyScalar(.01):d});
    const uv=[U.getX(k),U.getY(k)],id=[o,...[...np,...nn].map(v=>v.toFixed(4)),...uv.map(v=>v.toFixed(5)),...md.flatMap(d=>[...d].map(v=>v.toFixed(4)))].join();let ix=key.get(id);if(ix===undefined){ix=verts.length;key.set(id,ix);verts.push({p:np,n:nn,uv,e,md,o,src:p,pu:pu.sub(np)})}out[o].push(ix)}}}
}
function descarta(T){const x=(T[0][0]+T[1][0]+T[2][0])/3,y=1-(T[0][1]+T[1][1]+T[2][1])/3;return process.env.TUDO?false:(CORTE.some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d))}
// ---- peças: tira coldre, algemas, crachá, chaveiros e o microfone; põe estetoscópio e rádio de ombro
const pai=new Map(),acha=(k)=>{while(pai.get(k)!==k){pai.set(k,pai.get(pai.get(k)));k=pai.get(k)}return k},kp=(i)=>verts[i].src.toArray().map(x=>x.toFixed(4)).join();
for(const i of out[1])if(!pai.has(kp(i)))pai.set(kp(i),kp(i));for(let i=0;i<out[1].length;i+=3){const a=acha(kp(out[1][i]));for(const j of[1,2])pai.set(acha(kp(out[1][i+j])),a)}
const cx={};for(const i of out[1]){const k=acha(kp(i)),v=verts[i],c=cx[k]||(cx[k]={lo:[9,9,9,9,9],hi:[-9,-9,-9,-9,-9]});[...v.p,v.uv[0],1-v.uv[1]].forEach((x,q)=>{c.lo[q]=Math.min(c.lo[q],x);c.hi[q]=Math.max(c.hi[q],x)})}
const fora=(c)=>c.lo[1]<.80||(c.lo[1]<.93&&c.lo[0]>.17&&c.lo[4]>.8)||(c.lo[2]>.04&&c.lo[0]>.15)||c.hi[1]>1.2||(c.lo[3]>.5&&c.hi[3]<.75&&c.lo[4]>.4&&c.hi[0]<0)||(c.lo[3]>.46&&c.hi[3]<.52&&c.hi[4]<.5)||(c.hi[0]<-.04&&c.lo[0]>-.14&&c.hi[2]<-.05&&c.lo[1]<.98);
{const novo=[];for(let i=0;i<out[1].length;i+=3)if(!fora(cx[acha(kp(out[1][i]))]))novo.push(out[1][i],out[1][i+1],out[1][i+2]);out[1]=novo}
for(const v of verts)if(v.o===0&&Math.abs(v.p.x)>.15&&v.p.y>.95&&v.p.y<1.47){const h=smo((1.47-v.p.y)/.06)*smo((v.p.y-.93)/.08);v.p.addScaledVector(v.n,(.0045+.0055*Math.exp(-(((v.p.y-1.235)/.03)**2)))*h)}
for(const v of verts)if(v.o===1&&v.p.y>.94&&v.p.y<1.045)v.p.addScaledVector(V(v.p.x,0,v.p.z-.03).normalize(),.006); // cinto por cima da camisa
// cabeça um pouco mais larga e cabelo com mais volume em cima, como na referência
for(const v of verts)if(v.o===2){v.p.x*=1+.042*smo((v.p.y-1.56)/.05);const h=smo((v.p.y-1.772)/.030)*(v.p.z>.075?smo((v.p.y-1.785)/.02):1);if(h>0){const q=Math.sin(v.p.x*190+v.p.z*70)*Math.sin(v.p.z*160-v.p.x*50);v.p.addScaledVector(v.n,h*(.0105+.0035*q))}}
const cab0=verts.findIndex(v=>v.o===2),rabo=verts.splice(cab0),tri0=out[0],zf=(x,y)=>{let z=-9;for(let i=0;i<tri0.length;i+=3){const[a,b,c]=[0,1,2].map(k=>verts[tri0[i+k]].p),d=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(d)<1e-10)continue;const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/d,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/d;if(u>=0&&v>=0&&u+v<=1)z=Math.max(z,u*a.z+v*b.z+(1-u-v)*c.z)}return z};
const PRETO=[.28,1-.84],ACO=[.34,1-.84],nv=(p,n,uv)=>{verts.push({p,n:n.normalize(),uv,e:[[2,1]],md:[],o:1,src:p});return verts.length-1};
const tubo=(pts,r,uv,sg=7)=>{const C=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),L=pts.length*3,F=C.computeFrenetFrames(L,false),b0=verts.length;for(let i=0;i<=L;i++){const p=C.getPoint(i/L),rr=typeof r==='function'?r(i/L):r;for(let j=0;j<sg;j++){const a=j/sg*Math.PI*2,n=F.normals[Math.min(i,L)].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[Math.min(i,L)],Math.sin(a));nv(p.clone().addScaledVector(n,rr),n,uv)}}
 for(let i=0;i<L;i++)for(let j=0;j<sg;j++){const a=b0+i*sg+j,b=b0+i*sg+(j+1)%sg;out[1].push(a,b,a+sg,b,b+sg,a+sg)}};
const S=(x,y,e)=>[x,y,zf(x,y)+e];
// estetoscópio
const X=-.078;tubo([[.083,1.505,.035],[.088,1.545,-.01],[.062,1.572,-.062],[0,1.578,-.078],[-.062,1.572,-.062],[-.090,1.545,-.01],[-.088,1.50,.045],S(-.080,1.455,.012),S(X,1.425,.012)],.0056,PRETO,8);
for(const s of[1,-1]){tubo([S(X,1.427,.012),S(X+.017*s,1.418,.013),S(X+.0255*s,1.392,.013)],.0056,PRETO);const e=S(X-.026*s,1.300,.014);tubo([S(X+.0255*s,1.396,.013),S(X+.0265*s,1.355,.014),S(X+.014*s,1.316,.014),S(X-.010*s,1.297,.013+(s>0?.004:0)),e],.0033,ACO);tubo([[e[0]+.006*s,e[1]-.001,e[2]],[e[0]-.006*s,e[1]+.001,e[2]]],.0058,PRETO)}
// rádio no ombro esquerdo
{const x=.118,y=1.437,z=zf(x,y-.02)+.013,w=.023,h=.046,d=.013,U=[.117,.190,.165,.338];const face=(a,b,c,d2,n,q)=>{const i=[a,b,c,d2].map((p,k)=>nv(V(...p),V(...n),q?[[U[0],1-U[3]],[U[2],1-U[3]],[U[2],1-U[1]],[U[0],1-U[1]]][k]:PRETO));out[1].push(i[0],i[1],i[2],i[0],i[2],i[3])};
 const c=.004,F=z+d,T=z-d;face([x-w+c,y-h+c,F],[x+w-c,y-h+c,F],[x+w-c,y+h-c,F],[x-w+c,y+h-c,F],[0,0,1],1);const P=[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]],Q=[[x-w+c,y-h+c],[x+w-c,y-h+c],[x+w-c,y+h-c],[x-w+c,y+h-c]],N=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let k=0;k<4;k++){const k2=(k+1)%4;face([...P[k],F-c],[...P[k2],F-c],[...Q[k2],F],[...Q[k],F],[N[k][0],N[k][1],1]);face([...P[k],T],[...P[k2],T],[...P[k2],F-c],[...P[k],F-c],[...N[k],0])}
 tubo([[x+.013,y+h-.002,z],[x+.013,y+h+.016,z],[x+.013,y+h+.022,z],[x+.014,y+h+.082,z-.002]],(t)=>t<.3?.0065:.0042-.0012*t,PRETO);tubo([[x-.010,y+h-.002,z],[x-.010,y+h+.011,z]],.006,PRETO)}
const desl=verts.length-cab0;verts.push(...rabo);out[2]=out[2].map(i=>i+desl);
// pontos do rosto que ficaram sem deformação no arquivo original: usa a média dos vizinhos
{const K=(v)=>v.p.toArray().map(x=>x.toFixed(4)).join(),viz=new Map(),g0=new Map();for(const i of out[2]){const k=K(verts[i]);(g0.get(k)||g0.set(k,new Set()).get(k)).add(i)}for(let i=0;i<out[2].length;i+=3)for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b){const k=K(verts[out[2][i+a]]),q=viz.get(k)||viz.set(k,new Map()).get(k);q.set(K(verts[out[2][i+b]]),out[2][i+b])}
for(let m=0;m<nm;m++){const no=[];for(const [k,l] of g0){const i0=[...l][0],d=verts[i0].md[m];const q=[...viz.get(k).values()].map(i=>verts[i].md[m]),me=q.reduce((a,b)=>a.add(b),V()).divideScalar(q.length),mi=Math.min(...q.map(x=>x.length()));if(me.length()>.0015&&mi>me.length()*.55&&d.length()<me.length()*.35)no.push([l,me])}if(no.length)console.log('morf',m,'consertados',no.length,no.map(x=>K(verts[[...x[0]][0]])));for(const [l,me] of no)for(const i of l)verts[i].md[m]=me.clone()}}
const usa=[...new Set([...out[0],...out[1],...out[2]])].sort((a,b)=>a-b),re=new Map(usa.map((v,i)=>[v,i])),vv=usa.map(i=>verts[i]);verts.length=0;verts.push(...vv);for(let k=0;k<3;k++)out[k]=out[k].map(i=>re.get(i));
const n=verts.length,nc=verts.findIndex(v=>v.o===2),f32=[],i8=[],u16=[],si=[],sw=[],mo=[];
for(const v of verts){f32.push(...v.p);i8.push(...[...v.n].map(x=>Math.round(x*127)),0);{const[ox,oy,s]=[[0,0,1536],[1536,1024,512],[1536,0,1024]][v.o];u16.push(Math.round((ox+v.uv[0]*s)/2560*65535),Math.round((oy+(1-v.uv[1])*s)/1536*65535))};const tt=v.e.reduce((a,b)=>a+b[1],0);let r=255;v.e.forEach((e,i)=>{if(i)r-=Math.round(e[1]/tt*255)});for(let q=0;q<4;q++){si.push(v.e[q]?+v.e[q][0]:0);sw.push(v.e[q]?(q?Math.round(v.e[q][1]/tt*255):r):0)}}
const mi=[],mc=[],poe=(f)=>{const a=mi.length;for(let i=0;i<n;i++){const d=f(verts[i]);if(!d||d.length()<5e-5)continue;mi.push(i);mo.push(...[...d].map(x=>Math.round(x*1e5)))}mc.push(mi.length-a)}; // só os pontos que se mexem, em centésimos de milímetro
for(let k=0;k<nm;k++)poe(v=>v.md[k]);for(const s of[1,-1])poe(v=>v.pu&&v.p.x*s>0?v.pu:null);
const ind=[...out[0],...out[1],...out[2]],H=JSON.stringify({n,mc,ix:ind.length,g:out.map(a=>a.length)});let h=Buffer.from(H);h=Buffer.concat([h,Buffer.alloc((4-(h.length+4)%4)%4,32)]);const L=Buffer.alloc(4);L.writeUInt32LE(h.length);
const b=(T,a)=>{const q=Buffer.from(new T(a).buffer);return Buffer.concat([q,Buffer.alloc((4-q.length%4)%4)])};fs.writeFileSync(process.argv[3],Buffer.concat([L,h,b(Float32Array,f32),b(Int8Array,i8),b(Uint16Array,u16),b(Uint8Array,si),b(Uint8Array,sw),b(Uint16Array,ind),b(Uint16Array,mi),b(Int16Array,mo)]));
let lo=[9,9,9],hi=[-9,-9,-9];for(const v of verts)[...v.p].forEach((x,i)=>{lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x)});console.log(H,lo.map(x=>x.toFixed(3)),hi.map(x=>x.toFixed(3)),fs.statSync(process.argv[3]).size);
fs.writeFileSync('verts.json',JSON.stringify({g:out,v:verts.map(v=>[...v.p,...v.uv,...v.n].map(x=>+x.toFixed(5)))}));
