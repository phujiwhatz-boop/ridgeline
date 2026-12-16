'use strict';
// ================= TNGNT-style ski bike: parts, liveries, model with working suspension and a standing rider =================
const PARTS={
  frame:[
    {id:'drift',name:'Drift HT',desc:'Hardtail. Light and snappy, spins fast, rattles in bumps.',rear:0,weight:-2,spin:1.12,stab:-.05,dh:false},
    {id:'carve',name:'Carve FS',desc:'Full suspension, 120 mm out back. The all-rounder.',rear:.12,weight:0,spin:1,stab:0,dh:false},
    {id:'pro',name:'Carve Pro',desc:'140 mm, longer and calmer at speed.',rear:.14,weight:1,spin:.95,stab:.08,dh:false},
    {id:'shred',name:'Shred DH',desc:'180 mm downhill sled. Eats moguls and big landings, slow to spin.',rear:.18,weight:3,spin:.84,stab:.15,dh:true},
  ],
  fork:[
    {id:'coil120',name:'Coil 120',desc:'Plush coil fork. Supple on small bumps.',travel:.12,k:1,damp:1.1,weight:0},
    {id:'air140',name:'Air 140',desc:'Light air fork with more travel and pop.',travel:.14,k:1.1,damp:.9,weight:-1},
    {id:'dc180',name:'Dual Crown 180',desc:'Downhill fork. Huge travel, heavy steering.',travel:.18,k:.95,damp:1.25,weight:2,dc:true},
  ],
  shock:[
    {id:'coil',name:'Coil shock',desc:'Plush and planted.',k:1,damp:1.15,weight:1},
    {id:'air',name:'Air shock',desc:'Lighter and poppier.',k:1.12,damp:.9,weight:0},
  ],
  skis:[
    {id:'groom',name:'Groomer 99',desc:'Narrow carving skis. Bite hard on corduroy, sink in powder.',len:.99,width:.12,grip:1.15,float:.75,turn:1.08,spin:1,pop:1},
    {id:'all',name:'All-Mountain 110',desc:'TNGNT-style 99 cm, 117 mm waist. Good everywhere.',len:1.0,width:.15,grip:1,float:1,turn:1,spin:1,pop:1},
    {id:'pow',name:'Powder 130',desc:'Fat and floaty. Surf deep snow, skate on ice.',len:1.08,width:.2,grip:.85,float:1.4,turn:.92,spin:.95,pop:.95},
    {id:'park',name:'Park 90',desc:'Short twin tips. Quick spins and pop, twitchy at speed.',len:.9,width:.14,grip:.95,float:.95,turn:1.12,spin:1.15,pop:1.15},
  ],
  alpine:[
    {id:'groom',name:'Carver 165',desc:'Narrow race-cut carvers. Rail groomers, sink in powder.',len:1.65,width:.07,grip:1.18,float:.7,turn:1.1,spin:.95,pop:.95},
    {id:'all',name:'All-Mountain 178',desc:'Does everything well.',len:1.78,width:.09,grip:1.02,float:1,turn:1,spin:1,pop:1},
    {id:'pow',name:'Powder 186',desc:'Fat rockered skis. Float and surf deep snow, slide on ice.',len:1.86,width:.115,grip:.86,float:1.5,turn:.94,spin:.95,pop:.97},
    {id:'park',name:'Park Twin 170',desc:'Twin tips for spins, pop and landing switch.',len:1.7,width:.085,grip:.95,float:.95,turn:1.12,spin:1.2,pop:1.18},
  ],
  board:[
    {id:'all',name:'Freeride 156',desc:'Directional all-mountain board.',len:1.56,width:.26,grip:1,float:1.15,turn:1,spin:1.15,pop:1.1},
    {id:'groom',name:'Carve 162',desc:'Stiff and long. Lays down deep carves at speed.',len:1.62,width:.25,grip:1.15,float:1,turn:.95,spin:1,pop:1},
    {id:'pow',name:'Swallowtail 158',desc:'Powder surfer. Nose stays up in the deep stuff.',len:1.58,width:.3,grip:.9,float:1.7,turn:.95,spin:1.05,pop:1},
    {id:'park',name:'Park 148',desc:'Soft, short and spinny.',len:1.48,width:.25,grip:.92,float:1.05,turn:1.12,spin:1.3,pop:1.22},
  ],
  bars:[
    {id:'riser',name:'Riser 760',desc:'Wide bars, calm steering.',width:.38,turn:.96,stab:.05},
    {id:'bmx',name:'BMX 700',desc:'TNGNT-style BMX bars. Quick and direct.',width:.35,turn:1.06,stab:-.03},
  ],
};
const LIVERIES=[
  {id:'ember',name:'Ember',frame:'#ff5a1f',accent:'#1b1d22',ski:'#1d2230',pattern:'two'},
  {id:'glacier',name:'Glacier',frame:'#eef3f7',accent:'#18a7b5',ski:'#18a7b5',pattern:'stripe'},
  {id:'stealth',name:'Stealth',frame:'#26292e',accent:'#5b6068',ski:'#16181b',pattern:'solid'},
  {id:'volt',name:'Volt',frame:'#b6f23a',accent:'#16181b',ski:'#16181b',pattern:'stripe'},
  {id:'royal',name:'Royal',frame:'#1f4fbf',accent:'#e6b33a',ski:'#1f4fbf',pattern:'two'},
  {id:'candy',name:'Candy',frame:'#f26aa0',accent:'#ffffff',ski:'#ffffff',pattern:'fade'},
];
const OUTFITS=[
  {id:'navy',name:'Navy',jacket:'#2a4b6e',pants:'#23262d',helmet:'#f2f2ee'},
  {id:'red',name:'Patrol red',jacket:'#c9302c',pants:'#1f2227',helmet:'#1f2227'},
  {id:'forest',name:'Forest',jacket:'#2f6b4f',pants:'#3a3a35',helmet:'#e8e3d6'},
  {id:'sun',name:'Sunburst',jacket:'#f2b33d',pants:'#2b2f3a',helmet:'#ff5a1f'},
  {id:'ice',name:'Ice',jacket:'#dfe9f2',pants:'#2a4b6e',helmet:'#2a4b6e'},
];
// rider look: a preset outfit, with any custom choices from the garage's Rider tab on top
const RIDER_DEF={gloves:'#1d2026',boots:'#2a2e36',lens:'#ffa53a',skin:'#e0b08e',pack:'#2c3036',hat:'helmet',packOn:true};
const LENSES=[['Amber','#ffa53a'],['Blue mirror','#3f7fe0'],['Green','#3fbf7a'],['Silver','#c8d0d8'],['Rose','#ff6f91'],['Smoke','#2a2c30']];
const SKINS=['#f3d2bd','#e0b08e','#c68c63','#a46a43','#7a4a2c','#4e2f1d'];
function riderLook(b){b=b||BUILD;const P=OUTFITS.find(o=>o.id===b.outfit)||OUTFITS[0];return Object.assign({},RIDER_DEF,P,b.rider||{})}
const VEHICLES=[
  {id:'bike',name:'Ski bike',desc:'TNGNT-style ski bike with front and rear suspension. Fast, stable, eats bumps.'},
  {id:'scoot',name:'Snow scooter',desc:'Eretic-style snowscoot: a stunt scooter on two short skis. Light, quick, barspins and tailwhips. No suspension.'},
  {id:'ski',name:'Skis',desc:'Classic two-plank skiing. Skate to push off, carve hard, plant your poles. Pick skis for the snow.'},
  {id:'board',name:'Snowboard',desc:'Sideways stance, big float in powder, buttery spins. Slow to push on the flats.'},
  {id:'skate',name:'Snowskate',desc:'Bi-level snowskate, no bindings. Ollies and shove-its, sketchy at speed.'},
];
let BUILD={vehicle:'bike',frame:'carve',fork:'coil120',shock:'coil',skis:'all',bars:'bmx',livery:'ember',outfit:'navy',frameCol:null,accentCol:null};
try{Object.assign(BUILD,JSON.parse(localStorage.getItem('rl2-build')||'{}'))}catch(e){}
const part=(k)=>PARTS[k].find(p=>p.id===BUILD[k])||PARTS[k][0];
function saveBuild(){try{localStorage.setItem('rl2-build',JSON.stringify(BUILD))}catch(e){}}
// physics-facing stats
function gear(slot){const v=BUILD.vehicle||'bike',list=slot==='board'?PARTS.board:v==='ski'?PARTS.alpine:PARTS.skis,id=slot==='board'?(BUILD.board||'all'):BUILD.skis;return list.find(p=>p.id===id)||list[1]||list[0]}
function bikeStats(){
  const VK=BUILD.vehicle||'bike';
  if(VK==='ski'){const s=gear('skis');return{kind:'ski',rearT:.1,frontT:.1,kF:1.1,dF:1.1,kR:1.1,dR:1.1,grip:1.06*s.grip,float:.95*s.float,turn:1.14*s.turn,spin:1.12*s.spin,pop:1.02*s.pop,stab:.04+(s.len-1.75)*.4,drag:.995,absorb:.6,skiLen:s.len,skiW:s.width,dc:false,hard:false,push:1.35}}
  if(VK==='board'){const s=gear('board');return{kind:'board',rearT:.07,frontT:.07,kF:1.1,dF:1.1,kR:1.1,dR:1.1,grip:.98*s.grip,float:1.1*s.float,turn:1.02*s.turn,spin:1.2*s.spin,pop:1.1*s.pop,stab:.02+(s.len-1.55)*.3,drag:.99,absorb:.45,skiLen:s.len,skiW:s.width,dc:false,hard:false,push:.5}}
  if(VK==='skate')return{kind:'skate',rearT:0,frontT:0,kF:1,dF:1,kR:1,dR:1,grip:.8,float:.85,turn:1.18,spin:1.28,pop:1.22,stab:-.12,drag:.965,absorb:0,skiLen:1,skiW:.22,dc:false,hard:true,wobble:23};
  if(VK==='scoot'){const s=part('skis');return{kind:'scoot',rearT:0,frontT:.03,kF:1.4,dF:1,kR:1,dR:1,grip:.95*s.grip,float:1.15*s.float,turn:1.12*s.turn,spin:1.25*s.spin,pop:1.12*s.pop,stab:-.06+(s.len-1)*.3,drag:.985,absorb:.1,skiLen:.8*s.len,skiW:s.width,dc:false,hard:true}}
  const f=part('frame'),fk=part('fork'),sh=part('shock'),sk=part('skis'),b=part('bars');
  const weight=f.weight+fk.weight+(f.rear?sh.weight:0);
  return{kind:'bike',rearT:f.rear,frontT:fk.travel,kF:fk.k,dF:fk.damp,kR:sh.k,dR:sh.damp,grip:sk.grip,float:sk.float,turn:sk.turn*b.turn,spin:f.spin*sk.spin*(1-weight*.01),pop:sk.pop,
    stab:f.stab+b.stab+(sk.len-1)*.5,drag:1-weight*.006,absorb:(fk.travel+f.rear)/.24,skiLen:sk.len,skiW:sk.width,dc:!!fk.dc,hard:!f.rear};
}
function statBars(){const s=bikeStats();if(s.kind!=='bike'){s.absorb={scoot:.3,skate:.05,ski:.75,board:.6}[s.kind]}return[['Speed',.5+(s.drag-1)*8+s.stab*.6],['Carving grip',s.grip*.62],['Powder float',s.float*.55],['Bump absorption',s.absorb*.55],['Spin and pop',(s.spin*s.pop-.6)*1.25],['Stability',.5+s.stab*2.5]].map(([n,v])=>[n,clamp(v,.05,1)])}

