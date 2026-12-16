'use strict';
// ================= your own resort, from the resort designer (designer.html) =================
// The design is kept in this browser (localStorage 'rl2-custom-cur'): terrain heights, lifts, runs, villages.
const CUSTOM=(()=>{let d=null;try{d=JSON.parse(localStorage.getItem('rl2-custom-cur')||'null')}catch(e){}return d})()||{name:'My resort',meta:{nx:3,nz:3,x0:-10,z0:-10,step:10},terrain:null,lifts:[],runs:[],villages:[{name:'Village',x:0,z:0}],shop:[20,20]};
const CU_T=(()=>{const m=CUSTOM.meta;if(!CUSTOM.terrain)return{H:new Float32Array(m.nx*m.nz),...m};const s=atob(CUSTOM.terrain),u=new Uint16Array(s.length>>1);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(2*i)|s.charCodeAt(2*i+1)<<8;const H=new Float32Array(u.length);for(let i=0;i<u.length;i++)H[i]=u[i]/16;return Object.assign({H},m)})();
function terrainRaw(x,z){const T=CU_T;let fx=Math.max(0,Math.min(T.nx-1.001,(x-T.x0)/T.step)),fz=Math.max(0,Math.min(T.nz-1.001,(z-T.z0)/T.step));const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*T.nx+i,H=T.H;
  return H[k]*(1-u)*(1-v)+H[k+1]*u*(1-v)+H[k+T.nx]*(1-u)*v+H[k+T.nx+1]*u*v}
const ROUTES=CUSTOM.runs.map(r=>r.pts);
const RUN_META=CUSTOM.runs.map(r=>[r.name,r.diff,r.kind||(r.diff==='double'?'powder':'piste'),r.kind==='powder'?40:r.kind==='cat'?22:30]);
const LIFTS=CUSTOM.lifts.map((l,i)=>({id:i,name:l.name,type:l.type,B:V3(l.B[0],0,l.B[1]),T:V3(l.T[0],0,l.T[1])}));
const VILLAGES=CUSTOM.villages.map(v=>({name:v.name,x:v.x,z:v.z,hw:v.hw||70,hd:v.hd||50}));
const PARKS={};
const SHOP={x:CUSTOM.shop[0],z:CUSTOM.shop[1]};
const BOUNDARY=(()=>{const P=ROUTES.flat().concat(CUSTOM.lifts.flatMap(l=>[l.B,l.T]),VILLAGES.map(v=>[v.x,v.z]));if(P.length<3)return[[-500,-500],[500,-500],[500,500],[-500,500]];
  const S=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];for(const p of S){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of S.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  const h=lo.slice(0,-1).concat(up.slice(0,-1)),cx=h.reduce((s,p)=>s+p[0],0)/h.length,cz=h.reduce((s,p)=>s+p[1],0)/h.length;return h.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,d=Math.hypot(dx,dz)||1;return[Math.round(p[0]+dx/d*200),Math.round(p[1]+dz/d*200)]})})();
const FX=(()=>{const T=CU_T,xs=BOUNDARY.map(p=>p[0]),zs=BOUNDARY.map(p=>p[1]),X1=T.x0+(T.nx-1)*T.step,Z1=T.z0+(T.nz-1)*T.step;
  const x0=Math.round(Math.max(T.x0+10,Math.min(...xs)-250)),x1=Math.min(X1-10,Math.max(...xs)+250),z0=Math.round(Math.max(T.z0+10,Math.min(...zs)-250)),z1=Math.min(Z1-10,Math.max(...zs)+250);
  return{x0,z0,res:4,nx:Math.max(3,Math.floor((x1-x0)/4)+1),nz:Math.max(3,Math.floor((z1-z0)/4)+1)}})();
