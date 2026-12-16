'use strict';
// ================= Ridgeline resort designer =================
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const DIFFC={green:'#2fb24a',blue:'#2d6fd6',black:'#111',double:'#111'};
const NAMES={green:['Easy Street','Sunny Side','Meadow Run','Cloud Walk','Snowdrift','Home Free','Big Sky','Lazy Daisy','Bunny Hop','Sleepy Hollow','Rainbow','Kitten'],
  blue:['Ridge Runner','Cumulus','Twister','Gale','Echo','Updraft','Crosswind','Bluebird','Corduroy','Powder Puff','Aspen Way','Hidden Valley','Panorama','Skyline'],
  black:['The Spine','Hailstone','Shockwave','Tempest','Free Fall','The Wall','Gunbarrel','Widowmaker','Rock Garden','Steep Street','Avalanche','Big Kahuna'],
  double:['The Couloir','Eye of the Storm','Sky Fall','The Chute','Corbet','Dragon\'s Tooth','The Abyss','Cliffhanger','Zeus','Thor','Vertigo','No Mercy']};
const LIFTN=['Summit Express','Village Gondola','Eagle Chair','Bear Chair','Ridge Express','Bowl Chair','Glacier T-Bar','Sunrise Lift','Storm Chair','Pine Chair','Alpine Express','Lookout Chair'];
let T=null,D=null,designId=null;
const cv=$('cv'),ctx=cv.getContext('2d');let W=0,Hh=0,sc=.15,cx=0,cz=0,tool='pan',dirty=true,shade=null,shadeDirty=true;
// ---------- design data ----------
function blank(){return{name:'My resort',params:null,lifts:[],runs:[],villages:[],shop:null,areas:[]}}
function nameFor(diff){const used=new Set(D.runs.map(r=>r.name)),pool=NAMES[diff];for(const n of pool)if(!used.has(n))return n;let k=2;for(;;){for(const n of pool)if(!used.has(n+' '+k))return n+' '+k;k++}}
function liftName(){const used=new Set(D.lifts.map(l=>l.name));for(const n of LIFTN)if(!used.has(n))return n;return'Lift '+(D.lifts.length+1)}
const hAt=(x,z)=>TLAB.hAt(T,x,z);
// ---------- undo ----------
const UNDO=[];function snap(withH){UNDO.push({D:JSON.stringify(D),H:withH?Float32Array.from(T.H):null});if(UNDO.length>15)UNDO.shift()}
function undo(){const s=UNDO.pop();if(!s)return;D=JSON.parse(s.D);if(s.H){T.H.set(s.H);shadeDirty=true}refresh()}
// ---------- view ----------
function resize(){const r=$('wrap').getBoundingClientRect();W=r.width;Hh=r.height;cv.width=W*devicePixelRatio;cv.height=Hh*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);dirty=true}
addEventListener('resize',resize);
// the map is turned like a trail map: the village (north) at the bottom, looking up the mountain
const toS=(x,z)=>[-(x-cx)*sc+W/2,-(z-cz)*sc+Hh/2],toW=(px,py)=>[-(px-W/2)/sc+cx,-(py-Hh/2)/sc+cz];
function fit(){const sz=(T.nx-1)*T.step;sc=Math.min(W,Hh)/sz*.95;cx=T.x0+sz/2;cz=T.z0+sz/2;dirty=true}
// hillshade + snow/forest tint + 50 m contours
function buildShade(){const{H,nx,nz,step}=T;if(!shade||shade.width!==nx){shade=document.createElement('canvas');shade.width=nx;shade.height=nz}
  const g=shade.getContext('2d'),im=g.createImageData(nx,nz),d=im.data;let mx=0;for(const v of H)if(v>mx)mx=v;const tl=mx*.82;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,a=H[k],gx=(H[k+(i<nx-1?1:0)]-H[k-(i>0?1:0)])/(2*step),gz=(H[k+(j<nz-1?nx:0)]-H[k-(j>0?nx:0)])/(2*step);
    const l=clamp((gx*.6+gz*.55+.9)/Math.sqrt(1+gx*gx+gz*gz),0,1.15),s=Math.hypot(gx,gz);
    let r=205+40*l,gg=212+38*l,b=225+28*l;if(a<tl&&s<.75){const f=.32*(1-a/tl*.5);r-=80*f;gg-=45*f;b-=85*f}if(s>.75){r-=35;gg-=35;b-=30}
    const c=Math.floor(a/50),cn=Math.floor((i<nx-1?H[k+1]:a)/50),cs=Math.floor((j<nz-1?H[k+nx]:a)/50);if(c!==cn||c!==cs){const m=a%250<50?.55:.8;r*=m;gg*=m;b*=m}
    const o=k*4;d[o]=r*l*.55+r*.45;d[o+1]=gg*l*.55+gg*.45;d[o+2]=b*l*.5+b*.5;d[o+3]=255}
  g.putImageData(im,0,0);shadeDirty=false}
