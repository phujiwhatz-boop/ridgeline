// Generic real-resort builder: OSM runs/lifts (from bake-osm) + DEM (from bake-dem img) -> resorts/<id>.js
// usage: node make.js <config.js>
const fs=require('fs');const C=require(process.argv[2]);
const O=JSON.parse(fs.readFileSync(C.osm));
const dem=fs.readFileSync(C.dem);const D=new Uint16Array(dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.length));
const {NX,NZ,X0,Z0}=C,ST=10,BASE=C.base;
const g=k=>1400+D[k]/16;
const Hm=(x,z)=>{let fx=Math.max(0,Math.min(NX-1.001,(x-X0)/ST)),fz=Math.max(0,Math.min(NZ-1.001,(z-Z0)/ST));const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*NX+i;return g(k)*(1-u)*(1-v)+g(k+1)*u*(1-v)+g(k+NX)*(1-u)*v+g(k+NX+1)*u*v};
const H=(x,z)=>Hm(x,z)-BASE;
const len=r=>{let s=0;for(let i=1;i<r.length;i++)s+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return s};
const near=(p,q,r)=>Math.hypot(p[0]-q[0],p[1]-q[1])<r;
const pts=w=>{const p=[];for(let i=0;i<w.p.length;i+=2)p.push([w.p[i],w.p[i+1]]);return p};
const inBox=p=>p[0]>X0+60&&p[0]<X0+(NX-1)*ST-60&&p[1]>Z0+60&&p[1]<Z0+(NZ-1)*ST-60;
// ---------- lifts ----------
const LT={chair_lift:1,gondola:1,cable_car:1,mixed_lift:1,platter:1,'t-bar':1,drag_lift:1,j_bar:1,rope_tow:1,magic_carpet:1};
let lifts=[];
for(const w of O.ways){if(!LT[w.a]||(C.dropLift||[]).includes(w.n))continue;const p=pts(w);let B=p[0],T=p[p.length-1];if(!inBox(B)||!inBox(T))continue;
  if(Math.hypot(T[0]-B[0],T[1]-B[1])<(w.a==='magic_carpet'?15:60))continue;if(H(...B)>H(...T))[B,T]=[T,B];
  const oc=+w.oc||0;let type=w.a==='gondola'||w.a==='cable_car'?'gondola':w.a==='magic_carpet'?'carpet':/platter|t-bar|drag|j_bar|rope/.test(w.a)?'tbar':oc>=6?'chair6':oc>=3?'chair4':oc?'chair2':'chair4';
  if(C.liftType&&C.liftType[w.n])type=C.liftType[w.n];
  let name=w.n||(type==='carpet'?'Carpet':type==='tbar'?'Surface lift':'Chair');if(C.liftName&&C.liftName[w.n])name=C.liftName[w.n];
  lifts.push({name,type,B,T})}
for(const l of C.addLifts||[])lifts.push(Object.assign({added:true},l));
// unique names
{const c={};lifts.forEach(l=>{c[l.name]=(c[l.name]||0)+1});const s={};lifts.forEach(l=>{if(c[l.name]>1){s[l.name]=(s[l.name]||0)+1;l.name+=' '+s[l.name]}})}
// ---------- runs ----------
const DIFF={novice:'green',easy:'green',intermediate:'blue',advanced:'black',expert:'double',freeride:'double',extreme:'double','':'blue'};
let routes=[],meta=[];
for(const w of O.ways){if(w.pt!=='downhill'||w.a)continue;let p=pts(w);if(w.ar==='yes')continue;
  p=p.filter(inBox);if(p.length<2||len(p)<C.minLen)continue;if(H(...p[0])<H(...p[p.length-1]))p.reverse();
  if(H(...p[0])-H(...p[p.length-1])<4&&len(p)<250)continue;
  const nm=w.n||'';if((C.dropRun||[]).includes(nm))continue;
  let diff=DIFF[w.d]||'blue',kind='piste';
  if(/park|pipe|jib/i.test(nm))diff='park';
  if(w.g==='backcountry'||w.g==='mogul'&&diff==='double'||diff==='double'&&!w.g||/glade|bowl|chute|couloir/i.test(nm)&&(diff==='black'||diff==='double'))kind='powder';
  if(/trail|road|traverse|catwalk|back|return|connector|way/i.test(nm)&&diff!=='double'&&diff!=='black'&&len(p)>300&&(H(...p[0])-H(...p[p.length-1]))/len(p)<.09)kind='cat';
  if(diff==='park')kind='piste';
  // thin dense points to ~10 m
  const q=[p[0]];for(let i=1;i<p.length-1;i++)if(Math.hypot(p[i][0]-q[q.length-1][0],p[i][1]-q[q.length-1][1])>=10)q.push(p[i]);q.push(p[p.length-1]);
  routes.push(q);meta.push([nm||C.unnamed||'Unnamed run',diff==='park'?'blue':diff,kind])}