// ---------- skier pose: facing forward, knees and ankles flexed, poles back ----------
function poseSki(B,c){
  B.frameG.position.copy(B.BAR).negate();B.frameG.position.y+=c.frameY||0;B.whipG.rotation.set(0,0,0);B.frameG.rotation.set(c.framePitch||0,0,0);
  const tk=c.tk||{},dfy=tk.daffy||0,irn=tk.iron||0,egl=tk.eagle||0,mut=tk.mute||0;
  const ln=c.lean||0,soff=i=>{const s=i?1:-1;return _v[18].set(s*.36*egl,.06*dfy,(i?.38:-.38)*dfy)};
  B.skiPair.forEach((g,i)=>{const s=i?1:-1,o=soff(i);g.position.set(s*.12+o.x,.02+o.y,-.05+o.z);g.rotation.set((i?-.55:.6)*dfy,(c.steer||0)*-.25+s*.55*irn-s*.35*egl,-ln*.55+s*.25*irn)});
  B.deck.position.x=ln*.06;
  B.inner.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(B.inner.matrixWorld).invert();B.deck.updateMatrixWorld(true);const toB=v=>v.applyMatrix4(B.deck.matrixWorld).applyMatrix4(inv);
  const fL=toB(_v[2].copy(B.pegs[0]).add(soff(0))),fR=toB(_v[3].copy(B.pegs[1]).add(soff(1))),mid=_v[6].copy(fL).add(fR).multiplyScalar(.5);
  const R=B.R,cr=Math.min(1,(c.crouch||0)+.5*mut+.3*irn+.15*dfy),ab=c.absorb||0;
  const hips=_v[7].set(mid.x*.5+ln*.18,mid.y+.86-cr*.32-ab,mid.z+.12+cr*.05);
  const sh=_v[8].copy(hips).add(V3(ln*.05,.48-cr*.1,-.17-cr*.12));
  R.hips.position.copy(hips);setSeg(R.torso,hips,sh,.15);R.chest.position.copy(sh).lerp(hips,.18);R.chest.rotation.set(-.3-cr*.2,0,0);
  const head=_v[9].copy(sh).add(V3(0,.19,-.06));setSeg(R.neck,sh,head,.055);R.head.position.copy(head);R.head.rotation.set(.12,0,0);
  for(const [s,f,th,shn,kn,bt,ua,fa,el,hd,pi] of[[-1,fL,R.thighL,R.shinL,R.kneeL,R.bootL,R.uaL,R.faL,R.elL,R.hL,0],[1,fR,R.thighR,R.shinR,R.kneeR,R.bootR,R.uaR,R.faR,R.elR,R.hR,1]]){
    const hip=_v[10].copy(hips).add(V3(s*.1,0,0)),foot=_v[11].copy(f).add(V3(0,.08,.02));
    const knee=ik(hip,foot,.46,.46,V3(0,.1,-1),_v[12]);setSeg(th,hip,knee,.075);setSeg(shn,knee,foot,.06);kn.position.copy(knee);
    bt.position.copy(f).add(V3(0,.06,0));bt.rotation.set(0,0,0);
    // poles: double-pole plant when pushing with W, tucked under the arms in a fast tuck, otherwise held ready
    const pp=c.push||0,sw=Math.sin(pp*Math.PI),tuck=!pp&&cr>.45;
    const shp=_v[13].copy(sh).add(V3(s*.19,-.03,0)),hand=_v[14].copy(shp).add(pp?V3(s*.16,-.22-.22*sw,-.55+.72*pp):tuck?V3(s*.12,-.3,-.38):V3(s*.14,-.36+cr*.12,-.3));
    if(mut&&s<0)hand.lerp(_v[17].copy(f).add(V3(.03,.13,-.26)),mut);if(egl)hand.lerp(_v[17].copy(shp).add(V3(s*.55,.12,.05)),egl);
    if(c.crash)hand.lerp(_v[18].copy(shp).add(V3(s*.62,.05,.15)),c.crash);
    const elb=ik(shp,hand,.3,.3,V3(s,-.3,.2),_v[15]);hd.position.copy(hand);
    if(B.fp){ua.visible=el.visible=false;const st=_v[13].copy(elb).sub(hand).normalize().multiplyScalar(.2).add(hand);setSeg(fa,st,hand,.045)}
    else{setSeg(ua,shp,elb,.055);setSeg(fa,elb,hand,.045);el.position.copy(elb)}
    if(B.poles){const [p,bk]=B.poles[pi],tip=_v[16].copy(hand).add(pp?V3(s*.1,-1.0-.12*sw,.25+.5*pp):tuck?V3(s*.05,-.22,1.05):V3(s*.08,-1.08,.42));setSeg(p,hand,tip,.012);bk.position.copy(tip).lerp(hand,.08)}
  }
}
// a pushing foot: plants beside the vehicle and sweeps back, then lifts and swings forward again
function pushFoot(p,x,z0,z1,gy,out){if(p<.55){const u=p/.55;return out.set(x,gy+.05,z0+(z1-z0)*u)}const u=(p-.55)/.45;return out.set(x,gy+.05+.2*Math.sin(u*Math.PI),z1+(z0-z1)*u)}
// lively board arms: the lead arm points down the board and drops toward the snow on toeside turns,
// both come up and forward on heelside turns, tuck in at speed, spread out for balance in the air, and sway a little
function boardArm(B,c,s,cr){const ln=clamp(c.lean||0,-1,1),sp=clamp((c.spd||0)/22,0,1),t=performance.now()/1000;
  B._air=(B._air||0)+(((c.air?1:0))-(B._air||0))*.12;const air=B._air,o=_v[19];
  if(s<0)o.set(.16+Math.abs(ln)*.14,-.3-ln*.14,-.38-(ln<0?-ln*.1:0)-sp*.06);
  else o.set(.06+Math.max(0,-ln)*.2+Math.max(0,ln)*.06,-.4+Math.abs(ln)*.12,.28+ln*.12);
  o.x+=(c.steer||0)*.08;o.lerp(_v[18].set(.24,-.44,s*.12),cr*.55);
  if(air>.01)o.lerp(_v[18].set(.06,.02+.05*Math.sin(t*6+s),s*.55),.65*air);
  o.y+=.025*Math.sin(t*2.1+s*1.3)*(1-air);return o}
