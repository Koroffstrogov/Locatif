'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['engine','resale','regimes','sci','investment','flux','accueil','charges'])require('./'+name);
const c2=require('./catalogue-38230.json').projects.find(d=>d.listing.example.includes('C2'));
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,a+' ≠ '+b);

test('C2 · les provisions du locataire ne gonflent ni le loyer ni le solde',()=>{
 const m=Charges.model(c2.p,c2,0,1);
 assert.deepEqual([m.year,m.hc,m.provision,m.cc,m.received],[2027,650,30,680,637]);
 near(m.grossCondo,1300/12);
 near(m.recoverable,30);
 near(m.recovered,29.4);
 near(m.ownerCondo,1300/12-29.4);
 near(m.regularizationAnnual,0);
 near(m.costs,m.ownerCondo+12+26+80);
 near(m.ownerTax,950/12);
 near(m.fiscal,0);
 near(m.relief,19.27850217246009);
 near(m.net,-516.5917080993237);
 near(m.real.result,m.received-m.real.deductible-m.real.finance-m.real.allowance);
 near(m.real.allowance,20/12);
 near(m.real.result,m.baseIR);
 near(m.taxable,0);
});

test('Provisions inconnues ou nulles et soldes de régularisation dans les deux sens',()=>{
 const p={...c2.p,rules:{...c2.p.rules,teom:120}};
 for(const provision of [undefined,null,NaN,-1,0,20,45]){
  const d={sale:c2.sale,listing:provision===undefined?undefined:{provision}};
  const m=Charges.model(p,d,0,1);
  if(!(Number.isFinite(provision)&&provision>=0)){
   for(const k of ['provision','cc','regularization','regularizationAnnual','regularizationWithTeomAnnual'])assert.equal(m[k],null);
  }else{
   near(m.cc,650+provision);
   near(m.regularization,30-provision);
   near(m.regularizationAnnual,360-12*provision);
   near(m.regularizationWithTeomAnnual,480-12*provision);
  }
  near(m.teomFull,10);
  near(m.teom,9.8);
  near(m.net,Accueil.project(p,c2,0).years[0].net/12);
 }
});

test('Les six stratégies retrouvent exactement le solde et les postes de l’accueil',()=>{
 const p={...c2.p,costGrowth:1.75,rentGrowth:.5,management:5,term:9,extra:7000,
  maintenancePaid:false,extraYear:3,rules:{...c2.p.rules,badDebt:3,teom:120,expenseShare:10}};
 const d={...c2,furnished:{premium:125,renew:7,accountMicro:95,firstCfe:100},
  sciLoan:{rate:4.2,fees:1500,down:12000,term:15,insurance:45}};
 const before=JSON.stringify({p,d});
 for(let id=0;id<6;id++){
  const a=Accueil.project(p,{...d,sale:{...d.sale,selected:30}},id);
  for(const n of [1,3,8,16,30]){
   const m=Charges.model(p,d,id,n),h=a.years[n-1],b=a.scenario.annual[n-1];
   assert.deepEqual([m.id,m.n,m.year,m.name],[id,n,h.date,a.scenario.name]);
   assert.ok(m.taxNote&&m.deductionNote);
   near(m.hc,(650+(a.meuble?125:0))*1.005**(n-1));
   near(m.cc,m.hc+30);
   near(m.received,m.hc-m.vacancyLoss-m.badDebtLoss);
   near(m.received,h.rent/12);
   near(m.grossCondo,m.recovered+m.ownerCondo);
   near(m.tax,m.ownerTax+m.teom);
   near(m.costs,m.ownerCondo+m.pno+m.gli+m.maintenance+m.management+m.other);
   near(m.costs,h.costs/12);
   near(m.loan,m.capital+m.loanInterest+m.loanInsurance);
   near(m.loan,h.loan/12);
   near(m.fiscal+m.ownerTax,h.taxes/12);
   near(m.fiscal-m.relief,m.ir+m.social+m.cfe+m.is+m.divTax);
   near(m.net,m.received+m.relief-m.loan-m.costs-m.ownerTax-m.fiscal);
   near(m.net,h.net/12);
   near(m.taxable,(a.sci?b.base:b.taxable)/12);
   near(m.amort,(a.sci?b.amort:b.cutI+b.cutM)/12);
   if(id!==0)assert.equal(m.real,null);
   if(n===3)assert.ok(m.reserve>0&&m.extra>0&&m.extra<7000/12);
   if(n===8&&a.meuble)near(m.refresh,a.x.furniture/12);
   if(n===16)near(m.loan,0);
  }
 }
 assert.equal(JSON.stringify({p,d}),before);
});

test('Appels de fonds, vacance, impayés et TEOM suivent les réglages du moteur',()=>{
 for(const vacantCondo of [true,false]){
  const p={...c2.p,recovery:50,vacancy:20,costGrowth:10,propertyTax:60,
   rules:{...c2.p.rules,teom:120,badDebt:10,vacantCondo},
   fiscal21:{copro:true,calls:[{year:1,paid:1400,reverse:450},{year:2,paid:2400,reverse:960}]}};
  const m=Charges.model(p,c2,0,2);
  near(m.received,650*.8*.9);
  near(m.grossCondo,200);
  near(m.recoverable,100);
  near(m.recovered,vacantCondo?80:100);
  near(m.regularizationAnnual,840);
  near(m.real.condoAdjustment,450/12);
  near(m.real.deductible,m.ownerTax+m.real.condoDeduction+m.pno+m.gli+m.maintenance-m.reserve+m.management+m.real.works);
  near(m.real.finance,m.loanInterest+m.loanInsurance+m.real.bank);
  near(m.teomFull,5.5);
  near(m.teom,4.4);
  near(m.ownerTax,1.1);
 }
});

test('La distribution en SCI distingue l’impôt des associés de celui de la société',()=>{
 const p={...c2.p,rent:2800};
 const kept=Charges.model(p,c2,4,10),paid=Charges.model(p,c2,5,10);
 assert.ok(paid.divTax>0&&paid.is>0);
 near(kept.divTax,0);
 near(kept.is,paid.is);
 near(kept.net-paid.net,paid.divTax);
 near(paid.fiscal,paid.is+paid.divTax);
});

test('Offre fixe, dates invalides et régime exclu conservent le comportement de l’accueil',()=>{
 const p={...Engine.base,rules:Engine.rules(),mode:'offer',offer:0};
 const m=Charges.model(p,c2,0,1);
 assert.equal(m.bundledInsurance,true);
 near(m.loanInsurance,0);
 near(m.capital+m.loanInterest,Engine.offers[0].payment);
 assert.throws(()=>Charges.model(c2.p,c2,0,0),/année/);
 assert.throws(()=>Charges.model(c2.p,c2,6,1),/Scénario/);
 assert.throws(()=>Charges.model({...c2.p,rent:1600},c2,1,1),/micro-foncier/);
});
