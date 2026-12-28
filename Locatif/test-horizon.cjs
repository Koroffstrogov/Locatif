// Tests de non-régression des constats de la revue V1.9. Node sans dépendance.
const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['engine','resale','regimes','investment','deal'])require('./'+f);
const E=Engine,base=E.personal({...E.base,rules:E.rules()}),standard={...Resale.defaults(),selected:25};
const close=(a,b,tol=.000001)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' ≠ '+b);
function cross(p,s=standard,rate=3){
 const n=s.selected,r=E.run(p,n);assert.deepEqual(r.errors,[]);
 const a=Resale.project(p,r,s),b=Investment.project(p,r,a,rate);
 const row=a.rows.find(t=>t.year===n),inv=b.rows.find(t=>t.year===n);
 const z=Deal.defaults({p,sale:s,investRate:rate,metric:'mean',budget:300}),sample=Deal.sample(p,s,z);
 const nu=RegimeStudy.compare(p,{},s).sets[p.regime==='reel'?0:1].annual[n-1];
 close(r.totalTax,r.irSum+r.psSum);close(r.totalTax,r.loanTax+r.afterLoanTax);
 if(p.house?.active)close(r.irSum,r.houseAfter-r.houseBefore);
 close(nu.taxes,r.totalTax);close(nu.exit,row.tax+row.adjustment);close(nu.gain,row.gain);
 close(row.gain,inv.propertyGain);close(row.gain,sample.property-sample.stake);close(inv.delta,sample.delta);
 close(row.balance,r.years.at(-1).balance);close(sample.effort,r.mean);close(row.paid,r.totalPositive);
 close(sample.month,r.month);close(sample.peak,r.peak);close(inv.contributed,r.down+r.totalPositive);
 assert.equal(r.years.length,n);assert.equal(r.months.length,n*12);
 let left=r.principal,totalTax=0;
 for(const y of r.years){
  const months=r.months.slice((y.year-1)*12,y.year*12);
  for(const m of months){
   close(m.interest,left*r.rate/1200,.0001);
   left-=m.principal;close(m.balance,left,.0001);
   close(m.payment,m.principal+m.insurance+m.interest);
   if(y.year>r.term)close(m.payment,0);
  }
  close(y.after,months.reduce((a,m)=>a+m.after,0));totalTax+=y.tax;
 }
 close(r.totalTax,totalTax);
 return {r,row,inv};
}
test('Dossier 140 000 € · chiffres de contrôle de l’audit',()=>{
 const {r,row,inv}=cross(base);
 for(const [a,b] of [[r.cost,160504.92],[r.principal,143504.92],[r.totalTax,38095.39],[r.irSum,22315.92],[r.psSum,15779.47],[r.houseAfter,204451.60],[r.houseBefore,182135.68],[r.mean,297.86],[row.gain,33640.78],[inv.fundGain,55203.28]])close(a,b,.005);
});
test('Négociation de 10 000 € · marché conservé sauf liaison demandée',()=>{
 const q=E.atPrice(base,130000),a=cross(q),b=cross({...q,rules:{...q.rules,linked:true}});
 close(a.row.gain,47861.75,.005);close(a.row.gain-b.row.gain,10000);
 close(Deal.sample(base,standard,Deal.defaults({sale:standard,investRate:3,budget:200}),130000).delta,a.inv.delta);
 assert.equal(base.rules.market,0);assert.equal(q.rules.market,140000);close(q.notary,11267.19);
});
test('20 ans de prêt, 25 ans de détention · cumul et remboursement',()=>{
 const {r}=cross({...base,term:20});
 close(r.totalTax,48299.13,.005);close(r.loanTax,30046.82,.005);close(r.afterLoanTax,18252.31,.005);
 assert.equal(r.months[240].insurance,0);assert.equal(r.years.at(-1).balance,0);
 const v=E.run({...base,term:20,extraYear:24,extra:5000},25);close(v.totalPositive-r.totalPositive,5000-r.months[276].after);close(v.mean,r.mean);
});
test('Dépense, vente et réserve après remboursement',()=>{
 const q={...base,term:10,extra:9000,extraYear:15,extraDeductible:true,maintenancePaid:false};
 const {r}=cross(q,{...standard,selected:16});close(r.years[14].drawn,9000);close(r.years[14].interest,0);close(r.years[14].payment,0);
 const short=cross(q,{...standard,selected:6,penalty:1180});close(short.row.penalty,1180);assert.ok(short.row.balance>0);close(short.r.afterLoanTax,0);
});
test('Une TMI inactive ne bloque jamais le foyer, même hors période',()=>{
 const q={...base,tmi:85,plan:{...E.plan(),rates:{3:86}},rules:E.rules({nextRate:93,bracket:500})};
 const {r}=cross(q);close(r.totalTax,38095.39,.005);
 assert.ok(E.run({...q,house:{...q.house,active:false}}).errors.length>0);
});
test('Mois de revente personnalisé · impôt et prix forcés, y compris zéro',()=>{
 for(const n of [1,13,22,30]){
  const {row}=cross(base,{...standard,selected:n,prices:{[n]:200000},taxes:{[n]:0},growth:2});close(row.price,200000);close(row.tax,0);
 }
 assert.throws(()=>E.run(base,51));assert.throws(()=>E.run(base,1.5));
});
test('Aucune dérive en ressaisissant les prix et les commissions',()=>{
 const p={...base,rules:{...base.rules,indexedAgency:true,indexedFees:true}};
 let q=p;for(const prix of [1,60,106781,178394,0,123456,140000])q=E.atPrice(q,prix);
 close(q.fees,p.fees);close(q.agency,p.agency);close(q.notary,p.notary);
 const u=E.atPrice(p,130000);close(E.run(u).principal,132160.05);assert.equal(E.run({...p,price:130000}).cost,149767.19);
});
test('Reprise des trois offres historiques sans altérer leur capital',()=>{
 for(let offer=0;offer<3;offer++){
  const p={...base,mode:'offer',offer},ref=E.run(p),q=E.balancedQuote(p);
  close(ref.gap,104.92);assert.ok(q);assert.ok(ref.errors.length);
  const a=cross({...p,quotes:[q],offer:3});close(a.r.gap,0);close(a.r.principal,ref.principal);close(a.r.payment,ref.payment);close(ref.down+ref.gap,q.down);
  close(E.run(p).gap,104.92);
 }
});
test('Calcul inverse, matrice et échéancier au même horizon',()=>{
 for(const n of [5,13,20,25,30])for(const metric of ['mean','peak','month','first']){
  const p={...base,term:20},z={year:n,rate:3,growth:1.2,budget:320,metric,manual:false},s={...standard,selected:n,growth:1.2};
  const solved=E.solve(p,'price',metric,z.budget,n),t=Deal.evaluate(p,s,z).result;
  assert.equal(solved.value,t.budget);
  if(t.best){
   assert.ok(t.best.delta>=-1e-8&&t.best.effort<=z.budget+1e-8);
   assert.ok(t.next.delta<0||t.next.effort>z.budget);
   const v=cross(E.atPrice(p,t.price),s);close(v.inv.delta,t.best.delta);
  }
 }
});
for(let n=1;n<=30;n++)test('Accord des modules · horizon '+n+' · cinq financements',()=>{
 for(const term of [5,10,20,25,30]){
  const p={...base,term,rate:n%4===0?0:3.67,rentGrowth:.7,costGrowth:1.2,
   vacancy:n%7,maintenancePaid:n%2===0,extra:7500,extraYear:12,extraDeductible:n%3===0,
   regime:n%4===1?'micro':'reel',rules:{...base.rules,cashRate:1.5,refund:200,feeDed:350,teom:135,badDebt:.5}};
  cross(p,{...standard,selected:n,growth:n%2===0?1.5:-.6,percent:4,fixed:250,penalty:400},n%6===1?-.7:3.1)
 }
});

