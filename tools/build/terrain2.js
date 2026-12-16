// Thunder Crest v2: a crest line with a big north face, noise-built sub-ridges, then droplet erosion carves real drainages
const fs=require('fs'),{execSync}=require('child_process');
const NX=601,NZ=601,X0=-3000,Z0=-3000,ST=10,DROPS=+(process.argv[2]||400000);
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function perlin(seed){const r=rng(seed),P=new Uint16Array(512),gx=new Float32Array(256),gz=new Float32Array(256),a=[];for(let i=0;i<256;i++)a.push(i);for(let i=255;i>0;i--){const j=(r()*(i+1))|0,t=a[i];a[i]=a[j];a[j]=t}for(let i=0;i<512;i++)P[i]=a[i&255];for(let i=0;i<256;i++){const t=r()*Math.PI*2;gx[i]=Math.cos(t);gz[i]=Math.sin(t)}
  const f=t=>t*t*t*(t*(t*6-15)+10);return(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=f(xf),v=f(zf);const g=(i,j,dx,dz)=>{const h=P[(P[(xi+i)&255]+zi+j)&255];return gx[h]*dx+gz[h]*dz};
    const a=g(0,0,xf,zf),b=g(1,0,xf-1,zf),c=g(0,1,xf,zf-1),d=g(1,1,xf-1,zf-1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}}
const NS=[1,2,3,4,5,6,7,8].map(i=>perlin(100+i*17));
const fbm=(x,z,o)=>{let s=0,a=1,f=1/1100,n=0;for(let i=0;i<o;i++){s+=NS[i](x*f,z*f)*a;n+=a;a*=.5;f*=2.03}return s/n};
const ridged=(x,z)=>{let s=0,a=1,f=1/900,n=0,w=1;for(let i=0;i<5;i++){let v=1-Math.abs(NS[i+2](x*f+7.3,z*f-3.1));v*=v;v*=w;w=Math.min(1,v*1.6);s+=v*a;n+=a;a*=.5;f*=2.1}return s/n};
const ss=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
// crest: height and position along x (north is -z; village at z=-2600)
const crest=x=>{const peaks=[[-2600,560],[-1700,950],[-900,860],[0,1280],[900,1040],[1750,1150],[2600,660]];let i=0;while(i<peaks.length-2&&x>peaks[i+1][0])i++;const[a,ha]=peaks[i],[b,hb]=peaks[i+1],t=ss((x-a)/(b-a));return ha+(hb-ha)*t};
const crestZ=x=>1650-Math.abs(x)*.16+Math.sin(x/700)*120;
function H(x,z){
  // warp so ridges wander
  const wx=x+fbm(x+500,z,3)*300,wz=z+fbm(x,z-900,3)*300;
  const zc=crestZ(wx),hc=crest(wx);
  let h;
  if(wz<zc){const t=(zc-wz)/(zc+2700);h=hc*Math.pow(Math.max(0,1-t),1.25)}      // north face to the valley
  else{const t=(wz-zc)/1500;h=hc*Math.max(0,1-t*.55)-t*60}                       // back side, steeper
  // sub-ridges and gullies, stronger high up
  const up=ss(h/900);h+= (ridged(wx,wz)-.45)*70*up + fbm(x,z,6)*25*(.4+up);
  // cirques under the crest
  const bowl=(cx,cz,rx,rz,dep)=>{const u=(x-cx)/rx,v=(z-cz)/rz,d=u*u+v*v;return d<1?dep*Math.pow(1-d,1.6):0};
  h-=bowl(-700,1100,700,600,100)+bowl(850,1050,680,560,110)+bowl(1800,900,460,460,60)+bowl(-1700,850,500,520,60);
  // valley floor and the village flat
  h=Math.max(h,(z+2700)*.05+Math.abs(x)*.015);
  const dv=Math.hypot((x)/500,(z+2450)/300);if(dv<1)h=h*(ss(dv))+((z+2700)*.05)*(1-ss(dv));
  return h}
const h=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)h[j*NX+i]=H(X0+i*ST,Z0+j*ST);
fs.writeFileSync('/tmp/th/raw.f32',Buffer.from(h.buffer));
execSync(`/tmp/th/erode /tmp/th/raw.f32 /tmp/th/er.f32 ${NX} ${NZ} ${DROPS} ${ST} 7`);
const e=new Float32Array(fs.readFileSync('/tmp/th/er.f32').buffer.slice(0));
// light blur, then fill pits draining to the edges
const t=Float32Array.from(e),W=NX;for(let j=1;j<NZ-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;e[k]=(4*t[k]+2*(t[k-1]+t[k+1]+t[k-W]+t[k+W])+t[k-W-1]+t[k-W+1]+t[k+W-1]+t[k+W+1])/16}
{const N=NX*NZ,done=new Uint8Array(N),hp=[];const push=k=>{hp.push(k);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(e[hp[p]]<=e[hp[i]])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
  const pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<hp.length&&e[hp[a]]<e[hp[m]])m=a;if(b<hp.length&&e[hp[b]]<e[hp[m]])m=b;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return r};
  for(let i=0;i<W;i++)for(const k of[i,(NZ-1)*W+i])if(!done[k]){push(k);done[k]=1}for(let j=0;j<NZ;j++)for(const k of[j*W,j*W+W-1])if(!done[k]){push(k);done[k]=1}
  while(hp.length){const k=pop(),i=k%W,j=(k/W)|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,y=j+dj;if(x<0||y<0||x>=W||y>=NZ)continue;const n=y*W+x;if(done[n])continue;done[n]=1;if(e[n]<e[k]+.03)e[n]=e[k]+.03;push(n)}}}
let mn=1e9,mx=-1e9;for(const v of e){if(v<mn)mn=v;if(v>mx)mx=v}
const off=20-mn;const u=new Uint16Array(NX*NZ);for(let k=0;k<u.length;k++)u[k]=Math.round((e[k]+off)*16);fs.writeFileSync('/tmp/th/dem.u16',Buffer.from(u.buffer));
console.log('range',mn.toFixed(0),mx.toFixed(0),'off',off.toFixed(0),'village',(e[Math.round((-2450-Z0)/ST)*NX+300]+off).toFixed(0),'summit',(e[Math.round((1650-Z0)/ST)*NX+300]+off).toFixed(0));
const img=Buffer.alloc(NX*NZ*3);for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){const k=j*NX+i,dx=(e[k+1]-e[k-1])/20,dz=(e[k+NX]-e[k-NX])/20,sh=Math.max(0,(-dx*.7-dz*.5+1)/Math.sqrt(1+dx*dx+dz*dz)),q=(e[k]-mn)/(mx-mn),c=Math.min(255,sh*215),con=Math.abs((e[k]+off)%100)<3?45:0;img[k*3]=Math.max(0,c-con)*(1-q*.25);img[k*3+1]=Math.max(0,c-con)*(1-q*.1);img[k*3+2]=Math.min(255,c-con*.5+q*50)}
fs.writeFileSync('/tmp/th/shade.rgb',img);execSync(`python3 -c "from PIL import Image;Image.frombytes('RGB',(${NX},${NZ}),open('/tmp/th/shade.rgb','rb').read()).save('/tmp/th/shade.png')"`);