// ---------- snowskate pose: sideways stance, knees bent toward the toe edge, arms out ----------
function poseSkate(B,c){
  B.frameG.position.copy(B.BAR).negate();B.frameG.position.y+=c.frameY||0;B.whipG.rotation.set(0,0,0);B.frameG.rotation.set(c.framePitch||0,0,0);
  const tk=c.tk||{},grab=Math.max(tk.indy||0,tk.melon||0,tk.method||0),mth=tk.method||0;
  B.whipG.rotation.y=(tk.shifty||0)*1.1;
  B.deck.position.set(0,0,0);B.deck.rotation.set(0,0,-(c.lean||0)*.28-mth*.45);
  B.inner.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(B.inner.matrixWorld).invert();
  B.deck.updateMatrixWorld(true);const toB=v=>v.applyMatrix4(B.deck.matrixWorld).applyMatrix4(inv);
  const fF=toB(_v[2].copy(B.pegs[0])),fR=toB(_v[3].copy(B.pegs[1])),mid=_v[6].copy(fF).add(fR).multiplyScalar(.5);
  const gToe=toB(_v[16].set(.13,.09,-.04)),gHeel=toB(_v[17].set(-.13,.09,-.1)),gy=toB(_v[18].set(0,0,0)).y;
  const R=B.R,cr=Math.min(1,(c.crouch||0)+grab*.75),ab=c.absorb||0;
  // snowskate flips: the board spins under your feet, your feet lift off it
  const kf=(tk.kickflip||0)-(tk.heelflip||0)+(tk.varial||0),sv=(tk.shove||0)+(tk.varial||0)/2,fl=kf||sv?Math.sin(Math.min(1,Math.abs(kf||sv*2)/TAU)*Math.PI):0;
  if(kf||sv){B.deck.rotation.set(0,sv,kf);B.deck.position.y=.1*fl}
  const hips=_v[7].set(mid.x+.06+(c.lean||0)*.1,mid.y+.78-cr*.32-ab,mid.z+.02);
  const sh=_v[8].copy(hips).add(V3(.08+(c.lean||0)*.06,.5-cr*.08,-.04));
  R.hips.position.copy(hips);setSeg(R.torso,hips,sh,.15);R.chest.position.copy(sh).lerp(hips,.18);R.chest.rotation.set(0,Math.PI/2,.1);
  const head=_v[9].copy(sh).add(V3(0,.2,-.04));setSeg(R.neck,sh,head,.055);R.head.position.copy(head);R.head.rotation.set(-.05,0,0);
  for(const [s,f,th,shn,kn,bt,ua,fa,el,hd] of[[-1,fF,R.thighL,R.shinL,R.kneeL,R.bootL,R.uaL,R.faL,R.elL,R.hL],[1,fR,R.thighR,R.shinR,R.kneeR,R.bootR,R.uaR,R.faR,R.elR,R.hR]]){
    const hip=_v[10].copy(hips).add(V3(0,0,s*.1)),foot=_v[11].copy(f).add(V3(0,.07+fl*.32,0));
    if(s>0&&c.push)pushFoot(c.push,fR.x+.3,-.12,.55,gy,foot);
    const knee=ik(hip,foot,.46,.46,V3(.7,.1,s*.2),_v[12]);setSeg(th,hip,knee,.075);setSeg(shn,knee,foot,.06);kn.position.copy(knee);
    bt.position.copy(foot).add(V3(0,-.03,0));bt.rotation.set(0,Math.PI/2*.85,0);
    const shp=_v[13].copy(sh).add(V3(0,-.03,s*.19)),hand=_v[14].copy(shp).add(boardArm(B,c,s,cr));
    if(s>0&&(tk.indy||0))hand.lerp(gToe,tk.indy);if(s<0&&(tk.melon||mth))hand.lerp(gHeel,Math.max(tk.melon||0,mth));
    if(c.crash)hand.lerp(_v[18].copy(shp).add(V3(s*.62,.05,.15)),c.crash);
    const elb=ik(shp,hand,.3,.3,V3(0,-.2,s),_v[15]);hd.position.copy(hand);
    if(B.fp){ua.visible=el.visible=false;const st=_v[13].copy(elb).sub(hand).normalize().multiplyScalar(.2).add(hand);setSeg(fa,st,hand,.045)}
    else{setSeg(ua,shp,elb,.055);setSeg(fa,elb,hand,.045);el.position.copy(elb)}
  }
}
// ---------- model ----------
const unitCyl=new THREE.CylinderGeometry(1,1,1,12);
// a soft studio-and-sky reflection map for vehicles and gear, built once (makes paint, chrome and goggles look like real materials)
let VEH_ENV=null;
function vehEnv(){if(VEH_ENV)return VEH_ENV;try{const pm=new THREE.PMREMGenerator(renderer),sc=new THREE.Scene();
  const g=new THREE.SphereGeometry(50,32,16),cols=[],pos=g.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i)/50,c=y>0?new THREE.Color(0xdfe9f5).lerp(new THREE.Color(0x5f8fd0),Math.pow(y,.6)):new THREE.Color(0xe8edf2).lerp(new THREE.Color(0x7a8088),Math.min(1,-y*2.5));cols.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));sc.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  for(const[x,y,z,w,h,k]of[[20,30,10,30,12,3.5],[-25,18,-15,18,8,2],[0,40,-25,14,14,2.6]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k,k*.97),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);sc.add(m)}
  VEH_ENV=pm.fromScene(sc,.02).texture;pm.dispose()}catch(e){VEH_ENV=null}return VEH_ENV}
// joints between limb segments: round caps at both ends so arms and legs read as one smooth shape
const _jv=new THREE.Vector3(),_ju=new THREE.Vector3();
function finishRider(B){const R=B.R;if(!R)return;if(!B.joints){B.joints=[];const mk=(seg)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),seg.material);s.castShadow=true;B.body.add(s);return s};
    for(const k of['thighL','thighR','shinL','shinR','uaL','uaR','faL','faR'])B.joints.push([R[k],mk(R[k]),mk(R[k])])}
  for(const[seg,a,b]of B.joints){const v=seg.visible;a.visible=b.visible=v;if(!v)continue;const l=seg.scale.y,r=seg.scale.x,tp=seg.userData.taper||1;_ju.set(0,1,0).applyQuaternion(seg.quaternion);
    a.position.copy(seg.position).addScaledVector(_ju,-l/2);a.scale.setScalar(r*.99);b.position.copy(seg.position).addScaledVector(_ju,l/2);b.scale.setScalar(r*tp*.99)}
  // the jacket is wider than it is deep
  if(R.torso){R.torso.scale.x*=1.22;R.torso.scale.z*=.88}}
