// node simplifica.mjs saida nome...  -> junta arestas (erro quadrático) até o alvo de triângulos e grava obj_<nome>.bin
import fs from 'fs';const [,,dir,...ns]=process.argv;
for(const n of ns){const D=JSON.parse(fs.readFileSync(`${dir}/${n}.json`)),{p:P,u:U,nn:N}=D;
 // pontos iguais viram um só
 const mapa=new Map(),re=[],V=[];for(let i=0;i<P.length/3;i++){const k=[P[i*3],P[i*3+1],P[i*3+2]].map(x=>x.toFixed(4)).join()+'|'+U[i*2].toFixed(4)+','+U[i*2+1].toFixed(4)+'|'+[0,1,2].map(c=>Math.round(N[i*3+c]*2)).join();let j=mapa.get(k);if(j===undefined){j=V.length;mapa.set(k,j);V.push(i)}re[i]=j}
 const pos=V.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]),cl=[],cm=new Map(),cop=[];pos.forEach((p,i)=>{const k=p.map(x=>x.toFixed(4)).join();let c=cm.get(k);if(c===undefined){c=cop.length;cm.set(k,c);cop.push([])}cl[i]=c;cop[c].push(i)});const cp=cop.map(c=>pos[c[0]]);
 const T=[];for(let i=0;i<D.i.length;i+=3){const t=[0,1,2].map(k=>re[D.i[i+k]]);if(new Set(t.map(x=>cl[x])).size===3)T.push(t)}
 const vt=pos.map(()=>new Set());T.forEach((t,q)=>t.forEach(v=>vt[v].add(q)));const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nor=(A,B,C)=>{const c=cr(sub(B,A),sub(C,A)),l=Math.hypot(...c);return l<1e-14?null:[c[0]/l,c[1]/l,c[2]/l,l]};
 const Q=cp.map(()=>new Float64Array(10)),soma=(c,n,d,w)=>{const v=[...n,d],q=Q[c];let k=0;for(let a=0;a<4;a++)for(let b=a;b<4;b++)q[k++]+=v[a]*v[b]*w};const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const ar=new Map();T.forEach(t=>{const [a,b,c]=t.map(x=>pos[x]),m=nor(a,b,c);if(!m)return;const nn=m.slice(0,3);t.forEach(x=>soma(cl[x],nn,-dot(nn,a),m[3]));for(let k=0;k<3;k++){const i=cl[t[k]],j=cl[t[(k+1)%3]],key=i<j?i+'_'+j:j+'_'+i;const e=ar.get(key)||{n:0,i,j,nn,w:m[3]};e.n++;ar.set(key,e)}});
 for(const e of ar.values())if(e.n===1){const d=sub(cp[e.j],cp[e.i]),b=cr(d,e.nn),l=Math.hypot(...b)||1;b.forEach((x,i)=>b[i]=x/l);for(const c of [e.i,e.j])soma(c,b,-dot(b,cp[c]),e.w*8)}
 const err=(c,p)=>{const v=[...p,1],q=Q[c];let k=0,s=0;for(let a=0;a<4;a++)for(let b=a;b<4;b++)s+=q[k++]*v[a]*v[b]*(a===b?1:2);return s};
 let solta=false;let vivos=T.length;const ini=vivos;for(let pas=0;pas<80&&vivos>D.tri;pas++){const cand=[];
  for(let c=0;c<cop.length;c++){const vs=cop[c].filter(v=>vt[v].size);if(!vs.length)continue;const al=vs.map(v=>{const m=new Map();for(const q of vt[v])for(const w of T[q])if(w!==v)m.set(cl[w],w);return m});let bm=1e9,bj=-1;
   if(solta){const cs=new Set();al.forEach(m=>{for(const j of m.keys())cs.add(j)});al.forEach((m,i)=>{for(const j of cs)if(!m.has(j)){let b=.0006,w=-1;for(const k of cop[j]){const a=V[vs[i]]*2,q=V[k]*2,d=(U[a]-U[q])**2+(U[a+1]-U[q+1])**2;if(d<b){b=d;w=k}}if(w>=0)m.set(j,w)}})}
   for(const j of al[0].keys()){if(!al.every(m=>m.has(j)))continue;const e=err(c,cp[j])+err(j,cp[j])*0+1e-9*dot(sub(cp[c],cp[j]),sub(cp[c],cp[j]));if(e<bm){bm=e;bj=j}}if(bj>=0)cand.push([bm,c,bj,vs,al])}
  if(!cand.length)break;cand.sort((a,b)=>a[0]-b[0]);const us=new Set();let fez=0;
  for(const [,c,j,vs,al] of cand.slice(0,Math.ceil(cand.length*.3)+4)){if(vivos<=D.tri)break;const viz=new Set([c,j]);al.forEach(m=>{for(const k of m.keys())viz.add(k)});if([...viz].some(x=>us.has(x)))continue;let ok=true;
   for(const v of vs)for(const q of vt[v]){const t=T[q];if(t.some(x=>cl[x]===j))continue;const a=nor(...t.map(x=>pos[x])),b=nor(...t.map(x=>x===v?cp[j]:pos[x]));if(!b||a&&dot(a,b)<(pas>30?-.2:.3)){ok=false;break}}if(!ok)continue;
   viz.forEach(x=>us.add(x));vs.forEach((v,i)=>{const w=al[i].get(j);for(const q of [...vt[v]]){const t=T[q];if(!t)continue;if(t.some(x=>cl[x]===j)){t.forEach(x=>vt[x].delete(q));T[q]=null;vivos--}else{T[q]=t.map(x=>x===v?w:x);vt[w].add(q)}}vt[v]=new Set()});for(let k=0;k<10;k++)Q[j][k]+=Q[c][k];fez++}
  if(!fez||pas>45){if(solta&&!fez)break;solta=true}}
 const F=T.filter(Boolean),ids=new Map(),ix=[];F.flat().forEach(v=>{if(!ids.has(v))ids.set(v,ids.size);ix.push(ids.get(v))});const vs=[...ids.keys()],m=vs.length,fp=new Float32Array(m*3),fn=new Int8Array(m*4),fu=new Uint16Array(m*2);
 vs.forEach((v,i)=>{const o=V[v];for(let c=0;c<3;c++){fp[i*3+c]=P[o*3+c];fn[i*4+c]=Math.round(N[o*3+c]*127)}fu[i*2]=Math.round(U[o*2]*65535);fu[i*2+1]=Math.round(U[o*2+1]*65535)});
 let h=Buffer.from(JSON.stringify({n:m,ix:ix.length,met:D.met}));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const l=Buffer.alloc(4);l.writeUInt32LE(h.length);const b=(a)=>{const q=Buffer.from(a.buffer);return Buffer.concat([q,Buffer.alloc((4-q.length%4)%4)])};fs.writeFileSync(`${dir}/obj_${n}.bin`,Buffer.concat([l,h,b(fp),b(fn),b(fu),b(new Uint16Array(ix))]));console.log(n,ini,'->',F.length,'pontos',m)}