// ---------- A* on the DEM ----------
function astar(a,b,t){const W=NX,cell=(x,z)=>[Math.max(0,Math.min(NX-1,Math.round((x-X0)/ST))),Math.max(0,Math.min(NZ-1,Math.round((z-Z0)/ST)))],[si,sj]=cell(...a),[ei,ej]=cell(...b),S=sj*W+si,E=ej*W+ei;
  const gg=new Float32Array(W*NZ).fill(Infinity),from=new Int32Array(W*NZ).fill(-1),cl=new Uint8Array(W*NZ),hp=[];
  const pu=(k,v)=>{hp.push([v,k]);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
  const po=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){const x=2*i+1,y=x+1;let m=i;if(x<hp.length&&hp[x][0]<hp[m][0])m=x;if(y<hp.length&&hp[y][0]<hp[m][0])m=y;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return r};
  const hz=k=>Math.hypot(k%W-ei,((k/W)|0)-ej)*ST;gg[S]=0;pu(S,hz(S));const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]];
  let it=0;while(hp.length&&it++<4e6){const[,k]=po();if(k===E)break;if(cl[k])continue;cl[k]=1;const i=k%W,j=(k/W)|0;
    for(const[di,dj]of NB){const x=i+di,y=j+dj;if(x<0||y<0||x>=W||y>=NZ)continue;const n=y*W+x;if(cl[n])continue;const dd=Math.hypot(di,dj)*ST,sl=(g(k)-g(n))/dd;
      const c=dd*(1+3*Math.abs(sl-t)+(sl<-.02?40+(-sl)*300:0)+(sl>.6?(sl-.6)*20:0));if(gg[k]+c<gg[n]){gg[n]=gg[k]+c;from[n]=k;pu(n,gg[n]+hz(n))}}}
  if(from[E]<0&&E!==S)return null;
  const p=[];for(let k=E;k!==-1;k=from[k])p.push([X0+(k%W)*ST,Z0+((k/W)|0)*ST]);p.reverse();let q=p;for(let it=0;it<3;it++){const r=[q[0]];for(let i=1;i<q.length-1;i++)r.push([(q[i-1][0]+2*q[i][0]+q[i+1][0])/4,(q[i-1][1]+2*q[i][1]+q[i+1][1])/4]);r.push(q[q.length-1]);q=r}
  return q.filter((_,i)=>i%3===0||i===q.length-1).map(p=>[Math.round(p[0]),Math.round(p[1])])}
// ---------- reachability ----------
const homes=C.villages.map(v=>[v.x,v.z]);
function graph(){const E={},add=(a,b)=>{(E[a]=E[a]||new Set()).add(b)};
  lifts.forEach((l,i)=>add('B'+i,'T'+i));
  routes.forEach((r,ri)=>{const n=r.length;for(let k=0;k<n-1;k++)add(ri+':'+k,ri+':'+(k+1));
    lifts.forEach((l,i)=>{if(near(r[0],l.T,C.topR||220))add('T'+i,ri+':0');for(let k=0;k<n;k++)if(near(r[k],l.B,k===n-1?140:90))add(ri+':'+k,'B'+i)});
    if(homes.some(h=>near(r[n-1],h,C.homeR||260)))add(ri+':'+(n-1),'L');
    routes.forEach((o,oi)=>{if(oi===ri)return;for(let k=0;k<n;k++)for(let q=0;q<o.length;q++)if(near(r[k],o[q],k===0||q===0||k===n-1?60:30)&&H(...o[q])<=H(...r[k])+5)add(ri+':'+k,oi+':'+q)})});
  lifts.forEach((l,i)=>{if(homes.some(h=>near(l.B,h,C.homeR||260))){add('L','B'+i);add('B'+i,'L')}lifts.forEach((m,j)=>{if(i!==j&&near(l.T,m.B,150))add('T'+i,'B'+j)})});
  return E}