function setSeg(m,a,b,r0){const d=tmpB.copy(b).sub(a),l=d.length();m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.normalize());m.scale.set(r0,l,r0)}
const tmpB=V3();
function makeBike(fp=false){
  const S=bikeStats(),L=LIVERIES.find(l=>l.id===BUILD.livery)||LIVERIES[0],O=riderLook();
  const frameC=C(BUILD.frameCol||L.frame),accC=C(BUILD.accentCol||L.accent),skiC=C(L.ski);
  // materials: glossy clear-coated paint, anodised and polished metal, rubber, matte fabric; all pick up a soft sky reflection
  const env=vehEnv();
  const mat=(c,r=.5,m=.15,x={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m,envMap:env,envMapIntensity:.85},x));
  const paint=(c,r=.28)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:.35,clearcoat:1,clearcoatRoughness:.08,envMap:env,envMapIntensity:1});
  const mFrame=paint(frameC),mAcc=paint(accC,.34),mBlack=mat(C(0x1a1c20),.42,.45),mGold=mat(C(0xd9a441),.22,.85),mBar=mat(C(0x2b2f36),.3,.8),
    mSki=paint(skiC,.3),mBase=mat(C(0x0d0e10),.55,.1),mRub=mat(C(0x141518),.92,0),mSteel=mat(C(0xb9c1ca),.2,.92),mChrome=mat(C(0xe8ecf0),.08,1),mAlu=mat(C(0x9aa2ab),.32,.85),
    mSpring=mat(frameC.clone().lerp(C(0xffd23a),.65),.3,.55),mBlue=mat(C(0x2b6fe0),.25,.8),
    mJacket=mat(C(O.jacket),.82,0,{envMapIntensity:.25}),mPants=mat(C(O.pants),.88,0,{envMapIntensity:.2}),mGlove=mat(C(O.gloves),.75,0,{envMapIntensity:.3}),
    mHelmet=O.hat==='beanie'?mat(C(O.helmet),.95,0,{envMapIntensity:.15}):paint(C(O.helmet),.3),mGog=mat(C(O.lens),.05,.9,{envMapIntensity:1.6}),mBoot=mat(C(O.boots),.55,.1),mTrim=mat(C(O.jacket).lerp(C(0xffffff),.55),.7,0,{envMapIntensity:.25}),mSkin=mat(C(O.skin),.65,0,{envMapIntensity:.15}),mGaiter=mat(C(O.pants).lerp(C(0x555a63),.4),.9,0,{envMapIntensity:.15}),mPack=mat(C(O.pack),.8,0,{envMapIntensity:.2});
  const root=new THREE.Group(),tiltG=new THREE.Group(),inner=new THREE.Group(),whipG=new THREE.Group(),frameG=new THREE.Group(),swingG=new THREE.Group(),steerG=new THREE.Group(),lowersG=new THREE.Group(),body=new THREE.Group();
  root.add(tiltG);tiltG.position.set(0,0,1.05);tiltG.add(inner);inner.position.set(0,0,-1.05);inner.add(whipG,body);
  const BAR=V3(0,1.06,-.34);whipG.position.copy(BAR);whipG.add(frameG);frameG.position.copy(BAR).negate();
  const add=(g,geo,m,p,r,s)=>{const o=new THREE.Mesh(geo,m);if(p)o.position.copy(p);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.copy(s);o.castShadow=true;g.add(o);return o};
  const tube=(g,a,b,r,m)=>{const o=new THREE.Mesh(unitCyl,m);setSeg(o,V3(...a),V3(...b),r);o.castShadow=true;g.add(o);return o};
  // tapered tube with smooth (sphere) ends so joints look welded, not cut
  const tt=(g,a,b,r0,r1,m,ends=true)=>{a=V3(...a);b=V3(...b);const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,1,18,1,true),m);setSeg(o,a,b,1);o.castShadow=true;g.add(o);
    if(ends){add(g,new THREE.SphereGeometry(r0,16,10),m,a);add(g,new THREE.SphereGeometry(r1,16,10),m,b)}return o};
  const ct=(g,pts,r,m,seg=40)=>add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),seg,r,14,false),m);
  const rbox=(w,h,d,rad=.01)=>{const sh=new THREE.Shape(),x=w/2-rad,y=h/2-rad;sh.moveTo(-x,-h/2);sh.lineTo(x,-h/2);sh.quadraticCurveTo(w/2,-h/2,w/2,-y);sh.lineTo(w/2,y);sh.quadraticCurveTo(w/2,h/2,x,h/2);sh.lineTo(-x,h/2);sh.quadraticCurveTo(-w/2,h/2,-w/2,y);sh.lineTo(-w/2,-y);sh.quadraticCurveTo(-w/2,-h/2,-x,-h/2);
    const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.001,d-2*rad*.6),bevelEnabled:true,bevelThickness:rad*.6,bevelSize:rad*.5,bevelSegments:2,curveSegments:4});g.translate(0,0,-(d-2*rad*.6)/2);return g};
  const bolt=(g,p,r=.006,ax='x')=>add(g,new THREE.CylinderGeometry(r,r,.008,8),mSteel,p,ax==='x'?[0,0,Math.PI/2]:ax==='z'?[Math.PI/2,0,0]:null);
  const dh=part('frame').dh,hard=S.hard,wf=dh?.02:0;
  // geometry anchors (frame space)
  const HT_T=V3(0,.96,-.38),HT_B=V3(0,.8,-.45+wf),BB=V3(0,.33,.03),ST_T=V3(0,.9,.14),PIV=V3(0,.46,.02),RA=V3(0,.17,.58),FA=V3(0,.17,-.66-wf*3);
  // ---- front triangle: hydroformed tubes, tapered head tube, gussets ----
  tt(frameG,HT_B.clone().add(V3(0,-.03,-.012)).toArray(),HT_T.clone().add(V3(0,.025,.006)).toArray(),.046,.04,mFrame,false);
  add(frameG,new THREE.CylinderGeometry(.05,.05,.018,20),mBlack,HT_T.clone().add(V3(0,.03,.008)),[-.4,0,0]);   // headset cups
  add(frameG,new THREE.CylinderGeometry(.052,.052,.02,20),mBlack,HT_B.clone().add(V3(0,-.035,-.014)),[-.4,0,0]);
  ct(frameG,[[0,.83,-.43],[0,.66,-.3],[0,.46,-.12],[0,.35,.0]],.04,mFrame);            // down tube, curved
  ct(frameG,[[0,.935,-.37],[0,.905,-.18],[0,.875,.02],[0,.86,.12]],.03,mFrame);           // top tube
  ct(frameG,[[0,.34,.04],[0,.55,.08],[0,.74,.11],[0,.9,.14]],.032,mFrame);                // seat tube
  add(frameG,new THREE.SphereGeometry(.036,16,10),mFrame,V3(0,.86,.13));
  {const gs=new THREE.Shape();gs.moveTo(0,0);gs.lineTo(.13,-.02);gs.lineTo(0,-.12);gs.lineTo(0,0);const g=new THREE.ExtrudeGeometry(gs,{depth:.016,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1});g.rotateY(-Math.PI/2);g.translate(.008,0,0);
    add(frameG,g,mFrame,V3(0,.93,-.36),[.3,0,0])}
  add(frameG,rbox(.09,.1,.13,.02),mBlack,V3(0,.33,.03));                                // bottom bracket / peg mount
  for(const s of[-1,1])add(frameG,rbox(.012,.05,.045,.004),mBlack,V3(s*.028,.8,-.15),[.6,0,0]);   // shock tabs
  // livery on the down tube and top tube
  if(L.pattern==='two'||L.pattern==='stripe'){ct(frameG,[[0,.62,-.27],[0,.55,-.2],[0,.48,-.13]],.0415,mAcc,12);if(L.pattern==='stripe')ct(frameG,[[0,.925,-.3],[0,.9,-.14]],.031,mAcc,8)}
  else if(L.pattern==='fade'){ct(frameG,[[0,.44,-.1],[0,.37,-.03]],.0415,mAcc,8)}
  // seatpost, clamp and a shaped saddle with rails
  tt(frameG,[0,.88,.135],[0,.99,.16],.016,.016,mBlack,false);add(frameG,new THREE.CylinderGeometry(.038,.038,.025,18),mAlu,V3(0,.905,.143),[.22,0,0]);
  {const sh=new THREE.Shape();sh.moveTo(0,-.13);sh.bezierCurveTo(.075,-.13,.08,-.02,.04,.03);sh.bezierCurveTo(.025,.08,.03,.13,0,.135);sh.bezierCurveTo(-.03,.13,-.025,.08,-.04,.03);sh.bezierCurveTo(-.08,-.02,-.075,-.13,0,-.13);
    const g=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:3,curveSegments:10});g.rotateX(Math.PI/2);g.translate(0,.011,0);
    add(frameG,g,mBlack,V3(0,1.0,.165),[-.1,0,0]);add(frameG,new THREE.BoxGeometry(.012,.004,.16),mAcc,V3(0,1.031,.17),[-.1,0,0]);
    for(const s of[-1,1])tt(frameG,[s*.02,.985,.1],[s*.02,.995,.23],.0035,.0035,mSteel,false)}
  // platform pegs with grip pins
  for(const s of[-1,1]){const px=s*.135;add(frameG,rbox(.1,.022,.1,.008),mAlu,V3(px,.33,.03));tt(frameG,[s*.045,.33,.03],[s*.085,.33,.03],.011,.011,mSteel,false);
    for(const dx of[-.035,0,.035])for(const dz of[-.035,.035])add(frameG,new THREE.CylinderGeometry(.0035,.0035,.012,6),mSteel,V3(px+dx,.345,.03+dz))}
  // ---- rear end: swingarm (chainstays + seatstays) pivots at PIV and carries the rear ski ----
  swingG.position.copy(PIV);frameG.add(swingG);
  const rp=v=>v.clone().sub(PIV),ra=rp(RA),sk2=V3(0,.17,.1);
  const armM=hard?mFrame:mFrame;
  for(const s of[-1,1]){tt(swingG,[s*.045,0,0],[s*.07,ra.y+.02,ra.z-.02],.024,.017,armM);tt(swingG,[s*.07,ra.y+.02,ra.z-.02],[s*.045,sk2.y,sk2.z],.016,.019,armM)}
  add(swingG,rbox(.1,.07,.05,.012),mBlack,V3(0,0,0));                                    // main pivot
  for(const s of[-1,1])add(swingG,new THREE.CylinderGeometry(.03,.03,.012,16),mAlu,V3(s*.055,0,0),[0,0,Math.PI/2]);
  add(swingG,rbox(.15,.05,.08,.012),mBlack,ra.clone().add(V3(0,-.005,0)));               // dropout / ski mount
  add(swingG,rbox(.1,.035,.04,.01),mBlack,sk2.clone());
  const rearSki=new THREE.Group();rearSki.position.copy(ra).add(V3(0,-.12,0));swingG.add(rearSki);
  // shock: black body + reservoir, polished shaft and a coloured coil spring that really compresses
  const shock=hard?null:add(frameG,unitCyl,mChrome);const shockBody=hard?null:add(frameG,unitCyl,mBlack);
  const SH_A=V3(0,.8,-.16),SH_B_local=V3(0,.12,.12);
  let spring=null;if(!hard){const pts=[],turns=7,L0=.16;for(let k=0;k<=turns*24;k++){const t=k/(turns*24),a=t*turns*Math.PI*2;pts.push(V3(Math.cos(a)*.03,t*L0-L0/2,Math.sin(a)*.03))}
    const sg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),turns*24,.0055,6,false);spring=add(frameG,sg,mSpring);spring.userData.L0=L0;
    shockBody.add(new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.35,12),mBlue).translateY(-.15).translateX(1.2))}
  // ---- steering: head-tube axis; fork lowers slide on polished stanchions ----
  const axis=HT_T.clone().sub(HT_B).normalize();
  steerG.position.copy(HT_B);steerG.quaternion.setFromUnitVectors(UP,axis);frameG.add(steerG);
  const sp=v=>v.clone().sub(HT_B).applyQuaternion(steerG.quaternion.clone().invert());
  const crown=sp(HT_B);const axleL=sp(FA);
  add(steerG,rbox(.2,.045,.075,.018),mBlack,crown.clone().add(V3(0,-.035,0)));
  if(S.dc)add(steerG,rbox(.2,.04,.065,.016),mBlack,sp(HT_T).add(V3(0,.035,0)));
  for(const s of[-1,1]){tt(steerG,[s*.062,crown.y+(S.dc?.21:0),crown.z],[s*.062,crown.y-.34,crown.z],.019,.019,mChrome,false);
    add(steerG,new THREE.CylinderGeometry(.021,.021,.012,16),mBlue,V3(s*.062,crown.y+(S.dc?.215:.0)+.004,crown.z))}
  const bars=new THREE.Group();bars.position.copy(sp(HT_T));steerG.add(bars);
  // stem, top cap, riser bars, lock-on grips with collars and bar-end plugs
  add(bars,new THREE.CylinderGeometry(.021,.021,.13,16),mBlack,V3(0,.065,0));for(const y of[.03,.06,.09])add(bars,new THREE.CylinderGeometry(.024,.024,.004,16),mAlu,V3(0,y,0));add(bars,new THREE.CylinderGeometry(.024,.024,.006,16),mBlue,V3(0,.133,0));
  add(bars,rbox(.06,.045,.09,.012),mBlack,V3(0,.115,-.03));for(const dx of[-.018,.018])bolt(bars,V3(dx,.115,-.078),.005,'z');
  const bw=part('bars').width,barPts=[[-bw,.17,.015],[-.17,.168,.008],[-.1,.14,0],[-.04,.12,-.03],[.04,.12,-.03],[.1,.14,0],[.17,.168,.008],[bw,.17,.015]].map(p=>V3(...p));
  add(bars,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(barPts),48,.0135,12,false),mBar);
  for(const s of[-1,1]){const g0=V3(s*(bw-.12),.17,.014),g1=V3(s*bw,.17,.015);const gr=tt(bars,g0.toArray(),g1.toArray(),.0175,.0175,mRub,false);
    for(let k=1;k<6;k++)add(bars,new THREE.TorusGeometry(.0178,.0022,6,14),mRub,g0.clone().lerp(g1,k/6),[0,Math.PI/2,0]);
    add(bars,new THREE.CylinderGeometry(.02,.02,.012,14),mAcc,g0.clone().add(V3(-s*.006,0,0)),[0,0,Math.PI/2]);add(bars,new THREE.CylinderGeometry(.019,.019,.008,14),mAcc,g1.clone().add(V3(s*.004,0,0)),[0,0,Math.PI/2])}
  steerG.add(lowersG);
  for(const s of[-1,1]){tt(lowersG,[s*.062,crown.y-.27,crown.z],[s*.062,axleL.y+.045,axleL.z],.028,.025,mAcc);add(lowersG,new THREE.CylinderGeometry(.03,.03,.014,16),mBlack,V3(s*.062,crown.y-.265,crown.z))}
  // fork arch between the lowers
  ct(lowersG,[[-.062,crown.y-.3,crown.z-.02],[-.03,crown.y-.25,crown.z-.04],[.03,crown.y-.25,crown.z-.04],[.062,crown.y-.3,crown.z-.02]],.014,mAcc,16);
  add(lowersG,rbox(.16,.05,.07,.015),mBlack,axleL.clone());for(const s of[-1,1])bolt(lowersG,axleL.clone().add(V3(s*.082,0,0)),.012);
  const fsBase=new THREE.Group(),frontSki=new THREE.Group();lowersG.add(fsBase);fsBase.add(frontSki);fsBase.position.copy(axleL).add(V3(0,-.11,0));fsBase.quaternion.copy(steerG.quaternion.clone().invert());
  // ---- skis: smooth upturned tip, small tail kick, steel edges, coloured topsheet with graphics, alloy mount plate ----
  const skiGeo=(len,w)=>{const sh=new THREE.Shape(),Lh=len/2,t=.024;sh.moveTo(-Lh+.1,0);sh.lineTo(Lh-.22,0);sh.bezierCurveTo(Lh-.08,0,Lh-.02,.05,Lh+.02,.15);sh.quadraticCurveTo(Lh+.03,.175,Lh+.005,.17);
    sh.bezierCurveTo(Lh-.04,.07,Lh-.12,t,Lh-.24,t);sh.lineTo(-Lh+.12,t);sh.quadraticCurveTo(-Lh+.03,t,-Lh-.015,.07);sh.quadraticCurveTo(-Lh-.02,.085,-Lh-.005,.08);sh.quadraticCurveTo(-Lh+.03,.01,-Lh+.1,0);
    const g=new THREE.ExtrudeGeometry(sh,{depth:w-.008,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:2,curveSegments:14});g.rotateY(Math.PI/2);g.translate(-(w-.008)/2,0,0);return g};
  const dressSki=(sk,len,w,y0,wide)=>{add(sk,skiGeo(len,w),mSki,V3(0,y0,0));add(sk,new THREE.BoxGeometry(w-.004,.004,len-.45),mBase,V3(0,y0-.001,-.03));
    for(const s of[-1,1])add(sk,new THREE.BoxGeometry(.004,.006,len-.42),mSteel,V3(s*(w/2-.001),y0+.002,-.03));
    add(sk,new THREE.BoxGeometry(w*.34,.0025,len*.62),mAcc,V3(0,y0+.026,-.04));add(sk,new THREE.BoxGeometry(w*.7,.0025,.05),mAcc,V3(0,y0+.026,-len*.32));
    if(wide){for(const dz of[-.4,-.33,-.26,.3,.37])add(sk,new THREE.BoxGeometry(w*.9,.0025,.018),mGold,V3(0,y0+.0265,dz*len),[0,.5,0])}
    if(!wide){add(sk,rbox(w*.82,.016,.2,.006),mAlu,V3(0,y0+.033,0));for(const dx of[-1,1])for(const dz of[-1,1])bolt(sk,V3(dx*w*.3,y0+.043,dz*.07),.005,'y');
    add(sk,rbox(.075,.055,.12,.015),mBlack,V3(0,y0+.07,0));add(sk,rbox(.06,.03,.05,.012),mRub,V3(0,y0+.05,-.1))}};
  for(const sk of[frontSki,rearSki])dressSki(sk,S.skiLen,S.skiW,-.05);
  // ---- rider ----
  const limb=(m,r,taper=.82)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(taper,1,1,18,1,true),m);o.castShadow=true;o.userData.r=r;o.userData.taper=taper;body.add(o);return o};
  const ball=(m,r)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),m);o.scale.setScalar(r);o.castShadow=true;body.add(o);return o};
  const torsoGeo=(()=>{const pts=[[0,-.5],[.78,-.5],[.92,-.42],[.86,-.15],[.9,.12],[1.02,.32],[.95,.45],[.55,.52],[0,.53]].map(p=>new THREE.Vector2(p[0],p[1]));return new THREE.LatheGeometry(pts,22)})();
  const bootGeo=(()=>{const sh=new THREE.Shape();sh.moveTo(-.14,0);sh.lineTo(.12,0);sh.quadraticCurveTo(.15,0,.15,.03);sh.lineTo(.15,.05);sh.quadraticCurveTo(.12,.08,.06,.09);sh.lineTo(.045,.2);sh.lineTo(-.075,.21);sh.lineTo(-.12,.09);sh.quadraticCurveTo(-.15,.06,-.14,0);
    const g=new THREE.ExtrudeGeometry(sh,{depth:.085,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:8});g.rotateY(Math.PI/2);g.translate(-.0425,-.09,0);return g})();
  const mkBoot=()=>{const b=new THREE.Group(),m1=new THREE.Mesh(bootGeo,mBoot);m1.castShadow=true;b.add(m1);const so=new THREE.Mesh(new THREE.BoxGeometry(.115,.022,.3),mRub);so.position.set(0,-.08,-.002);b.add(so);
    for(const y of[-.03,.02,.07]){const k=new THREE.Mesh(new THREE.BoxGeometry(.118,.012,.02),mAlu);k.position.set(0,y,-.01+y*.4);b.add(k)}body.add(b);return b};
  const R={thighL:limb(mPants,.078,.8),thighR:limb(mPants,.078,.8),shinL:limb(mPants,.064,.78),shinR:limb(mPants,.064,.78),kneeL:ball(mPants,.064),kneeR:ball(mPants,.064),
    bootL:mkBoot(),bootR:mkBoot(),
    hips:ball(mPants,.15),torso:new THREE.Mesh(torsoGeo,mJacket),chest:new THREE.Group(),neck:limb(mBlack,.058,.95),uaL:limb(mJacket,.058,.85),uaR:limb(mJacket,.058,.85),faL:limb(mJacket,.05,.82),faR:limb(mJacket,.05,.82),
    elL:ball(mJacket,.05),elR:ball(mJacket,.05),hL:ball(mGlove,.055),hR:ball(mGlove,.055),head:new THREE.Group()};
  R.torso.castShadow=true;body.add(R.torso);R.hips.scale.set(.17,.13,.14);
  // chest: collar, zip, chest pocket, shoulder seam trim and a small backpack
  {const c=R.chest;body.add(c);const am=(g,m,p,r)=>{const o=new THREE.Mesh(g,m);o.position.copy(p);if(r)o.rotation.set(...r);o.castShadow=true;c.add(o);return o};
    am(new THREE.TorusGeometry(.075,.025,8,18),mTrim,V3(0,.1,-.01),[Math.PI/2,0,0]);am(new THREE.BoxGeometry(.012,.3,.008),mBlack,V3(0,-.06,-.165),[.12,0,0]);
    am(new THREE.BoxGeometry(.07,.05,.01),mTrim,V3(.08,.0,-.16),[.12,0,0]);if(O.packOn){am(rbox(.26,.3,.1,.04),mPack,V3(0,-.06,.17),[-.08,0,0]);am(new THREE.BoxGeometry(.2,.03,.012),mTrim,V3(0,-.02,.225),[-.08,0,0]);
    for(const s of[-1,1])am(new THREE.BoxGeometry(.03,.32,.012),mBlack,V3(s*.08,-.02,.115),[-.15,0,0])}}
  // helmet with goggles, strap, vents and a neck gaiter
  {const H=R.head,am=(g,m,p,r,sc)=>{const o=new THREE.Mesh(g,m);o.position.copy(p);if(r)o.rotation.set(...r);if(sc)o.scale.copy(sc);o.castShadow=true;H.add(o);return o};
    am(new THREE.SphereGeometry(.128,18,12),mSkin,V3(0,-.035,.004),null,V3(.95,1,.97));
    if(O.hat==='beanie'){// knit beanie: snug crown, ribbed cuff and a pom-pom
      am(new THREE.SphereGeometry(.139,22,14,0,Math.PI*2,0,Math.PI*.58),mHelmet,V3(0,-.005,0),null,V3(1,1.08,1));
      am(new THREE.CylinderGeometry(.143,.141,.06,24,1,true),mHelmet,V3(0,.03,0));const mRib=mat(C(O.helmet).multiplyScalar(.72),.95,0,{envMapIntensity:.1});for(let k=0;k<18;k++){const a=k/18*Math.PI*2;am(new THREE.BoxGeometry(.012,.058,.008),mRib,V3(Math.sin(a)*.144,.03,Math.cos(a)*.144),[0,a,0])}
      am(new THREE.IcosahedronGeometry(.045,1),mat(C(O.helmet).lerp(C(0xffffff),.35),.98,0,{envMapIntensity:.1}),V3(0,.165,0))}
    else{am(new THREE.SphereGeometry(.152,24,14,0,Math.PI*2,0,Math.PI*.62),mHelmet,V3(0,-.005,0));
      for(const x of[-.05,0,.05])am(new THREE.BoxGeometry(.02,.012,.09),mBlack,V3(x,.148,.02),[.1,0,0]);
      am(new THREE.TorusGeometry(.148,.013,6,28),mAcc,V3(0,-.03,.005),[Math.PI/2-.08,0,0]);}
    am(new THREE.CylinderGeometry(.155,.155,.07,24,1,true,-1.05,2.1),mBlack,V3(0,-.03,.005),[0,Math.PI,0]);
    am(new THREE.CylinderGeometry(.16,.16,.058,24,1,true,-.95,1.9),mGog,V3(0,-.03,.005),[0,Math.PI,0]);
    if(O.hat!=='beanie')for(const s of[-1,1])am(new THREE.SphereGeometry(.035,10,8),mHelmet,V3(s*.14,-.07,.01),null,V3(.6,1,1));
    am(new THREE.CylinderGeometry(.085,.075,.08,18),mGaiter,V3(0,-.15,.0))}
  body.add(R.head);
  const Bk={spring,mats:{mChrome,mAlu,mRub,mSteel,mBlack,mFrame,mAcc,mSki,mBar,mBlue},root,tiltG,inner,whipG,frameG,swingG,steerG,lowersG,frontSki,rearSki,body,R,shock,shockBody,SH_A,SH_B_local,PIV,BAR,BB,S,fp,bars,kind:S.kind,
    restF:S.frontT*.25,restR:S.rearT*.25,pegs:[V3(-.13,.36,.03),V3(.13,.36,.03)],grips:[V3(-(bw-.05),.17,.015),V3(bw-.05,.17,.015)]};
  if(S.kind!=='bike')convertVehicle(Bk,{mFrame,mAcc,mBlack,mSki,mBase,mSteel,mRub,mChrome,mAlu,mBar,mBlue,add,tube,tt,ct,rbox,bolt,skiGeo,dressSki});
  return Bk;
}
// snowboard-shaped deck (forward -z), rounded nose and tail
function boardGeo(len,w,kick){const sh=new THREE.Shape(),L=len/2;sh.moveTo(-L,0);sh.lineTo(L-.12,0);sh.quadraticCurveTo(L,0,L+.03,kick);sh.lineTo(L-.02,kick+.02);sh.quadraticCurveTo(L-.1,.03,L-.16,.03);
  sh.lineTo(-L+.16,.03);sh.quadraticCurveTo(-L+.1,.03,-L+.02,kick+.02);sh.lineTo(-L-.03,kick);sh.quadraticCurveTo(-L,0,-L+.12,0);sh.lineTo(-L,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:2,curveSegments:6});g.rotateY(Math.PI/2);g.translate(-w/2,0,0);return g}
