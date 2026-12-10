const dir=process.argv[2];
global.window={}; require(dir+'/site/nikke_data.js'); const E=require(dir+'/site/engine.js');
const D=window.NIKKE_DATA; E.load(D);
const S=require(dir+'/data/synergy.json');
const opts={mine:{cube:'none'},theirs:{cube:'none'}};
const team=k=>S.teams[k].ids.map(id=>id?E.get(id):null);
const out=[];
for(const [k,v] of Object.entries(S.results)){const [a,b]=k.split('>');const ev=E.evaluate(team(a),team(b),opts);out.push({a,b,r:v.r,adv:ev.adv,m:ev.m});}
require('fs').writeFileSync(dir+'/data/pairs.json',JSON.stringify(out));
