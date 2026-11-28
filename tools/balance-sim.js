// Headless balance sim. Usage: node tools/balance-sim.js [index.html] [policy: tend|accept|neglect] [years] [stock seed]
// tend = accept bookings, feed, repair fence, chase poachers. stock = tend, plus net the lake on day 1 and buy 2 Singles + 2 Doubles packs. accept = only accept bookings. neglect = nothing, feeding off.
const fs=require('fs');
function load(file){
  const src=fs.readFileSync(file,'utf8');
  const a=src.indexOf('<script>')+8,b=src.indexOf('/* ================= VIEW');
  const code=src.slice(a,b)+'\nreturn {Sim,consts:{AER,FEED,YEAR,SEASON_LEN}};}';
  const fn=new Function('document','localStorage','window',code);
  return fn({getElementById:()=>null},{getItem:()=>null,setItem:()=>{}},{});
}


const [file='index.html',policy='tend',years='4',seedArg]=process.argv.slice(2);
const {Sim}=load(file);
Sim.s=Sim.fresh();Sim.s.stockSeed=seedArg?+seedArg:1;Sim.initStock(Sim.s);Sim.gen(Sim.s.seed);
const s=Sim.s;
// build 6 swims
for(const t of Sim.map){if(s.swims.length>=6)break;if(Sim.canPlace(t.x,t.y).ok)Sim.place(t.x,t.y)}
const tend=policy==='tend'||policy==='tendAer'||policy==='stock';
if(policy==='stock'){Sim.net();for(const p of ['singles','singles','doubles','doubles'])Sim.buy(p)}
const out=[];let o2dead=0,nets=0,otter=0,poached=0;
for(let d=0;d<years*120;d++){
  for(let h=0;h<24;h++){const ev=Sim.advance(60);
    for(const e of ev){if(e.t==='o2dead')o2dead+=e.n;if(e.t==='otterKill')otter++;if(e.t==='poached')poached+=e.taken.length;if(e.t==='raidStart'&&tend)Sim.chase()}
    if(tend||policy==='accept'){for(const q of [...s.requests])Sim.accept(q.id)}
  }
  if(tend){for(let i=0;i<16;i++)if(s.fence[i]<40)Sim.repair(i);
    if(policy==='tendAer'&&s.aer.n<1&&s.money>600)Sim.buyAer();}
  if(policy==='neglect'&&d===0)s.feed=0;
  if((d+1)%30===0){const dt=Sim.date();out.push(`Y${dt.yr} ${['Sp','Su','Au','Wi'][(dt.si+3)%4]} £${Math.round(s.money)} rep ${s.rep.toFixed(0)} fish ${s.fish.length} known ${Sim.known?Sim.known().length:s.fish.length} big ${Math.max(0,...s.fish.map(f=>f.lb)).toFixed(1)} o2dead ${o2dead}`)}
}
console.log(out.join('\n'));
console.log('otter',otter,'poached',poached,'stats',JSON.stringify(s.stats));
