'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['engine','resale','regimes','sci','investment','flux','accueil'])require('./'+name);
const p={...Engine.base,rules:Engine.rules()};
const sale={...Resale.defaults(),selected:5};
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<.00001,a+' ≠ '+b);

test('Frais d’acte à 241 000 € · le demi-centime est arrondi au centime supérieur',()=>{
 const q={...p,price:241000,deed:Engine.deed()};
 const c=Engine.charges(q);
 assert.equal(c.dept,12050);
 assert.equal(c.state,285.59);
 assert.equal(c.total,19456);
 assert.equal(Engine.atPrice(q,q.price).notary,c.total);
 assert.equal(Engine.sync({...q,deed:{...q.deed,auto:false},notary:19455.99}).notary,19455.99);
});

test('Un écart de loyer meublé périmé laisse les deux locations nues accessibles',()=>{
 const q={...p,rent:650,term:30};
 const d={sale,furnished:{premium:-700}};
 const direct=RegimeStudy.compare(q,d.furnished,sale);
 for(const id of [0,1]){
  const a=Accueil.project(q,d,id),ref=Accueil.project(q,{sale},id);
  near(a.gain,ref.gain);
  near(Accueil.compare(a,3).end.propertyGain,Accueil.compare(ref,3).end.propertyGain);
  assert.equal(direct.sets[id].annual[0].blocked,'');
 }
 for(const id of [2,3]){
  assert.match(direct.sets[id].annual[0].blocked,/loyer meublé/);
  assert.throws(()=>Accueil.project(q,d,id),/loyer meublé/);
 }
});

test('En meublé, les recettes CC reprennent les remboursements de copropriété et de TEOM du budget',()=>{
 for(const vacantCondo of [true,false]){
  const q={...p,rent:650,condo:1300,recovery:360/13,propertyTax:950,costGrowth:2,
   rules:{...p.rules,vacantCondo,badDebt:5,teom:80},fiscal21:{copro:true,calls:[{year:2,paid:1800,reverse:900}]}};
  const years=Engine.run(q,2).years;
  for(const id of [2,3]){
   const study=RegimeStudy.compare(q,{},sale).sets[id].annual;
   near(study[0].charges,vacantCondo?431.2:438.4);
   for(const [i,y] of years.entries()){
    const gross=y.funds+950*1.02**i;
    near(study[i].receipts,y.rent+gross-y.condo-y.property);
    if(id===3)near(study[i].taxable,study[i].receipts/2);
   }
  }
 }
});

test('Micro-BIC · alerte au dépassement, exclusion après deux exercices consécutifs',()=>{
 const q={...p,rent:6900,rentGrowth:3,condo:0,propertyTax:0,vacancy:0};
 const rows=x=>RegimeStudy.compare(q,x,sale).sets[3].annual;
 const rise=rows();
 assert.ok(!rise[0].blocked&&!rise[0].microWarning);
 assert.ok(rise[1].microWarning&&!rise[1].blocked);
 assert.ok(rise[2].microWarning&&!rise[2].blocked);
 assert.match(rise[3].blocked,/année 4/);
 assert.match(rows({priorReceipts:85000,prior2Receipts:90000})[0].blocked,/année 1/);
 assert.equal(rows({priorReceipts:85000,prior2Receipts:83600})[0].blocked,'');
 assert.equal(rows({priorReceipts:85000})[1].blocked,'');
 assert.equal(rows({priorReceipts:null,prior2Receipts:null})[0].blocked,'');
 assert.throws(()=>RegimeStudy.clean({prior2Receipts:-1}));
 assert.throws(()=>RegimeStudy.clean({priorReceipts:Infinity}));
});

test('Indivision · seuil de cession par part sur option, ancien calcul et impôt manuel conservés',()=>{
 const single={...p,price:12000,rules:Engine.rules({shares:2})};
 const split={...single,rules:Engine.rules({shares:2,indivision:true})};
 near(Resale.taxAt(single,sale,3,28000),5466.20);
 near(Resale.taxAt(split,sale,3,28000),0);
 near(Resale.taxAt(split,sale,3,30000),0);
 assert.ok(Resale.taxAt(split,sale,3,30001)>0);
 near(Resale.taxAt(split,{...sale,taxes:{3:510}},3,28000),510);
 const direct=RegimeStudy.compare({...p,rules:split.rules},{},sale).sets;
 assert.match(direct[3].annual[0].blocked,/indivision/);
 for(const id of [0,1,2])assert.equal(direct[id].annual[0].blocked,'');
 assert.throws(()=>Engine.rules({indivision:'oui'}));
});

test('La première zone bénéficiaire est retrouvée avant le saut de surtaxe',()=>{
 const q={...p,price:169900},r=Engine.run(q,25);
 const first=s=>Resale.project(q,r,s).rows[0];
 const {balance,invested,refund,adjustment}=first(sale);
 const need=214541.50;
 const fixed=need-balance-invested+refund-adjustment;
 assert.ok(fixed>=0);
 const check=v=>first({...sale,fixed,prices:{5:v}});
 const row=check(232642.50);
 // Sous le seuil, prix net = prix − 36,2 % de la plus-value brute.
 near(row.breakeven,(need-.362*q.price*1.075)/(1-.362));
 near(row.breakGap.after,232642.50);
 near(row.gain,1);
 assert.ok(check(row.breakeven-.01).gain<0);
 assert.ok(check(row.breakeven+.01).gain>0);
 assert.ok(check(row.breakGap.after+.01).gain<0);
 assert.ok(check(row.breakGap.next-.01).gain<0);
 assert.ok(check(row.breakGap.next+.01).gain>0);
 assert.equal(first({...sale,fixed,taxes:{5:0}}).breakGap,null);
});