function draw(){
  if(!T)return;if(shadeDirty)buildShade();ctx.fillStyle='#0b1018';ctx.fillRect(0,0,W,Hh);
  const[sx,sy]=toS(T.x0-T.step/2,T.z0-T.step/2);ctx.imageSmoothingEnabled=true;ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.PI);ctx.drawImage(shade,0,0,T.nx*T.step*sc,T.nz*T.step*sc);ctx.restore();
  // runs
  for(const r of D.runs){ctx.lineWidth=Math.max(2,Math.min(6,sc*22));ctx.strokeStyle=DIFFC[r.diff];ctx.setLineDash(r.diff==='double'?[6,4]:[]);ctx.globalAlpha=r===sel?1:.85;
    ctx.beginPath();r.pts.forEach((p,i)=>{const[a,b]=toS(...p);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    if(sc>.12){const m=r.pts[Math.floor(r.pts.length*.4)],[a,b]=toS(...m);label(r.name,a,b,DIFFC[r.diff],r.diff)}}
  // lifts
  for(const l of D.lifts){const[a,b]=toS(...l.B),[c,d]=toS(...l.T);ctx.strokeStyle='#ff5a1f';ctx.lineWidth=l===sel?5:3;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
    for(const[p,q,f]of[[a,b,'#fff'],[c,d,'#ff5a1f']]){ctx.beginPath();ctx.arc(p,q,5,0,7);ctx.fillStyle=f;ctx.fill();ctx.strokeStyle='#222';ctx.lineWidth=1.5;ctx.stroke()}
    label('🚡 '+l.name,(a+c)/2,(b+d)/2,'#ff5a1f')}
  for(const v of D.villages){const[a,b]=toS(v.x,v.z);ctx.fillStyle='#8a5a2b';ctx.fillRect(a-9,b-7,18,14);ctx.fillStyle='#c0392b';ctx.beginPath();ctx.moveTo(a-11,b-6);ctx.lineTo(a,b-15);ctx.lineTo(a+11,b-6);ctx.fill();label(v.name,a,b+22,'#5b3a1a')}
  for(const v of D.areas){const[a,b]=toS(v.x,v.z);ctx.font='italic 700 13px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(20,30,45,.85)';ctx.fillText(v.name,a,b)}
  if(D.shop){const[a,b]=toS(...D.shop);ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText('🔧',a,b+6)}
  // pending clicks
  if(pend){const[a,b]=toS(...pend.p);ctx.fillStyle=pend.kind==='lift'?'#ff5a1f':'#2d6fd6';ctx.beginPath();ctx.arc(a,b,7,0,7);ctx.fill();if(mouse){ctx.setLineDash([5,5]);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(mouse[0],mouse[1]);ctx.stroke();ctx.setLineDash([])}}
  if(mouse&&['raise','lower','smooth','flatten'].includes(tool)){ctx.strokeStyle='rgba(255,90,31,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(mouse[0],mouse[1],+$('bSize').value*sc,0,7);ctx.stroke()}
  dirty=false}
function label(t,x,y,c,diff){ctx.font='700 12px system-ui';ctx.textAlign='center';const w=ctx.measureText(t).width+10;ctx.fillStyle='rgba(255,255,255,.88)';ctx.fillRect(x-w/2,y-9,w,17);ctx.fillStyle=c==='#111'?'#111':c;ctx.fillText(t,x,y+4)}
(function loop(){if(dirty)draw();requestAnimationFrame(loop)})();
// ---------- interaction ----------
let mouse=null,drag=null,pend=null,sel=null,stroke=null;
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
const HINT={pan:'Drag to move the map, scroll to zoom.',raise:'Drag to raise the ground. Right-drag or Space-drag moves the map.',lower:'Drag to lower the ground.',smooth:'Drag to smooth bumps and soften cliffs.',flatten:'Drag to flatten to the height where you start.',
  lift:'Click the bottom of the lift, then the top. It always runs uphill.',run:'Click where the run starts (near a lift top), then where it ends (near a lift base or village). It finds a good line down the hill.',
  village:'Click to place a village (base area). Lifts that start near a village count as being at the base.',shop:'Click to place the tuning shop.',area:'Click to add a place name to the map.',del:'Click a run, lift, village or label to delete it.'};
function setTool(t){tool=t;pend=null;document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('hint').textContent=HINT[t];dirty=true}
cv.addEventListener('contextmenu',e=>e.preventDefault());
let space=false;addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){space=true;e.preventDefault()}if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){undo();e.preventDefault()}if(e.code==='Escape'){pend=null;dirty=true}});addEventListener('keyup',e=>{if(e.code==='Space')space=false});
cv.addEventListener('wheel',e=>{e.preventDefault();const[wx,wz]=toW(e.offsetX,e.offsetY);sc=clamp(sc*Math.exp(-e.deltaY*.0015),.03,3);const[a,b]=toS(wx,wz);cx-=(a-e.offsetX)/sc;cz-=(b-e.offsetY)/sc;dirty=true},{passive:false});
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const w=toW(e.offsetX,e.offsetY);
  if(e.button!==0||tool==='pan'||space){drag={x:e.offsetX,y:e.offsetY,cx,cz};return}
  if(['raise','lower','smooth','flatten'].includes(tool)){snap(true);stroke={target:hAt(...w)};paint(w);return}
  click(w)});
