'use strict';
// ================= VR: play in a WebXR headset (Meta Quest browser) with Touch controllers =================
// The game camera acts as the rider's body: it sits at the eye, faces the way you ride and keeps the horizon level.
// The headset camera hangs off it, so you can look around freely while the bike carries you.
const VR=(()=>{
  const cam=new THREE.PerspectiveCamera(72,1,.05,3000);
  // base cancels out where your real head is, so 'recenter' puts your eyes exactly at the rider's eyes
  const base=new THREE.Group();camera.add(base);base.add(cam);let needCenter=false;
  function recenter(){const e=new THREE.Euler().setFromQuaternion(cam.quaternion,'YXZ'),y=e.y;base.rotation.set(0,-y,0);base.position.copy(cam.position).applyAxisAngle(new THREE.Vector3(0,1,0),-y).negate();base.updateMatrix()}
  const ls=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},ss_=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  let session=null,steerMode=ls('rl2-vrsteer','stick'),bodyMode=ls('rl2-vrbody','body'),vigOn=ls('rl2-vrvig','on')==='on';
  const saved={};

  // ---------- canvas panels ----------
  function panel(w,h,pw,ph){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
    m.renderOrder=1000;m.frustumCulled=false;m.visible=false;camera.add(m);return{c,x:c.getContext('2d'),t,m}}
  const HUD=panel(1024,360,.78,.274);HUD.m.position.set(0,-.46,-1);HUD.m.rotation.x=-.42;
  const MENU=panel(1024,1000,1.02,1);MENU.m.renderOrder=1002;
  // speed / air vignette: a dark ring that closes in, fixed to your head
  const vigTex=canvasTex(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,w*.24,w/2,h/2,w*.5);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,.82)');g.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const vig=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:vigTex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,opacity:0}));
  vig.position.z=-.2;vig.renderOrder=1001;vig.frustumCulled=false;vig.visible=false;cam.add(vig);let vigV=0;

  function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
  function wrap(x,t,maxW){const out=[];let line='';for(const w of t.split(' ')){const s=line?line+' '+w:w;if(x.measureText(s).width>maxW&&line){out.push(line);line=w}else line=s}if(line)out.push(line);return out}
  const vrText=t=>t.replace(/Press Enter/g,'Click the right stick').replace(/Space to skip/g,'A to skip').replace(/ · look around with the mouse or WASD/g,' · look around');

  // ---------- HUD ----------
  let hudT=0,hudKey='',introT=0,lastChat=null,chatT=0;
  function drawHud(){
    const spd=P.v.length(),z=world&&world.zone?world.zone(P.p.x,P.p.z):{name:''},tr=$('trick'),pr=$('prompt'),to=$('toast'),cm=$('crashMsg');
    const trick=tr.classList.contains('on')?tr.textContent:'',msg=cm.classList.contains('on')?cm.textContent:to.classList.contains('on')?to.textContent:pr.classList.contains('on')?vrText(pr.textContent):'';
    const ch=window.MP&&MP.active&&MP.chat&&MP.chat.length?MP.chat[MP.chat.length-1]:null;if(ch!==lastChat){lastChat=ch;chatT=8}const chatTxt=ch&&chatT>0?(ch.from?ch.from+': ':'')+ch.txt:'';
    const intro=introT>0&&handsMode?'Pinch right: go · left: brake · both: jump or ride a lift · steer with your hands · Menu: tap the orange ☰ on your left wrist, then tap a choice':introT>0?'Left stick steer · Right trigger go · Left trigger brake · Right grip jump · X / A tricks (hold left grip for more) · Y menu':'';
    const fpsT=typeof FPS_ON!=='undefined'&&FPS_ON&&FPSC.val?Math.round(FPSC.val)+' FPS':'';const key=[uSpd(spd),uSpdL(),z.name,trick,msg,intro,state,chatTxt,talkOn,fpsT].join('|');if(key===hudKey)return;hudKey=key;
    const x=HUD.x,W=1024;x.clearRect(0,0,W,360);
    x.fillStyle='rgba(12,18,28,.55)';rr(x,8,8,330,120,26);x.fill();
    x.fillStyle='#fff';x.font='800 84px system-ui,sans-serif';x.textBaseline='alphabetic';x.textAlign='left';x.fillText(uSpd(spd),30,104);
    const sw=x.measureText(uSpd(spd)).width;x.font='700 34px system-ui,sans-serif';x.fillStyle='#b9c4d2';x.fillText(uSpdL(),40+sw,102);
    if(z.name){x.font='700 36px system-ui,sans-serif';const tw=Math.min(600,x.measureText(z.name).width);x.fillStyle='rgba(12,18,28,.55)';rr(x,W-tw-58,22,tw+50,70,22);x.fill();x.fillStyle='#fff';x.textAlign='right';x.fillText(z.name,W-33,70,600)}
    if(talkOn){x.font='800 34px system-ui,sans-serif';x.fillStyle='#ff5a1f';x.textAlign='left';x.fillText('🎙 Talking',360,70)}
    x.textAlign='center';
    if(trick){x.font='900 58px system-ui,sans-serif';x.fillStyle='#ffb21f';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=8;x.strokeText(trick,W/2,200,980);x.fillText(trick,W/2,200,980)}
    const m=intro||msg||chatTxt;if(m){x.font='700 34px system-ui,sans-serif';const ln=wrap(x,m,900).slice(0,3);const y0=trick?240:150,h=ln.length*42+28;x.fillStyle='rgba(12,18,28,.62)';rr(x,40,y0,W-80,h,22);x.fill();x.fillStyle='#fff';ln.forEach((l,i)=>x.fillText(l,W/2,y0+46+i*42))}
    if(fpsT){const f=FPSC.val;x.textAlign='left';x.font='800 28px ui-monospace,Menlo,monospace';x.fillStyle=f>=70?'#8ef0a0':f>=45?'#ffd76a':'#ff7a6a';x.fillText(fpsT,30,160)}
    x.textAlign='center';x.fillStyle='rgba(12,18,28,.6)';rr(x,W-200,292,184,58,26);x.fill();x.fillStyle='#fff';x.font='800 30px system-ui,sans-serif';x.fillText('☰ Menu',W-108,332);
    HUD.t.needsUpdate=true}

  // ---------- menu ----------
  let itemRects=[],menuOn=false,sel=0,items=[],menuTitle='',menuNote='';
  const canBars=()=>STATS.kind==='bike'||STATS.kind==='scoot';
  function buildItems(){
    if(state==='paused'){menuTitle='Paused';menuNote='';items=[
      {t:'Resume',f:()=>{closeMenu();pause(false)}},
      {t:'Trail map',f:()=>openMap()},
      ...(window.MP&&MP.active?[{t:'Multiplayer: quick chat and voice',f:()=>mpMenu()}]:[]),
      {t:'Weather: '+(WX.pick==='auto'?'Today ('+WXK[WX.kind].name+')':WXK[WX.kind].name)+'  (A to change)',f:()=>{cycleWeather();try{wxUI()}catch(e){}buildItems();drawMenu()}},
      {t:'Vehicle: '+((VEHICLES.find(v=>v.id===(BUILD.vehicle||'bike'))||{}).name||'Ski bike')+'  (A to switch)',f:()=>{if(RACE||(window.MP&&MP.lms)){toast('Finish the race first');return}const i=VEHICLES.findIndex(v=>v.id===(BUILD.vehicle||'bike')),v=VEHICLES[(i+1)%VEHICLES.length];BUILD.vehicle=v.id;saveBuild();buildBikes();if(window.MP&&MP.onBuildChanged)MP.onBuildChanged();renderPauseVeh();buildItems();drawMenu()}},
      {t:P.session?'Respawn (at your session point)':'Respawn',f:()=>{closeMenu();pause(false);if(RACE)startRace(RACE.R);else if(mode==='endless')startMode('endless');else respawn(true)}},
      ...(mode==='fixed'?[{t:P.session?'Clear session point':'Set session point here',f:()=>{setSession(!!P.session);buildItems();drawMenu()}}]:[])];
      if(!canBars())items.push({t:'Steering: '+(bodyMode==='body'?'Turn and lean your body':'Thumbstick only'),f:()=>{bodyMode=bodyMode==='body'?'stick':'body';ss_('rl2-vrbody',bodyMode);buildItems();drawMenu()}});
      if(canBars())items.push({t:'Steering: '+(steerMode==='bars'?'Handlebars (twist controllers)':'Thumbstick'),f:()=>{steerMode=steerMode==='bars'?'stick':'bars';ss_('rl2-vrsteer',steerMode);buildItems();drawMenu()}});
      items.splice(6,0,{t:'Recenter view and stance (stand how you ride, then pick this)',f:()=>{needCenter=true;closeMenu();pause(false)}});items.push({t:'Comfort vignette: '+(vigOn?'On':'Off'),f:()=>{vigOn=!vigOn;ss_('rl2-vrvig',vigOn?'on':'off');buildItems();drawMenu()}});
      items.push({t:'Exit VR',f:exit})}
    else if(state==='over'){menuTitle='Run over';menuNote=$('crashMsg').textContent||'';items=[{t:'Ride again',f:()=>{closeMenu();startMode('endless')}},{t:'Exit VR',f:exit}]}
    else if(state==='title'){menuTitle='Ridgeline';menuNote='Pick a mountain on the screen after leaving VR, or ride the current one.';items=[{t:'Ride '+(RES.name||'the resort'),f:()=>{if(!fixedWorld||!fixedWorld.ready)return;closeMenu();startMode('fixed')}},{t:'Exit VR',f:exit}]}
    else{menuTitle='This menu needs the screen';menuNote='Take off the headset and use the browser window, or go back.';items=[{t:'Back',f:()=>{closeMenu();dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))}},{t:'Exit VR',f:exit}]}
    sel=Math.min(sel,items.length-1)}
  function drawMenu(){const x=MENU.x,W=1024,H=1000;x.clearRect(0,0,W,H);
    x.fillStyle='rgba(14,20,30,.9)';rr(x,4,4,W-8,H-8,40);x.fill();x.textAlign='center';
    x.fillStyle='#fff';x.font='900 64px system-ui,sans-serif';x.fillText(menuTitle,W/2,100,940);
    let y=140;if(menuNote){x.font='600 30px system-ui,sans-serif';x.fillStyle='#b9c4d2';for(const l of wrap(x,menuNote,880).slice(0,2)){x.fillText(l,W/2,y+14);y+=40}y+=10}
    const per=Math.min(98,(H-80-y)/Math.max(1,items.length)),bh=per*.84,fs=Math.round(Math.min(38,bh*.46));itemRects=[];items.forEach((it,i)=>{itemRects.push([y,y+bh]);const on=i===sel;x.fillStyle=on?'#2d6fd6':'rgba(255,255,255,.09)';rr(x,90,y,W-180,bh,18);x.fill();x.fillStyle='#fff';x.font=(on?'800':'600')+' '+fs+'px system-ui,sans-serif';x.fillText(it.t,W/2,y+bh/2+fs*.36,W-220);y+=per});
    x.font='600 26px system-ui,sans-serif';x.fillStyle='#8a94a2';x.fillText('Stick up or down to choose · A or trigger to select · B to go back',W/2,H-34);
    MENU.t.needsUpdate=true}
  // ---------- multiplayer in VR: quick chat, voice, who's here ----------
  const QUICK=['Nice one!','Follow me','Race you to the bottom','Meet me at the lift','Wait up!','Ready?','Ha, I crashed','GG'];
  function mpMenu(){const ps=Object.values(MP.players||{}).map(p=>p.name).join(', ');menuTitle='Lobby '+(MP.code||'');menuNote='Riding: '+ps;
    items=[{t:'Back',f:()=>{buildItems();drawMenu()}},{t:'Voice chat: '+(MP.voice.on?'On':'Off')+(MP.voice.on&&MP.voice.mode==='ptt'?'  (hold a controller to your mouth to talk)':''),f:()=>{MP.toggleVoice();setTimeout(()=>{mpMenu();drawMenu()},300)}},
      {t:'Mic: '+(MP.voice.mode==='ptt'?'Push to talk':'Open'),f:()=>{MP.voiceMode();mpMenu();drawMenu()}}].concat(QUICK.map(q=>({t:'💬 '+q,f:()=>{MP.say&&MP.say(q);toast('Sent: '+q)}})));sel=0;drawMenu()}
  function openMenu(){menuOn=true;sel=0;buildItems();drawMenu();
    // put it where you're looking
    base.updateMatrix();const hp=cam.position.clone().applyMatrix4(base.matrix),q=cam.quaternion.clone().premultiply(base.quaternion),f=new THREE.Vector3(0,0,-1).applyQuaternion(q);f.y=0;if(f.lengthSq()<1e-4)f.set(0,0,-1);f.normalize();
    const near=handsMode,dist=near?.5:1.25;MENU.m.scale.setScalar(near?.42:1);MAP.m.scale.setScalar(near?.45:1);
    MENU.m.position.copy(hp).addScaledVector(f,dist);MENU.m.position.y=hp.y-(near?.22:.05);MENU.m.rotation.set(near?-.35:0,Math.atan2(-f.x,-f.z),0,'YXZ');MENU.m.visible=true;HUD.m.visible=false}
  function closeMenu(){menuOn=false;mapOn=false;MAP.m.visible=false;if(typeof laser!=='undefined')laser.visible=false;MENU.m.visible=false;HUD.m.visible=!!session}
  let menuState='';

  // ---------- controllers ----------
  const prev={};const VK=['left','right','tuck','brake','drift','jump','whipL','whipR','manual','rewind'];
  let navArm=true,rumbT=0,wasGround=true,airT=0,lastState='';
  function srcs(){const o={L:null,R:null};if(!session)return o;for(const s of session.inputSources){if(!s.gamepad||s.hand)continue;if(s.handedness==='left')o.L=s;else if(s.handedness==='right')o.R=s}return o}
  const bv=(s,i)=>s&&s.gamepad.buttons[i]?s.gamepad.buttons[i].value:0;
  const av=(s,i)=>{if(!s)return 0;const a=s.gamepad.axes;return a.length>=4?a[i]:(a[i-2]||0)};
  function edge(id,on){const p=prev[id];prev[id]=on;return on&&!p}
  function buzz(s,v,ms){try{const h=s&&s.gamepad.hapticActuators&&s.gamepad.hapticActuators[0];if(h&&h.pulse)h.pulse(clamp(v,0,1),ms)}catch(e){}}
  const dz=(v,d=.12)=>Math.abs(v)<d?0:Math.sign(v)*Math.pow((Math.abs(v)-d)/(1-d),1.35);
  const gp=new THREE.Vector3(),gq=new THREE.Vector3();
  function barSteer(S,xrf){if(!xrf)return null;const rs=renderer.xr.getReferenceSpace(),a=handPos(S.L,xrf,rs),b=handPos(S.R,xrf,rs);if(!a||!b)return null;
    // positions are already measured on the rider (after recentering), not in the room
    gp.set(b.x-a.x,b.y-a.y,b.z-a.z);const hz=Math.hypot(gp.x,gp.z);if(hz<.12)return null;
    const twist=Math.atan2(-gp.z,gp.x),tilt=Math.atan2(gp.y,hz); // twist > 0: bars turned left; tilt < 0: right hand lower
    return clamp(-twist/.42-tilt/.7,-1,1)}

  let curX=null;
  function input(dt,xrf){curX=xrf;
    if(!session)return;const S=srcs(),L=S.L,R=S.R;if(introT>0)introT-=dt;
    if(!L&&!R){const Hd=hands();if(Hd.L||Hd.R||pinch.left||pinch.right){handsInput(dt,xrf,Hd);return}}
    // menus the headset can't show go straight back to riding
    if(state==='map'||state==='garage'){dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return}
    const ly=av(L,3),ry=av(R,3),A=bv(R,4)>.5,B=bv(R,5)>.5,X=bv(L,4)>.5,Y=bv(L,5)>.5,tR=bv(R,0),tL=bv(L,0),gR=bv(R,1),gL=bv(L,1);
    const inMenu=!(state==='ride'||state==='lift'||state==='crash');
    if(inMenu){
      for(const k of VK)keys[k]=false;AX.steer=0;
      if(!menuOn||menuState!==state){menuState=state;openMenu()}
      if(mapOn){mapInput(dt,L,R,A,B,X,tR,tL,ly,ry,av(L,2));return}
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
    if(bodyMode==='body'&&!canBars()){const b=bodySteer(dt,S,xrf);if(b!=null)st=clamp(st+b,-1,1)}
    AX.steer=st;
    gestures(dt,S,xrf);
    keys.tuck=tR>.5||ly<-.6;keys.brake=tL>.5||ly>.6;keys.jump=gR>.5;keys.drift=gL>.5;
    keys.whipL=X;keys.whipR=A;keys.manual=B||ry<-.6||gest.manual;keys.rewind=ry>.6;if(gest.pole>0){gest.pole-=dt;if(P.v.length()<7)keys.tuck=true}
    if(state==='ride'){
      if(rClick){const Lf=nearLift();if(Lf)rideLift(Lf);else{const st=typeof SHUT!=='undefined'&&SHUT.near();if(st)SHUT.board(st)}}
      if(lClick){if(RACE)startRace(RACE.R);else if(mode==='endless')startMode('endless');else respawn(true)}
      if(eY)pause(true)}
    // haptics: landings, crashes and the snow under you
    if(state==='crash'&&lastState!=='crash'){buzz(L,1,220);buzz(R,1,220)}
    if(state==='ride'){if(!P.onGround)airT+=dt;else{if(!wasGround&&airT>.3){const v=clamp(.25+airT*.22,0,1);buzz(L,v,70);buzz(R,v,70)}airT=0}
      wasGround=P.onGround;rumbT-=dt;const spd=P.v.length();
      if(P.onGround&&rumbT<=0&&spd>6){rumbT=.1;const v=clamp(spd*.006+P.edgeVis*spd*.006+(P.bump||0)*.4+(P.mode!=='carve'?P.slip*spd*.01:0),0,.35);if(v>.05){buzz(L,v,45);buzz(R,v,45)}}}
    lastState=state;
  }

  // ---------- body gestures: pull the bars up to manual, swing your arms to pole on skis ----------
  const gest={manual:false,base:null,pole:0,cool:0,prev:null};
  const hp=new THREE.Vector3();
  function handPos(s,xrf,rs){if(!s)return null;let p=null;if(s.hand&&xrf.getJointPose){const j=s.hand.get('wrist');if(j)p=xrf.getJointPose(j,rs)}if(!p&&s.gripSpace)p=xrf.getPose(s.gripSpace,rs);if(!p)return null;const t=p.transform.position;return hp.set(t.x,t.y,t.z).applyMatrix4(base.matrix).clone()}
  let talkOn=false;function talkHands(l,r,head){if(!window.MP||!MP.active||!MP.setTalking)return;const mouth=head.clone().add(new THREE.Vector3(0,-.11,-.07)),on=Math.min(l.distanceTo(mouth),r.distanceTo(mouth))<.2;if(on!==talkOn){talkOn=on;MP.setTalking(on);if(on)buzz(srcs().L,.1,20)}}
  function gestures(dt,S,xrf){gest.manual=false;if(!xrf||state!=='ride')return;const rs=renderer.xr.getReferenceSpace(),l=handPos(S.L,xrf,rs),r=handPos(S.R,xrf,rs);if(!l||!r){gest.prev=null;return}
    base.updateMatrix();const head=cam.position.clone().applyMatrix4(base.matrix),y=(l.y+r.y)/2-head.y,kind=STATS.kind;
    talkHands(l,r,head);
    if(kind==='bike'||kind==='scoot'){
      // the resting height of your hands drifts slowly; a quick lift of both hands above it is a manual
      if(gest.base==null)gest.base=y;const up=y-gest.base;if(up<.08)gest.base+=(y-gest.base)*Math.min(1,dt*.8);
      gest.manual=up>.14&&Math.abs(l.y-r.y)<.18}
    if(kind==='ski'&&gest.prev&&dt>0){gest.cool-=dt;
      // forward is -z on the body; a hand sweeping back fast, below the shoulders, is a pole push
      const vl=(l.z-gest.prev.l.z)/dt,vr=(r.z-gest.prev.r.z)/dt,low=y<-.25,sw=Math.max(vl,vr);
      if(low&&sw>1.1&&gest.cool<=0&&P.onGround){gest.cool=.32;gest.pole=.35;const spd=P.v.length(),k=Math.max(0,1-spd/16)*Math.min(1.8,sw*.55)*(vl>.8&&vr>.8?1.3:1);
        const f=spd>1?new THREE.Vector3(P.v.x,0,P.v.z).normalize():new THREE.Vector3(Math.sin(P.yaw),0,Math.cos(P.yaw));P.v.addScaledVector(f,k);buzz(vl>vr?S.L:S.R,.25,30)}}
    gest.prev={l,r}}
  // ---------- ski, board and skate steering with your body: twist your shoulders (hands) and lean (head) into the turn ----------
  const bodyC={x:null,tw:null};
  function bodySteer(dt,S,xrf){if(!xrf||state!=='ride')return null;base.updateMatrix();const head=cam.position.clone().applyMatrix4(base.matrix);
    if(bodyC.x==null)bodyC.x=head.x;bodyC.x+=(head.x-bodyC.x)*Math.min(1,dt*.15); // slowly re-finds your centre
    const lean=(head.x-bodyC.x)/.16;let twist=0;
    const rs=renderer.xr.getReferenceSpace(),l=handPos(S.L,xrf,rs),r=handPos(S.R,xrf,rs);
    // shoulders: measured against your own resting stance, which it learns and slowly follows,
    // so you can stand sideways like on a real snowboard (regular or goofy) without the board turning
    if(l&&r){const dx=r.x-l.x,dz=r.z-l.z;if(Math.hypot(dx,dz)>.15){const raw=-Math.atan2(-dz,dx);if(bodyC.tw==null)bodyC.tw=raw;bodyC.tw+=wrapPi(raw-bodyC.tw)*Math.min(1,dt*.2);twist=wrapPi(raw-bodyC.tw)/.5}}
    return clamp(lean*.6+twist*.7,-1,1)}
  // ---------- trail map panel ----------
  const MAP=panel(1024,1024,1.2,1.2);MAP.m.renderOrder=1003;let mhotP=null,mlast={},mapOn=false,mapT=[],mcur={x:0,z:0},mzoom=1,mhot=null,mrot=0,mctr={x:0,z:0},mscale=1,mapDirty=true;
  function openMap(){mapOn=true;MENU.m.visible=false;MAP.m.position.copy(MENU.m.position);MAP.m.rotation.copy(MENU.m.rotation);MAP.m.visible=true;
    const home=RES.home||{x:0,z:0},pk=PEAKS&&PEAKS[0]||{x:home.x,z:home.z-1};mrot=-Math.PI/2-Math.atan2(pk.z-home.z,pk.x-home.x);
    mapT=[];for(const L of LIFTS){const l=Math.hypot(L.T.x-L.B.x,L.T.z-L.B.z),dx=(L.T.x-L.B.x)/l,dz=(L.T.z-L.B.z)/l;mapT.push({n:'🚡 '+L.name,x:L.B.x,z:L.B.z,go:()=>travel(L.B.x-dx*8,L.B.z-dz*8,Math.atan2(dx,dz))})}
    for(const v of VILLAGES)mapT.push({n:'🏠 '+v.name,x:v.x,z:v.z,go:()=>travel(v.x+20,v.z-80,Math.PI)});
    for(const run of RUNS){const pa=world.paths&&world.paths[run.id];if(!pa)continue;const i=Math.min(5,pa.n-4);mapT.push({n:run.name,diff:run.diff,x:pa.xs[i],z:pa.zs[i],go:()=>travel(pa.xs[i],pa.zs[i],Math.atan2(pa.xs[i+3]-pa.xs[i],pa.zs[i+3]-pa.zs[i]))})}
    const xs=BOUNDARY.map(p=>p[0]),zs=BOUNDARY.map(p=>p[1]);mctr={x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2};
    let ext=0;for(const p of BOUNDARY){const[u,v]=rot(p[0]-mctr.x,p[1]-mctr.z);ext=Math.max(ext,Math.abs(u),Math.abs(v))}mscale=470/ext;mzoom=1;mcur={x:P.p.x,z:P.p.z};mapDirty=true;drawMap()}
  function closeMap(){mapOn=false;MAP.m.visible=false;laser.visible=false;MENU.m.visible=true;buildItems();drawMenu()}
  const rot=(x,z)=>{const c=Math.cos(mrot),s=Math.sin(mrot);return[x*c-z*s,x*s+z*c]};
  const toM=(x,z)=>{const[u,v]=rot(x-mcur.x,z-mcur.z);return[512+u*mscale*mzoom,512+v*mscale*mzoom]};
  function drawMap(){const x=MAP.x;x.clearRect(0,0,1024,1024);x.fillStyle='rgba(236,241,247,.97)';rr(x,4,4,1016,1016,36);x.fill();x.save();rr(x,4,4,1016,1016,36);x.clip();
    x.fillStyle='rgba(205,220,236,1)';x.beginPath();BOUNDARY.forEach((p,i)=>{const[a,b]=toM(p[0],p[1]);i?x.lineTo(a,b):x.moveTo(a,b)});x.closePath();x.fill();
    const C={green:'#2fb24a',blue:'#2d6fd6',black:'#111',double:'#111'};x.lineCap='round';
    RUNS.forEach((run,i)=>{const r=ROUTES[i];if(!r)return;x.strokeStyle=C[run.diff]||'#2d6fd6';x.lineWidth=run.kind==='cat'?3:5;x.setLineDash(run.diff==='double'?[10,7]:[]);x.beginPath();r.forEach((p,k)=>{const[a,b]=toM(p[0],p[1]);k?x.lineTo(a,b):x.moveTo(a,b)});x.stroke()});x.setLineDash([]);
    for(const L of LIFTS){const[a,b]=toM(L.B.x,L.B.z),[c,d]=toM(L.T.x,L.T.z);x.strokeStyle='#e8501a';x.lineWidth=4;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.fillStyle='#e8501a';x.beginPath();x.arc(a,b,6,0,7);x.fill()}
    for(const v of VILLAGES){const[a,b]=toM(v.x,v.z);x.fillStyle='#8a5a2b';x.fillRect(a-10,b-8,20,16)}
    // you
    {const[a,b]=toM(P.p.x,P.p.z),[c,d]=rot(Math.sin(P.yaw),Math.cos(P.yaw));x.fillStyle='#ff5a1f';x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.moveTo(a+c*22,b+d*22);x.lineTo(a-d*11-c*8,b+c*11-d*8);x.lineTo(a+d*11-c*8,b-c*11-d*8);x.closePath();x.stroke();x.fill()}
    // the spot the cursor is over
    let best=null,bd=60/(mscale*mzoom);for(const t of mapT){const d=Math.hypot(t.x-mcur.x,t.z-mcur.z);if(d<bd){bd=d;best=t}}mhot=best;
    x.strokeStyle='#121a26';x.lineWidth=3;x.beginPath();x.arc(512,512,16,0,7);x.moveTo(512,484);x.lineTo(512,500);x.moveTo(512,524);x.lineTo(512,540);x.moveTo(484,512);x.lineTo(500,512);x.moveTo(524,512);x.lineTo(540,512);x.stroke();
    if(mptr){x.fillStyle='#ff5a1f';x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(mptr.px,mptr.py,13,0,7);x.fill();x.stroke()}
    x.restore();x.textAlign='center';x.fillStyle='rgba(14,20,30,.9)';rr(x,40,30,944,70,22);x.fill();x.fillStyle='#fff';x.font='800 38px system-ui,sans-serif';const lbl=mptr?(mhotP?mhotP.n:'Teleport here'):best?best.n:RES.name+' trail map';x.fillText(lbl,512,78,900);
    x.fillStyle='rgba(14,20,30,.85)';rr(x,40,930,944,62,20);x.fill();x.fillStyle='#d6dde8';x.font='600 25px system-ui,sans-serif';x.fillText('Point and pull the trigger to teleport · A: go to the crosshair · sticks: move and zoom · B: back',512,970,920);
    MAP.t.needsUpdate=true;mapDirty=false}
  const fromM=(px,py)=>{const u=(px-512)/(mscale*mzoom),v=(py-512)/(mscale*mzoom),c=Math.cos(mrot),s=Math.sin(mrot);return{x:mcur.x+u*c+v*s,z:mcur.z-u*s+v*c}};
  const laserG=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,-1],3)),laser=new THREE.Line(laserG,new THREE.LineBasicMaterial({color:0xff5a1f,depthTest:false,transparent:true}));laser.renderOrder=1004;laser.frustumCulled=false;laser.visible=false;camera.add(laser);
  let mptr=null;const rq=new THREE.Quaternion(),rd=new THREE.Vector3(),ro=new THREE.Vector3(),pn=new THREE.Vector3(),tq=new THREE.Quaternion();
  // point the right controller at the map: where the beam lands is where you go
  function pointAt(R){mptr=null;laser.visible=false;if(!curX||!R||!R.targetRaySpace)return;const p=curX.getPose(R.targetRaySpace,renderer.xr.getReferenceSpace());if(!p)return;base.updateMatrix();
    const t=p.transform;ro.set(t.position.x,t.position.y,t.position.z).applyMatrix4(base.matrix);rq.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w).premultiply(base.quaternion);rd.set(0,0,-1).applyQuaternion(rq);
    pn.set(0,0,1).applyQuaternion(MAP.m.quaternion);const den=rd.dot(pn);if(Math.abs(den)<1e-4)return;const k=MAP.m.position.clone().sub(ro).dot(pn)/den;if(k<=0)return;
    const hit=ro.clone().addScaledVector(rd,k),loc=hit.clone().sub(MAP.m.position).applyQuaternion(tq.copy(MAP.m.quaternion).invert());
    const px=(loc.x/1.2+.5)*1024,py=(.5-loc.y/1.2)*1024;laser.visible=true;const a=laserG.attributes.position;a.setXYZ(0,ro.x,ro.y,ro.z);a.setXYZ(1,hit.x,hit.y,hit.z);a.needsUpdate=true;
    if(px<0||py<0||px>1024||py>1024)return;mptr={px,py,w:fromM(px,py)}}
  function goTo(w){// snap to a lift, village or run nearby, otherwise land on the spot facing downhill
    let best=null,bd=45/(mscale*mzoom)+15;for(const t of mapT){const d=Math.hypot(t.x-w.x,t.z-w.z);if(d<bd){bd=d;best=t}}
    mapOn=false;MAP.m.visible=false;laser.visible=false;closeMenu();if(best){best.go();return}
    const x=w.x,z=w.z,gx=world.Hbase(x+2,z)-world.Hbase(x-2,z),gz=world.Hbase(x,z+2)-world.Hbase(x,z-2);travel(x,z,Math.atan2(-gx,-gz))}
  function mapInput(dt,L,R,A,B,X,tR,tL,ly,ry,lx){const sp=600/(mscale*mzoom)*dt*2.2;const ix=Math.abs(lx)>.15?lx:0,iy=Math.abs(ly)>.15?ly:0;
    if(ix||iy){const c=Math.cos(-mrot),s=Math.sin(-mrot);mcur.x+=(ix*c-iy*s)*sp;mcur.z+=(ix*s+iy*c)*sp;mapDirty=true}
    if(Math.abs(ry)>.2){mzoom=clamp(mzoom*Math.exp(-ry*dt*1.6),.6,6);mapDirty=true}
    if(mapDirty||Math.random()<.1)drawMap();
    pointAt(R);if(mptr){const pk=mptr;let b=null,bd=45/(mscale*mzoom)+15;for(const t of mapT){const d=Math.hypot(t.x-pk.w.x,t.z-pk.w.z);if(d<bd){bd=d;b=t}}if(b!==mhotP){mhotP=b;mapDirty=true}if(Math.hypot(pk.px-(mlast.px||0),pk.py-(mlast.py||0))>4){mlast=pk;mapDirty=true}}else if(mlast.px!=null){mlast={};mapDirty=true}
    const tg=edge('tR',tR>.6),go=edge('A',A)|edge('X',X)|edge('tL',tL>.6);
    if(tg&&mptr){buzz(R,.35,40);goTo(mptr.w);return}
    if(go||tg){buzz(R,.3,30);goTo(mhot?{x:mhot.x,z:mhot.z}:{x:mcur.x,z:mcur.z});return}
    if(edge('B',B))closeMap();edge('Y',false)}
  const TAGS=new Map();
  function tags(){const live=new Set();if(window.MP&&MP.active&&MP.remotes){for(const[id,r]of MP.remotes){const pl=MP.players&&MP.players[id];if(!pl)continue;live.add(id);let t=TAGS.get(id);
      if(!t||t.name!==pl.name){if(t){scene.remove(t.s);t.s.material.map.dispose()}const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.font='800 52px system-ui,sans-serif';const w=Math.min(500,x.measureText(pl.name).width+40);
        x.fillStyle='rgba(12,18,28,.7)';rr(x,256-w/2,10,w,76,26);x.fill();x.fillStyle=MP.colorOf?MP.colorOf(id):'#fff';x.textAlign='center';x.fillText(pl.name,256,66,480);
        const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true,fog:false}));s.renderOrder=999;scene.add(s);t={s,name:pl.name};TAGS.set(id,t)}
      const root=r.model.root;t.s.visible=root.visible;t.s.position.copy(root.position).y+=2.6;const d=t.s.position.distanceTo(camera.position),k=Math.max(1,d*.045);t.s.scale.set(2.4*k,.45*k,1)}}
    for(const[id,t]of TAGS)if(!live.has(id)||!session){scene.remove(t.s);t.s.material.map.dispose();TAGS.delete(id)}}
  // ---------- hands only (Apple Vision Pro, or Quest with controllers put down) ----------
  // pinch right: go · pinch left: brake · pinch both: jump (and ride a lift when stopped by one) · hold your hands like handlebars to steer
  // look at a button or the map and pinch to press it (gaze and pinch on Vision Pro, point and pinch elsewhere)
  const pinch={left:false,right:false};let handsMode=false,upT=0;
  function hands(){const o={L:null,R:null};if(!session)return o;for(const s of session.inputSources){if(!s.hand)continue;if(s.handedness==='left')o.L=s;else if(s.handedness==='right')o.R=s}return o}
  function handsInput(dt,xrf,Hd){if(!handsMode){handsMode=true;introT=12;hudKey=''}
    fingerPinch(xrf,Hd);const pl=pinch.left||fp.left,pr=pinch.right||fp.right;
    touchInput(xrf,Hd);
    const inMenu=!(state==='ride'||state==='lift'||state==='crash');
    if(inMenu){for(const k of VK)keys[k]=false;AX.steer=0;if(!menuOn||menuState!==state){menuState=state;openMenu()}
      // show where your hand points and light up that item (on Quest you point; on Vision Pro you look)
      const src=Hd.R||Hd.L;if(mapOn){pointAt(src);if(mptr){mlast=mptr;mapDirty=true}if(mapDirty)drawMap()}
      else if(xrf&&src&&src.targetRaySpace){const pose=xrf.getPose(src.targetRaySpace,renderer.xr.getReferenceSpace());laser.visible=false;
        if(pose){const h=rayHit(pose,MENU.m,1.02,1,1024,1000);if(h){const i=itemRects.findIndex(([a,b])=>h.py>=a&&h.py<=b);if(i>=0&&i!==sel){sel=i;drawMenu()}showLaser(pose,MENU.m)}}}
      return}
    if(menuOn)closeMenu();
    // aiming at the menu button on the display
    {const src=Hd.R||Hd.L;laser.visible=false;if(xrf&&src&&src.targetRaySpace&&!pl&&!pr){const pose=xrf.getPose(src.targetRaySpace,renderer.xr.getReferenceSpace());if(pose){const h=rayHit(pose,HUD.m,.78,.274,1024,360);if(h&&h.px>1024-210&&h.py>280)showLaser(pose,HUD.m)}}}
    const both=pl&&pr;
    // hands raised above your head for a moment also opens the menu
    if(xrf){const rs=renderer.xr.getReferenceSpace(),l=handPos(Hd.L,xrf,rs),r=handPos(Hd.R,xrf,rs);base.updateMatrix();const head=cam.position.clone().applyMatrix4(base.matrix);
      if(l&&r&&l.y>head.y+.12&&r.y>head.y+.12){upT+=dt;if(upT>.7){upT=0;if(state==='ride'||state==='lift')pause(true);return}}else upT=0}
    if(state==='lift'){for(const k of VK)keys[k]=false;AX.steer=0;if(edge('hb',both))liftS=1e9;return}
    edge('hb',both);
    let st=0;if(canBars()){const b=barSteer(Hd,xrf);if(b!=null)st=b}else{const b=bodySteer(dt,Hd,xrf);if(b!=null)st=b}AX.steer=st;
    keys.tuck=pr&&!pl;keys.brake=pl&&!pr;keys.jump=both;keys.drift=false;keys.whipL=keys.whipR=false;keys.manual=false;keys.rewind=false;
    if(both&&state==='ride'&&P.v.length()<2){const Lf=nearLift();if(Lf){keys.jump=false;rideLift(Lf)}}
    gestures(dt,Hd,xrf);if(gest.manual)keys.manual=true;if(gest.pole>0){gest.pole-=dt;if(P.v.length()<7)keys.tuck=true}}
  // pinch read straight from the finger joints (thumb tip to index tip), for headsets whose pinch events don't say which hand
  const fp={left:false,right:false},fpPrev={left:false,right:false};let lastAct=0;
  function fingerPinch(xrf,Hd){if(!xrf||!xrf.getJointPose)return;const rs=renderer.xr.getReferenceSpace();
    for(const[side,src]of[['left',Hd.L],['right',Hd.R]]){if(!src||!src.hand){fp[side]=false;continue}const a=src.hand.get('thumb-tip'),b=src.hand.get('index-finger-tip');if(!a||!b)continue;
      const pa=xrf.getJointPose(a,rs),pb=xrf.getJointPose(b,rs);if(!pa||!pb)continue;const d=Math.hypot(pa.transform.position.x-pb.transform.position.x,pa.transform.position.y-pb.transform.position.y,pa.transform.position.z-pb.transform.position.z);
      fp[side]=fp[side]?d<.035:d<.02;
      // a fresh pinch presses whatever that hand is pointing at (menu item, map spot, the menu button)
      if(fp[side]&&!fpPrev[side]&&src.targetRaySpace){const pose=xrf.getPose(src.targetRaySpace,rs);if(pose)press(pose)}fpPrev[side]=fp[side]}}
  function press(pose){const now=performance.now();if(now-lastAct<350)return false;
    if(mapOn){const h=rayHit(pose,MAP.m,1.2,1.2,1024,1024);if(h){lastAct=now;goTo(fromM(h.px,h.py));return true}return false}
    if(menuOn){const h=rayHit(pose,MENU.m,1.02,1,1024,1000);if(h){const i=itemRects.findIndex(([a,b])=>h.py>=a&&h.py<=b);if(i>=0&&items[i]){lastAct=now;sel=i;drawMenu();items[i].f();return true}}return false}
    const h=rayHit(pose,HUD.m,.78,.274,1024,360);if(h&&h.px>1024-210&&h.py>280&&(state==='ride'||state==='lift')){lastAct=now;pause(true);return true}return false}
  // ---------- touch controls for hands: a ☰ button on your left wrist, and poke menu items with a fingertip ----------
  const WB=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#ff5a1f';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.fillStyle='#fff';for(const y of[40,62,84])x.fillRect(32,y,64,9);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const m=new THREE.Mesh(new THREE.CircleGeometry(.03,24),new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,toneMapped:false,fog:false}));m.renderOrder=1005;m.visible=false;camera.add(m);return m})();
  const tipP=new THREE.Vector3();let pokeArm={},wbArm=true;
  function tip(src,xrf,rs){if(!src||!src.hand)return null;const j=src.hand.get('index-finger-tip');if(!j)return null;const p=xrf.getJointPose(j,rs);if(!p)return null;const t=p.transform.position;base.updateMatrix();return tipP.set(t.x,t.y,t.z).applyMatrix4(base.matrix).clone()}
  function touchPanel(pt,mesh,pw,ph,cw,ch){if(!mesh.visible)return null;const loc=pt.clone().sub(mesh.position).applyQuaternion(tq2.copy(mesh.quaternion).invert());
    const px=(loc.x/(pw*mesh.scale.x)+.5)*cw,py=(.5-loc.y/(ph*mesh.scale.y))*ch;return px>=0&&py>=0&&px<=cw&&py<=ch?{px,py,z:loc.z}:null}
  function touchInput(xrf,Hd){if(!xrf||!xrf.getJointPose)return;const rs=renderer.xr.getReferenceSpace(),lw=handPos(Hd.L,xrf,rs),rt=tip(Hd.R,xrf,rs),lt=tip(Hd.L,xrf,rs);
    // the wrist button rides on top of your left wrist while you play
    const riding=state==='ride'||state==='lift';WB.visible=!!(lw&&riding&&!menuOn);
    if(WB.visible){WB.position.copy(lw).add(new THREE.Vector3(0,.07,0));WB.quaternion.copy(cam.quaternion).premultiply(base.quaternion);
      if(rt){const d=rt.distanceTo(WB.position);if(d<.045&&wbArm){wbArm=false;buzz(Hd.R,.3,30);pause(true)}if(d>.08)wbArm=true}}
    // poke the menu or the map with either index finger
    for(const[k,t]of[['L',lt],['R',rt]]){if(!t)continue;let h=null,which=null;if(mapOn){h=touchPanel(t,MAP.m,1.2,1.2,1024,1024);which='map'}else if(menuOn){h=touchPanel(t,MENU.m,1.02,1,1024,1000);which='menu'}
      const inside=h&&Math.abs(h.z)<.025;if(inside&&pokeArm[k]!==false){pokeArm[k]=false;const now=performance.now();if(now-lastAct<350)continue;lastAct=now;
        if(which==='map')goTo(fromM(h.px,h.py));else{const i=itemRects.findIndex(([a,b])=>h.py>=a&&h.py<=b);if(i>=0&&items[i]){sel=i;drawMenu();items[i].f()}}}
      else if(!h||Math.abs(h.z)>.05)pokeArm[k]=true;
      if(h&&which==='menu'&&Math.abs(h.z)<.12){const i=itemRects.findIndex(([a,b])=>h.py>=a&&h.py<=b);if(i>=0&&i!==sel){sel=i;drawMenu()}}}}
  // a pinch or trigger while looking/pointing at a panel presses what's there
  const rq2=new THREE.Quaternion(),rd2=new THREE.Vector3(),ro2=new THREE.Vector3(),pn2=new THREE.Vector3(),tq2=new THREE.Quaternion();
  function rayHit(pose,mesh,pw,ph,cw,ch){if(!mesh.visible)return null;base.updateMatrix();const t=pose.transform;ro2.set(t.position.x,t.position.y,t.position.z).applyMatrix4(base.matrix);
    rq2.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w).premultiply(base.quaternion);rd2.set(0,0,-1).applyQuaternion(rq2);
    mesh.updateMatrix();const q=mesh.quaternion;pn2.set(0,0,1).applyQuaternion(q);const den=rd2.dot(pn2);if(Math.abs(den)<1e-4)return null;const k=mesh.position.clone().sub(ro2).dot(pn2)/den;if(k<=0)return null;
    const loc=ro2.clone().addScaledVector(rd2,k).sub(mesh.position).applyQuaternion(tq2.copy(q).invert()),px=(loc.x/(pw*mesh.scale.x)+.5)*cw,py=(.5-loc.y/(ph*mesh.scale.y))*ch;return px>=0&&py>=0&&px<=cw&&py<=ch?{px,py}:null}
  function showLaser(pose,mesh){const t=pose.transform;ro2.set(t.position.x,t.position.y,t.position.z).applyMatrix4(base.matrix);rq2.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w).premultiply(base.quaternion);rd2.set(0,0,-1).applyQuaternion(rq2);
    pn2.set(0,0,1).applyQuaternion(mesh.quaternion);const den=rd2.dot(pn2),k=Math.abs(den)<1e-4?1:mesh.position.clone().sub(ro2).dot(pn2)/den,a=laserG.attributes.position;a.setXYZ(0,ro2.x,ro2.y,ro2.z);a.setXYZ(1,ro2.x+rd2.x*k,ro2.y+rd2.y*k,ro2.z+rd2.z*k);a.needsUpdate=true;laser.visible=true}
  function onSelect(e){const f=e.frame,src=e.inputSource;if(!f||!src.targetRaySpace||(src.gamepad&&!src.hand))return; // controllers use their own buttons for menusconst pose=f.getPose(src.targetRaySpace,renderer.xr.getReferenceSpace());if(!pose)return;
    press(pose)}
  // ---------- each frame, just before drawing ----------
  function pre(dt,xrf){
    if(!session)return;
    if(xrf&&state!=='ride'&&window.MP&&MP.active){const S=srcs(),rs=renderer.xr.getReferenceSpace(),l=handPos(S.L,xrf,rs),r=handPos(S.R,xrf,rs);if(l&&r){base.updateMatrix();talkHands(l,r,cam.position.clone().applyMatrix4(base.matrix))}}
    tags();
    if(xrf){const p=xrf.getViewerPose(renderer.xr.getReferenceSpace());if(p){const t=p.transform;cam.position.set(t.position.x,t.position.y,t.position.z);cam.quaternion.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);if(needCenter){needCenter=false;recenter();bodyC.x=null;bodyC.tw=null}}}
    // some headsets cut off far depth: keep the sky dome and distant ranges close (they still look infinitely far) and clear to the horizon colour
    sky.scale.setScalar(.12);ranges.scale.setScalar(.15);ranges.position.y=camera.position.y+(ranges.position.y-camera.position.y)*.15;renderer.setClearColor(scene.fog.color,1);
    const riding=state==='ride'||state==='crash'||state==='lift';
    if(!menuOn)HUD.m.visible=riding;
    if(chatT>0)chatT-=dt;if(riding){hudT-=dt;if(hudT<=0){hudT=.1;drawHud()}}
    const spd=state==='ride'?P.v.length():0;
    let want=state==='crash'?.95:vigOn&&state==='ride'?clamp((spd-9)/26,0,.6)+(!P.onGround&&P.airT>.25?.2:0)+Math.min(.25,Math.abs(P.yawV||0)*.08):0;
    vigV+=(want-vigV)*Math.min(1,dt*(want>vigV?6:3));vig.visible=vigV>.01;const k=clamp(vigV,0,1);vig.scale.setScalar(1.7-k*.85);vig.material.opacity=Math.min(1,k*2.2)}

  // ---------- entering and leaving ----------
  let refType='local',lastErr='';
  function fail(m){lastErr=m;try{toast(m)}catch(e){}setTimeout(()=>{try{alert(m)}catch(e){}},300)}
  // if something breaks every frame, show it in the headset (and let the person leave) instead of a black screen
  function err(e){const m=(e&&(e.message||e))+'';if(m===lastErr)return;lastErr=m;console.error(e);if(!session)return;try{const x=HUD.x;x.clearRect(0,0,1024,360);x.fillStyle='rgba(120,20,20,.9)';rr(x,8,8,1008,344,26);x.fill();x.fillStyle='#fff';x.font='700 30px system-ui,sans-serif';x.textAlign='left';wrap(x,'Something went wrong: '+m+' — press the menu or take off the headset and tell Claude this message.',960).slice(0,8).forEach((l,i)=>x.fillText(l,30,56+i*38));HUD.t.needsUpdate=true;HUD.m.visible=true}catch(_){}}
  async function enter(){
    if(session||!navigator.xr)return;
    let s;try{renderer.xr.setFramebufferScaleFactor(QUALITY.high?1:.8);
      s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','hand-tracking']})}catch(e){toast('Could not start VR: '+(e&&e.message||e));return}
    session=s;s.addEventListener('end',onEnd);s.addEventListener('selectstart',e=>{pinch[e.inputSource.handedness]=true});s.addEventListener('selectend',e=>{pinch[e.inputSource.handedness]=false});s.addEventListener('select',onSelect);
    // some headsets (Vision Pro) don't offer every kind of tracking space: use the first one this one supports
    let okRef=null;for(const t of['local','local-floor','viewer']){try{await s.requestReferenceSpace(t);okRef=t;break}catch(e){}}
    renderer.xr.setReferenceSpaceType(okRef||'local');refType=okRef||'local';
    try{await renderer.xr.setSession(s)}catch(e){fail('Could not start VR: '+(e&&e.message||e));try{s.end()}catch(_){}session=null;return}
    try{const rs=renderer.xr.getReferenceSpace();if(rs&&rs.addEventListener)rs.addEventListener('reset',()=>{needCenter=true})}catch(e){}
    try{const bl=s.renderState.baseLayer;if(bl&&'fixedFoveation' in bl)bl.fixedFoveation=1}catch(e){}
    XRON=true;saved.cam=camMode;camMode='fp';try{document.exitPointerLock()}catch(e){}
    LODK=.55;scene.fog.density=scene.fog.density/FOGK*1.8;FOGK=1.8;if(world)world.propAt=null;
    saved.shadow=sun.shadow.mapSize.x;if(saved.shadow>1024){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
    introT=10;needCenter=true;hudKey='';for(const k in prev)prev[k]=true;lastState=state;
    if(state==='paused')pause(false);
  }
  function exit(){if(session)session.end().catch(()=>{})}
  function onEnd(){
    session=null;XRON=false;camMode=saved.cam||camMode;{const fk=QUALITY.ultra?.85:1;scene.fog.density=scene.fog.density/FOGK*fk;FOGK=fk;LODK=QUALITY.ultra?1.35:1}if(world)world.propAt=null;
    if(saved.shadow&&saved.shadow>1024){sun.shadow.mapSize.set(saved.shadow,saved.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
    sky.scale.setScalar(1);ranges.scale.setScalar(1);WB.visible=false;AX.steer=null;for(const k of VK)keys[k]=false;closeMenu();tags();if(window.MP&&MP.setTalking)MP.setTalking(false);HUD.m.visible=false;vig.visible=false;vigV=0;
    if(state==='ride'||state==='lift')pause(true)}

  // ---------- buttons on the title and pause screens ----------
  function hook(){
    const add=(after,id,cls,label,fn)=>{const a=$(after);if(!a||$(id))return;const b=document.createElement('button');b.className=cls;b.id=id;b.textContent=label;b.hidden=true;b.onclick=fn;a.after(b);return b};
    const t=add('optUnits','optVR','chip','Play in VR',()=>{if(!fixedWorld||!fixedWorld.ready){toast('Still loading the mountain');return}const p=enter();startMode('fixed');return p});
    const p=add('resume','pVR','btn alt','Play in VR',()=>{enter()});
    if(navigator.xr&&navigator.xr.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{if(ok){if(t)t.hidden=false;if(p)p.hidden=false}}).catch(()=>{});
  }
  hook();
  return{cam,input,pre,enter,exit,err,get refType(){return refType},buzz(v,ms){if(!session)return;const S=srcs();buzz(S.L,v,ms);buzz(S.R,v,ms)},_test(s){session=s;XRON=!!s;if(s){camMode='fp';LODK=.55}else{XRON=false;LODK=1;AX.steer=null}},get on(){return !!session}};
})();