test('Un objectif d’excédent se propage à la négociation sans conversion en zéro',()=>{
 for(const metric of ['first','mean','month','peak']){
  const p={...base,rent:1400},s={...standard,selected:15},z=Deal.defaults({sale:s,investRate:3,metric,budget:-100});
  assert.equal(z.budget,-100);
  const a=Deal.evaluate(p,s,z),b=E.solve(p,'price',metric,-100,15);
  assert.equal(a.result.budget,b.value);
  close(a.x.effort,E.budgetValue(E.run(p,15),metric,-100));
 }
});
test('Travaux programmés en année 24 · aucun effet sur la vente à 20 ans',()=>{
 const q={...base,term:10,extra:7000,extraYear:24};
 const early=cross(q,{...standard,selected:20}),late=cross(q);
 close(early.row.gain,cross({...q,extra:0},{...standard,selected:20}).row.gain);
 close(late.row.gain,cross({...q,extra:0}).row.gain-7000);
});
test('L’assiette de frais automatique prime sur une ancienne valeur sauvegardée',()=>{
 const p={...base,notary:1,deed:E.deed({area:'01',agency:true})};
 const r=E.run(p,18);close(r.cost,160873.79);
 const c=E.preset({net:75000});assert.equal(E.run({...p,preset:c},18).years[14].family.s.income,75000);
});