cv.addEventListener('pointermove',e=>{mouse=[e.offsetX,e.offsetY];const w=toW(e.offsetX,e.offsetY);
  if(T){const h=hAt(...w);$('hov').textContent=`${Math.round(h)} m · ${Math.round(w[0])}, ${Math.round(w[1])}`}
  if(drag){cx=drag.cx+(e.offsetX-drag.x)/sc;cz=drag.cz+(e.offsetY-drag.y)/sc}else if(stroke)paint(w);dirty=true});
cv.addEventListener('pointerup',()=>{drag=null;if(stroke){stroke=null;refresh()}});
cv.addEventListener('pointerleave',()=>{mouse=null;dirty=true});
let lastPaint=0;function paint(w){const now=performance.now();if(now-lastPaint<30)return;lastPaint=now;TLAB.brush(T,tool,w[0],w[1],+$('bSize').value,+$('bStr').value*(tool==='raise'||tool==='lower'?.6:1),stroke.target);shadeDirty=true;dirty=true}
function nearestLiftEnd(w,end,r){let b=null,bd=r;for(const l of D.lifts){const p=l[end],d=Math.hypot(p[0]-w[0],p[1]-w[1]);if(d<bd){bd=d;b=p}}return b}
function click(w){
  if(tool==='lift'){if(!pend){pend={kind:'lift',p:w};dirty=true;return}
    let B=pend.p,Tp=w;pend=null;if(Math.hypot(Tp[0]-B[0],Tp[1]-B[1])<40){dirty=true;return}if(hAt(...B)>hAt(...Tp))[B,Tp]=[Tp,B];
    snap();D.lifts.push({name:liftName(),type:$('lType').value,B:B.map(Math.round),T:Tp.map(Math.round)});refresh();return}
  if(tool==='run'){const s=nearestLiftEnd(w,'T',80)||w;if(!pend){pend={kind:'run',p:s};dirty=true;return}
    let a=pend.p;pend=null;let b=nearestLiftEnd(w,'B',90);if(!b){for(const v of D.villages)if(Math.hypot(v.x-w[0],v.z-w[1])<120)b=[v.x,v.z]}b=b||w;
    if(hAt(...a)<hAt(...b))[a,b]=[b,a];
    let diff=$('rDiff').value;if(diff==='auto'){const s2=(hAt(...a)-hAt(...b))/Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));diff=s2<.16?'green':s2<.28?'blue':s2<.42?'black':'double'}
    busy(true);setTimeout(()=>{const r=RUNGEN.route(G(),null,a,b,diff);busy(false);if(!r){alert('Could not find a way down between those points. Try a start higher up.');return}
      snap();const real=RUNGEN.rate(G(),r);D.runs.push({name:nameFor(real),diff:real,kind:real==='double'?'powder':'piste',pts:r});refresh()},30);return}
  if(tool==='village'){snap();D.villages.push({name:D.villages.length?'Base '+(D.villages.length+1):'Village',x:Math.round(w[0]),z:Math.round(w[1])});refresh();return}
  if(tool==='shop'){snap();D.shop=w.map(Math.round);refresh();return}
  if(tool==='area'){const n=prompt('Name for this spot (a peak, bowl, area…)');if(n){snap();D.areas.push({name:n.slice(0,30),x:Math.round(w[0]),z:Math.round(w[1])});refresh()}return}
  if(tool==='del'){const px=toS(...w),R=14;let best=null,bd=R;
    const seg=(p,a,b)=>{const[x,y]=p,[x1,y1]=a,[x2,y2]=b,dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1;let t=((x-x1)*dx+(y-y1)*dy)/L;t=clamp(t,0,1);return Math.hypot(x-x1-dx*t,y-y1-dy*t)};
    D.runs.forEach((r,i)=>{for(let k=1;k<r.pts.length;k++){const d=seg(px,toS(...r.pts[k-1]),toS(...r.pts[k]));if(d<bd){bd=d;best=['runs',i]}}});
    D.lifts.forEach((l,i)=>{const d=seg(px,toS(...l.B),toS(...l.T));if(d<bd){bd=d;best=['lifts',i]}});
    D.villages.forEach((v,i)=>{const[a,b]=toS(v.x,v.z),d=Math.hypot(a-px[0],b-px[1]);if(d<bd+6){bd=d;best=['villages',i]}});
    D.areas.forEach((v,i)=>{const[a,b]=toS(v.x,v.z),d=Math.hypot(a-px[0],b-px[1]);if(d<bd+6){bd=d;best=['areas',i]}});
    if(best){snap();D[best[0]].splice(best[1],1);refresh()}}}
