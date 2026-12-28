// uso: node pessoa.mjs pasta_src Nome_do_avatar pasta_saida  -> passa um avatar do Microsoft Rocketbox (MIT) para o esqueleto do jogo
// peças: 0 corpo, 1 cabeça, 2 transparências (cabelo, óculos), 3 e 4 equipamento
globalThis.window=globalThis;globalThis.self=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
import fs from 'fs';import * as THREE from 'three';import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';console.warn=()=>{};
const nome=process.argv[3],saida=process.argv[4],PULA=(process.env.PULA||'').split(',').filter(Boolean);const V=(...a)=>new THREE.Vector3(...a),dir=process.argv[2],load=(n)=>{const b=fs.readFileSync(`${dir}/${nome}/${n}`);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');g.updateMatrixWorld(true);return g};
const parte=(n)=>{const g=load(n);let m;g.traverse(o=>{if(o.isSkinnedMesh)m=o});const J={};m.skeleton.bones.forEach(b=>{J[b.name]=V().setFromMatrixPosition(b.matrixWorld).multiplyScalar(.01)});return{m,G:m.geometry,J}};
// juntas do jogo
const JG={quadril:V(0,.95,0),AL:V(.185,1.42,0),FL:V(.215,1.14,0),ML:V(.22,.86,.02),LL:V(.095,.92,0),SL:V(.1,.49,0),PL:V(.1,.09,-.004)},esp=(v,s)=>V(v.x*s,v.y,v.z);
const T0=V(0,.022,.012); // tronco
let RET;
function mats(J){const M={},tr=(d)=>new THREE.Matrix4().makeTranslation(d.x,d.y,d.z);
 const seg=(a,b,A,B,estica=1)=>{const u=b.clone().sub(a),U=B.clone().sub(A),k=U.length()/u.length();u.normalize();U.normalize();const q=new THREE.Quaternion().setFromUnitVectors(u,U);const S=new THREE.Matrix4();if(estica){const e=k-1,x=u;S.set(1+e*x.x*x.x,e*x.x*x.y,e*x.x*x.z,0,e*x.x*x.y,1+e*x.y*x.y,e*x.y*x.z,0,e*x.x*x.z,e*x.y*x.z,1+e*x.z*x.z,0,0,0,0,1)}return tr(A).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(S).multiply(tr(a.clone().negate()))};
 const Js={},kk=1.428/J.Bip01_L_UpperArm.y;for(const n in J)Js[n]=J[n].clone().multiplyScalar(kk);J=Js;const om=J.Bip01_L_UpperArm.y,cx=J.Bip01_L_Thigh.y,a=(1.45-.917)/(om-cx),K=new THREE.Matrix4().makeScale(kk,kk,kk),E=new THREE.Matrix4().makeScale(1,a,1);E.setPosition(0,1.45-om*a,T0.z);const sh=(-.025-J.Bip01_L_UpperArm.z)/(om-cx),dz=-.012-J.Bip01_Neck.z;E.elements[6]=sh;E.elements[14]=T0.z-sh*cx; // as mulheres do original ficam com o tronco para trás: endireita

 M.tronco=E.clone();const pe=J.Bip01_Neck.y;M.cab=tr(V(0,pe*a+1.45-om*a-pe,T0.z+dz));console.log(nome,'escala',kk.toFixed(3),'tronco',a.toFixed(3));
 for(const [l,s] of [['L',1],['R',-1]]){const j=(n)=>J[`Bip01_${l}_${n}`],g=(n)=>esp(JG[n],s);
  const ombro=j('UpperArm').clone().add(T0);ombro.x=lerp(ombro.x,.185*s,.6);ombro.y=lerp(ombro.y,1.42,.6);ombro.z=lerp(ombro.z,0,.6);
  M['cl'+l]=E.clone();{const d=ombro.clone().sub(j('UpperArm').clone().applyMatrix4(E)).multiplyScalar(.5);M['cl'+l]=tr(d).multiply(E)}
  M['ua'+l]=seg(j('UpperArm'),j('Forearm'),ombro,g('FL'));M['fa'+l]=seg(j('Forearm'),j('Hand'),g('FL'),g('ML'));
  { // mão: mesma volta do antebraço, dedos para baixo
   const dedos=j('Finger2').clone().sub(j('Hand')).normalize(),q=new THREE.Quaternion().setFromUnitVectors(dedos,V(-.04*s,-1,.06).normalize());M['ma'+l]=tr(g('ML')).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(tr(j('Hand').clone().negate()))}
  M['th'+l]=seg(j('Thigh'),j('Calf'),g('LL'),g('SL'));M['ca'+l]=seg(j('Calf'),j('Foot'),g('SL'),g('PL'));
  const f=j('Foot'),t=j('Toe0').clone().sub(f),y=Math.atan2(t.x,t.z);M['pe'+l]=tr(g('PL')).multiply(new THREE.Matrix4().makeRotationY(-y+.10*s)).multiply(new THREE.Matrix4().makeScale(1,.885,1)).multiply(tr(f.clone().negate()));}
 for(const k in M)M[k]=M[k].clone().multiply(K);return M}
const smo=(t)=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};const lerp=(a,b,t)=>a+(b-a)*t;
// osso do Rocketbox -> [matriz, osso do jogo]
const mapa=(n)=>{const s=n.includes('_L_')?'L':n.includes('_R_')?'R':'',L=s==='L';
 if(/Clavicle/.test(n))return['cl'+s,2];if(/UpperArm/.test(n))return['ua'+s,L?4:6];if(/Forearm/.test(n))return['fa'+s,L?5:7];
 if(/Finger0/.test(n))return['ma'+s,L?5:7];if(/Finger/.test(n))return['ma'+s,L?17:16];if(/Hand/.test(n))return['ma'+s,L?5:7];
 if(/Thigh/.test(n))return['th'+s,L?8:10];if(/Calf/.test(n))return['ca'+s,L?9:11];if(/Foot|Toe/.test(n))return['pe'+s,L?18:19];
 if(/Spine[12]/.test(n))return['tronco',2];if(/Spine/.test(n))return['tronco',1];if(/^Bip01$|Pelvis/.test(n))return['tronco',0];return['cab',3]};
