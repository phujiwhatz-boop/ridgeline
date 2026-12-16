'use strict';
// ================= VR: play in a WebXR headset (Meta Quest browser) with Touch controllers =================
// The game camera acts as the rider's body: it sits at the eye, faces the way you ride and keeps the horizon level.
// The headset camera hangs off it, so you can look around freely while the bike carries you.
const VR=(()=>{
  const cam=new THREE.PerspectiveCamera(72,1,.05,7000);
  // base cancels out where your real head is, so 'recenter' puts your eyes exactly at the rider's eyes
  const base=new THREE.Group();camera.add(base);base.add(cam);let needCenter=false;
  function recenter(){const e=new THREE.Euler().setFromQuaternion(cam.quaternion,'YXZ'),y=e.y;base.rotation.set(0,-y,0);base.position.copy(cam.position).applyAxisAngle(new THREE.Vector3(0,1,0),-y).negate();base.updateMatrix()}
  const ls=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},ss_=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  let session=null,steerMode=ls('rl2-vrsteer','stick'),vigOn=ls('rl2-vrvig','on')==='on';
  const saved={};

  // ---------- canvas panels ----------
  function panel(w,h,pw,ph){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
    m.renderOrder=1000;m.frustumCulled=false;m.visible=false;camera.add(m);return{c,x:c.getContext('2d'),t,m}}
  const HUD=panel(1024,360,.78,.274);HUD.m.position.set(0,-.46,-1);HUD.m.rotation.x=-.42;
  const MENU=panel(1024,800,1.02,.8);MENU.m.renderOrder=1002;
  // speed / air vignette: a dark ring that closes in, fixed to your head
  const vigTex=canvasTex(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,w*.24,w/2,h/2,w*.5);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,.82)');g.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const vig=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:vigTex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,opacity:0}));
  vig.position.z=-.2;vig.renderOrder=1001;vig.frustumCulled=false;vig.visible=false;cam.add(vig);let vigV=0;

  function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
  function wrap(x,t,maxW){const out=[];let line='';for(const w of t.split(' ')){const s=line?line+' '+w:w;if(x.measureText(s).width>maxW&&line){out.push(line);line=w}else line=s}if(line)out.push(line);return out}
  const vrText=t=>t.replace(/Press Enter/g,'Click the right stick').replace(/Space to skip/g,'A to skip').replace(/ · look around with the mouse or WASD/g,' · look around');

  // ---------- HUD ----------
  let hudT=0,hudKey='',introT=0;
  function drawHud(){
    const spd=P.v.length(),z=world&&world.zone?world.zone(P.p.x,P.p.z):{name:''},tr=$('trick'),pr=$('prompt'),to=$('toast'),cm=$('crashMsg');
    const trick=tr.classList.contains('on')?tr.textContent:'',msg=cm.classList.contains('on')?cm.textContent:to.classList.contains('on')?to.textContent:pr.classList.contains('on')?vrText(pr.textContent):'';
    const intro=introT>0?'Left stick steer · Right trigger go · Left trigger brake · Right grip jump · X / A tricks (hold left grip for more) · Y menu':'';
    const key=[uSpd(spd),uSpdL(),z.name,trick,msg,intro,state].join('|');if(key===hudKey)return;hudKey=key;
    const x=HUD.x,W=1024;x.clearRect(0,0,W,360);
    x.fillStyle='rgba(12,18,28,.55)';rr(x,8,8,330,120,26);x.fill();
    x.fillStyle='#fff';x.font='800 84px system-ui,sans-serif';x.textBaseline='alphabetic';x.textAlign='left';x.fillText(uSpd(spd),30,104);
    const sw=x.measureText(uSpd(spd)).width;x.font='700 34px system-ui,sans-serif';x.fillStyle='#b9c4d2';x.fillText(uSpdL(),40+sw,102);
    if(z.name){x.font='700 36px system-ui,sans-serif';const tw=Math.min(600,x.measureText(z.name).width);x.fillStyle='rgba(12,18,28,.55)';rr(x,W-tw-58,22,tw+50,70,22);x.fill();x.fillStyle='#fff';x.textAlign='right';x.fillText(z.name,W-33,70,600)}
    x.textAlign='center';
    if(trick){x.font='900 58px system-ui,sans-serif';x.fillStyle='#ffb21f';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=8;x.strokeText(trick,W/2,200,980);x.fillText(trick,W/2,200,980)}
    const m=intro||msg;if(m){x.font='700 34px system-ui,sans-serif';const ln=wrap(x,m,900).slice(0,3);const y0=trick?240:150,h=ln.length*42+28;x.fillStyle='rgba(12,18,28,.62)';rr(x,40,y0,W-80,h,22);x.fill();x.fillStyle='#fff';ln.forEach((l,i)=>x.fillText(l,W/2,y0+46+i*42))}
    HUD.t.needsUpdate=true}

  // ---------- menu ----------
  let menuOn=false,sel=0,items=[],menuTitle='',menuNote='';
  const canBars=()=>STATS.kind==='bike'||STATS.kind==='scoot';
  function buildItems(){
    if(state==='paused'){menuTitle='Paused';menuNote='';items=[
      {t:'Resume',f:()=>{closeMenu();pause(false)}},
      {t:'Respawn',f:()=>{closeMenu();pause(false);if(RACE)startRace(RACE.R);else if(mode==='endless')startMode('endless');else respawn(true)}}];
      if(canBars())items.push({t:'Steering: '+(steerMode==='bars'?'Handlebars (twist controllers)':'Thumbstick'),f:()=>{steerMode=steerMode==='bars'?'stick':'bars';ss_('rl2-vrsteer',steerMode);buildItems();drawMenu()}});
      items.splice(2,0,{t:'Recenter view (puts you on the bike)',f:()=>{needCenter=true;closeMenu();pause(false)}});items.push({t:'Comfort vignette: '+(vigOn?'On':'Off'),f:()=>{vigOn=!vigOn;ss_('rl2-vrvig',vigOn?'on':'off');buildItems();drawMenu()}});
      items.push({t:'Exit VR',f:exit})}
    else if(state==='over'){menuTitle='Run over';menuNote=$('crashMsg').textContent||'';items=[{t:'Ride again',f:()=>{closeMenu();startMode('endless')}},{t:'Exit VR',f:exit}]}
    else if(state==='title'){menuTitle='Ridgeline';menuNote='Pick a mountain on the screen after leaving VR, or ride the current one.';items=[{t:'Ride '+(RES.name||'the resort'),f:()=>{if(!fixedWorld||!fixedWorld.ready)return;closeMenu();startMode('fixed')}},{t:'Exit VR',f:exit}]}
    else{menuTitle='This menu needs the screen';menuNote='Take off the headset and use the browser window, or go back.';items=[{t:'Back',f:()=>{closeMenu();dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))}},{t:'Exit VR',f:exit}]}
    sel=Math.min(sel,items.length-1)}
  function drawMenu(){const x=MENU.x,W=1024,H=800;x.clearRect(0,0,W,H);
    x.fillStyle='rgba(14,20,30,.9)';rr(x,4,4,W-8,H-8,40);x.fill();x.textAlign='center';
    x.fillStyle='#fff';x.font='900 64px system-ui,sans-serif';x.fillText(menuTitle,W/2,100,940);
    let y=140;if(menuNote){x.font='600 30px system-ui,sans-serif';x.fillStyle='#b9c4d2';for(const l of wrap(x,menuNote,880).slice(0,2)){x.fillText(l,W/2,y+14);y+=40}y+=10}
    items.forEach((it,i)=>{const on=i===sel;x.fillStyle=on?'#2d6fd6':'rgba(255,255,255,.09)';rr(x,90,y,W-180,82,22);x.fill();x.fillStyle='#fff';x.font=(on?'800':'600')+' 38px system-ui,sans-serif';x.fillText(it.t,W/2,y+54,W-220);y+=98});
    x.font='600 26px system-ui,sans-serif';x.fillStyle='#8a94a2';x.fillText('Stick up or down to choose · A or trigger to select · B to go back',W/2,H-34);
    MENU.t.needsUpdate=true}
  function openMenu(){menuOn=true;sel=0;buildItems();drawMenu();
    // put it where you're looking
    base.updateMatrix();const hp=cam.position.clone().applyMatrix4(base.matrix),q=cam.quaternion.clone().premultiply(base.quaternion),f=new THREE.Vector3(0,0,-1).applyQuaternion(q);f.y=0;if(f.lengthSq()<1e-4)f.set(0,0,-1);f.normalize();
    MENU.m.position.copy(hp).addScaledVector(f,1.25);MENU.m.position.y=hp.y-.05;MENU.m.rotation.set(0,Math.atan2(-f.x,-f.z),0);MENU.m.visible=true;HUD.m.visible=false}
  function closeMenu(){menuOn=false;MENU.m.visible=false;HUD.m.visible=!!session}
  let menuState='';

  // ---------- controllers ----------
  const prev={};const VK=['left','right','tuck','brake','drift','jump','whipL','whipR','manual','rewind'];
  let navArm=true,rumbT=0,wasGround=true,airT=0,lastState='';
  function srcs(){const o={L:null,R:null};if(!session)return o;for(const s of session.inputSources){if(!s.gamepad)continue;if(s.handedness==='left')o.L=s;else if(s.handedness==='right')o.R=s}return o}
  const bv=(s,i)=>s&&s.gamepad.buttons[i]?s.gamepad.buttons[i].value:0;
  const av=(s,i)=>{if(!s)return 0;const a=s.gamepad.axes;return a.length>=4?a[i]:(a[i-2]||0)};
  function edge(id,on){const p=prev[id];prev[id]=on;return on&&!p}
  function buzz(s,v,ms){try{const h=s&&s.gamepad.hapticActuators&&s.gamepad.hapticActuators[0];if(h&&h.pulse)h.pulse(clamp(v,0,1),ms)}catch(e){}}
  const dz=(v,d=.12)=>Math.abs(v)<d?0:Math.sign(v)*Math.pow((Math.abs(v)-d)/(1-d),1.35);
  const gp=new THREE.Vector3(),gq=new THREE.Vector3();
  function barSteer(S,xrf){if(!xrf||!S.L||!S.R||!S.L.gripSpace||!S.R.gripSpace)return null;const rs=renderer.xr.getReferenceSpace();
    const a=xrf.getPose(S.L.gripSpace,rs),b=xrf.getPose(S.R.gripSpace,rs);if(!a||!b)return null;
    gp.set(b.transform.position.x-a.transform.position.x,b.transform.position.y-a.transform.position.y,b.transform.position.z-a.transform.position.z);
    const hz=Math.hypot(gp.x,gp.z);if(hz<.12)return null;
    const twist=Math.atan2(-gp.z,gp.x),tilt=Math.atan2(gp.y,hz); // twist > 0: bars turned left; tilt < 0: right hand lower
    return clamp(-twist/.42-tilt/.7,-1,1)}

  function input(dt,xrf){
    if(!session)return;const S=srcs(),L=S.L,R=S.R;if(introT>0)introT-=dt;
    // menus the headset can't show go straight back to riding
    if(state==='map'||state==='garage'){dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return}
    const ly=av(L,3),ry=av(R,3),A=bv(R,4)>.5,B=bv(R,5)>.5,X=bv(L,4)>.5,Y=bv(L,5)>.5,tR=bv(R,0),tL=bv(L,0),gR=bv(R,1),gL=bv(L,1);
    const inMenu=!(state==='ride'||state==='lift'||state==='crash');
    if(inMenu){
      for(const k of VK)keys[k]=false;AX.steer=0;
      if(!menuOn||menuState!==state){menuState=state;openMenu()}
      const ny=Math.abs(ly)>Math.abs(ry)?ly:ry;
      if(Math.abs(ny)<.35)navArm=true;else if(navArm&&Math.abs(ny)>.65){navArm=false;sel=(sel+(ny>0?1:-1)+items.length)%items.length;drawMenu();buzz(ny>0?L:R,.15,20)}
      const go=edge('A',A)|edge('X',X)|edge('tR',tR>.6)|edge('tL',tL>.6);
      if(go&&items[sel]){buzz(R,.3,30);items[sel].f()}
      if(edge('B',B)&&state==='paused'){closeMenu();pause(false)}
      edge('Y',Y);return}
    if(menuOn)closeMenu();
    // keep the edge trackers in step so a held button from the menu doesn't fire again
    const eA=edge('A',A),eX=edge('X',X),eY=edge('Y',Y),eB=edge('B',B);edge('tR',tR>.6);edge('tL',tL>.6);
    const rClick=edge('rs',bv(R,3)>.5),lClick=edge('ls',bv(L,3)>.5);
    if(state==='lift'){for(const k of VK)keys[k]=false;AX.steer=0;if(eA||edge('gR',gR>.6))liftS=1e9;if(eY)pause(true);return}
    edge('gR',gR>.6);
    // riding
    let st=dz(av(L,2));if(steerMode==='bars'&&canBars()){const b=barSteer(S,xrf);if(b!=null)st=clamp(st+b,-1,1)}
    AX.steer=st;
    keys.tuck=tR>.5||ly<-.6;keys.brake=tL>.5||ly>.6;keys.jump=gR>.5;keys.drift=gL>.5;
    keys.whipL=X;keys.whipR=A;keys.manual=B||ry<-.6;keys.rewind=ry>.6;
    if(state==='ride'){
      if(rClick){const Lf=nearLift();if(Lf)rideLift(Lf)}
      if(lClick){if(RACE)startRace(RACE.R);else if(mode==='endless')startMode('endless');else respawn(true)}
      if(eY)pause(true)}
    // haptics: landings, crashes and the snow under you
    if(state==='crash'&&lastState!=='crash'){buzz(L,1,220);buzz(R,1,220)}
    if(state==='ride'){if(!P.onGround)airT+=dt;else{if(!wasGround&&airT>.3){const v=clamp(.25+airT*.22,0,1);buzz(L,v,70);buzz(R,v,70)}airT=0}
      wasGround=P.onGround;rumbT-=dt;const spd=P.v.length();
      if(P.onGround&&rumbT<=0&&spd>6){rumbT=.1;const v=clamp(spd*.006+P.edgeVis*spd*.006+(P.bump||0)*.4+(P.mode!=='carve'?P.slip*spd*.01:0),0,.35);if(v>.05){buzz(L,v,45);buzz(R,v,45)}}}
    lastState=state;
  }

  // ---------- each frame, just before drawing ----------
  function pre(dt,xrf){
    if(!session)return;
    if(xrf){const p=xrf.getViewerPose(renderer.xr.getReferenceSpace());if(p){const t=p.transform;cam.position.set(t.position.x,t.position.y,t.position.z);cam.quaternion.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);if(needCenter){needCenter=false;recenter()}}}
    const riding=state==='ride'||state==='crash'||state==='lift';
    if(!menuOn)HUD.m.visible=riding;
    if(riding){hudT-=dt;if(hudT<=0){hudT=.1;drawHud()}}
    const spd=state==='ride'?P.v.length():0;
    let want=state==='crash'?.95:vigOn&&state==='ride'?clamp((spd-9)/26,0,.6)+(!P.onGround&&P.airT>.25?.2:0)+Math.min(.25,Math.abs(P.yawV||0)*.08):0;
    vigV+=(want-vigV)*Math.min(1,dt*(want>vigV?6:3));vig.visible=vigV>.01;const k=clamp(vigV,0,1);vig.scale.setScalar(1.7-k*.85);vig.material.opacity=Math.min(1,k*2.2)}

  // ---------- entering and leaving ----------
  async function enter(){
    if(session||!navigator.xr)return;
    let s;try{renderer.xr.setFramebufferScaleFactor(QUALITY.high?1:.8);
      s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})}catch(e){toast('Could not start VR: '+(e&&e.message||e));return}
    session=s;s.addEventListener('end',onEnd);
    try{await renderer.xr.setSession(s)}catch(e){toast('Could not start VR');session=null;return}
    try{const rs=renderer.xr.getReferenceSpace();if(rs&&rs.addEventListener)rs.addEventListener('reset',()=>{needCenter=true})}catch(e){}
    try{const bl=s.renderState.baseLayer;if(bl&&'fixedFoveation' in bl)bl.fixedFoveation=1}catch(e){}
    XRON=true;saved.cam=camMode;camMode='fp';try{document.exitPointerLock()}catch(e){}
    LODK=.55;FOGK=1.8;scene.fog.density*=1.8;if(world)world.propAt=null;
    saved.shadow=sun.shadow.mapSize.x;if(saved.shadow>1024){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
    introT=10;needCenter=true;hudKey='';for(const k in prev)prev[k]=true;lastState=state;
    if(state==='paused')pause(false);
  }
  function exit(){if(session)session.end().catch(()=>{})}
  function onEnd(){
    session=null;XRON=false;camMode=saved.cam||camMode;LODK=1;scene.fog.density/=FOGK;FOGK=1;if(world)world.propAt=null;
    if(saved.shadow&&saved.shadow>1024){sun.shadow.mapSize.set(saved.shadow,saved.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
    AX.steer=null;for(const k of VK)keys[k]=false;closeMenu();HUD.m.visible=false;vig.visible=false;vigV=0;
    if(state==='ride'||state==='lift')pause(true)}

  // ---------- buttons on the title and pause screens ----------
  function hook(){
    const add=(after,id,cls,label,fn)=>{const a=$(after);if(!a||$(id))return;const b=document.createElement('button');b.className=cls;b.id=id;b.textContent=label;b.hidden=true;b.onclick=fn;a.after(b);return b};
    const t=add('optUnits','optVR','chip','Play in VR',()=>{if(!fixedWorld||!fixedWorld.ready){toast('Still loading the mountain');return}const p=enter();startMode('fixed');return p});
    const p=add('resume','pVR','btn alt','Play in VR',()=>{enter()});
    if(navigator.xr&&navigator.xr.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{if(ok){if(t)t.hidden=false;if(p)p.hidden=false}}).catch(()=>{});
  }
  hook();
  return{cam,input,pre,enter,exit,_test(s){session=s;XRON=!!s;if(s){camMode='fp';LODK=.55}else{XRON=false;LODK=1;AX.steer=null}},get on(){return !!session}};
})();
