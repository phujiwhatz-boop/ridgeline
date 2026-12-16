const fs=require('fs');const RG=require('/home/claude/ridgeline-mp/rungen.js');
const NX=601,NZ=601,X0=-3000,Z0=-3000,ST=10;
const D=new Uint16Array(fs.readFileSync('/tmp/th/dem.u16').buffer.slice(0));const H=new Float32Array(D.length);for(let i=0;i<D.length;i++)H[i]=D[i]/16;
const G={H,nx:NX,nz:NZ,x0:X0,z0:Z0,step:ST};const lifts=require('./lifts.js');
const t0=Date.now();const runs=RG.generate(G,lifts,{perLift:3});console.log('runs',runs.length,(Date.now()-t0)+'ms');
const NAMES={green:['Easy Street','Sunny Side','Lightning Lane','Meadow Run','Lazy Bolt','Cloud Walk','Snowdrift','Kitten','Home Free','Big Sky','Drizzle','Rainbow'],
 blue:['Thunderbird','Static','Ridge Runner','Cumulus','Rolling Thunder','Gale','Twister','Squall','Echo','Downpour','Updraft','Crosswind','Monsoon','Flash'],
 black:['Strikezone','Voltage','The Spine','Wall of Thunder','Hailstone','Shockwave','Tempest','Supercell','Lightning Rod','Afterburn','Fulminate'],
 double:['The Crest','Electric Couloir','Ground Strike','Megavolt','Eye of the Storm','Zeus','Bolt Chute','Thor','The Anvil','Sky Fall']};
const used={green:0,blue:0,black:0,double:0};
const OSMD={green:'easy',blue:'intermediate',black:'advanced',double:'expert'};
const ways=[];
for(const l of lifts)ways.push({a:l.type==='gondola'?'gondola':l.type==='tbar'?'t-bar':l.type==='carpet'?'magic_carpet':'chair_lift',n:l.name,oc:l.type==='chair6'?'6':l.type==='chair4'?'4':l.type==='chair2'?'2':'',p:[...l.B,...l.T],pt:'',d:'',g:'',ar:'',rf:''});
for(const r of runs){const d=r.diff,n=NAMES[d][used[d]++%NAMES[d].length]+(used[d]>NAMES[d].length?' '+(1+Math.floor((used[d]-1)/NAMES[d].length)):'');
  ways.push({a:'',n,pt:'downhill',d:OSMD[d],g:d==='double'?'':'classic',ar:'',oc:'',rf:'',p:r.pts.flat()});
  console.log(n.padEnd(20),d.padEnd(7),'want',r.want.padEnd(7),lifts[r.from].name,'->',lifts[r.to].name,Math.round(r.len)+'m')}
fs.writeFileSync('/tmp/th/osm.json',JSON.stringify({ways,rels:[]}));