function convertVehicle(B,m){
  const hideAll=g=>g.traverse(o=>{if(o.isMesh)o.visible=false});
  if(B.kind==='scoot'){
    // Eretic-style snowscoot: a stunt scooter on two short skis. Small alloy deck with pins, rigid fork, T-bars.
    hideAll(B.frameG);if(B.shock){B.shock=null}
    const G=B.frameG,W=Math.max(.19,B.S.skiW+.04),mDeck=new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.5,metalness:.3,envMap:vehEnv(),envMapIntensity:.18});
    // snowscoot (like an Eretic): a long wide rear ski with the deck bolted right on top of it, a short front ski on a cast fork, tall Y-bars
    const rs=new THREE.Group();rs.position.set(0,.03,.25);G.add(rs);B.rearSki=rs;m.dressSki(rs,1.05*B.S.skiLen/.8,W,-.05,true);
    const fx=(len)=>{};
    // deck: machined plate with spike pins, tail strap, sitting low on the ski
    m.add(G,m.rbox(.16,.022,.66,.01),mDeck,V3(0,.082,.17));for(let k=0;k<5;k++)m.add(G,m.rbox(.06,.004,.05,.002),m.mRub,V3(0,.095,-.02+k*.1));
    for(let r=0;r<14;r++)for(const x of[-.06,-.03,.03,.06]){if((r+(x>0?1:0))%2)continue;m.add(G,new THREE.ConeGeometry(.005,.014,6),m.mSteel,V3(x,.099,-.12+r*.044))}
    for(const s of[-1,1])m.add(G,new THREE.BoxGeometry(.006,.012,.58),m.mAcc,V3(s*.078,.085,.17));
    {const st=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-.07,.095,.44),V3(-.05,.15,.45),V3(0,.165,.452),V3(.05,.15,.45),V3(.07,.095,.44)]),20,.012,6,false);m.add(G,st,m.mRub);for(const s of[-1,1])m.add(G,m.rbox(.024,.04,.05,.008),m.mAlu,V3(s*.072,.105,.44))}
    // head tube rising steeply from the front of the deck
    const HB=V3(0,.2,-.23),HT=V3(0,.46,-.29);
    m.add(G,m.rbox(.12,.05,.12,.02),mDeck,V3(0,.09,-.15));
    m.tt(G,[0,.1,-.13],HB.toArray(),.036,.032,mDeck);m.tt(G,HB.clone().add(V3(0,-.02,.005)).toArray(),HT.clone().add(V3(0,.02,-.005)).toArray(),.035,.033,mDeck,false);
    for(const p of[HB.clone().add(V3(0,-.03,.008)),HT.clone().add(V3(0,.03,-.008))])m.add(G,new THREE.CylinderGeometry(.038,.038,.014,20),m.mAcc,p,[.25,0,0]);
    const axis=HT.clone().sub(HB).normalize();B.headAxis=axis;
    const sg=new THREE.Group();sg.position.copy(HB);G.add(sg);B.steerG=sg;
    const inv=new THREE.Quaternion().setFromUnitVectors(UP,axis).invert(),sp=v=>v.clone().sub(HB).applyQuaternion(inv);
    // cast triangular fork bracket down to the front ski
    const ax=sp(V3(0,.045,-.6));const lg=new THREE.Group();sg.add(lg);B.lowersG=lg;
    {const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(ax.z-.06,ax.y+.02);sh.lineTo(ax.z+.07,ax.y+.02);sh.quadraticCurveTo(.02,ax.y*.4,.03,0);sh.lineTo(0,0);
      const hole=new THREE.Path();hole.moveTo(ax.z*.45,ax.y*.55);hole.lineTo(ax.z*.62,ax.y*.78);hole.lineTo(ax.z*.3,ax.y*.78);hole.lineTo(ax.z*.45,ax.y*.55);sh.holes.push(hole);
      for(const s of[-1,1]){const g=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2});g.rotateY(-Math.PI/2);g.translate(s*.045+.011,0,0);m.add(lg,g,mDeck,V3(0,0,0))}
      m.add(lg,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0,-.02,-.02),V3(0,ax.y*.5,ax.z*.55),V3(0,ax.y+.03,ax.z-.04)]),16,.018,8,false),mDeck)}
    m.add(lg,m.rbox(.1,.03,.05,.01),mDeck,V3(0,-.005,0));m.add(lg,m.rbox(.1,.04,.12,.012),mDeck,ax.clone().add(V3(0,.01,0)));for(const s of[-1,1])m.bolt(lg,ax.clone().add(V3(s*.052,.01,0)),.009);
    const fb=new THREE.Group();lg.add(fb);fb.position.copy(ax).add(V3(0,-.025,0));fb.quaternion.copy(inv);
    const fs=new THREE.Group();fb.add(fs);B.frontSki=fs;fs.position.z=-.06;m.dressSki(fs,.62*B.S.skiLen/.8,W,-.0,true);
    // tall Y-bars: one tube up from the clamp, splitting into two swept arms out to the grips
    const bars=new THREE.Group();bars.position.copy(sp(HT));sg.add(bars);B.bars=bars;const mB=mDeck;
    m.add(bars,m.rbox(.05,.07,.055,.012),m.mAlu,V3(0,.04,0));for(const y of[.02,.06])for(const s of[-1,1])m.bolt(bars,V3(s*.027,y,.02),.005);
    m.tt(bars,[0,.07,0],[0,.34,.01],.019,.018,mB,false);
    const bw=.32,gy=.52;
    for(const s of[-1,1])m.add(bars,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0,.33,.01),V3(s*.025,.4,.014),V3(s*.075,.46,.022),V3(s*.14,.505,.032),V3(s*.2,gy,.04)]),36,.0155,12,false),mB);
    m.add(bars,new THREE.SphereGeometry(.0205,14,10),mB,V3(0,.335,.01));
    for(const s of[-1,1]){const g0=V3(s*.2,gy,.04),g1=V3(s*bw,gy+.004,.045);m.tt(bars,g0.toArray(),g1.toArray(),.0155,.0155,mB,false);const q0=V3(s*(bw-.12),gy+.004,.044);m.tt(bars,q0.toArray(),g1.toArray(),.019,.019,m.mRub,false);
      for(let k=1;k<6;k++)m.add(bars,new THREE.TorusGeometry(.0193,.0022,6,14),m.mRub,q0.clone().lerp(g1,k/6),[0,Math.PI/2,0]);
      m.add(bars,new THREE.CylinderGeometry(.022,.022,.012,14),m.mAcc,q0.clone().add(V3(-s*.006,0,0)),[0,0,Math.PI/2]);m.add(bars,new THREE.CylinderGeometry(.021,.021,.01,14),m.mBlack,g1.clone().add(V3(s*.005,0,0)),[0,0,Math.PI/2])}
    B.grips=[V3(-(bw-.05),gy+.004,.045),V3(bw-.05,gy+.004,.045)];
    B.pegs=[V3(-.03,.1,0),V3(.04,.1,.34)];B.restR=0;B.restF=0;B.hipH=1.0;B.BAR=V3(0,.8,-.27);B.inner.children[0].position.copy(B.BAR);B.frameG.position.copy(B.BAR).negate();
  }else if(B.kind==='ski'){
    // two skis under your feet, poles in your hands
    hideAll(B.frameG);if(B.shock){B.shock=null}
    const d=new THREE.Group();B.frameG.add(d);B.deck=d;B.skiPair=[];
    for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*.12,.02,-.05);d.add(g);B.skiPair.push(g);
      m.dressSki(g,B.S.skiLen,B.S.skiW,-.02,true);
      // toe piece, heel piece with brake arms, and the plate between them
      m.add(g,m.rbox(.075,.012,.36,.004),m.mAlu,V3(0,.012,0));m.add(g,m.rbox(.07,.045,.07,.014),m.mBlack,V3(0,.035,-.16));m.add(g,m.rbox(.05,.02,.04,.008),m.mAcc,V3(0,.06,-.16));
      m.add(g,m.rbox(.072,.06,.09,.016),m.mBlack,V3(0,.04,.16));m.add(g,m.rbox(.05,.03,.05,.01),m.mAcc,V3(0,.075,.17));
      for(const t of[-1,1])m.tt(g,[t*.035,.02,.13],[t*.055,-.01,.06],.004,.004,m.mSteel)}
    const pm=new THREE.MeshStandardMaterial({color:0x8a939d,roughness:.25,metalness:.9,envMap:vehEnv()});B.poles=[];
    for(let i=0;i<2;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,10),pm);p.castShadow=true;B.body.add(p);const bk=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.012,6),m.mBlack);B.body.add(bk);B.poles.push([p,bk])}
    B.pegs=[V3(-.12,.08,-.05),V3(.12,.08,-.05)];B.restF=B.restR=0;
  }else if(B.kind==='board'){
    // snowboard with two bindings, ridden sideways
    hideAll(B.frameG);if(B.shock){B.shock=null}
    const d=new THREE.Group();B.frameG.add(d);B.deck=d;
    m.add(d,boardGeo(B.S.skiLen,B.S.skiW,.1),m.mFrame,V3(0,0,-.05));m.add(d,new THREE.BoxGeometry(B.S.skiW-.01,.004,B.S.skiLen-.3),m.mBase,V3(0,-.001,-.05));
    for(const sd of[-1,1])m.add(d,new THREE.BoxGeometry(.004,.008,B.S.skiLen-.28),m.mSteel,V3(sd*(B.S.skiW/2-.002),.004,-.05));
    m.add(d,new THREE.BoxGeometry(B.S.skiW*.5,.003,B.S.skiLen*.55),m.mAcc,V3(0,.046,-.05));for(const z of[-.6,-.52,.42])m.add(d,new THREE.BoxGeometry(B.S.skiW*.8,.003,.025),m.mAcc,V3(0,.046,z*B.S.skiLen/1.56),[0,.35,0]);
    for(const z of[-.31,.23]){const b=new THREE.Group();b.position.set(0,.045,z);b.rotation.y=z<0?.25:-.12;d.add(b);
      m.add(b,m.rbox(.2,.02,.11,.008),m.mBlack,V3(0,.01,0));for(const t of[-1,1])m.add(b,m.rbox(.02,.06,.12,.008),m.mBlack,V3(t*.105,.035,0));
      {const hb=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.06,.03,-.055),V3(.1,.12,-.06),V3(.12,.22,0),V3(.1,.12,.06),V3(.06,.03,.055)]),20,.012,6,false);m.add(b,hb,m.mBlack)}
      m.add(b,m.rbox(.03,.15,.1,.02),m.mBlack,V3(.11,.13,0),[0,0,-.18]);
      m.add(b,m.rbox(.05,.05,.13,.02),m.mAcc,V3(-.03,.09,0),[0,0,.5]);m.add(b,m.rbox(.04,.035,.12,.015),m.mAcc,V3(-.085,.05,0),[0,0,.9])}
    B.pegs=[V3(0,.07,-.31),V3(0,.07,.23)];B.restF=B.restR=0;
  }else{
    // snowskate: deck on two risers over a ski base, nothing else
    hideAll(B.frameG);if(B.shock){B.shock=null}
    const d=new THREE.Group();B.frameG.add(d);B.deck=d;d.position.set(0,.0,0);
    m.add(d,boardGeo(1.0,.23,.07),m.mFrame,V3(0,.2,-.05));m.add(d,new THREE.BoxGeometry(.2,.003,.74),m.mRub,V3(0,.2445,-.05));
    for(const z of[-.38,.3])m.add(d,new THREE.BoxGeometry(.21,.003,.03),m.mAcc,V3(0,.2465,z));
    m.add(d,boardGeo(.95,.17,.05),m.mSki,V3(0,.02,-.05));m.add(d,new THREE.BoxGeometry(.16,.003,.7),m.mBase,V3(0,.019,-.05));for(const sd of[-1,1])m.add(d,new THREE.BoxGeometry(.004,.008,.7),m.mSteel,V3(sd*.083,.024,-.05));
    for(const z of[-.32,.22]){m.add(d,m.rbox(.07,.15,.08,.014),m.mAlu,V3(0,.12,z));m.add(d,m.rbox(.09,.012,.1,.004),m.mBlack,V3(0,.19,z));m.add(d,m.rbox(.09,.012,.1,.004),m.mBlack,V3(0,.05,z));for(const sd of[-1,1])for(const dz of[-.03,.03])m.bolt(d,V3(sd*.03,.198,z+dz),.005,'y')}
    B.pegs=[V3(.02,.25,-.3),V3(.02,.25,.2)];B.restF=B.restR=0;
  }
}
// two-bone IK: returns joint position for chain a->b with lengths l1,l2 bending toward pole
function ik(a,b,l1,l2,pole,out){const d=tmpB.copy(b).sub(a),L=Math.min(d.length(),l1+l2-1e-3),dir=d.clone().normalize();
  const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  return out.copy(a).addScaledVector(dir,x).addScaledVector(p,h)}
