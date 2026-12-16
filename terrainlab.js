'use strict';
// ================= terrain lab: makes mountains for the resort designer (and rebuilds them for riding) =================
// A crest across the south with a big north face down to a village, noise-built sub-ridges, then droplet erosion carves the drainages.
const TLAB=(()=>{
  function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function perlin(seed){const r=rng(seed),P=new Uint16Array(512),gx=new Float32Array(256),gz=new Float32Array(256),a=[];for(let i=0;i<256;i++)a.push(i);for(let i=255;i>0;i--){const j=(r()*(i+1))|0,t=a[i];a[i]=a[j];a[j]=t}for(let i=0;i<512;i++)P[i]=a[i&255];for(let i=0;i<256;i++){const t=r()*Math.PI*2;gx[i]=Math.cos(t);gz[i]=Math.sin(t)}
    const f=t=>t*t*t*(t*(t*6-15)+10);return(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=f(xf),v=f(zf);const g=(i,j,dx,dz)=>{const h=P[(P[(xi+i)&255]+zi+j)&255];return gx[h]*dx+gz[h]*dz};
      const a=g(0,0,xf,zf),b=g(1,0,xf-1,zf),c=g(0,1,xf,zf-1),d=g(1,1,xf-1,zf-1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}}
  const ss=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
  const STYLES={
    alpine:{name:'Alpine peak',peaks:r=>[[-1,.45],[-.62,.72],[-.3,.66],[0,1],[.32,.8],[.62,.88],[1,.5]].map(([x,h])=>[x+(r()-.5)*.08,h*(.85+r()*.3)*(x===0?1:1)]),ridge:70,bowls:1,back:.55},
    twin:{name:'Twin peaks',peaks:r=>[[-1,.5],[-.6,.95],[-.3,.75],[0,.62],[.3,.8],[.6,1],[1,.5]].map(([x,h])=>[x+(r()-.5)*.08,h*(.9+r()*.2)]),ridge:70,bowls:1,back:.55},
    ridge:{name:'Long ridge',peaks:r=>[[-1,.7],[-.6,.9],[-.3,.86],[0,1],[.3,.88],[.6,.92],[1,.72]].map(([x,h])=>[x+(r()-.5)*.08,h*(.92+r()*.12)]),ridge:55,bowls:.6,back:.5},
    rolling:{name:'Rolling hills',peaks:r=>[[-1,.55],[-.6,.8],[-.3,.62],[0,1],[.3,.7],[.6,.85],[1,.5]].map(([x,h])=>[x+(r()-.5)*.1,h*(.8+r()*.3)]),ridge:30,bowls:.3,back:.4,gentle:true},
  };
  // params: {seed, size (m), height (m), style, erosion (0..1)}
  function generate(p,progress){
    const size=p.size||5000,step=10,nx=Math.round(size/step)+1,nz=nx,x0=-size/2,z0=-size/2,half=size/2,HT=p.height||1200,st=STYLES[p.style]||STYLES.alpine;
    const r=rng(p.seed|0||1),NS=[1,2,3,4,5,6,7,8].map(i=>perlin((p.seed|0)*31+i*17));
    const fbm=(x,z,o)=>{let s=0,a=1,f=1/1100,n=0;for(let i=0;i<o;i++){s+=NS[i](x*f,z*f)*a;n+=a;a*=.5;f*=2.03}return s/n};
    const ridged=(x,z)=>{let s=0,a=1,f=1/900,n=0,w=1;for(let i=0;i<5;i++){let v=1-Math.abs(NS[i+2](x*f+7.3,z*f-3.1));v*=v;v*=w;w=Math.min(1,v*1.6);s+=v*a;n+=a;a*=.5;f*=2.1}return s/n};
    const pk=st.peaks(r).map(([x,h])=>[x*half*.92,h*HT]);
    const crest=x=>{let i=0;while(i<pk.length-2&&x>pk[i+1][0])i++;const[a,ha]=pk[i],[b,hb]=pk[i+1],t=ss((x-a)/(b-a));return ha+(hb-ha)*t};
    const czBase=half*.55,crestZ=x=>czBase-Math.abs(x)*.16+Math.sin(x/700)*half*.045;
    const zv=-half*.9,cs=size/6000; // village line and scale vs a 6 km map
    const bowls=[];for(let i=0;i<4;i++){const bx=(i-1.5)*half*.55+(r()-.5)*half*.2;bowls.push([bx,crestZ(bx)-half*.22,half*.22*(.8+r()*.4),half*.19*(.8+r()*.4),HT*.08*st.bowls*(.6+r()*.8)])}
    const H=new Float32Array(nx*nz);
    for(let j=0;j<nz;j++){const z=z0+j*step;for(let i=0;i<nx;i++){const x=x0+i*step;
      const wx=x+fbm(x+500,z,3)*300*cs,wz=z+fbm(x,z-900,3)*300*cs,zc=crestZ(wx),hc=crest(wx);let h;
      if(wz<zc){const t=(zc-wz)/(zc-zv);h=hc*Math.pow(Math.max(0,1-t),st.gentle?1:1.15)}else{const t=(wz-zc)/(half*.5);h=hc*Math.max(0,1-t*st.back)-t*60}
      const up=ss(h/(HT*.7));h+=(ridged(wx,wz)-.45)*st.ridge*.75*(HT/1280)*up+fbm(x,z,6)*18*(HT/1280)*(.4+up);
      for(const[bx,bz,rx,rz,dep]of bowls){const u=(x-bx)/rx,v=(z-bz)/rz,d=u*u+v*v;if(d<1)h-=dep*Math.pow(1-d,1.6)}
      h=Math.max(h,(z-zv+half*.1)*.05+Math.abs(x)*.015);
      const dv=Math.hypot(x/(half*.17),(z-zv-half*.05)/(half*.1));if(dv<1){const f=ss(dv);h=h*f+((z-zv+half*.1)*.05)*(1-f)}
      H[j*nx+i]=h}}
    if(progress)progress(.3);
    erode(H,nx,nz,step,Math.round((p.erosion==null?.7:p.erosion)*nx*nz*.7),(p.seed|0)+7);
    if(progress)progress(.9);
    blur(H,nx,nz);fill(H,nx,nz);
    let mn=1e9;for(const v of H)if(v<mn)mn=v;for(let k=0;k<H.length;k++)H[k]-=mn-20;
    return{H,nx,nz,x0,z0,step,village:[0,zv+half*.05]}}
  function blur(H,nx,nz){const t=Float32Array.from(H),W=nx;for(let j=1;j<nz-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;H[k]=(4*t[k]+2*(t[k-1]+t[k+1]+t[k-W]+t[k+W])+t[k-W-1]+t[k-W+1]+t[k+W-1]+t[k+W+1])/16}}
  // priority flood so every slope drains to the map edge (no pits)
  function fill(e,nx,nz){const W=nx,N=nx*nz,done=new Uint8Array(N),hp=[];const push=k=>{hp.push(k);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(e[hp[p]]<=e[hp[i]])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
    const pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<hp.length&&e[hp[a]]<e[hp[m]])m=a;if(b<hp.length&&e[hp[b]]<e[hp[m]])m=b;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return r};
    for(let i=0;i<W;i++)for(const k of[i,(nz-1)*W+i])if(!done[k]){push(k);done[k]=1}for(let j=0;j<nz;j++)for(const k of[j*W,j*W+W-1])if(!done[k]){push(k);done[k]=1}
    while(hp.length){const k=pop(),i=k%W,j=(k/W)|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,y=j+dj;if(x<0||y<0||x>=W||y>=nz)continue;const n=y*W+x;if(done[n])continue;done[n]=1;if(e[n]<e[k]+.08)e[n]=e[k]+.08;push(n)}}}
  // droplet erosion (same as tools/build/erode.c)
  function erode(h,W,Hh,cs,drops,seed){let s=seed*2654435761+1>>>0;const rnd=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return(s&0xffffff)/16777216};
    for(let k=0;k<h.length;k++)h[k]/=cs;const inertia=.06,cap=5,minSlope=.01,depo=.3,eros=.3,evap=.012,grav=4,life=60,R=3;
    const bo=[],bw=[];let ws=0;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const d=Math.hypot(dx,dy);if(d<R){bo.push(dy*W+dx);bw.push(R-d);ws+=R-d}}for(let i=0;i<bw.length;i++)bw[i]/=ws;
    for(let n=0;n<drops;n++){let x=R+1+rnd()*(W-2*R-3),y=R+1+rnd()*(Hh-2*R-3),dx=0,dy=0,sp=1,wa=1,se=0;
      for(let l=0;l<life;l++){const i=x|0,j=y|0,u=x-i,v=y-j,k=j*W+i,a=h[k],b=h[k+1],c=h[k+W],d=h[k+W+1];
        const gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u,hh=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;
        dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);let L=Math.hypot(dx,dy);if(L<1e-6){const an=rnd()*6.2832;dx=Math.cos(an);dy=Math.sin(an);L=1}dx/=L;dy/=L;
        const nx=x+dx,ny=y+dy;if(nx<R+1||ny<R+1||nx>W-R-2||ny>Hh-R-2)break;
        const i2=nx|0,j2=ny|0,u2=nx-i2,v2=ny-j2,k2=j2*W+i2,nh=h[k2]*(1-u2)*(1-v2)+h[k2+1]*u2*(1-v2)+h[k2+W]*(1-u2)*v2+h[k2+W+1]*u2*v2,dh=nh-hh;
        const c2=Math.max(-dh,minSlope)*sp*wa*cap;
        if(se>c2||dh>0){const dep=dh>0?Math.min(dh,se):(se-c2)*depo;se-=dep;h[k]+=dep*(1-u)*(1-v);h[k+1]+=dep*u*(1-v);h[k+W]+=dep*(1-u)*v;h[k+W+1]+=dep*u*v}
        else{const er=Math.min((c2-se)*eros,-dh);for(let q=0;q<bo.length;q++){const t=k+bo[q],e=er*bw[q],dd=h[t]<e?h[t]:e;h[t]-=dd;se+=dd}}
        sp=Math.sqrt(Math.max(0,sp*sp+dh*grav));wa*=1-evap;x=nx;y=ny}}
    for(let k=0;k<h.length;k++)h[k]*=cs}
  // sculpting brush: op raise|lower|smooth|flatten, at x,z (m), radius (m), strength (m), target height for flatten
  function brush(T,op,x,z,rad,str,target){const{H,nx,nz,x0,z0,step}=T,ci=(x-x0)/step,cj=(z-z0)/step,R=rad/step;const i0=Math.max(1,Math.floor(ci-R)),i1=Math.min(nx-2,Math.ceil(ci+R)),j0=Math.max(1,Math.floor(cj-R)),j1=Math.min(nz-2,Math.ceil(cj+R));
    const src=op==='smooth'?Float32Array.from(H):null;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i-ci,j-cj)/R;if(d>=1)continue;const w=ss(1-d),k=j*nx+i;
      if(op==='raise')H[k]+=str*w;else if(op==='lower')H[k]=Math.max(0,H[k]-str*w);
      else if(op==='smooth'){const a=(src[k-1]+src[k+1]+src[k-nx]+src[k+nx]+src[k-nx-1]+src[k-nx+1]+src[k+nx-1]+src[k+nx+1])/8;H[k]+=(a-H[k])*Math.min(1,w*str*.08)}
      else if(op==='flatten')H[k]+=(target-H[k])*Math.min(1,w*str*.06)}}
  function hAt(T,x,z){const{H,nx,nz,x0,z0,step}=T;let fx=Math.max(0,Math.min(nx-1.001,(x-x0)/step)),fz=Math.max(0,Math.min(nz-1.001,(z-z0)/step));const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*nx+i;return H[k]*(1-u)*(1-v)+H[k+1]*u*(1-v)+H[k+nx]*(1-u)*v+H[k+nx+1]*u*v}
  // pack heights as Uint16 (1/16 m) in base64 for saving
  function pack(T){const u=new Uint16Array(T.H.length);for(let k=0;k<u.length;k++)u[k]=Math.max(0,Math.min(65535,Math.round(T.H[k]*16)));const b=new Uint8Array(u.buffer);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s)}
  function unpack(b64,meta){const s=atob(b64),u=new Uint16Array(s.length>>1);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(2*i)|s.charCodeAt(2*i+1)<<8;const H=new Float32Array(u.length);for(let i=0;i<u.length;i++)H[i]=u[i]/16;return Object.assign({H},meta)}
  return{generate,brush,hAt,pack,unpack,fill,blur,STYLES}})();
if(typeof module!=='undefined')module.exports=TLAB;
