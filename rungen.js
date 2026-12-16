'use strict';
// ================= run generator: lays out ski runs from lift tops down to lift bases on any height grid =================
// Used offline to build Thunder Crest and in the resort designer. Works in the browser and in node.
// G = {H:Float32Array (metres), nx, nz, x0, z0, step}; lifts = [{B:[x,z], T:[x,z], type}]; returns [{pts:[[x,z]...], diff, kind, from, to}]
const RUNGEN=(()=>{
  const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]];
  // target and limit slopes (rise over run) for each difficulty
  const PROFILE={green:{t:.14,max:.24,cross:6},blue:{t:.24,max:.38,cross:3.5},black:{t:.38,max:.6,cross:1.5},double:{t:.55,max:1.1,cross:.5}};
  function heap(){const a=[];return{push(v,k){a.push([v,k]);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}},
    pop(){const r=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){const x=2*i+1,y=x+1;let m=i;if(x<a.length&&a[x][0]<a[m][0])m=x;if(y<a.length&&a[y][0]<a[m][0])m=y;if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m}}return r},get size(){return a.length}}}
  function route(G,used,a,b,diff,opt={}){
    const{H,nx,nz,x0,z0,step}=G,P=PROFILE[diff],cell=(x,z)=>[Math.max(1,Math.min(nx-2,Math.round((x-x0)/step))),Math.max(1,Math.min(nz-2,Math.round((z-z0)/step)))];
    const[si,sj]=cell(...a),[ei,ej]=cell(...b),S=sj*nx+si,E=ej*nx+ei,N=nx*nz;
    const g=new Float32Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),cl=new Uint8Array(N),q=heap();
    const hz=k=>Math.hypot(k%nx-ei,((k/nx)|0)-ej)*step*(1+P.t*.5);
    g[S]=0;q.push(hz(S),S);let it=0;const lim=opt.limit||6e5;
    while(q.size&&it++<lim){const[,k]=q.pop();if(k===E)break;if(cl[k])continue;cl[k]=1;const i=k%nx,j=(k/nx)|0;
      for(const[di,dj]of NB){const x=i+di,y=j+dj;if(x<1||y<1||x>=nx-1||y>=nz-1)continue;const n=y*nx+x;if(cl[n])continue;
        const dd=Math.hypot(di,dj)*step,sl=(H[k]-H[n])/dd;
        // cross slope: how steep the hill is sideways to this step
        const gx=(H[n+1]-H[n-1])/(2*step),gz=(H[n+nx]-H[n-nx])/(2*step),ux=di/Math.hypot(di,dj),uz=dj/Math.hypot(di,dj),cs=Math.abs(-gx*uz+gz*ux);
        let c=1+3*Math.abs(sl-P.t)+(sl>P.max?(sl-P.max)*60:0)+(sl<-.01?30+(-sl)*400:0)+cs*P.cross;
        const near=Math.min(Math.hypot(x-si,y-sj),Math.hypot(x-ei,y-ej))*step;if(used&&near>120)c+=used[n]*(opt.spread||5);
        const v=g[k]+dd*c;if(v<g[n]){g[n]=v;from[n]=k;q.push(v+hz(n),n)}}}
    if(from[E]<0)return null;
    const p=[];for(let k=E;k!==-1;k=from[k])p.push([x0+(k%nx)*step,z0+((k/nx)|0)*step]);p.reverse();
    let r=p;for(let s=0;s<3;s++){const o=[r[0]];for(let i=1;i<r.length-1;i++)o.push([(r[i-1][0]+2*r[i][0]+r[i+1][0])/4,(r[i-1][1]+2*r[i][1]+r[i+1][1])/4]);o.push(r[r.length-1]);r=o}
    r[0]=a.slice();r[r.length-1]=b.slice();
    return r.filter((_,i)=>i%2===0||i===r.length-1).map(p=>[Math.round(p[0]),Math.round(p[1])])}
  function hAt(G,x,z){const{H,nx,nz,x0,z0,step}=G;let fx=Math.max(0,Math.min(nx-1.001,(x-x0)/step)),fz=Math.max(0,Math.min(nz-1.001,(z-z0)/step));const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*nx+i;return H[k]*(1-u)*(1-v)+H[k+1]*u*(1-v)+H[k+nx]*(1-u)*v+H[k+nx+1]*u*v}
  const len=r=>{let s=0;for(let i=1;i<r.length;i++)s+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return s};
  // how hard a run really is: steepest 100 m stretch
  function rate(G,r){let m=0;const cum=[0];for(let i=1;i<r.length;i++)cum.push(cum[i-1]+Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]));
    let j=0;for(let i=0;i<r.length;i++){while(j<r.length-1&&cum[j]-cum[i]<100)j++;if(cum[j]-cum[i]>=70)m=Math.max(m,(hAt(G,...r[i])-hAt(G,...r[j]))/(cum[j]-cum[i]))}
    return m<.25?'green':m<.4?'blue':m<.58?'black':'double'}
  function mark(G,used,r,rad=3){const{nx,nz,x0,z0,step}=G;for(const p of r){const ci=Math.round((p[0]-x0)/step),cj=Math.round((p[1]-z0)/step);
    for(let dj=-rad;dj<=rad;dj++)for(let di=-rad;di<=rad;di++){const x=ci+di,y=cj+dj;if(x<0||y<0||x>=nx||y>=nz)continue;const w=1-Math.hypot(di,dj)/(rad+1);if(w>0)used[y*nx+x]=Math.max(used[y*nx+x],w)}}}
  // the whole network: every lift top gets runs of several difficulties to its own base and to the nearest other bases below it
  function generate(G,lifts,opt={}){
    const used=new Float32Array(G.nx*G.nz),out=[],per=opt.perLift||3,diffs=opt.diffs||['green','blue','black','double'];
    for(const l of lifts){if(l.type==='carpet')continue;mark(G,used,[l.B,[(l.B[0]+l.T[0])/2,(l.B[1]+l.T[1])/2],l.T],2)}
    const order=lifts.map((l,i)=>i).filter(i=>lifts[i].type!=='carpet').sort((a,b)=>hAt(G,...lifts[b].T)-hAt(G,...lifts[a].T));
    for(const li of order){const L=lifts[li],ht=hAt(G,...L.T);
      const dests=lifts.map((m,mi)=>({mi,B:m.B,h:hAt(G,...m.B),d:Math.hypot(m.B[0]-L.T[0],m.B[1]-L.T[1])})).filter(d=>d.h<ht-30&&lifts[d.mi].type!=='carpet').sort((a,b)=>(a.mi===li?-1:0)-(b.mi===li?-1:0)||a.d-b.d);
      if(!dests.length)continue;
      const drop=ht-Math.min(...dests.map(d=>d.h));
      // steeper lifts get harder runs; a gentle one mostly greens and blues
      const avg=drop/Math.max(1,Math.hypot(L.T[0]-L.B[0],L.T[1]-L.B[1]));
      let want=avg<.2?['green','blue','green']:avg<.35?['blue','green','black','blue']:['blue','black','double','black','green'];
      want=want.filter(d=>diffs.includes(d)).slice(0,per+(drop>500?2:0));
      want.forEach((diff,k)=>{const dst=dests[k%Math.min(dests.length,k<2?1:3)];
        // fan the starts out so runs leave the top in different directions
        const ang=Math.atan2(dst.B[0]-L.T[0],dst.B[1]-L.T[1])+(k%2?1:-1)*Math.ceil(k/2)*.55,sx=L.T[0]+Math.sin(ang)*45,sz=L.T[1]+Math.cos(ang)*45;
        let r=route(G,used,[sx,sz],dst.B,diff,opt);if(!r)return;r=[L.T.slice()].concat(r);
        if(len(r)<120)return;mark(G,used,r);out.push({pts:r,want:diff,diff:rate(G,r),from:li,to:dst.mi,len:len(r)})})}
    return out}
  return{generate,route,rate,hAt,len,PROFILE}})();
if(typeof module!=='undefined')module.exports=RUNGEN;
