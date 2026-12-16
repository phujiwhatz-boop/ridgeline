'use strict';
// ================= resort shuttle bus =================
// A resort can list a shuttle route along its real roads (RES.shuttle.route: [[x,z],...] from the first stop to the second).
// Each end gets a bus shelter and a sign; press Enter there to ride the bus to the other end. Where the road leaves the
// mapped area the ride fades through the drive and picks up where the road comes back in. Space skips the ride.
const SHUT=(()=>{
  let R=null,cum=null,LEN=0,inMap=null,stops=[],bus=null,parked=[],ride=null;const tmpV=new THREE.Vector3(),tmpF=new THREE.Vector3();
  function busGeo(){const P=[],B=(x,y,z,w,h,d,c)=>P.push({g:UNIT_BOX,m:M4(x,y,z,0,0,0,w,h,d),c:C(c)});
    B(0,1.75,0,2.55,2.6,11,0xf2f2ee);B(0,3.12,0,2.35,.18,10.4,0xd8dbe0);B(0,1.15,0,2.57,.34,11.02,0x1f5fbf);B(0,1.52,0,2.57,.08,11.02,0xf2b33d);
    B(0,2.35,-.5,2.58,.95,8.7,0x1b2630);B(0,2.15,5.51,2.3,1.35,.04,0x1b2630);B(0,2.96,5.52,1.6,.26,.04,0xff8a1f);B(0,2.15,-5.51,2.2,.8,.04,0x1b2630);
    B(0,.55,5.55,2.5,.32,.12,0x22252a);B(0,.55,-5.55,2.5,.32,.12,0x22252a);for(const s of[-1,1]){B(s*.95,.95,5.53,.35,.18,.05,0xfff3d6);B(s*1.05,.95,-5.53,.25,.18,.05,0xd02a2a)}
    B(1.285,1.6,4.3,.04,2.1,1.1,0x26313b);B(0,3.25,-3.2,2.1,.12,3.2,0x2b2e33);
    for(const s of[-1,1])for(const z of[3.6,-3.4]){P.push({g:new THREE.CylinderGeometry(.5,.5,.32,16),m:M4(s*1.13,.5,z,0,0,Math.PI/2),c:C(0x151618)},{g:new THREE.CylinderGeometry(.24,.24,.34,10),m:M4(s*1.13,.5,z,0,0,Math.PI/2),c:C(0x9aa0a8)})}
    return mergeParts(P)}
  function shelterGeo(){const P=[],B=(x,y,z,w,h,d,c)=>P.push({g:UNIT_BOX,m:M4(x,y,z,0,0,0,w,h,d),c:C(c)});
    for(const x of[-1.9,1.9])for(const z of[-.7,.7])B(x,1.2,z,.1,2.4,.1,0x3b4048);
    B(0,2.5,0,4.3,.16,1.9,0x2b2e33);B(0,2.6,0,4.2,.08,1.8,0xf4f6f8);B(0,1.3,-.72,3.8,1.9,.05,0x9fb6c8);B(0,.5,-.45,3.2,.08,.45,0x7a4b30);B(0,.25,-.45,3.2,.5,.06,0x3b4048);
    B(2.05,2.1,.85,.6,.6,.06,0x1f5fbf);return mergeParts(P)}
  function at(s,out){s=clamp(s,0,LEN);let i=1;while(i<cum.length-1&&cum[i]<s)i++;const a=R[i-1],b=R[i],t=(s-cum[i-1])/((cum[i]-cum[i-1])||1);
    out.set(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t);out.y=world.Hbase?world.Hbase(out.x,out.z):world.H(out.x,out.z);return Math.atan2(b[0]-a[0],b[1]-a[1])}
  function init(){R=null;stops=[];ride=null;if(bus&&bus.parent)bus.parent.remove(bus);parked.forEach(m=>m.parent&&m.parent.remove(m));parked=[];
    if(!RES.shuttle||!world||!world.group)return;R=RES.shuttle.route;cum=[0];for(let i=1;i<R.length;i++)cum.push(cum[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));LEN=cum[cum.length-1];
    const X0=FX.x0+25,X1=FX.x0+(FX.nx-1)*FX.res-25,Z0=FX.z0+25,Z1=FX.z0+(FX.nz-1)*FX.res-25;inMap=s=>{const p=tmpV;at(s,p);return p.x>X0&&p.x<X1&&p.z>Z0&&p.z<Z1};
    const bg=busGeo(),sg=shelterGeo(),G=world.group;
    [0,LEN].forEach((s,k)=>{const p=new THREE.Vector3(),yaw=at(s,p),nx=Math.cos(yaw),nz=-Math.sin(yaw);
      // the shelter goes on the side of the road nearer the snow you arrive from (runs at the first stop, the lodge at the second)
      const ref=k===0?(RES.shuttle.from||{x:p.x-nx,z:p.z-nz}):(RES.home||{x:p.x,z:p.z});const sd=((ref.x-p.x)*nx+(ref.z-p.z)*nz)>=0?1:-1;
      const sx=p.x+nx*sd*7.5,sz=p.z+nz*sd*7.5,sy=world.foot?world.foot(sx,sz,yaw,4.5,2).lo:world.Hbase(sx,sz);
      const m=new THREE.Mesh(sg,bldMat);m.position.set(sx,sy,sz);m.rotation.y=yaw+(sd>0?Math.PI/2:-Math.PI/2);m.castShadow=m.receiveShadow=true;G.add(m);parked.push(m);
      const to=RES.shuttle.stops[1-k],sign=makeSign(RES.shuttle.stops[k],'none','Shuttle to '+to+' · press Enter');const gx=sx+Math.sin(yaw)*4.5,gz=sz+Math.cos(yaw)*4.5;
      sign.rotation.y=m.rotation.y+Math.PI;sign.position.set(gx,world.signY?world.signY(gx,gz,sign.rotation.y,1):world.Hbase(gx,gz),gz);G.add(sign);parked.push(sign);
      const b=new THREE.Mesh(bg,vcSmooth);b.castShadow=true;b.receiveShadow=true;const bs=k===0?14:LEN-14;const bp=new THREE.Vector3(),by=at(bs,bp);b.position.copy(bp);b.rotation.y=by+(k===0?0:Math.PI);G.add(b);parked.push(b);
      world.buildings.push({x:sx,z:sz,r:2.6});
      const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=sx+fx*7+nx*sd*2,ez=sz+fz*7+nz*sd*2,face=k===1&&RES.home?Math.atan2(RES.home.x-ex,RES.home.z-ez):Math.atan2(nx*sd,nz*sd);
      stops.push({k,s,x:sx,z:sz,ex,ez,eyaw:face,name:RES.shuttle.stops[k],to,bus:b})});
    bus=new THREE.Mesh(bg,vcSmooth);bus.castShadow=true;bus.visible=false;G.add(bus)}
  function near(){if(!R||mode!=='fixed'||state!=='ride'||!P.onGround||P.v.length()>9)return null;for(const s of stops)if(Math.hypot(P.p.x-s.x,P.p.z-s.z)<22)return s;return null}
  function board(st){if(!st)return;const rev=st.k===1;ride={rev,s:0,v:0,from:st,to:stops[1-st.k],fade:0,jump:0};state='shuttle';tracks.cut();P.v.set(0,0,0);
    st.bus.visible=false;bus.visible=true;$('prompt').textContent=RES.shuttle.name+' to '+st.to+' · Space to skip · look around with the mouse';$('prompt').classList.add('on');
    let fd=$('shutFade');if(!fd){fd=document.createElement('div');fd.id='shutFade';fd.style.cssText='position:fixed;inset:0;background:#05070a;opacity:0;pointer-events:none;z-index:40;display:flex;align-items:center;justify-content:center;color:#fff;font:600 18px/1.3 inherit;letter-spacing:.02em;transition:opacity .45s';document.body.append(fd)}}
  // route distance in the direction of travel
  const sOf=d=>ride.rev?LEN-d:d;
  function step(dt){if(!ride)return;const left=LEN-ride.s,cruise=20;const tv=Math.min(cruise,Math.sqrt(Math.max(0,left-8))*1.6+1.5);ride.v+=clamp(tv-ride.v,-6*dt,3.5*dt);ride.s+=ride.v*dt;
    // off the mapped area: fade through to where the road comes back
    const fd=$('shutFade');
    if(!ride.jump&&ride.s<LEN-20&&!inMap(sOf(ride.s))){ride.jump=1;fd.textContent=ride.rev?'Mount Reba Road · Highway 4 · into the village':'Highway 4 · Mount Reba Road · up to the lodge';fd.style.opacity=1;ride.hold=1.4}
    if(ride.jump){ride.hold-=dt;ride.v=Math.min(ride.v,cruise);if(ride.hold<=.6&&ride.jump===1){let s=ride.s;while(s<LEN&&!inMap(sOf(s)))s+=10;ride.s=Math.min(LEN-30,s+5);ride.jump=2}if(ride.hold<=0){fd.style.opacity=0;ride.jump=0}}
    const s=sOf(ride.s);let yaw=at(s,tmpV);if(ride.rev)yaw+=Math.PI;const p=tmpV;at(sOf(ride.s+5),tmpF);const pitch=Math.atan2(tmpF.y-p.y,5);
    bus.position.copy(p);bus.rotation.set(0,yaw,0);bus.rotateX(-pitch);P.p.set(p.x,p.y+1.6,p.z);P.yaw=yaw;
    if(ride.s>=LEN-.5)arrive()}
  function arrive(){if(!ride)return;const to=ride.to;bus.visible=false;to.bus.visible=true;ride.from.bus.visible=true;$('prompt').classList.remove('on');const fd=$('shutFade');if(fd)fd.style.opacity=0;
    const wasRev=ride.rev;ride=null;placeAt(to.ex,to.ez,to.eyaw,0);state='ride';flash(.35);if(!wasRev&&typeof challenge==='function')challenge('bv:shuttle')}
  function skip(){if(ride)ride.s=LEN}
  let look=0,lookP=0;
  function cam(dt){const fw=tmpF.set(Math.sin(P.yaw),0,Math.cos(P.yaw));look+=(((keys.right?1:0)-(keys.left?1:0))*1.2-look)*Math.min(1,dt*3);
    cockpit.root.visible=false;rider.root.visible=false;
    if(camMode==='chase'){const cp=tmpV.copy(bus.position).addScaledVector(fw,-15).add(new THREE.Vector3(0,6,0));chasePos.lerp(cp,1-Math.exp(-dt*4));camera.position.copy(chasePos);camera.up.set(0,1,0);camera.lookAt(bus.position.x+fw.x*6,bus.position.y+2,bus.position.z+fw.z*6)}
    else{const ca=Math.cos(look),sa=Math.sin(look),d=new THREE.Vector3(fw.x*ca+fw.z*sa,-.06,-fw.x*sa+fw.z*ca);camera.position.copy(bus.position).addScaledVector(fw,4.6).add(new THREE.Vector3(Math.cos(P.yaw)*-.5,2.25,-Math.sin(P.yaw)*-.5));
      camera.up.set(0,1,0);camera.lookAt(camera.position.clone().add(d));bus.visible=false}
    if(camMode==='chase')bus.visible=true;mouseLook(dt);fovTo(70,dt)}
  return{init,near,board,step,cam,skip,get on(){return !!R}}})();
