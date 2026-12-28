const assert=require('node:assert/strict'),test=require('node:test');
for(let n of ['engine','resale','investment','deal'])require('./'+n);const p={...Engine.base,rules:Engine.rules()},z={year:25,rate:3,growth:0,budget:150,metric:'mean',manual:false},s=Resale.defaults(),log=console.log;
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' ≠ '+y);
const change=(u,q={})=>({...p,...q,rules:{...p.rules,...u}});
const run=Engine.run;
const compare=(q,ss=s)=>Investment.project(q,run(q),Resale.project(q,run(q),ss),3);
test('Contre-calcul par intérêts sur le solde d’ouverture',()=>{
 let b=143400,pmt=b*.035/12/(1-(1+.035/12)**-300),base=0,due=0,total=0;
 const r=run(p);
 for(let y=1;y<=25;y++){
  let ints=0;
  for(let m=0;m<12;m++){const i=b*.035/12;ints+=i;b+=i-pmt}
  const gross=11172-3084-ints-1517.52-20;
  const tax=gross*.282-base*.068*.11;
  base=gross;
  near(tax,r.years[y-1].tax);near(b,r.years[y-1].balance);
  const a=pmt+126.46-674+tax/12;
  for(let m=1;m<=12;m++){total+=a;due+=a*1.03**((300-12*(y-1)-m)/12)}
 }
 near(total,r.totalPositive);near(due+17000*1.03**25,compare(p).rows[4].fundCapital)
});
test('Prix remonté et voisin rejeté',()=>{
 const a=Deal.evaluate(p,s,z);
 assert.equal(a.result.price,118815);assert.equal(a.result.yieldLimit,137484);
 assert.equal(Engine.solve(p,'price','month',150).value,109159);
 assert.ok(a.result.best.effort<=150&&a.result.next.effort>150);
});
test('Ventilation entretien et reprise de réserve',()=>{
 const q=change({expenseShare:25},{maintenancePaid:false,extra:8000,extraYear:7,extraDeductible:true});
 const y=run(q).years[6];near(y.drawn,4320);near(y.wallet,720);near(y.extra,3680);
 near(y.deductible,3084-720+8000);
 const b=run(change({draw:false},q)).years[6];near(b.drawn,0)
});
test('Réserve et décaissement équivalent sans rémunération',()=>{
 const q={...p,maintenancePaid:false,extra:8000};
 near(compare(q).rows[4].propertyGain,compare({...q,rules:{...q.rules,draw:false}}).rows[4].propertyGain);
});
test('Capital courtier figé',()=>{for(const offer of [1,2]){assert.equal(run({...p,mode:'offer',offer}).principal,139400);assert.ok(run({...p,price:125000,mode:'offer',offer}).errors.length)}});
test('Frais, remboursement et travaux initiaux',()=>{
 const q=change({feeDed:2900,refund:1000,worksDed:2000},{works:1500});
 const a=run(q);near(a.years[0].bank,2500);near(a.years[0].initial,1500);near(a.returned,1000);
 near(compare(q).rows[4].proceeds,141000)
});
test('Déficit lié aux intérêts, plafond et report',()=>{
 const q=change({feeDed:3500},{rent:700,extra:15000,extraYear:1,extraDeductible:true});
 const a=run(q).years[0];near(a.globalLoss,10700);near(a.pool,-a.real-10700);assert.ok(a.ir<0);
 const entries=run(change({priorLoss:5000,yearsLeft:1})).years;
 near(entries[1].expired,5000-entries[0].real);near(entries[1].pool,0)
});
test('Déficit antérieur, absence de double emploi',()=>{
 const r=run(change({priorLoss:1900}));near(r.years[0].taxable,0);near(r.years[1].used,1900-r.years[0].real);near(r.years[2].used,0)
});
test('IR marginal à deux tranches et CSG',()=>{
 const r=run(change({bracket:1000,nextRate:30}));near(r.years[0].ir,110+(r.years[0].taxable-1000)*.30);near(r.years[1].csg,r.years[0].taxable*.068)
});
test('Charges pendant la vacance et GLI',()=>{
 const q=change({badDebt:3,teom:100,gliCollected:true});let a=run(q).years[0];near(a.unlet,24);near(a.rent,11172*.97);near(a.gli,11172*.97*.04);near(a.property,1102);
});
test('Assurance à 0,40 % et indexation',()=>{
 const q=change({indexedCover:true,coverRate:.4});near(run(q).insurance,47.8);
 const newPrice=Engine.atPrice(q,120000);near(newPrice.notary,10200);near(run(newPrice).insurance,run(newPrice).principal*.004/12)
});
test('Plus-value IR, PS, surtaxe et exonérations',()=>{
 const q=change({pvFlat:false});
 near(Resale.taxAt(q,s,5,170500),20000*.362);
 near(Resale.taxAt(q,s,15,170500),20000*(.4*.19+.835*.172));
 near(Resale.taxAt(q,s,22,170500),20000*.72*.172);near(Resale.taxAt(q,s,25,170500),20000*.45*.172);near(Resale.taxAt(q,s,30,170500),0);
 near(Resale.taxAt(q,s,5,210500),60000*.362+1200);
 near(Resale.taxAt(p,s,25,170500),0);near(Resale.taxAt(p,{...s,taxes:{25:900}},25,170500),900)
});
test('Revente liée et revente indépendante',()=>{
 const q=change({linked:true});const a=Deal.evaluate(q,s,z);
 assert.equal(a.result.yieldLimit,135325);near(a.result.best.sale,a.result.price);near(Deal.evaluate(p,s,z).result.best.sale,140000)
});
for(const term of [15,20,25,30])test('Accord des modules, prêt de '+term+' ans',()=>{
 const q=change({cashRate:2,refund:1000,expenseShare:10},{term,extra:8000,extraYear:7,maintenancePaid:false,rentGrowth:3});
 const e={...s,growth:3,percent:4,fixed:250,penalty:600};
 const r=run(q),sale=Resale.project(q,r,e),c=compare(q,e);
 for(const [i,row] of sale.rows.entries()){
  const a=Deal.evaluate(q,e,{...z,year:row.year,growth:3});
  near(row.gain,c.rows[i].propertyGain);near(a.x.delta,c.rows[i].delta);
  for(const item of a.rows){
   const b=compare(q,{...e,growth:item.g}).rows[i];near(item.deltas[1],b.delta)
  }
  if(row.year>=term)near(a.x.mean,r.mean);
 }
});
test('Même budget positif avec loyers croissants, prêt de 20 ans',()=>{
 const q={...p,term:20,rentGrowth:3};const x=Deal.evaluate(q,s,z);near(x.x.effort,run(q).mean);
 assert.equal(x.result.budget,Engine.solve(q,'price','mean',150).value)
});
test('Validation des options',()=>{for(const o of [{yearsLeft:0},{cashRate:-10},{shares:0},{draw:'on'},{lossLimit:999999}])assert.throws(()=>Engine.rules(o))});