const reach=(E,s)=>{const seen=new Set([s]),st=[s];while(st.length){const a=st.pop();for(const b of E[a]||[])if(!seen.has(b)){seen.add(b);st.push(b)}}return seen};
// ---------- fix up: dead-end runs get a downhill connector to a lift base; stranded lift tops get a traverse onto a run ----------
for(let pass=0;pass<3;pass++){
  let E=graph();
  routes.forEach((r,i)=>{if(reach(E,i+':0').has('L'))return;const e=r[r.length-1],he=H(...e);
    const cand=lifts.map((l,li)=>({l,li,d:Math.hypot(l.B[0]-e[0],l.B[1]-e[1]),h:H(...l.B)})).filter(c=>c.h<he-3&&c.d<(C.maxConn||1600)&&c.l.type!=='carpet'&&reach(E,'B'+c.li).has('L')).sort((a,b)=>a.d-b.d);
    for(const c of cand.slice(0,2)){const p=astar(e,[c.l.B[0],c.l.B[1]-0],.1);if(p&&len(p)<c.d*1.8){routes[i]=r.concat(p.slice(1));console.log('  connector',meta[i][0],'->',c.l.name,Math.round(len(p))+'m');E=graph();break}}});
  {E=graph();const fl=reach(E,'L');routes.forEach((r,i)=>{if(fl.has(i+':0')||!reach(E,i+':0').has('L'))return;const s0=r[0],hs=H(...s0);let best=null;
    lifts.forEach((l,li)=>{if(!fl.has('T'+li))return;const d=Math.hypot(l.T[0]-s0[0],l.T[1]-s0[1]);if(H(...l.T)>hs+2&&d<(C.maxAccess||700)&&(!best||d<best.d))best={p:l.T,d}});
    routes.forEach((o,oi)=>{if(oi===i)return;o.forEach((p,k)=>{if(!fl.has(oi+':'+k))return;const d=Math.hypot(p[0]-s0[0],p[1]-s0[1]);if(H(...p)>hs+2&&d<(C.maxAccess||700)&&(!best||d<best.d))best={p,d}})});
    if(best){const c=astar(best.p,s0,.08);if(c){routes[i]=c.slice(0,-1).concat(r);console.log('  access to',meta[i][0],Math.round(len(c))+'m');E=graph()}}})}
  lifts.forEach((l,li)=>{E=graph();if(reach(E,'T'+li).has('L'))return;const ht=H(...l.T);let best=null;
    routes.forEach((r,ri)=>{if(!reach(E,ri+':0').has('L'))return;r.forEach((p,k)=>{const d=Math.hypot(p[0]-l.T[0],p[1]-l.T[1]),hp=H(...p);if(hp<ht-3&&d>40&&d<900&&(!best||d<best.d))best={ri,k,d}})});
    if(best){const tgt=routes[best.ri][best.k],p=astar([l.T[0],l.T[1]],tgt,.1);if(p){routes.push(p);meta.push([l.name+' Traverse','blue','cat']);console.log('  traverse from',l.name,Math.round(len(p))+'m')}}});
}
const E=graph(),fromL=reach(E,'L');let bad=[];
lifts.forEach((l,i)=>{if(!fromL.has('B'+i))bad.push('lift unreachable '+l.name);if(!reach(E,'T'+i).has('L'))bad.push('stuck at top of '+l.name)});
routes.forEach((r,i)=>{if(!reach(E,i+':0').has('L'))bad.push('stuck after run '+meta[i][0]);else if(!fromL.has(i+':0'))bad.push('run unreachable '+meta[i][0])});
console.log('problems',bad.length);bad.forEach(b=>console.log('  '+b));
if(C.dropBad){const keep=routes.map((r,i)=>reach(E,i+':0').has('L')&&fromL.has(i+':0'));routes=routes.filter((_,i)=>keep[i]);meta=meta.filter((_,i)=>keep[i]);
  const lk=lifts.map((l,i)=>fromL.has('B'+i)&&reach(E,'T'+i).has('L'));lifts=lifts.filter((_,i)=>lk[i]);console.log('kept',routes.length,'runs',lifts.length,'lifts')}
