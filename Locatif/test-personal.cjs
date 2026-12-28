const test=require('node:test'),assert=require('node:assert/strict');require('./engine.js');
const p=Engine.personal({...Engine.base,rules:Engine.rules()});
test('Enfants âgés de 14, 11 et 9 en 2026',()=>{
 const r=Engine.run(p);assert.deepEqual([1,9,10,12,13,14,15,25].map(i=>r.years[i-1].family.after.parts),[4,4,3,3,2.5,2.5,2,2]);
 assert.deepEqual(Object.keys(Engine.familyPlan(p.preset,2027).stages),['1','9','12','14']);
 assert.equal(Engine.familyPlan(p.preset,2041).stages[1].kids,0);
});
test('Revenu fiscal et revenu imposable distincts',()=>{
 const q=Engine.sync({...p,preset:Engine.preset({net:72000})});assert.equal(q.preset.rfr,80000);assert.equal(q.house.stages[15].income,72000);assert.equal(p.house.stages[1].income,80000);
 assert.equal(Engine.sync({...q,house:{...q.house,active:false}}).house.active,false);
});
test('Frais des trois départements et prix négociés',()=>{
 for(let area of ['38','69','01']){
 const q={...p,deed:Engine.deed({area})};assert.equal(Engine.charges(q).total,12004.92);assert.equal(Engine.atPrice(q,120000).notary,Engine.charges({...q,price:120000}).total);
 assert.equal(Engine.charges({...q,price:0}).total,0);
 }
 assert.equal(Engine.charges({...p,deed:Engine.deed({agency:true})}).amount,145000);
 const m={...p,deed:Engine.deed({auto:false}),notary:11450,rules:Engine.rules({indexedNotary:false})};assert.equal(Engine.atPrice(m,120000).notary,11450);
 assert.throws(()=>Engine.deed({area:'75'}));
});