const G=()=>({H:T.H,nx:T.nx,nz:T.nz,x0:T.x0,z0:T.z0,step:T.step});
function busy(on,t){$('busy').hidden=!on;$('busy').textContent=t||'Working…'}
// ---------- run generator ----------
$('bGen').onclick=()=>{if(!D.lifts.filter(l=>l.type!=='carpet').length){alert('Place some lifts first (Lift tool), or start a new mountain with starter lifts.');return}
  busy(true,'Laying out runs…');setTimeout(()=>{snap();D.runs=D.runs.filter(r=>!r.gen);const mix=$('gMix').value,diffs=mix==='easy'?['green','blue']:mix==='hard'?['blue','black','double']:['green','blue','black','double'];
    const lifts=D.lifts.map(l=>({B:l.B,T:l.T,type:l.type}));let out=RUNGEN.generate(G(),lifts,{perLift:+$('gPer').value,diffs});
    // existing manual runs stay; generated ones get names by how hard they really are
    for(const r of out)D.runs.push({name:nameFor(r.diff),diff:r.diff,kind:r.diff==='double'?'powder':'piste',pts:r.pts,gen:true});
    busy(false);refresh()},40)};
$('bClearRuns').onclick=()=>{snap();D.runs=D.runs.filter(r=>!r.gen);refresh()};
// ---------- network check and stats ----------
const len=r=>{let s=0;for(let i=1;i<r.length;i++)s+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return s};
const near=(p,q,r)=>Math.hypot(p[0]-q[0],p[1]-q[1])<r;
function check(){const E={},add=(a,b)=>{(E[a]=E[a]||new Set()).add(b)},homes=D.villages.map(v=>[v.x,v.z]),R=D.runs.map(r=>r.pts),L=D.lifts;
  L.forEach((l,i)=>add('B'+i,'T'+i));
  R.forEach((r,ri)=>{const n=r.length;for(let k=0;k<n-1;k++)add(ri+':'+k,ri+':'+(k+1));
    L.forEach((l,i)=>{if(near(r[0],l.T,160))add('T'+i,ri+':0');for(let k=0;k<n;k++)if(near(r[k],l.B,k===n-1?140:80))add(ri+':'+k,'B'+i)});
    if(homes.some(h=>near(r[n-1],h,260)))add(ri+':'+(n-1),'L');
    R.forEach((o,oi)=>{if(oi===ri)return;for(let k=0;k<n;k+=1)for(let q=0;q<o.length;q++)if(near(r[k],o[q],k===0||q===0||k===n-1?60:30)&&hAt(...o[q])<=hAt(...r[k])+5)add(ri+':'+k,oi+':'+q)})});
  L.forEach((l,i)=>{if(homes.some(h=>near(l.B,h,260))){add('L','B'+i);add('B'+i,'L')}L.forEach((m,j)=>{if(i!==j&&near(l.T,m.B,150))add('T'+i,'B'+j)})});
  const reach=s=>{const seen=new Set([s]),st=[s];while(st.length){const a=st.pop();for(const b of E[a]||[])if(!seen.has(b)){seen.add(b);st.push(b)}}return seen};
  const fromL=reach('L'),w=[];
  if(!D.villages.length)w.push('Add a village (base area) so riders have somewhere to start.');
  L.forEach((l,i)=>{if(!fromL.has('B'+i))w.push(`You can't get to the bottom of ${l.name}. Add a run that ends there, or move it near a village.`);else if(!reach('T'+i).has('L'))w.push(`No way down from the top of ${l.name}. Add a run from its top.`)});
  R.forEach((r,i)=>{if(!reach(i+':0').has('L'))w.push(`${D.runs[i].name} doesn't lead back to a lift or village.`);else if(!fromL.has(i+':0'))w.push(`${D.runs[i].name} starts where no lift goes.`)});
  return w}