const MORF=[['AK_09_EyeBlinkLeft','AK_10_EyeBlinkRight'],['AK_25_JawOpen'],['AA_VI_13_O'],['AK_01_BrowDownLeft','AK_02_BrowDownRight'],['AK_03_BrowInnerUp']],nm=MORF.length;
const PEC=(n)=>{const q=n.toLowerCase();if(PULA.some(p=>q.includes(p)))return;if(/_body/.test(q))return 0;if(/_head/.test(q))return 1;if(/opacity/.test(q))return 2;const l=EXT.indexOf(q);return l<0?(EXT.push(q),2+EXT.length):3+l},EXT=[];
const out=[[],[],[],[],[]],verts=[],key=new Map();
{const {m,G,J}=parte(nome+'_facial.fbx');const mm=[].concat(m.material).map(x=>PEC(x.name));if(!G.groups.length)G.addGroup(0,G.attributes.position.count,0);const eCab0=false,M=mats(J),B=m.skeleton.bones.map(b=>[...mapa(b.name),b.name]),P=G.attributes.position,N=G.attributes.normal,U=G.attributes.uv,I=G.attributes.skinIndex,W=G.attributes.skinWeight,D=m.morphTargetDictionary,mt=MORF.map(l=>l.map(k=>G.morphAttributes.position[D[Object.keys(D).find(x=>x.endsWith(k))]]));
 const PUN={};for(const [l,s] of [['L',1],['R',-1]]){const j=(n)=>J[`Bip01_${l}_${n}`].clone().applyMatrix4(M['ma'+l]),k=j('Finger1').sub(j('Finger4')).normalize(),d=j('Finger2').sub(j('Hand')).normalize(),palma=V().crossVectors(k,d).normalize();if(palma.x*s>0)palma.negate();
   const gira=(c,ax,a)=>new THREE.Matrix4().makeTranslation(c.x,c.y,c.z).multiply(new THREE.Matrix4().makeRotationAxis(ax,a)).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z)),sg=d.clone().applyAxisAngle(k,.5).dot(palma)>0?1:-1;
   for(let f=1;f<5;f++){const A=gira(j('Finger'+f),k,1.05*sg),B=gira(j(`Finger${f}1`),k,1.45*sg),C=gira(j(`Finger${f}2`),k,.75*sg);PUN[`Bip01_${l}_Finger${f}`]=A;PUN[`Bip01_${l}_Finger${f}1`]=A.clone().multiply(B);PUN[`Bip01_${l}_Finger${f}2`]=A.clone().multiply(B).multiply(C)}
   const e0=j('Finger01').sub(j('Finger0')).normalize(),ek=V().crossVectors(e0,palma).normalize(),A=gira(j('Finger0'),ek,.55),B=gira(j('Finger01'),ek,.45),C=gira(j('Finger02'),ek,.5);PUN[`Bip01_${l}_Finger0`]=A;PUN[`Bip01_${l}_Finger01`]=A.clone().multiply(B);PUN[`Bip01_${l}_Finger02`]=A.clone().multiply(B).multiply(C);
   if(0)console.log(l,'palma',palma.toArray().map(x=>x.toFixed(2)),'nós dos dedos',j('Finger2').toArray().map(x=>x.toFixed(3)),j('Finger1').toArray().map(x=>x.toFixed(3)))}
 const W0=m.matrixWorld.clone(),N0=new THREE.Matrix3().getNormalMatrix(W0),t=V(),u=V(),eCab=true;
 for(const g of G.groups){const o=mm[g.materialIndex];if(o===undefined)continue;
  for(let i=g.start;i<g.start+g.count;i+=3){
   const fu=Math.floor((U.getX(i)+U.getX(i+1)+U.getX(i+2))/3),fv=Math.floor((U.getY(i)+U.getY(i+1)+U.getY(i+2))/3);
   for(let k=i;k<i+3;k++){const p=V().fromBufferAttribute(P,k).applyMatrix4(W0).multiplyScalar(.01),n=V().fromBufferAttribute(N,k).applyMatrix3(N0).normalize(),np=V(),nn=V(),w={},pu=V();
    let tot=0;for(let q=0;q<4;q++)tot+=W.getComponent(k,q);
    for(let q=0;q<4;q++){const v=W.getComponent(k,q)/tot;if(!v)continue;const [mk,b0,bn]=B[I.getComponent(k,q)],b=b0===16?7:b0===17?5:b0;np.addScaledVector(t.copy(p).applyMatrix4(M[mk]),v);if(PUN[bn])t.applyMatrix4(PUN[bn]);pu.addScaledVector(t,v);nn.addScaledVector(u.copy(n).transformDirection(M[mk]),v);w[b]=(w[b]||0)+v}
    nn.normalize();const e=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),md=mt.map(l=>{const d=V();if(eCab)for(const a of l){const x=V().fromBufferAttribute(a,k);d.add(x)}return d.transformDirection?d.applyMatrix3(new THREE.Matrix3().setFromMatrix4(W0)).multiplyScalar(.01):d});
    const uv=[U.getX(k)-fu,U.getY(k)-fv],id=[o,...[...np,...nn].map(v=>v.toFixed(4)),...uv.map(v=>v.toFixed(5)),...md.flatMap(d=>[...d].map(v=>v.toFixed(4)))].join();let ix=key.get(id);if(ix===undefined){ix=verts.length;key.set(id,ix);verts.push({p:np,n:nn,uv,e,md,o,src:p,pu:pu.sub(np)})}out[o].push(ix)}}}
}
// pontos do rosto que ficaram sem deformação no arquivo original: usa a média dos vizinhos
{const K=(v)=>v.p.toArray().map(x=>x.toFixed(4)).join(),viz=new Map(),g0=new Map();const ROS=out[1];for(const i of ROS){const k=K(verts[i]);(g0.get(k)||g0.set(k,new Set()).get(k)).add(i)}for(let i=0;i<ROS.length;i+=3)for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b){const k=K(verts[ROS[i+a]]),q=viz.get(k)||viz.set(k,new Map()).get(k);q.set(K(verts[ROS[i+b]]),ROS[i+b])}
for(let m=0;m<nm;m++){const no=[];for(const [k,l] of g0){const i0=[...l][0],d=verts[i0].md[m];const q=[...viz.get(k).values()].map(i=>verts[i].md[m]),me=q.reduce((a,b)=>a.add(b),V()).divideScalar(q.length),mi=Math.min(...q.map(x=>x.length()));if(me.length()>.0015&&mi>me.length()*.55&&d.length()<me.length()*.35)no.push([l,me])}if(no.length)console.log('morf',m,'consertados',no.length,no.map(x=>K(verts[[...x[0]][0]])));for(const [l,me] of no)for(const i of l)verts[i].md[m]=me.clone()}}
const usa=[...new Set([...out.flat()])].sort((a,b)=>a-b),re=new Map(usa.map((v,i)=>[v,i])),vv=usa.map(i=>verts[i]);verts.length=0;verts.push(...vv);for(let k=0;k<out.length;k++)out[k]=out[k].map(i=>re.get(i));
const n=verts.length,f32=[],i8=[],u16=[],si=[],sw=[],mo=[];
const LARG=out[4].length?3072:out[2].length||out[3].length?2560:2048;
for(const v of verts){f32.push(...v.p);i8.push(...[...v.n].map(x=>Math.round(x*127)),0);{const[ox,oy,s]=[[0,0,1024],[1024,0,1024],[2048,0,512],[2048,512,512],[2560,0,512]][v.o];u16.push(Math.round((ox+v.uv[0]*s)/LARG*65535),Math.round((oy+(1-v.uv[1])*s)/1024*65535))};const tt=v.e.reduce((a,b)=>a+b[1],0);let r=255;v.e.forEach((e,i)=>{if(i)r-=Math.round(e[1]/tt*255)});for(let q=0;q<4;q++){si.push(v.e[q]?+v.e[q][0]:0);sw.push(v.e[q]?(q?Math.round(v.e[q][1]/tt*255):r):0)}}
const mi=[],mc=[],poe=(f)=>{const a=mi.length;for(let i=0;i<n;i++){const d=f(verts[i]);if(!d||d.length()<5e-5)continue;mi.push(i);mo.push(...[...d].map(x=>Math.round(x*1e5)))}mc.push(mi.length-a)}; // só os pontos que se mexem, em centésimos de milímetro
for(let k=0;k<nm;k++)poe(v=>v.md[k]);for(const s of[1,-1])poe(v=>v.pu&&v.p.x*s>0?v.pu:null);
const ind=out.flat();
function leve(ind,alvo){ // junta arestas (custo por erro quadrático); só some com ponto que não está em emenda de textura
 const P=verts.map(v=>v.p),kk=(i)=>P[i].toArray().map(x=>x.toFixed(4)).join(),por=new Map();ind.forEach(i=>{const k=kk(i);(por.get(k)||por.set(k,new Set()).get(k)).add(i)});
 let T=[];for(let i=0;i<ind.length;i+=3)T.push([ind[i],ind[i+1],ind[i+2]]);const viz=new Map(),Q=new Map(),ad=(i,t)=>{(viz.get(i)||viz.set(i,new Set()).get(i)).add(t)};
 T.forEach((t,q)=>t.forEach(i=>ad(i,q)));const q0=()=>new Float64Array(10),plano=(t)=>{const a=P[t[0]],u=P[t[1]].clone().sub(a),v=P[t[2]].clone().sub(a),n=u.cross(v),ar=n.length();if(ar<1e-12)return;n.divideScalar(ar);return[n.x,n.y,n.z,-n.dot(a),ar]};
 for(const t of T){const p=plano(t);if(!p)continue;for(const i of t){const k=kk(i),q=Q.get(k)||Q.set(k,q0()).get(k);let c=0;for(let a=0;a<4;a++)for(let b=a;b<4;b++)q[c++]+=p[a]*p[b]*p[4]}}
 const erro=(q,p)=>{const v=[p.x,p.y,p.z,1];let c=0,e=0;for(let a=0;a<4;a++)for(let b=a;b<4;b++)e+=q[c++]*v[a]*v[b]*(a===b?1:2);return e};
 let vivos=T.length,pas=0;const fixo=(i)=>por.get(kk(i)).size>1;
 while(vivos>alvo&&pas++<60){const cand=[];for(const [i,s] of viz){if(!s.size||fixo(i))continue;const no=new Map();for(const q of s)for(const j of T[q])if(j!==i)no.set(j,(no.get(j)||0)+1);if([...no.values()].some(x=>x<2))continue;let m=1e9,mj=-1;for(const j of no.keys()){const e=erro(Q.get(kk(i)),P[j])+P[i].distanceToSquared(P[j])*1e-7*(verts[i].o===1?6:1);if(e<m){m=e;mj=j}}cand.push([m,i,mj])}
  if(!cand.length)break;cand.sort((a,b)=>a[0]-b[0]);const usado=new Set();let fez=0;for(const [,i,j] of cand.slice(0,Math.ceil(cand.length*.35))){if(vivos<=alvo)break;const s=viz.get(i),an=new Set();for(const q of s)for(const x of T[q])an.add(x);if([...an].some(x=>usado.has(x)))continue;
   let ok=true;for(const q of s){const t=T[q];if(t.includes(j))continue;const a=plano(t),b=plano(t.map(x=>x===i?j:x));if(!b||(a&&a[0]*b[0]+a[1]*b[1]+a[2]*b[2]<.35)){ok=false;break}}if(!ok)continue;
   for(const x of an)usado.add(x);for(const q of [...s]){const t=T[q];if(t.includes(j)){for(const x of t)viz.get(x).delete(q);T[q]=null;vivos--}else{T[q]=t.map(x=>x===i?j:x);viz.get(j).add(q)}}viz.set(i,new Set());const A=Q.get(kk(j)),B=Q.get(kk(i));for(let c=0;c<10;c++)A[c]+=B[c];fez++}if(!fez)break}
 return T.filter(Boolean).flat()}
