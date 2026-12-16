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
  const comp=new THREE.ShaderMaterial({uniforms:{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},gr:{value:null},grk:{value:0},k:{value:.42},vig:{value:.2},sat:{value:1.08},warm:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`uniform sampler2D t,b0,b1,b2,gr;uniform float k,vig,sat,warm,grk;varying vec2 vUv;
vec3 toS(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,vUv).rgb*.9;vec3 b=texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.32+texture2D(b2,vUv).rgb*.28;c+=b*k;c+=texture2D(gr,vUv).rgb*grk;
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
// split tone: a little cool in the shadows, warm in the highlights (crisp mountain light)
c*=mix(vec3(.96,.99,1.05),vec3(1.03,1.0,.96),smoothstep(.15,.85,l)*warm);
// gentle S-curve for contrast
{vec3 cl=clamp(c,0.,1.);c=mix(c,cl*cl*(3.-2.*cl)+max(c-1.,0.),.3);}
float v=length((vUv-.5)*vec2(1.25,1.));c*=1.-vig*smoothstep(.35,.85,v);
gl_FragColor=vec4(toS(c),1.);}`});
  // god rays: the scene drawn black at quarter size with only a glowing sun behind it, then smeared outward from the sun
  const black=new THREE.MeshBasicMaterial({color:0,fog:false}),sunSc=new THREE.Scene(),sunPos=new THREE.Vector3(),sunNdc=new THREE.Vector3();
  const sunQ=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({depthWrite:false,transparent:false,fog:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float g=exp(-r*r*5.)*.85+smoothstep(.09,.06,r)*2.;gl_FragColor=vec4(vec3(1.,.9,.74)*g,1.);}'}));
  sunQ.frustumCulled=false;sunSc.add(sunQ);let occ=null,ray=null;
  const rays=new THREE.ShaderMaterial({uniforms:{t:{value:null},c:{value:new THREE.Vector2(.5,.5)}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D t;uniform vec2 c;varying vec2 vUv;void main(){vec2 d=(vUv-c)*(1./48.)*.92;vec2 p=vUv;float w=1.;vec3 s=vec3(0.);for(int i=0;i<48;i++){s+=texture2D(t,p).rgb*w;w*=.955;p-=d;}gl_FragColor=vec4(s/18.,1.);}'});
  function mkRT(w,h,ms){const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType,depthBuffer:ms,stencilBuffer:false};
    if(ms&&renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget){const r=new THREE.WebGLMultisampleRenderTarget(w,h,o);r.samples=4;return r}return new THREE.WebGLRenderTarget(w,h,o)}
  function resize(){const v=new THREE.Vector2();renderer.getDrawingBufferSize(v);const w=Math.max(2,v.x|0),h=Math.max(2,v.y|0);if(ready&&w===W&&h===H)return;W=w;H=h;
    if(rt)rt.dispose();for(const l of lv){l.a.dispose();l.b.dispose()}lv.length=0;rt=mkRT(W,H,true);
    let lw=W,lh=H;for(let i=0;i<3;i++){lw=Math.max(2,lw>>1);lh=Math.max(2,lh>>1);lv.push({a:mkRT(lw,lh,false),b:mkRT(lw,lh,false),w:lw,h:lh})}
    if(occ)occ.dispose();if(ray)ray.dispose();occ=new THREE.WebGLRenderTarget(Math.max(2,W>>2),Math.max(2,H>>2),{depthBuffer:true,stencilBuffer:false});ray=mkRT(Math.max(2,W>>2),Math.max(2,H>>2),false);ready=true}
  function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam)}
  function render(scene,camera){resize();const ac=renderer.autoClear;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
    // bloom: bright pass at half size, then blur and step down twice more
    bright.uniforms.t.value=rt.texture;pass(bright,lv[0].a);
    for(let i=0;i<3;i++){const L=lv[i];if(i>0){copy.uniforms.t.value=lv[i-1].a.texture;pass(copy,L.a)}
      blur.uniforms.t.value=L.a.texture;blur.uniforms.d.value.set(1/L.w,0);pass(blur,L.b);blur.uniforms.t.value=L.b.texture;blur.uniforms.d.value.set(0,1/L.h);pass(blur,L.a)}
    // god rays when the sun is in front of the camera (fade as it leaves the screen)
    let grk=0;sunPos.copy(camera.position).addScaledVector(SUN,5000);sunNdc.copy(sunPos).project(camera);
    const fwd=camera.getWorldDirection(new THREE.Vector3()).dot(SUN);
    if(fwd>.05&&api.rays>.02){const off=Math.max(Math.abs(sunNdc.x),Math.abs(sunNdc.y));grk=.42*api.rays*Math.min(1,fwd*3)*(1-Math.min(1,Math.max(0,(off-1)/1.2)));}
    if(grk>0){const sv=scene.overrideMaterial,skv=typeof sky!=='undefined'?sky.visible:true,bg=renderer.getClearColor(new THREE.Color()),ba=renderer.getClearAlpha();
      if(typeof sky!=='undefined')sky.visible=false;scene.overrideMaterial=black;renderer.setClearColor(0,1);renderer.setRenderTarget(occ);renderer.clear();
      const tm=renderer.toneMapping,sau=renderer.shadowMap.autoUpdate;renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.autoUpdate=false;renderer.render(scene,camera);renderer.shadowMap.autoUpdate=sau;scene.overrideMaterial=sv;if(typeof sky!=='undefined')sky.visible=skv;
      sunQ.position.copy(sunPos);sunQ.quaternion.copy(camera.quaternion);sunQ.scale.setScalar(2600);renderer.autoClear=false;renderer.render(sunSc,camera);renderer.autoClear=true;
      renderer.toneMapping=tm;renderer.setClearColor(bg,ba);
      rays.uniforms.t.value=occ.texture;rays.uniforms.c.value.set(sunNdc.x*.5+.5,sunNdc.y*.5+.5);pass(rays,ray)}
    comp.uniforms.gr.value=ray.texture;comp.uniforms.grk.value=grk;
    const u=comp.uniforms;u.t.value=rt.texture;u.b0.value=lv[0].a.texture;u.b1.value=lv[1].a.texture;u.b2.value=lv[2].a.texture;pass(comp,null);renderer.autoClear=ac}
  addEventListener('resize',()=>{if(ready)resize()});
  const api={render,resize,rays:1,get on(){return !!QUALITY.ultra}};return api})();