function stats(){const el=$('stats');const tops=D.lifts.map(l=>hAt(...l.T)),bases=D.lifts.map(l=>hAt(...l.B));let mx=0,mn=1e9;for(const v of T.H){if(v>mx)mx=v;if(v<mn)mn=v}
  const vert=D.lifts.length?Math.max(...tops)-Math.min(...bases):0,cnt={green:0,blue:0,black:0,double:0};let tot=0,longest=null;for(const r of D.runs){cnt[r.diff]++;const L=len(r.pts);tot+=L;if(!longest||L>longest.L)longest={L,n:r.name}}
  const liftLen=D.lifts.reduce((s,l)=>s+Math.hypot(l.T[0]-l.B[0],l.T[1]-l.B[1]),0);
  const t=(v,l)=>`<div class="st"><b>${v}</b><span>${l}</span></div>`;
  el.innerHTML=t(Math.round(vert)+' m','Lift vertical')+t(Math.round(mx-mn)+' m','Mountain relief')+t(D.lifts.length,'Lifts · '+(liftLen/1000).toFixed(1)+' km')+t(D.runs.length,'Runs · '+(tot/1000).toFixed(1)+' km')+
    t(`<span style="color:#2fb24a">●</span>${cnt.green} <span style="color:#6aa0ff">■</span>${cnt.blue} <span style="color:#fff">◆</span>${cnt.black} ◆◆${cnt.double}`,'Green · blue · black · double')+t(longest?(longest.L/1000).toFixed(2)+' km':'–',longest?'Longest: '+longest.n:'Longest run');
  const w=check();$('warns').innerHTML=w.length?w.slice(0,8).map(x=>`<div class="warn">⚠ ${x}</div>`).join('')+(w.length>8?`<div class="warn">…and ${w.length-8} more</div>`:''):(D.runs.length?'<div class="warn ok">✓ Every lift and run links up. Ready to ride.</div>':'');return w}
