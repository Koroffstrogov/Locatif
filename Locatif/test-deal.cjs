const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['engine','resale','investment','deal'])require('./'+f);
const p=Engine.base,s=Resale.defaults(),z={year:25,rate:3,growth:0,budget:150,metric:'mean',manual:false};
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);
for(const year of Resale.dates){
 test('Matrice et placement, '+year+' ans',()=>{
  const q={...p,term:15,extra:8000,extraYear:7,maintenancePaid:false,rentGrowth:2};
  const e={...s,percent:4,fixed:400,penalty:600,taxes:{[year]:500}};
  const a=Deal.evaluate(q,e,{...z,year,rate:2.7,growth:-.6});
  assert.equal(a.rows.length,6);assert.equal(a.rates.length,5);
  for(const row of a.rows)for(const [i,rate] of a.rates.entries()){
   const r=Engine.run(q),sale=Resale.project(q,r,{...e,selected:year,growth:row.g});
   const x=Investment.project(q,r,sale,rate).rows.find(h=>h.year===year);
   eq(x.delta,row.deltas[i]);
  }
 });
 for(const metric of ['mean','peak','month'])test('Dernier euro · '+metric+' · '+year+' ans',()=>{
  const u={...z,year,metric};
  const b=Deal.evaluate(p,s,u).result;
  assert.ok(b.best.effort<=150&&b.best.delta>=0);
  assert.ok(b.next.effort>150||b.next.delta<0);
  assert.ok(Deal.sample(p,s,u,b.yieldLimit+1).delta<0);
  assert.ok(Deal.sample(p,s,u,b.budget+1).effort>150);
 });
}
test('Cas Excel et vente figée',()=>{
 const {x,result:b}=Deal.evaluate(p,s,z);
 assert.equal(b.yieldLimit,137151);assert.equal(b.price,116799);eq(x.floor,145666.51720616728);
 eq(b.best.sale,140000);eq(b.best.month,203.5310420384924);
 assert.equal(Deal.evaluate(p,s,{...z,metric:'month'}).result.price,106049);
 assert.equal(Deal.evaluate(p,s,{...z,budget:300}).result.price,137151);
});
test('Prix manuel et frais',()=>{
 const e={...s,prices:{25:170000},taxes:{25:1400},percent:5,fixed:200};
 const a=Deal.evaluate(p,e,{...z,manual:true});eq(a.x.sale,170000);eq(a.result.best.sale,170000);
 eq(a.x.delta,170000*.95-1600-a.x.capital);
});
test('Pas de prix possible et offre fixe',()=>{
 assert.equal(Deal.evaluate({...p,extra:8000},s,{...z,metric:'month'}).result.price,null);
 assert.equal(Deal.evaluate({...p,mode:'offer'},s,z).result,null);
});
test('Taux zéro, placement négatif et apport nul',()=>{
 for(const rate of [0,-1]){
 const q={...p,down:0,rate:0};const a=Deal.evaluate(q,s,{...z,rate});
 assert.ok(a.x.capital<=a.x.stake);assert.ok(a.result.next.effort>150||a.result.next.delta<0)
 }
});
