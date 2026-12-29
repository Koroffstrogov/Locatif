const test=require('node:test');
const assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci','flux','accueil'])require('./'+k);

const p=Engine.personal({...Engine.base,rules:Engine.rules()});
const d={sale:{...Resale.defaults(),selected:25},metric:'mean',budget:150};
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<.00001,a+' / '+b);
function verifyPrice(a,c,id){
 const result=Accueil.ceiling(a,c,id);
 assert.ok(result.price>0,result.error);
 const cost=n=>Accueil.effort(Accueil.project(Engine.atPrice(a.p,n),c,id),c.metric,c.budget);
 near(cost(result.price),result.at);
 assert.ok(result.at<=c.budget+1e-7);
 assert.ok(cost(result.price+1)>c.budget+1e-7);
 return result;
}
test('Le complément personnel ne gonfle jamais les loyers',()=>{
 const a=Accueil.project(p,d,0),y=a.years[0];
 near(y.income,11172);
 near(y.net/12,-208.1527197446145);
 near(y.paid,-y.net);
 near(a.total.paid,a.proj.totalPositive);
 near(a.invested,a.last.down+a.total.paid);
 near(a.total.net,-89359.22263858534);
 near(a.gain,33640.77736141461);
 assert.equal(verifyPrice(a,d,0).price,108807);
});
test('Loyer, charges, fiscalité et vente concordent sur les six stratégies',()=>{
 const q={...p,term:9,extra:7000,extraYear:3,maintenancePaid:false,rent:1100};
 const c={...d,furnished:{premium:125,renew:7},sale:{...d.sale,selected:16,growth:1.75,percent:4},
  sciLoan:{rate:4.2,fees:1500,down:12000,term:15,insurance:45}};
 for(let id=0;id<6;id++){
  const a=Accueil.project(q,c,id);
  assert.equal(a.years.length,16);
  let balance=0;
  for(const y of a.years){
   const b=Flux.model(q,c,id,'year',y.n);
   near(y.paid,b.effort);
   near(y.income-y.out,y.net);
   near(y.out,y.loan+y.costs+y.taxes);
   near(y.rent,a.proj.years[y.n-1].rent);
   const costs=a.sci?b.row.expenses:b.row.books+b.row.cfe+b.row.refresh;
   near(y.net,a.proj.years[y.n-1].before-costs-b.periodTax);
   balance+=y.net;
  }
  near(balance,a.total.net);
  near(a.total.paid,a.last.paid);
  near(a.invested+a.gain,a.recovered);
  const end=Flux.model(q,c,id,'sale',16);
  for(const [i,v] of [a.invested,a.recovered,a.gain].entries())near(v,end.metrics.wealth[i].value);
  if(a.sci)near(a.proj.rate,c.sciLoan.rate);
  verifyPrice(a,c,id);
 }
});
test('Objectif personnel identique au moteur nu, y compris les travaux et la vente anticipée',()=>{
 for(const term of [7,25]){
  const q={...p,extraYear:3,extra:8500,term};
  const c={...d,sale:{...d.sale,selected:12}};
  for(const id of [0,1]){
   const a=Accueil.project(q,c,id);
   for(const metric of ['month','mean','peak','first']){
    for(const budget of [-30,0,180]){
     near(Accueil.effort(a,metric,budget),Engine.budgetValue(a.proj,metric,budget));
    }
   }
   assert.equal(a.proj.budgetYears,Math.min(12,term));
   verifyPrice(a,c,id);
  }
 }
});
test('Le prix affiché tient l’objectif et l’euro suivant le dépasse',()=>{
 for(let id=0;id<6;id++){
  const a=Accueil.project(p,d,id);
  for(const metric of ['month','mean','peak','first']){
   verifyPrice(a,{...d,metric,budget:150},id);
  }
  verifyPrice(a,{...d,budget:0},id);
  if(id!==4)verifyPrice(a,{...d,budget:-50},id);
 }
});
test('SCI avec bénéfices conservés ou versés et frais de sortie',()=>{
 const q={...p,rent:2100,term:10};
 const c={...d,sci:{liquidate:false}};
 for(const id of [4,5]){
  const a=Accueil.project(q,c,id);
  near(Accueil.effort(a,'mean',-10),a.years.slice(0,10).reduce((s,y)=>s+y.paid-y.returned,0)/120);
  near(a.total.returned,a.last.received);
  near(a.gain,a.recovered-a.invested);
  if(id===4){
   near(a.total.returned,0);
   assert.ok(Accueil.ceiling(a,{...c,budget:-10},id).error);
  }else assert.ok(a.total.returned>0);
 }
});
test('Aucun prix trompeur pour une offre fixe, un objectif impossible ou un régime exclu',()=>{
 const a=Accueil.project({...Engine.base,rules:Engine.rules(),mode:'offer',offer:0},d,0);
 assert.ok(Accueil.ceiling(a,d,0).error);
 assert.throws(()=>Accueil.project({...p,mode:'offer',offer:0},d,0),/Financement incomplet/);
 assert.ok(Accueil.ceiling(Accueil.project(p,d,2),{...d,budget:-5000},2).error);
 assert.throws(()=>Accueil.project({...p,rent:1600},d,1),/micro-foncier/);
 assert.throws(()=>Accueil.project({...p,down:300000},d,0),/ressources/);
});
test('Pas de mutation au calcul du prix et de l’horizon à un ou trente ans',()=>{
 for(const n of [1,30]){
  const c={...d,sale:{...d.sale,selected:n}};
  const before=JSON.stringify({p,c});
  const a=Accueil.project(p,c,2);
  assert.equal(a.years.length,n);
  verifyPrice(a,c,2);
  assert.equal(JSON.stringify({p,c}),before);
 }
});