// ---------- side lists ----------
function lists(){
  const li=$('lifts');li.innerHTML='';D.lifts.forEach((l,i)=>{const d=document.createElement('div');d.className='it';d.innerHTML=`<input value="${esc(l.name)}"><select>${['chair6','chair4','chair2','gondola','tbar','carpet'].map(t=>`<option ${t===l.type?'selected':''}>${t}</option>`).join('')}</select><button title="Delete">✖</button>`;
    const[n,s,b]=d.children;n.onchange=()=>{snap();l.name=n.value.slice(0,28)||l.name;refresh()};s.onchange=()=>{snap();l.type=s.value;refresh()};b.onclick=()=>{snap();D.lifts.splice(i,1);refresh()};d.onmouseenter=()=>{sel=l;dirty=true};d.onmouseleave=()=>{sel=null;dirty=true};li.append(d)});
  const ru=$('runs');ru.innerHTML='';D.runs.forEach((r,i)=>{const d=document.createElement('div');d.className='it';d.innerHTML=`<span class="dot" style="background:${DIFFC[r.diff]}"></span><input value="${esc(r.name)}"><select>${['green','blue','black','double'].map(t=>`<option ${t===r.diff?'selected':''}>${t}</option>`).join('')}</select><button>✖</button>`;
    const[,n,s,b]=d.children;n.onchange=()=>{snap();r.name=n.value.slice(0,28)||r.name;refresh()};s.onchange=()=>{snap();r.diff=s.value;r.kind=s.value==='double'?'powder':'piste';refresh()};b.onclick=()=>{snap();D.runs.splice(i,1);refresh()};d.onmouseenter=()=>{sel=r;dirty=true};d.onmouseleave=()=>{sel=null;dirty=true};ru.append(d)});
  const vi=$('vills');vi.innerHTML='';[...D.villages.map(v=>['villages',v]),...D.areas.map(v=>['areas',v])].forEach(([k,v])=>{const d=document.createElement('div');d.className='it';d.innerHTML=`<span>${k==='villages'?'🏠':'🏷'}</span><input value="${esc(v.name)}"><button>✖</button>`;
    const[,n,b]=d.children;n.onchange=()=>{snap();v.name=n.value.slice(0,28)||v.name;refresh()};b.onclick=()=>{snap();D[k].splice(D[k].indexOf(v),1);refresh()};vi.append(d)})}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function refresh(){D.name=$('name').value;stats();lists();dirty=true;autosave()}
$('name').oninput=()=>{D.name=$('name').value;autosave()};
// ---------- new mountain ----------
function starterLifts(){const{nx,nz,x0,z0,step,H}=T,sz=(nx-1)*step,v=T.village;
  const hi=(xa,xb,za,zb)=>{let b=null;for(let z=za;z<zb;z+=step)for(let x=xa;x<xb;x+=step){const h=hAt(x,z);if(!b||h>b.h)b={x,z,h}}return b};
  const sum=hi(-sz*.2,sz*.2,z0+sz*.4,z0+sz*.85),lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],S=[sum.x,sum.z+0];
  const B0=[v[0]-60,v[1]+40],mid=lerp(B0,S,.45),L=[];
  L.push({name:'Village Gondola',type:'gondola',B:B0,T:mid});
  const midB=lerp(B0,S,.43);L.push({name:'Summit Express',type:'chair6',B:[midB[0]+140,midB[1]],T:lerp(B0,S,.94)});
  for(const s of[-1,1]){const tp=hi(s<0?-sz*.45:sz*.2,s<0?-sz*.2:sz*.45,z0+sz*.35,z0+sz*.8);const b=[tp.x*.7+v[0]*.3+s*120,v[1]+(tp.z-v[1])*.35];L.push({name:s<0?'West Express':'East Express',type:'chair4',B:b,T:[tp.x,tp.z-60]})}
  L.push({name:'Village Chair',type:'chair4',B:[v[0]+120,v[1]+30],T:lerp([v[0]+120,v[1]],[v[0]+sz*.12,v[1]+sz*.25],1)});
  L.push({name:'Learner Carpet',type:'carpet',B:[v[0]-150,v[1]+10],T:[v[0]-150,v[1]+70]});
  for(const l of L){l.B=l.B.map(Math.round);l.T=l.T.map(Math.round);if(hAt(...l.B)>hAt(...l.T)){const t=l.B;l.B=l.T;l.T=t}}return L}