// ---------- emit ----------
const RM=meta.map(m=>[m[0],m[1],m[2],m[2]==='powder'?40:m[2]==='cat'?22:30]);
const all=routes.flat().concat(lifts.flatMap(l=>[l.B,l.T]));
const hull=(P=>{P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of P.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))})(all);
const cx=hull.reduce((s,p)=>s+p[0],0)/hull.length,cz=hull.reduce((s,p)=>s+p[1],0)/hull.length;
const BND=hull.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,d=Math.hypot(dx,dz);return[Math.round(p[0]+dx/d*200),Math.round(p[1]+dz/d*200)]});
const xs=BND.map(p=>p[0]),zs=BND.map(p=>p[1]),DX1=X0+(NX-1)*ST,DZ1=Z0+(NZ-1)*ST;
const fx0=Math.round(Math.max(X0+10,Math.min(...xs)-250)),fx1=Math.min(DX1-10,Math.max(...xs)+250),fz0=Math.round(Math.max(Z0+10,Math.min(...zs)-250)),fz1=Math.min(DZ1-10,Math.max(...zs)+250);
const RESN=C.res||4,nx=Math.floor((fx1-fx0)/RESN)+1,nz=Math.floor((fz1-fz0)/RESN)+1;
const pick=f=>routes.map((r,i)=>i).filter(f).sort((a,b)=>len(routes[b])-len(routes[a]));
const rG=pick(i=>meta[i][1]==='green'&&meta[i][2]!=='cat')[0],rB=pick(i=>meta[i][1]==='blue'&&meta[i][2]==='piste'),rK=pick(i=>meta[i][1]==='black'&&meta[i][2]==='piste')[0],rP=pick(i=>meta[i][2]==='powder')[0];
const race=(id,name,i,type,blurb)=>i==null?null:({id:C.id.slice(0,2)+'-'+id,name,run:i+1,type,s0:20,s1:Math.max(60,Math.round(len(routes[i])*.92)),blurb});
const RACES=[race('sl',meta[rG]&&meta[rG][0]+' Slalom',rG,'slalom','Friendly gates on the longest green.'),race('gs',meta[rB[0]][0]+' Giant Slalom',rB[0],'gs','Big turns on the longest blue.'),race('sg',meta[rB[1]][0]+' Super-G',rB[1],'gs2','Fast, sweeping gates.'),
  race('dh',meta[rK]&&meta[rK][0]+' Downhill',rK,'dh','The longest groomed black. Tuck it.'),race('tt',meta[rP]&&meta[rP][0]+' Time Trial',rP,'tt','Checkpoints through ungroomed terrain.')].filter(Boolean);
