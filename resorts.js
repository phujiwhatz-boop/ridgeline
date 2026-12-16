'use strict';
// ================= resorts: every mountain is its own map. Pick one on the title screen; the page reloads with it =================
const RESORT_LIST=[
  {id:'ridgeline',name:'Ridgeline',blurb:'Three villages, a glacier and 23 lifts. The original.'},
  {id:'heavenly',name:'Heavenly',blurb:'The real Heavenly, Lake Tahoe: California and Nevada, 1,000 m of vertical and lake views.'},
  {id:'mammoth',name:'Mammoth Mountain',blurb:'The real Mammoth, California: 25 lifts, 180+ runs and 900 m of vertical to the Top of the Sierra.'},
  {id:'thunder',name:'Thunder Crest',blurb:'Rebuilt: one big peak with 1,280 m of vertical, two bowls and a summit tram. Every run leads back to a lift.'},
  {id:'bearvalley',name:'Bear Valley',blurb:'The real Bear Valley, California: OpenStreetMap runs and lifts on real elevation.'},
  {id:'snowmass',name:'Snowmass',blurb:'The real Snowmass, Colorado: 1,400 m of vertical, 17 lifts and the Cirque, on real elevation.'},
];
// a resort made in the designer shows up as one more mountain
try{const c=JSON.parse(localStorage.getItem('rl2-custom-cur')||'null');if(c&&c.lifts&&c.lifts.length&&c.runs&&c.runs.length)RESORT_LIST.push({id:'custom',name:c.name||'My resort',blurb:'Your own resort, made in the resort designer.'})}catch(e){}
const RES_ID=(()=>{let id=new URLSearchParams(location.search).get('resort');if(!id)try{id=localStorage.getItem('rl2-resort')}catch(e){}
  if(!RESORT_LIST.some(r=>r.id===id))id='ridgeline';try{localStorage.setItem('rl2-resort',id)}catch(e){}return id})();
function switchResort(id){if(id===RES_ID)return;try{localStorage.setItem('rl2-resort',id)}catch(e){}const q=new URLSearchParams(location.search);q.set('resort',id);q.delete('join');location.search=q.toString()}
const N5=perlin(67);
function cirque(x,z,cx,cz,rx,rUp,rDown,depth,dir){const t=dir*(z-cz),r=t>0?rDown:rUp,dx=(x-cx)/rx,dt=t/r,d=dx*dx+dt*dt;return d<1?-depth*(1-d)*(1-d):0}
function inPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,zi]=P[i],[xj,zj]=P[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
// load this resort's map data (runs, lifts, villages...) before the world code
{const v=(document.currentScript&&new URL(document.currentScript.src).searchParams.get('v'))||'0';document.write('<script src="resorts/'+RES_ID+'.js?v='+v+'"><\/script>')}