function newModal(){const st=Object.entries(TLAB.STYLES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
  modal(`<h2>New mountain</h2><p style="color:var(--mu);margin:0 0 10px">Makes fresh terrain. Your current design stays saved under My designs.</p>
   <label class="row">Style <select id="nStyle">${st}</select></label>
   <label class="row">Map size <select id="nSize"><option value="4000">4 km</option><option value="5000" selected>5 km</option><option value="6000">6 km</option></select></label>
   <label class="row">Vertical drop: <b id="nHv">1100 m</b><input type="range" id="nH" min="400" max="1600" step="50" value="1100"></label>
   <label class="row">Erosion (gullies and valleys) <input type="range" id="nEro" min="0" max="100" value="70"></label>
   <label class="row">Seed <span style="display:flex;gap:6px"><input id="nSeed" style="flex:1" value="${(Math.random()*1e6)|0}"><button id="nRand">🎲</button></span></label>
   <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="nLifts" checked> Add starter lifts and a village</label>
   <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="nRuns" checked> Generate runs too</label>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button id="nCancel">Cancel</button><button class="pri" id="nGo">Make it</button></div>`);
  $('nH').oninput=()=>$('nHv').textContent=$('nH').value+' m';$('nRand').onclick=()=>$('nSeed').value=(Math.random()*1e6)|0;$('nCancel').onclick=closeModal;
  if(!T)$('nCancel').hidden=true;
  $('nGo').onclick=()=>{const p={seed:(+$('nSeed').value)|0,size:+$('nSize').value,height:+$('nH').value,style:$('nStyle').value,erosion:$('nEro').value/100};const lifts=$('nLifts').checked,runs=$('nRuns').checked;closeModal();
    busy(true,'Building the mountain…');setTimeout(()=>{if(T)saveDesign(true);T=TLAB.generate(p);D=blank();D.params=p;D.name=$('name').value=pickName();designId=null;UNDO.length=0;shadeDirty=true;
      if(lifts){D.villages.push({name:'Village',x:Math.round(T.village[0]),z:Math.round(T.village[1])});D.shop=[Math.round(T.village[0])+80,Math.round(T.village[1])-40];D.lifts=starterLifts()}
      fit();busy(false);refresh();if(lifts&&runs)$('bGen').click()},40)}}
function pickName(){const a=['Thunder','Silver','Eagle','Granite','Frost','Timber','Shadow','Summit','Wolf','Crystal','Powder','Storm'],b=['Peak','Ridge','Mountain','Valley','Basin','Bowl','Crest','Point'];return a[(Math.random()*a.length)|0]+' '+b[(Math.random()*b.length)|0]}
function modal(html){$('mbox').innerHTML=html;$('modal').hidden=false}function closeModal(){$('modal').hidden=true}
$('bNew').onclick=newModal;$('bUndo').onclick=undo;$('bFit').onclick=fit;
// ---------- saving ----------
function pack(){return{format:'ridgeline-design',v:1,name:D.name,params:D.params,meta:{nx:T.nx,nz:T.nz,x0:T.x0,z0:T.z0,step:T.step,village:T.village},terrain:TLAB.pack(T),lifts:D.lifts,runs:D.runs,villages:D.villages,shop:D.shop,areas:D.areas}}
function load(o){T=TLAB.unpack(o.terrain,o.meta);D={name:o.name,params:o.params,lifts:o.lifts||[],runs:o.runs||[],villages:o.villages||[],shop:o.shop||null,areas:o.areas||[]};$('name').value=D.name;shadeDirty=true;UNDO.length=0;fit();refresh()}
const idx=()=>{try{return JSON.parse(localStorage.getItem('rl2-designs')||'[]')}catch(e){return[]}};
function saveDesign(quiet){if(!T)return;designId=designId||('d'+Date.now().toString(36));const o=pack();
  try{localStorage.setItem('rl2-design-'+designId,JSON.stringify(o));const L=idx().filter(x=>x.id!==designId);L.unshift({id:designId,name:D.name,updated:Date.now()});localStorage.setItem('rl2-designs',JSON.stringify(L));localStorage.setItem('rl2-design-last',designId);if(!quiet)toastMsg('Saved')}
  catch(e){if(!quiet)alert('Your browser storage is full. Delete an old design in My designs, or use Export file.')}}
let asT=null;function autosave(){clearTimeout(asT);asT=setTimeout(()=>saveDesign(true),1500)}
function toastMsg(t){$('hint').textContent=t;setTimeout(()=>$('hint').textContent=HINT[tool],1800)}
$('bSave').onclick=()=>saveDesign(false);
$('bOpen').onclick=()=>{const L=idx();modal(`<h2>My designs</h2>${L.length?'':'<p>No saved designs yet.</p>'}<div class="list">${L.map(x=>`<div class="it"><span style="flex:1">${esc(x.name)}<br><small style="color:var(--mu)">${new Date(x.updated).toLocaleString()}</small></span><button data-o="${x.id}">Open</button><button data-d="${x.id}">✖</button></div>`).join('')}</div><div style="text-align:right;margin-top:12px"><button id="oClose">Close</button></div>`);
  $('oClose').onclick=closeModal;document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{saveDesign(true);try{const o=JSON.parse(localStorage.getItem('rl2-design-'+b.dataset.o));designId=b.dataset.o;load(o);closeModal()}catch(e){alert('Could not open that design')}});
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{if(!confirm('Delete this design?'))return;localStorage.removeItem('rl2-design-'+b.dataset.d);localStorage.setItem('rl2-designs',JSON.stringify(idx().filter(x=>x.id!==b.dataset.d)));if(designId===b.dataset.d)designId=null;$('bOpen').click()})};
$('bExport').onclick=()=>{const b=new Blob([JSON.stringify(pack())],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(D.name||'resort').replace(/[^\w -]/g,'')+'.ridgeline.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('bImport').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(o.format!=='ridgeline-design')throw 0;saveDesign(true);designId=null;load(o);saveDesign(true)}catch(e){alert('That file is not a Ridgeline design.')}$('file').value=''};
$('bBack').onclick=()=>{saveDesign(true);location.href='index.html'};
$('bRide').onclick=()=>{const w=check();if(!D.lifts.length||!D.runs.length){alert('Add at least one lift and one run first. Try Generate runs.');return}
  if(!D.villages.length){D.villages.push({name:'Village',x:Math.round(T.village[0]),z:Math.round(T.village[1])})}
  if(w.length&&!confirm(w.length+' problem'+(w.length>1?'s':'')+' found (see the list on the right). Ride anyway?'))return;
  const o=pack();o.shop=D.shop||[D.villages[0].x+60,D.villages[0].z-40];
  try{saveDesign(true);localStorage.setItem('rl2-custom-cur',JSON.stringify({name:o.name,meta:o.meta,terrain:o.terrain,lifts:o.lifts,runs:o.runs.map(r=>({name:r.name,diff:r.diff,kind:r.kind,pts:r.pts})),villages:o.villages,shop:o.shop,areas:o.areas}));localStorage.setItem('rl2-resort','custom')}
  catch(e){alert('Your browser storage is full. Delete an old design in My designs and try again.');return}
  location.href='index.html?resort=custom'};
// ---------- start ----------
resize();setTool('pan');
(()=>{const last=localStorage.getItem('rl2-design-last');if(last){try{const o=JSON.parse(localStorage.getItem('rl2-design-'+last));if(o){designId=last;load(o);return}}catch(e){}}newModal()})();
