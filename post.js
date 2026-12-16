'use strict';
// ================= Ultra graphics: post-processing (MSAA HDR buffer, bloom, colour grade, vignette) =================
// The scene is drawn into an off-screen buffer, bright parts (sun glints, the sun, sky glare) bleed softly into a
// three-level bloom, then a final pass grades the colour and converts to the screen. Not used in VR.
const POST=(()=>{
  let ready=false,W=0,H=0,rt=null;const lv=[];
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bright=new THREE.ShaderMaterial({uniforms:{t:{value:null},th:{value:.9}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(th,th+.35,l),1.);}'});
  // 9-tap gaussian along one direction
  const blur=new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 s=texture2D(t,vUv).rgb*.227;s+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;s+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(s,1.);}'});
  const copy=new THREE.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:'uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);}'});
  const comp=new THREE.ShaderMaterial({uniforms:{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},gr:{value:null},grk:{value:0},ao:{value:null},dbg:{value:0},k:{value:.42},vig:{value:.2},sat:{value:1.08},warm:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`uniform sampler2D t,b0,b1,b2,gr,ao;uniform float k,vig,sat,warm,grk,dbg;varying vec2 vUv;
vec3 toS(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,vUv).rgb*.9;float o=texture2D(ao,vUv).r;c*=mix(vec3(1.),mix(vec3(.62,.68,.8),vec3(1.),o),.85);vec3 b=texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.32+texture2D(b2,vUv).rgb*.28;c+=b*k;c+=texture2D(gr,vUv).rgb*grk;
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
// split tone: a little cool in the shadows, warm in the highlights (crisp mountain light)
c*=mix(vec3(.96,.99,1.05),vec3(1.03,1.0,.96),smoothstep(.15,.85,l)*warm);
// gentle S-curve for contrast
{vec3 cl=clamp(c,0.,1.);c=mix(c,cl*cl*(3.-2.*cl)+max(c-1.,0.),.3);}
float v=length((vUv-.5)*vec2(1.25,1.));c*=1.-vig*smoothstep(.35,.85,v);
gl_FragColor=vec4(toS(c),1.);if(dbg>.5)gl_FragColor=vec4(vec3(texture2D(ao,vUv).r),1.);}`});
  // one extra half-size depth pass feeds two effects:
  //  - ambient occlusion: corners, the base of trees, buildings and towers, under the bike get soft contact shadow
  //  - god rays: where the depth is sky, a glow around the sun is smeared outward, so trees and ridges cut shafts of light
  const depthMat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});const sunPos=new THREE.Vector3(),sunNdc=new THREE.Vector3();
  let dRT=null,aoA=null,aoB=null,occ=null,ray=null;
  const aoMat=new THREE.ShaderMaterial({uniforms:{d:{value:null},res:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},th:{value:new THREE.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`#include <packing>
uniform sampler2D d;uniform vec2 res,nf,th;varying vec2 vUv;
vec3 vp(vec2 uv){float z=unpackRGBAToDepth(texture2D(d,uv));float vz=perspectiveDepthToViewZ(z,nf.x,nf.y);return vec3((uv*2.-1.)*th*-vz,vz);}
void main(){float z0=unpackRGBAToDepth(texture2D(d,vUv));if(z0>.9999){gl_FragColor=vec4(1.);return;}
vec3 P=vp(vUv);vec2 px=1./res;vec3 dx=vp(vUv+vec2(px.x,0.))-P,dx2=P-vp(vUv-vec2(px.x,0.)),dy=vp(vUv+vec2(0.,px.y))-P,dy2=P-vp(vUv-vec2(0.,px.y));
if(dot(dx2,dx2)<dot(dx,dx))dx=dx2;if(dot(dy2,dy2)<dot(dy,dy))dy=dy2;vec3 N=normalize(cross(dx,dy));
float R=1.1,rp=clamp(R*res.y*.5/th.y/-P.z,2.,70.);float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832,ao=0.;
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float ang=a+float(i)*2.399;vec2 o=vec2(cos(ang),sin(ang))*rp*f*px;vec3 S=vp(vUv+o)-P;float l2=dot(S,S);
  ao+=max(dot(N,S)/sqrt(l2+1e-4)-.12,0.)*(1./(1.+l2/(R*R)));}
ao=1.-ao/12.*2.;ao=mix(1.,clamp(ao,0.,1.),1.-smoothstep(35.,110.,-P.z));gl_FragColor=vec4(vec3(ao),1.);}`});
  const occMat=new THREE.ShaderMaterial({uniforms:{d:{value:null},c:{value:new THREE.Vector2()},asp:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`#include <packing>
uniform sampler2D d;uniform vec2 c;uniform float asp;varying vec2 vUv;
void main(){float sky=step(.99995,unpackRGBAToDepth(texture2D(d,vUv)));vec2 q=(vUv-c)*vec2(asp,1.);float r=length(q);
gl_FragColor=vec4(vec3(1.,.9,.74)*sky*(exp(-r*r*60.)*.85+smoothstep(.035,.02,r)*2.),1.);}`});
  const rays=new THREE.ShaderMaterial({uniforms:{t:{value:null},c:{value:new THREE.Vector2(.5,.5)}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D t;uniform vec2 c;varying vec2 vUv;void main(){vec2 d=(vUv-c)*(1./48.)*.92;vec2 p=vUv;float w=1.;vec3 s=vec3(0.);for(int i=0;i<48;i++){s+=texture2D(t,p).rgb*w;w*=.955;p-=d;}gl_FragColor=vec4(s/18.,1.);}'});
  const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1,THREE.RGBAFormat);white.needsUpdate=true;
  function mkRT(w,h,ms){const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType,depthBuffer:ms,stencilBuffer:false};
    if(ms&&renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget){const r=new THREE.WebGLMultisampleRenderTarget(w,h,o);r.samples=4;return r}return new THREE.WebGLRenderTarget(w,h,o)}
  function resize(){const v=new THREE.Vector2();renderer.getDrawingBufferSize(v);const w=Math.max(2,v.x|0),h=Math.max(2,v.y|0);if(ready&&w===W&&h===H)return;W=w;H=h;
    if(rt)rt.dispose();for(const l of lv){l.a.dispose();l.b.dispose()}lv.length=0;rt=mkRT(W,H,true);
    let lw=W,lh=H;for(let i=0;i<3;i++){lw=Math.max(2,lw>>1);lh=Math.max(2,lh>>1);lv.push({a:mkRT(lw,lh,false),b:mkRT(lw,lh,false),w:lw,h:lh})}
    for(const r of [dRT,aoA,aoB,occ,ray])if(r)r.dispose();const hw=Math.max(2,W>>1),hh=Math.max(2,H>>1),qw=Math.max(2,W>>2),qh=Math.max(2,H>>2);
    dRT=new THREE.WebGLRenderTarget(hw,hh,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true,stencilBuffer:false});
    const lo={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false};aoA=new THREE.WebGLRenderTarget(hw,hh,lo);aoB=new THREE.WebGLRenderTarget(hw,hh,lo);
    occ=mkRT(qw,qh,false);ray=mkRT(qw,qh,false);ready=true}
  function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam)}
  function render(scene,camera){resize();const ac=renderer.autoClear;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
    // bloom: bright pass at half size, then blur and step down twice more
    bright.uniforms.t.value=rt.texture;pass(bright,lv[0].a);
    for(let i=0;i<3;i++){const L=lv[i];if(i>0){copy.uniforms.t.value=lv[i-1].a.texture;pass(copy,L.a)}
      blur.uniforms.t.value=L.a.texture;blur.uniforms.d.value.set(1/L.w,0);pass(blur,L.b);blur.uniforms.t.value=L.b.texture;blur.uniforms.d.value.set(0,1/L.h);pass(blur,L.a)}
    // depth pass (half size) with the sky dome hidden so the sky reads as 'far'
    const skv=typeof sky!=='undefined'?sky.visible:true,bg=renderer.getClearColor(new THREE.Color()),ba=renderer.getClearAlpha(),sau=renderer.shadowMap.autoUpdate,so=scene.overrideMaterial;
    if(typeof sky!=='undefined')sky.visible=false;scene.overrideMaterial=depthMat;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0xffffff,1);
    renderer.setRenderTarget(dRT);renderer.clear();renderer.render(scene,camera);
    scene.overrideMaterial=so;if(typeof sky!=='undefined')sky.visible=skv;renderer.shadowMap.autoUpdate=sau;renderer.setClearColor(bg,ba);
    let aoOn=api.ao;if(aoOn){const th=Math.tan(camera.fov*Math.PI/360);const au=aoMat.uniforms;au.d.value=dRT.texture;au.res.value.set(dRT.width,dRT.height);au.nf.value.set(camera.near,camera.far);au.th.value.set(th*camera.aspect,th);
      pass(aoMat,aoA);blur.uniforms.t.value=aoA.texture;blur.uniforms.d.value.set(1.2/aoA.width,0);pass(blur,aoB);blur.uniforms.t.value=aoB.texture;blur.uniforms.d.value.set(0,1.2/aoA.height);pass(blur,aoA)}
    // god rays when the sun is in front of the camera (fade as it leaves the screen)
    let grk=0;sunPos.copy(camera.position).addScaledVector(SUN,5000);sunNdc.copy(sunPos).project(camera);
    const fwd=camera.getWorldDirection(new THREE.Vector3()).dot(SUN);
    if(fwd>.05&&api.rays>.02){const off=Math.max(Math.abs(sunNdc.x),Math.abs(sunNdc.y));grk=.42*api.rays*Math.min(1,fwd*3)*(1-Math.min(1,Math.max(0,(off-1)/1.2)));}
    if(grk>0){const ou=occMat.uniforms;ou.d.value=dRT.texture;ou.c.value.set(sunNdc.x*.5+.5,sunNdc.y*.5+.5);ou.asp.value=camera.aspect;pass(occMat,occ);
      rays.uniforms.t.value=occ.texture;rays.uniforms.c.value.copy(ou.c.value);pass(rays,ray)}
    comp.uniforms.gr.value=ray.texture;comp.uniforms.grk.value=grk;comp.uniforms.ao.value=aoOn?aoA.texture:white;comp.uniforms.dbg.value=api.dbg?1:0;
    const u=comp.uniforms;u.t.value=rt.texture;u.b0.value=lv[0].a.texture;u.b1.value=lv[1].a.texture;u.b2.value=lv[2].a.texture;pass(comp,null);renderer.autoClear=ac}
  addEventListener('resize',()=>{if(ready)resize()});
  const api={render,resize,rays:1,ao:true,get on(){return !!QUALITY.ultra}};return api})();
