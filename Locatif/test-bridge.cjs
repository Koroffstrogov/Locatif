const test=require('node:test');
const assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci'])require('./'+k);
const B=require('./v3compare');
const params=()=>Engine.personal({...Engine.base,rules:Engine.rules()});
function study(p=params(),q=p,furn={},soc={},sale={}){
 const s={...Resale.defaults(),selected:30,...sale},c=RegimeStudy.compare(p,furn,s),x=Sci.compare(q,soc,s);
 return (n,id)=>B.ledger(id>=4?q:p,c,x,id,n)
}
function pairs(make){
 for(const n of [1,5,10,15,20,25,30]){
  const rows=Array.from({length:6},(_,i)=>make(n,i));
  for(const a of rows)for(const b of rows){
   const q=B.bridge(a,b);
   assert.equal(q.diff,b.gain-a.gain);
   assert.equal(a.gain+q.list.reduce((v,r)=>v+r.delta,0)+q.rounding,b.gain);
   assert.ok(Math.abs(q.rounding)<=q.list.length);
   for(const r of q.list)assert.equal(r.to,r.from+r.delta)
  }
 }
}
test('Comparaison au centime entre les six stratégies et sept horizons',()=>pairs(study()));
test('Sensibilité au crédit SCI et au loyer meublé',()=>{
 const p=params(),q={...p,rate:2.99,term:20,insurance:85,fees:2900};
 pairs(study(p,q,{premium:130,renew:7},{bar:true},{growth:2,percent:4,penalty:1450}));
});
test('Réserves, honoraires, intérêts, distribution et sortie partielle',()=>{
 const p=params();p.rules.cashRate=3;p.rent=1710;p.maintenancePaid=false;p.extra=5700;p.extraYear=9;p.costGrowth=1.5;
 const make=study(p,p,{books:800},{liquidate:false},{growth:2,prices:{10:200000}});
 pairs(make);assert.ok(make(25,2).values.interest>0);assert.ok(make(25,5).values.payout<0);
 assert.ok(make(25,4).blocked);assert.ok(make(25,1).blocked)
});
test('Origine de l’écart entre LMNP et SCI à 25 ans',()=>{
 const make=study(),a=make(25,4),b=make(25,2),q=B.bridge(a,b);
 assert.equal(q.diff,2073418);assert.equal(q.list.find(x=>x.key==='office').delta,1500000);
 assert.equal(q.list.find(x=>x.key==='goods').delta,-500000);
 assert.equal(q.list.find(x=>x.key==='exitTax').delta,1055848)
});