const _v=[...Array(20)].map(()=>V3());
// pose: c = {cf,cr (compression m), pitch, steer, whip, crouch, lean, man, absorb}
function poseBike(B,c){const r=poseBike0(B,c);finishRider(B);return r}
function poseBike0(B,c){
  const S=B.S;if(B.kind==='skate'||B.kind==='board')return poseSkate(B,c);if(B.kind==='ski')return poseSki(B,c);
  // frame drops and pitches with suspension; skis stay on the snow
  const sagF=c.cf-B.restF,sagR=c.cr-B.restR;
  B.frameG.position.copy(B.BAR).negate();B.frameG.position.y+=c.frameY||0;
  B.whipG.rotation.set(0,0,0);B.frameG.rotation.set(c.framePitch||0,0,0);
  // whip: bike swings its tail out around the bars and lays over, rider stays facing downhill
  if(c.whip){B.whipG.rotation.y=-c.whip*.85;B.whipG.rotation.z=c.whip*.75}
  const tk=c.tk||{},sup=tk.superman||0,cc=tk.cancan||0,nh=tk.nohander||0,tw=tk.tailwhip||0,bs=tk.barspin||0;
  if(B.bars)B.bars.rotation.y=0;
  // steering rotates around the head tube axis
  const ax=V3(0,1,0);B.steerG.quaternion.setFromUnitVectors(UP,B.headAxis||V3(0,.96-.8,-.38+.45).normalize());B.steerG.rotateOnAxis(ax,c.steer);
  B.lowersG.position.set(0,sagF,0);
  B.swingG.rotation.x=-Math.asin(clamp(sagR/.6,-.9,.9));
  if(B.shock){const a=B.SH_A,b=_v[0].copy(B.SH_B_local).applyEuler(B.swingG.rotation).add(B.PIV),m=_v[1].copy(a).lerp(b,.45);setSeg(B.shock,a,b,.011);setSeg(B.shockBody,a,m,.026);
    if(B.spring){const sa=_v[19].copy(a).lerp(b,.3),l=sa.distanceTo(b);B.spring.position.copy(sa).add(b).multiplyScalar(.5);B.spring.quaternion.setFromUnitVectors(UP,_jv.copy(b).sub(sa).normalize());B.spring.scale.set(1,l/B.spring.userData.L0,1)}}
  B.frontSki.rotation.x=c.skiF||0;B.rearSki.rotation.x=c.skiR||0;
  // rider: feet on pegs, hands on grips (both follow bike incl. whip), hips absorb, torso leans forward
  B.inner.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(B.inner.matrixWorld).invert(),toBody=v=>v.applyMatrix4(B.frameG.matrixWorld).applyMatrix4(inv);
  const fL=toBody(_v[2].copy(B.pegs[0])),fR=toBody(_v[3].copy(B.pegs[1])),gy=toBody(_v[16].set(0,0,0)).y;
  B.bars.updateMatrixWorld(true);const gL=_v[4].copy(B.grips[0]).applyMatrix4(B.bars.matrixWorld).applyMatrix4(inv),gR=_v[5].copy(B.grips[1]).applyMatrix4(B.bars.matrixWorld).applyMatrix4(inv);
  const midF=_v[6].copy(fL).add(fR).multiplyScalar(.5);
  const hipH=(B.hipH||.78)-c.crouch*.3-c.absorb;
  const hips=_v[7].set(midF.x*.3,midF.y+hipH,midF.z+.12+c.crouch*.06);
  const lean=(B.kind==='scoot'?.3:.55)+c.crouch*.25+sup*.7,sh=_v[8].copy(hips).add(V3(c.lean*.08,Math.cos(lean)*.5,-Math.sin(lean)*.5));
  const R=B.R;
  R.hips.position.copy(hips);setSeg(R.torso,hips,sh,.15);R.chest.position.copy(sh).lerp(hips,.18);R.chest.rotation.set(-lean*.6,0,0);
  const head=_v[9].copy(sh).add(V3(0,.2,-.08));setSeg(R.neck,sh,head,.055);R.head.position.copy(head);R.head.rotation.set(-.1,0,0);
  for(const [s,f,g,th,shn,kn,bt,ua,fa,el,hd] of[[-1,fL,gL,R.thighL,R.shinL,R.kneeL,R.bootL,R.uaL,R.faL,R.elL,R.hL],[1,fR,gR,R.thighR,R.shinR,R.kneeR,R.bootR,R.uaR,R.faR,R.elR,R.hR]]){
    const hip=_v[10].copy(hips).add(V3(s*.1,0,0)),foot=_v[11].copy(f).add(V3(0,.07+(tw?.3*Math.sin(tw/2):0),0));
    if(c.push){if(B.kind==='scoot'?s>0:s===(c.pushSide||1))pushFoot(c.push,f.x+s*.2,f.z-.25,f.z+.45,gy,foot)}
    if(sup)foot.lerp(_v[17].copy(hips).add(V3(s*.12,-.02,.85)),sup);if(cc&&s<0)foot.lerp(_v[17].copy(hips).add(V3(.4,-.38,-.32)),cc);
    const knee=ik(hip,foot,.46,.46,V3(s*.35,.2,-1),_v[12]);setSeg(th,hip,knee,.075);setSeg(shn,knee,foot,.06);kn.position.copy(knee);
    bt.position.copy(foot).add(V3(0,-.03,.02));bt.rotation.copy(B.frameG.rotation);
    const shp=_v[13].copy(sh).add(V3(s*.19,-.03,.02)),hand=_v[14].copy(g);
    if(bs)hand.add(_v[18].set(s*.1,.12,.05));if(nh)hand.lerp(_v[18].copy(shp).add(V3(s*.6,.2,.1)),nh);
    if(c.crash)hand.lerp(_v[18].copy(shp).add(V3(s*.62,.05,.15)),c.crash);
    const elb=ik(shp,hand,.3,.3,V3(s*1,-.3,.35),_v[15]);hd.position.copy(hand);
    if(B.fp){ua.visible=el.visible=false;const st=_v[13].copy(elb).sub(hand).normalize().multiplyScalar(.2).add(hand);setSeg(fa,st,hand,.045)}
    else{setSeg(ua,shp,elb,.055);setSeg(fa,elb,hand,.045);el.position.copy(elb)}
  }
  if(bs&&B.bars)B.bars.rotation.y=bs;if(tw)B.whipG.rotation.y=tw;
}
