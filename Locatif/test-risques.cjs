'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci','investment','flux','accueil','project-compare'])require('./'+k);
const samples=require('./catalogue-38230.json').projects;
const find=code=>structuredClone(samples.find(s=>s.name.startsWith(code)));
const near=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<.005,x+' / '+y);
const risk=(d,id=d.strategy)=>Accueil.limits(Accueil.project(d.p,d,id),d,id);
test('Huit couples de plafonds et pics calculés indépendamment, frais acquéreur inclus',()=>{
 const data={P1:[86900,null,10100.63],P2:[109355,101097,195.78],P3:[108701,100107,197.64],P4:[125967,116316,203.5],
  C1:[89755,83140,186.67],C2:[92194,85375,187.8],C3:[109027,100848,195.34],C4:[127879,118068,204.39]};
 for(const [code,[avg,max,peak]] of Object.entries(data)){
  const d=find(code),a=risk(d),b=ProjectCompare.row(d,{budget:150,metric:'month'});
  assert.equal(a.mean.total,avg);assert.equal(a.month.total??null,max);
  assert.equal(b.target,max);assert.equal(b.other,avg);
  near(a.atMean.peak.value,peak);
  assert.equal(a.atMean.over,code==='P1'?13:144);
  assert.equal(a.now.over,300);
  if(max!==null){assert.equal(a.difference,avg-max);assert.ok(a.month.at<=150.0000001)}
 }
});
test('Travaux en janvier, effets de la réserve et revente anticipée',()=>{
 const d=find('P1'),r=risk(d);
 assert.equal(r.now.peak.date,2033);assert.equal(r.now.peak.month,1);
 near(r.now.peak.value,10286.08);near(r.now.peak.works,10000);
 d.p.maintenancePaid=false;
 const b=risk(d);
 near(b.now.peak.works,10000-72*80);
 d.sale.selected=6;
 const c=risk(d);
 assert.ok(c.month.total>0);assert.equal(c.now.months,72);
 assert.equal(c.now.peak.works,0);
 d.sale.selected=30;d.p.term=20;
 const e=risk(d);
 assert.equal(e.now.months,360);assert.equal(e.now.meanMonths,240);
});
test('Les deux plafonds sont compatibles au dernier euro dans les six stratégies et avec honoraires indexés',()=>{
 const d=find('C3');
 d.p.rules.indexedAgency=true;
 d.sciLoan={down:20000,term:20,insurance:32,rate:2.9,fees:3200};
 for(let id=0;id<6;id++){
  const a=Accueil.project(d.p,d,id),r=Accueil.limits(a,d,id);
  for(const key of ['mean','month']){
   const q=r[key];
   assert.ok(q.price>0,q.error);
   const v=n=>Accueil.effort(Accueil.project(Engine.atPrice(a.p,n),d,id),key,d.budget);
   near(q.total,q.price+Math.round(q.price*9000/210000*100)/100);
   assert.ok(v(q.price)<=150.0000001);
   assert.ok(v(q.price+1)>150);
  }
  assert.ok(r.atMean.peak.value>=r.atMean.mean-.005);
 }
});
test('Variantes de C2 indépendantes, mêmes résultats que la contre-expertise du catalogue',()=>{
 const d=find('C2'),copy=structuredClone(d);
 const {base,rows}=Accueil.sensitivity(d.p,d,0);
 const map=Object.fromEntries(rows.map(v=>[v.key,v]));
 assert.deepEqual(d,copy);
 near(base.effort,552.04);near(map.maintenance.effort,569);near(map.maintenance.gain,6200.19);
 near(map.rent.effort,601.72);near(map.management.effort,588.18);
 near(map.sale.change,0);near(map.sale.changeGain,-8495);
 d.furnished={premium:100};
 const expense=Accueil.sensitivity(d.p,d,2).rows[0];
 const v=Accueil.project({...d.p,rent:575},d,2);
 near(expense.gain,v.gain);
});
test('Un scénario indisponible garde le risque actuel et le diagnostic',()=>{
 const d=find('P4');
 d.budget=-100;
 const a=risk(d,5);
 assert.match(a.month.error,/fin d’année/);
 assert.equal(a.month.total,undefined);
 d.p={...Engine.base,rules:Engine.rules(),mode:'offer',offer:0};
 const v=risk(d,0);
 assert.match(v.mean.error,/prêt simulé/);assert.equal(v.atMean,null);
 assert.ok(Number.isFinite(v.now.peak.value));
});
