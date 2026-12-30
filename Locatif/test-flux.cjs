const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci','flux'])require('./'+k);
const p=Engine.personal({...Engine.base,rules:Engine.rules()});
const go=(id,phase='year',n=1,d={},q=p)=>Flux.model(q,d,id,phase,n);
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<.005,a+' / '+b);
const net=(z,k)=>z.flows.reduce((s,f)=>s+f.amount*((f.to===k)-(f.from===k)),0);
function validate(z){
 for(const f of z.flows){
  assert.ok(z.actors[f.from]&&z.actors[f.to]&&f.from!==f.to);
  assert.ok(f.amount>0&&Number.isFinite(f.amount)&&f.detail&&f.label);
 }
 for(const key of ['cash','book','tax','wealth']){
  const rows=z.metrics[key];assert.ok(rows.length>=2&&rows.length<=3);
  assert.ok(rows.every(o=>o.label&&o.detail&&Number.isFinite(o.value)));
 }
}
test('Six scénarios, chaque achat est financé au centime près',()=>{
 for(let id=0;id<6;id++){
  const z=go(id,'buy');validate(z);
  near(net(z,z.sci?'sci':'home'),0);
  near(net(z,z.sci?'home':'saving'),-z.row.down);
 }
});
test('Les flux de chaque vente reconstituent le gain du comparateur',()=>{
 const expected=[33640.78,-10271.51,42960.79,-7210.97,22226.61,22226.61];
 for(let id=0;id<6;id++)for(const n of [1,5,10,15,20,25,30]){
  const z=go(id,'sale',n);validate(z);
  near(net(z,'home')+(z.row.received||0)-z.row.down-z.row.paid,z.net);
  if(n===25)near(z.net,expected[id]);
 }
});
test('Une vente déficitaire exige un complément en direct comme en SCI',()=>{
 for(let id=0;id<6;id++){
  const z=go(id,'sale',1,{sale:{prices:{1:1000}}});
  const [paid,recovered,gain]=z.metrics.wealth,exit=z.metrics.cash[2];
  assert.ok(exit.value<0);
  assert.equal(exit.label,'Solde à financer');
  assert.match(z.note,/Le foyer doit ajouter/);
  assert.doesNotMatch(z.note,/récupère -/);
  near(exit.value,net(z,'home'));
  near(recovered.value-paid.value,gain.value);
  near(gain.value,z.net);
 }
});
test('Le loyer du scénario meublé doit rester positif ou nul et son seuil est signalé',()=>{
 const d={furnished:{premium:-p.rent-1}};
 for(const id of [2,3])assert.throws(()=>go(id,'year',1,d),/loyer meublé/);
 for(const id of [0,1,4,5])assert.doesNotThrow(()=>go(id,'year',1,d));
 const z=go(3,'year',1,{},{...p,rent:7500});
 assert.ok(z.row.microWarning&&z.risk.includes(z.row.microWarning));
});
test('Copropriété, travaux, réserve, coûts, épargne et prêt distinct équilibrent la trésorerie',()=>{
 const q={...p,maintenancePaid:false,rent:1400,rate:2,costGrowth:1.5,rules:Engine.rules({cashRate:2,refund:200}),fiscal21:{copro:true,calls:[{year:2,paid:1800,reverse:1510}],jobs:[{year:2,amount:2500,ded:2000}]}};
 const d={furnished:{renew:7,premium:50},sciLoan:{term:10,down:30000,rate:2,insurance:45,fees:1500},sci:{bar:true,liquidate:false}};
 for(let id=0;id<6;id++){
  let last=0;
  for(let n=1;n<=12;n++){
   const z=go(id,'year',n,d,q);validate(z);
   near(net(z,z.sci?'sci':'home'),z.sci?z.row.cash-last:0);
   last=z.row.cash;
  }
  const z=go(id,'sale',12,d,q);validate(z);
  near(net(z,'home')+(z.row.received||0)-z.row.down-z.row.paid,z.net);
  if(z.sci)near(net(z,'sci')+last,z.row.residual);
 }
});
test('Foyer, échéances et déductions sans mouvement bancaire fictif',()=>{
 for(const [a,children,parts] of [[1,3,4],[10,2,3],[13,1,2.5],[15,0,2]]){
  const z=go(4,'year',a);
  assert.equal(z.kids,children);assert.equal(z.parts,parts);assert.equal(z.calendar,2025+a);
  if(a>1)assert.match(z.events.join(' '),/parts/);
  assert.ok(z.amort>0&&!z.flows.some(f=>f.label.includes('mortissement')));
 }
 const z=go(2,'year',26);assert.equal(z.clock,0);assert.match(z.events.join(' '),/sans échéance/);
});
test('Réduction fiscale et alertes de régime',()=>{
 const q={...p,extraYear:1,extra:15500,extraDeductible:true};
 const z=go(0,'year',1,{},q);
 assert.ok(z.flows.some(f=>f.from==='state'&&f.to==='home'));near(net(z,'home'),0);
 assert.ok(go(1,'year',1,{},{...p,rent:2500}).blocked);
 assert.ok(go(2,'year',1,{},{...p,rent:2500}).risk);
 assert.throws(()=>go(6));assert.throws(()=>go(4,'sale',31));
});



test('Un logement supplémentaire démarre à la date prévue',()=>{
 const alt={...p,otherRent:6700,fiscal21:{other:true,charges:1000,interest:200,otherFrom:10}};
 const q=Engine.run(alt,25);
 near(q.years[8].fiscal.other,0);near(q.years[9].fiscal.other,5500);
 assert.equal(Engine.run({...alt,regime:'micro'},25).years[8].regime,'micro');
 assert.equal(Engine.run({...alt,regime:'micro'},25).years[9].regime,'reel');
 assert.equal(go(0,'year',10,{},alt).events.some(e=>e.includes('autres locations')),true);
 assert.throws(()=>Engine.fiscalConfig({otherFrom:0}));
});
test('Effet isolé du changement de parts du foyer',()=>{
 assert.match(go(0,'year',10).events[0],/522,43/);
 assert.match(go(4,'year',10).events[0],/modifie pas/);
 near(go(2,'sale',25).net,42960.79);near(go(4,'sale',25).net,22226.61)
});