const media=leve(ind,Math.round(ind.length/3*.5)),longe=leve(ind,1500);console.log(nome,'triângulos',ind.length/3,media.length/3,longe.length/3);
const H=JSON.stringify({n,mc,ix:ind.length,l1:media.length,l2:longe.length,op:out[2].length,larg:LARG,g:out.map(a=>a.length)});let h=Buffer.from(H);h=Buffer.concat([h,Buffer.alloc((4-(h.length+4)%4)%4,32)]);const L=Buffer.alloc(4);L.writeUInt32LE(h.length);
const b=(T,a)=>{const q=Buffer.from(new T(a).buffer);return Buffer.concat([q,Buffer.alloc((4-q.length%4)%4)])};fs.writeFileSync(`${saida}/${nome}.bin`,Buffer.concat([L,h,b(Float32Array,f32),b(Int8Array,i8),b(Uint16Array,u16),b(Uint8Array,si),b(Uint8Array,sw),b(Uint16Array,ind),b(Uint16Array,media),b(Uint16Array,longe),b(Uint16Array,mi),b(Int16Array,mo)]));
let lo=[9,9,9],hi=[-9,-9,-9];for(const v of verts)[...v.p].forEach((x,i)=>{lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x)});console.log(H,lo.map(x=>x.toFixed(3)),hi.map(x=>x.toFixed(3)),fs.statSync(`${saida}/${nome}.bin`).size);
fs.writeFileSync(`${saida}/${nome}.json`,JSON.stringify({ext:EXT,larg:LARG,g:out,v:verts.map(v=>[...v.p,...v.uv,...v.n].map(x=>+x.toFixed(5)))}));
