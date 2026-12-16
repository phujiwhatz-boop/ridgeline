'use strict';
// ================= lifetime stats: everything you've ever ridden, kept in this browser =================
const LIFE=(()=>{
  const KEY='rl2-life',VEHN={bike:'Ski bike',scoot:'Snow scooter',ski:'Skis',board:'Snowboard',skate:'Snowskate'};
  const blank=()=>({time:0,dist:0,vert:0,climb:0,top:0,runs:0,lifts:0,jumps:0,maxAirT:0,maxAirH:0,tricks:0,flips:0,spins:0,bestTrick:0,crashes:0,since:Date.now(),res:{},veh:{}});
  let L;try{L=Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){L=blank()}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}};
  const sub=(o,k)=>o[k]=Object.assign({time:0,dist:0,vert:0,top:0,runs:0,lifts:0,jumps:0,maxAirT:0,crashes:0},o[k]||{});
  const R=()=>sub(L.res,RES_ID),V=()=>sub(L.veh,STATS.kind);
  const bump=(k,v=1)=>{L[k]+=v;const r=R(),w=V();if(k in r)r[k]+=v;if(k in w)w[k]+=v};
  const best=(k,v)=>{if(v>L[k])L[k]=v;const r=R(),w=V();if(k in r&&v>r[k])r[k]=v;if(k in w&&v>w[k])w[k]=v};

  // ---------- sampling (10 times a second; keeps working in VR) ----------
  let px=null,pz=null,py=null,airH=0,descent=0,dirty=0,lastT=performance.now();
  setInterval(()=>{
    const now=performance.now(),dt=Math.min(1,(now-lastT)/1000);lastT=now;if(document.hidden)return;
    const riding=state==='ride'||state==='crash';
    if(riding||state==='lift')bump('time',dt);
    if(riding&&world&&world.kind==='fixed'||riding&&mode==='endless'){
      if(px!==null){const d=Math.hypot(P.p.x-px,P.p.z-pz);if(d<15){bump('dist',d);const dy=py-P.p.y;if(dy>0&&dy<10){bump('vert',dy);descent+=dy}}}
      px=P.p.x;pz=P.p.z;py=P.p.y;best('top',P.topSpd||0);
      if(!P.onGround&&state==='ride'){const g=world.H(P.p.x,P.p.z);airH=Math.max(airH,P.p.y-g)}
    }else px=null;
    if(++dirty>=50){dirty=0;save()}
  },100);
  addEventListener('pagehide',save);addEventListener('visibilitychange',()=>{if(document.hidden)save()});

  // ---------- hooks into the game ----------
  const _land=landTrick;
  landTrick=function(){
    if(P.airT>.35){bump('jumps');best('maxAirT',P.airT);if(airH>L.maxAirH)L.maxAirH=airH}
    const nf=Math.round(P.flip/TAU),sp=Math.round(Math.abs(P.spin)/TAU);let other=false;
    if(P.tk){for(const k in P.tk.hold)if(P.tk.hold[k].t>.22)other=true;for(const k in P.tk.rot)if(P.tk.rot[k].n)other=true}
    if(nf||sp||other)bump('tricks');if(nf)bump('flips',Math.abs(nf));if(sp)bump('spins',sp);
    const s0=P.score;_land.apply(this,arguments);if(P.score-s0>L.bestTrick)L.bestTrick=P.score-s0;airH=0};
  const _crash=crash;
  crash=function(why){if(state==='ride'){bump('crashes');airH=0}return _crash.apply(this,arguments)};
  const _lift=rideLift;
  rideLift=function(Lf){bump('lifts');if(descent>40)bump('runs');descent=0;try{const c=world.H(Lf.T.x,Lf.T.z)-world.H(Lf.B.x,Lf.B.z);if(c>0)L.climb+=c}catch(e){}return _lift.apply(this,arguments)};

  // ---------- the screen ----------
  const sec=document.createElement('section');sec.className='scr';sec.id='stats';sec.hidden=true;
  sec.innerHTML=`<div class="panel stPanel"><h2>Lifetime stats</h2><div class="stTabs" id="stTabs"></div><div id="stBody"></div>
    <div class="stack" style="margin-top:12px"><button class="btn" id="stBack">Back</button><button class="btn alt" id="stReset">Reset stats</button></div></div>`;
  document.body.appendChild(sec);SCREENS.push('stats');
  const css=document.createElement('style');css.textContent=`#stats .panel{width:min(640px,100%)}
    .stTabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.stTabs button{border:0;border-radius:999px;padding:7px 13px;font:700 13px inherit;background:#eef1f5;color:#334;cursor:pointer}.stTabs button.on{background:#ff5a1f;color:#fff}
    .stGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.stT{background:#f3f5f8;border-radius:14px;padding:10px 12px}.stT b{display:block;font-size:24px;font-weight:900;color:#121a26;line-height:1.1}.stT span{font-size:12px;color:#6b7686;font-weight:700}
    .stNote{font-size:12px;color:#8a94a2;margin:10px 0 0}`;document.head.appendChild(css);
  let from='title',tab='all';
  const km=m=>UNITS.imp?(m/1609.34).toFixed(m<16093?1:0)+' mi':(m/1000).toFixed(m<10000?1:0)+' km';
  const ht=m=>UNITS.imp?Math.round(m*3.28084).toLocaleString()+' ft':Math.round(m).toLocaleString()+' m';
  const hm=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+m+' min':m+' min'};
  const tile=(v,l)=>`<div class="stT"><b>${v}</b><span>${l}</span></div>`;
  function render(){
    const tabs=[['all','Everything'],['res','This resort'],...Object.keys(L.veh).map(k=>['v:'+k,VEHN[k]||k])];
    $('stTabs').innerHTML=tabs.map(([k,n])=>`<button data-k="${k}" class="${k===tab?'on':''}">${n}</button>`).join('');
    $('stTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.k;render()});
    let o=L,t='';
    if(tab==='res'){o=L.res[RES_ID]||sub({},'x');t=`<p class="stNote">${RES.name}</p>`}else if(tab.startsWith('v:'))o=L.veh[tab.slice(2)];
    const g=[tile(uSpd(o.top)+' '+uSpdL(),'Top speed'),tile(km(o.dist),'Distance ridden'),tile(ht(o.vert),'Vertical skied'),tile(o.runs.toLocaleString(),'Runs'),tile(o.lifts.toLocaleString(),'Lift rides'),
      tile(o.jumps.toLocaleString(),'Jumps'),tile(o.maxAirT.toFixed(1)+' s','Longest air'),tile(hm(o.time),'Time on the mountain'),tile(o.crashes.toLocaleString(),'Crashes')];
    if(tab==='all')g.splice(7,0,tile(ht(L.maxAirH),'Highest air'),tile(L.tricks.toLocaleString(),'Tricks landed'),tile(L.flips.toLocaleString(),'Flips'),tile((L.spins*360).toLocaleString()+'°','Spun'),tile(L.bestTrick.toLocaleString(),'Best trick score'),tile(ht(L.climb),'Climbed on lifts'));
    $('stBody').innerHTML=t+`<div class="stGrid">${g.join('')}</div><p class="stNote">Counting since ${new Date(L.since).toLocaleDateString()}. A run counts when you ride a lift after skiing at least 40 m down.</p>`}
  function open(f){from=f;save();state='stats';show('stats');render()}
  function close(){if(from==='pause'){state='paused';show('pause')}else{state='title';show('title')}}
  $('stBack').onclick=close;
  $('stReset').onclick=()=>{if(confirm('Reset all lifetime stats? This cannot be undone.')){L=blank();save();render()}};
  addEventListener('keydown',e=>{if(e.code==='Escape'&&state==='stats'){close();e.stopImmediatePropagation()}},true);
  {const a=$('optRaces');if(a){const b=document.createElement('button');b.className='chip';b.id='optStats';b.textContent='Stats';b.onclick=()=>open('title');a.after(b)}}
  {const a=$('pHelp');if(a){const b=document.createElement('button');b.className='btn alt';b.id='pStats';b.textContent='Lifetime stats';b.onclick=()=>open('pause');a.after(b)}}
  return{get data(){return L},open,save};
})();
