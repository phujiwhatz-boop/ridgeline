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
  const comp=new THREE.ShaderMaterial({uniforms:{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},k:{value:.42},vig:{value:.2},sat:{value:1.08},warm:{value:1}},vertexShader:VS,depthTest:false,depthWrite:false,
    fragmentShader:`uniform sampler2D t,b0,b1,b2;uniform float k,vig,sat,warm;varying vec2 vUv;
vec3 toS(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture2D(t,vUv).rgb*.9;vec3 b=texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.32+texture2D(b2,vUv).rgb*.28;c+=b*k;
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
// split tone: a little cool in the shadows, warm in the highlights (crisp mountain light)
c*=mix(vec3(.96,.99,1.05),vec3(1.03,1.0,.96),smoothstep(.15,.85,l)*warm);
// gentle S-curve for contrast
c=mix(c,c*c*(3.-2.*c),.3);
float v=length((vUv-.5)*vec2(1.25,1.));c*=1.-vig*smoothstep(.35,.85,v);
gl_FragColor=vec4(toS(c),1.);}`});
  function mkRT(w,h,ms){const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType,depthBuffer:ms,stencilBuffer:false};
    if(ms&&renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget){const r=new THREE.WebGLMultisampleRenderTarget(w,h,o);r.samples=4;return r}return new THREE.WebGLRenderTarget(w,h,o)}
  function resize(){const v=new THREE.Vector2();renderer.getDrawingBufferSize(v);const w=Math.max(2,v.x|0),h=Math.max(2,v.y|0);if(ready&&w===W&&h===H)return;W=w;H=h;
    if(rt)rt.dispose();for(const l of lv){l.a.dispose();l.b.dispose()}lv.length=0;rt=mkRT(W,H,true);
    let lw=W,lh=H;for(let i=0;i<3;i++){lw=Math.max(2,lw>>1);lh=Math.max(2,lh>>1);lv.push({a:mkRT(lw,lh,false),b:mkRT(lw,lh,false),w:lw,h:lh})}ready=true}
  function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam)}
  function render(scene,camera){resize();const ac=renderer.autoClear;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
    // bloom: bright pass at half size, then blur and step down twice more
    bright.uniforms.t.value=rt.texture;pass(bright,lv[0].a);
    for(let i=0;i<3;i++){const L=lv[i];if(i>0){copy.uniforms.t.value=lv[i-1].a.texture;pass(copy,L.a)}
      blur.uniforms.t.value=L.a.texture;blur.uniforms.d.value.set(1/L.w,0);pass(blur,L.b);blur.uniforms.t.value=L.b.texture;blur.uniforms.d.value.set(0,1/L.h);pass(blur,L.a)}
    const u=comp.uniforms;u.t.value=rt.texture;u.b0.value=lv[0].a.texture;u.b1.value=lv[1].a.texture;u.b2.value=lv[2].a.texture;pass(comp,null);renderer.autoClear=ac}
  addEventListener('resize',()=>{if(ready)resize()});
  return{render,resize,get on(){return !!QUALITY.ultra}}})();