const spawnI=C.spawnRun!=null?meta.findIndex(m=>m[0]===C.spawnRun):rB[0];
const sum=C.summit,v0=C.villages[0],hmin=Math.min(...lifts.map(l=>H(...l.B))),hmax=Math.max(...lifts.map(l=>H(...l.T)));
const lid=n=>lifts.findIndex(l=>l.name===n);
const VAR=C.id.toUpperCase()+'_DEM';
const out=`'use strict';
// ================= ${C.title} =================
// Runs and lifts: OpenStreetMap (© OpenStreetMap contributors, ODbL), placed at true scale around ${C.lon0}, ${C.lat0}.
// Terrain: real elevation from AWS Terrain Tiles (USGS 3DEP), sampled every 10 m and baked in below. Heights are metres above ${BASE} m.
// Lifts point uphill and runs point downhill. Where a mapped run stops short of a lift, a short connector carries it on to the nearest lift below.
${(C.notes||[]).map(n=>'// '+n).join('\n')}
const FX={x0:${fx0},z0:${fz0},res:${RESN},nx:${nx},nz:${nz}};
const FX_X1=FX.x0+(FX.nx-1)*FX.res,FX_Z1=FX.z0+(FX.nz-1)*FX.res;
const PEAKS=[{x:${sum[0]},z:${sum[1]},h:${Math.round(H(...sum))}}];
const ${VAR}={nx:${NX},nz:${NZ},x0:${X0},z0:${Z0},step:${ST},base:${BASE},data:(()=>{const s=atob('${dem.toString('base64')}');const a=new Uint16Array(s.length>>1);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(2*i)|s.charCodeAt(2*i+1)<<8;return a})()};
// soften survey noise: one light blur of the 10 m grid
(()=>{const M=${VAR},d=M.data,t=Uint16Array.from(d),W=M.nx;for(let j=1;j<M.nz-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;d[k]=Math.round((4*t[k]+2*(t[k-1]+t[k+1]+t[k-W]+t[k+W])+t[k-W-1]+t[k-W+1]+t[k+W-1]+t[k+W+1])/16)}})();
function terrainRaw(x,z){const M=${VAR};let fx=(x-M.x0)/M.step,fz=(z-M.z0)/M.step;fx=Math.max(0,Math.min(M.nx-1.001,fx));fz=Math.max(0,Math.min(M.nz-1.001,fz));
  const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*M.nx+i,d=M.data,a=d[k],b=d[k+1],c=d[k+M.nx],e=d[k+M.nx+1];
  return 1400-M.base+((a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v)/16}
const ROUTES=${JSON.stringify(routes)};
const RUN_META=${JSON.stringify(RM)};
const LIFTS=[
${lifts.map((l,i)=>`  {id:${i},name:${JSON.stringify(l.name)},type:'${l.type}',B:V3(${l.B[0]},0,${l.B[1]}),T:V3(${l.T[0]},0,${l.T[1]})}`).join(',\n')}
];
const VILLAGES=${JSON.stringify(C.villages.map(v=>({name:v.name,x:v.x,z:v.z,hw:v.hw||70,hd:v.hd||50})))};
const PARKS={};
const SHOP={x:${C.shop[0]},z:${C.shop[1]}};
const BOUNDARY=${JSON.stringify(BND)};
function treeline(x){return ${C.treeline-BASE}}
const MOUNTAINS=${JSON.stringify(C.mountains.map(m=>({name:m[0],x:m[1],z:m[2]})))};
function areaOf(x,z){for(const v of VILLAGES)if(Math.hypot(x-v.x,z-v.z)<v.hw+260)return v.name;let b=MOUNTAINS[0],bd=1e9;for(const m of MOUNTAINS){const d=Math.hypot(x-m.x,z-m.z);if(d<bd){bd=d;b=m}}return b.name}
const RES={id:'${C.id}',name:${JSON.stringify(C.name)},smooth:3,detK:.4,mainVillage:${JSON.stringify(v0.name)},
  blurb:${JSON.stringify(C.blurb)},
  spawn:{run:${spawnI+1},i:6},home:{x:${v0.x},z:${v0.z}},map:{dist:${C.mapDist||7000},target:[${Math.round(cx)},${Math.round((hmin+hmax)/2)},${Math.round(cz)}]},
  titleCam(a){const cx=${v0.x}+Math.sin(a)*1000,cz=${v0.z}+${C.camSide||-600}+Math.cos(a)*300;return{pos:[cx,null,cz],min:${Math.round(H(v0.x,v0.z)+300)},look:[${sum[0]},${Math.round(H(...sum)-120)},${sum[1]}]}},
  moguls:[],treeD:(x,z)=>.6,tightTrail:-1,offName:mt=>'Off piste · '+mt,
  huts:${JSON.stringify(C.huts||[])},
  signs:${JSON.stringify(C.signs||[])},
  ch:${JSON.stringify(C.ch.map(c=>[c[0],c[1]]))},
  runCh:{},clean:{},vehRun:{},park:null,xxl:null,
  liftCh:[${C.ch.filter(c=>c[2]).map(c=>c[2]==='all'?`{id:'${c[0]}',all:[${lifts.map((l,i)=>l.type==='carpet'?null:i).filter(i=>i!==null).join(',')}]}`:`{id:'${c[0]}',any:[${c[2].map(lid).filter(i=>i>=0).join(',')}]}`).join(',')}]};
const RACES=${JSON.stringify(RACES,null,1)};
`;
fs.writeFileSync(C.out,out);
console.log('bytes',out.length,'FX',fx0,fz0,nx,nz,'lifts',lifts.length,'runs',routes.length,'vert',Math.round(hmax-hmin),'spawn',meta[spawnI][0],'races',RACES.map(r=>r.name).join(' | '));
console.log(lifts.map(l=>l.name+'('+l.type+' '+Math.round(H(...l.B))+'->'+Math.round(H(...l.T))+')').join(', '));