const FX_X1=FX.x0+(FX.nx-1)*FX.res,FX_Z1=FX.z0+(FX.nz-1)*FX.res;
const CU_TOP=(()=>{let b=null;for(const l of CUSTOM.lifts){const h=terrainRaw(...l.T);if(!b||h>b.h)b={x:l.T[0],z:l.T[1],h}}return b||{x:0,z:0,h:0}})();
const PEAKS=[{x:CU_TOP.x,z:CU_TOP.z,h:Math.round(CU_TOP.h)}];
function treeline(x){return CUSTOM.treeline||Math.max(200,CU_TOP.h*.82)}
const MOUNTAINS=(CUSTOM.areas&&CUSTOM.areas.length?CUSTOM.areas:CUSTOM.lifts.map(l=>({name:l.name,x:l.T[0],z:l.T[1]}))).concat(VILLAGES.map(v=>({name:v.name,x:v.x,z:v.z})));
if(!MOUNTAINS.length)MOUNTAINS.push({name:CUSTOM.name,x:0,z:0});
function areaOf(x,z){for(const v of VILLAGES)if(Math.hypot(x-v.x,z-v.z)<v.hw+220)return v.name;let b=MOUNTAINS[0],bd=1e9;for(const m of MOUNTAINS){const d=Math.hypot(x-m.x,z-m.z);if(d<bd){bd=d;b=m}}return b.name}
const RES=(()=>{const len=r=>{let s=0;for(let i=1;i<r.length;i++)s+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return s};
  let sp=0,bd=1e9;ROUTES.forEach((r,i)=>{if(r.length<12)return;const df=RUN_META[i][1],d=Math.hypot(r[0][0]-CU_TOP.x,r[0][1]-CU_TOP.z)+(df==='double'?3000:df==='black'?1200:0);if(d<bd){bd=d;sp=i}});
  const v0=VILLAGES[0]||{name:'Village',x:0,z:0};
  return{id:'custom',name:CUSTOM.name||'My resort',smooth:3,detK:.4,mainVillage:v0.name,blurb:'Your own resort, made in the resort designer.',
    spawn:{run:sp+1,i:Math.min(6,Math.max(0,(ROUTES[sp]||[]).length-6))},home:{x:v0.x,z:v0.z},map:{dist:6500,target:[0,Math.round(CU_TOP.h*.5),0]},
    titleCam(a){return{pos:[v0.x+Math.sin(a)*900,null,v0.z-500+Math.cos(a)*300],min:Math.round(terrainRaw(v0.x,v0.z)+300),look:[CU_TOP.x,Math.round(CU_TOP.h-100),CU_TOP.z]}},
    moguls:[],treeD:(x,z)=>.6,tightTrail:-1,offName:mt=>'Off piste · '+mt,
    huts:VILLAGES.map(v=>[v.x,v.z-30,24,15,8]),signs:VILLAGES.map(v=>[v.name,'Village · lifts',v.x+40,v.z+40,1.5]),
    ch:[['cu:all','Ride every lift at '+(CUSTOM.name||'your resort')]],runCh:{},clean:{},vehRun:{},park:null,xxl:null,
    liftCh:[{id:'cu:all',all:LIFTS.filter(l=>l.type!=='carpet').map(l=>l.id)}],_len:len}})();
const RACES=(()=>{const len=RES._len,out=[],pick=f=>ROUTES.map((r,i)=>i).filter(f).sort((a,b)=>len(ROUTES[b])-len(ROUTES[a]))[0];
  const add=(id,i,type,suffix,blurb)=>{if(i==null||len(ROUTES[i])<300)return;out.push({id:'cu-'+id,name:RUN_META[i][0]+' '+suffix,run:i+1,type,s0:20,s1:Math.round(len(ROUTES[i])*.92),blurb})};
  add('sl',pick(i=>RUN_META[i][1]==='green'),'slalom','Slalom','Friendly gates on your longest green.');add('gs',pick(i=>RUN_META[i][1]==='blue'),'gs','Giant Slalom','Big turns on your longest blue.');
  add('dh',pick(i=>RUN_META[i][1]==='black'),'dh','Downhill','Your longest black. Tuck it.');add('tt',pick(i=>RUN_META[i][1]==='double'),'tt','Time Trial','Checkpoints on your hardest run.');return out})();
