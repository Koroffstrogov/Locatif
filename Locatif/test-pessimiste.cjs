'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci','investment','flux','accueil','project-compare'])require('./'+k);
const samples=require('./catalogue-38230.json').projects;
const near=(x,y,tol=1e-6)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<tol,x+' ≠ '+y);
const get=code=>samples.find(x=>x.name.startsWith(code+' '));
// Valeurs de contrôle produites en Python à partir des prix, surfaces et loyers d'origine.
const ref={
 P1:[null,null,10451.69,null,null,null],
 P2:[101097,72355,678.54,149.994962,150.000773,116.84],
 P3:[100107,71591,840.43,149.996333,150.002144,114.74],
 P4:[116316,79301,850.87,149.994264,150.000074,113.09],
 C1:[83140,62063,516.40,149.997606,150.003471,122.39],
 C2:[85375,59933,791.21,149.999864,150.005729,123.56],
 C3:[100848,74024,995.34,149.994473,150.000338,116.27],
 C4:[118068,80273,1087.19,149.996668,150.002479,112.57]
};
// Avance arrondie au centime supérieur, pic sans réserve, pic au prix minimum.
const vacancy={
 P1:[501.71,null,10351.06],P2:[619.37,769.36,413.79],
 P3:[621.31,771.30,393.27],P4:[791.51,941.50,545.85],
 C1:[454.85,604.84,308.67],C2:[526.22,676.21,392.33],
 C3:[583.65,733.64,372.01],C4:[817.50,967.50,566.23]
};
for(const [code,[normal,target,before,after,plus,mean]] of Object.entries(ref)){
 test(code+' · scénario cumulé et dernier euro compatible avec 150 € chaque mois',()=>{
  const d=get(code),saved=structuredClone(d);
  const x=ProjectCompare.pessimistic(d),q=x.item.p;
  assert.equal(x.budget,150);assert.equal(x.metric,'month');
  assert.equal(x.baseTarget,normal);assert.equal(x.target,target);assert.equal(x.offer,target);
  near(x.effort,before,.005);
  near(q.vacancy,100/12);near(q.rate,4);near(q.rent,.9*d.p.rent);
  near(q.condo,d.p.condo*1.2);near(q.propertyTax,d.p.propertyTax*1.2);
  near(q.condo*q.recovery,d.p.condo*d.p.recovery);
  near(q.management,7);near(q.gli,d.p.gli);near(q.maintenance,d.p.maintenance);
  near(q.extra,d.p.extra);near(q.works,d.p.works);near(x.item.sale.percent,5);
  assert.equal(x.risk.now.over,300);
  const [buffer,cashPeak,minCash]=vacancy[code];
  assert.equal(x.buffer,buffer);near(x.minCash,minCash,.005);
  assert.equal(x.noReserve,null);assert.ok(x.minCash>150);
  if(target===null){
   assert.equal(x.atOffer,null);assert.equal(x.atMin.total,11187);
   near(x.atMin.peak.value,9849.355250);assert.equal(x.atMin.peak.date,2033);
   assert.equal(x.atMin.peak.month,1);near(x.atMin.peak.works,10000);
  }else{
   assert.equal(x.ceiling,target-d.p.agency);
   near(x.atOffer.peak.value,after);near(x.nextPeak,plus);near(x.atOffer.mean,mean,.005);
   assert.equal(x.atOffer.peak.date,2051);
   assert.equal(x.atOffer.cashOver,25);near(x.atOffer.cashPeak,cashPeak,.005);
   const gap=x.atOffer.cashPeak-x.atOffer.peak.value;
   assert.ok(buffer>=gap-1e-8&&buffer<gap+.01);
   const amounts=price=>Accueil.project(Engine.atPrice(q,price),x.item,0).scenario.annual.slice(0,25).flatMap(y=>y.deposits);
   const months=amounts(x.ceiling);
   assert.equal(months.length,300);
   assert.ok(months.every(n=>n<=150));assert.ok(amounts(x.ceiling+1).some(n=>n>150));
   assert.equal(x.discount,d.p.price+d.p.agency-target);
  }
  assert.deepEqual(d,saved);
 });
}
const downRef={
 P1:[null,null,null,null],P2:[114332,114951.37,149.995777,150.001207],
 P3:[144144,144765.31,149.998451,150.003882],P4:[146066,146857.51,149.996707,150.002138],
 C1:[84473,84927.85,149.995869,150.001299],C2:[135080,135606.22,149.998832,150.004262],
 C3:[172671,173254.65,149.996211,150.001641],C4:[189584,190401.50,149.998406,150.003836]
};
for(const [code,[down,total,peak,prior]] of Object.entries(downRef)){
 test(code+' · apport minimum au prix affiché, avec et sans réserve',()=>{
  const d=get(code),x=ProjectCompare.pessimistic(d),f=x.funding;
  assert.equal(f.down,down);assert.equal(f.withoutReserve,null);
  assert.equal(f.paidInFull.principal,0);assert.equal(f.paidInFull.payment,0);
  assert.ok(f.paidInFull.cashPeak>150);assert.equal(x.item.p.down,17000);
  assert.equal(f.paidInFull.total,d.p.price+d.p.agency);
  if(down===null){
   near(f.paidInFull.cost,139398.33);near(f.paidInFull.peak.value,9849.3529925);
   assert.equal(f.paidInFull.over,1);assert.equal(f.paidInFull.peak.date,2033);
   assert.equal(f.paidInFull.peak.month,1);assert.equal(f.paidInFull.peak.works,10000);
   return;
  }
  assert.equal(f.additional,down-17000);assert.equal(f.reserve,vacancy[code][0]);
  assert.equal(f.total,total);near(f.at.principal+down,f.at.cost);
  assert.equal(f.at.total,d.p.price+d.p.agency);assert.equal(f.at.cost,f.paidInFull.cost);
  near(f.at.peak.value,peak);near(f.previous.peak.value,prior);
  assert.equal(f.at.cashOver,25);assert.equal(f.at.over,0);
  assert.equal(f.at.months,300);assert.ok(f.previous.over>0);
  const amounts=v=>Accueil.project({...x.item.p,down:v},x.item,0).scenario.annual.flatMap(y=>y.deposits);
  assert.ok(amounts(down).every(n=>n<=150));assert.ok(amounts(down-1).some(n=>n>150));
 });
}
test('Apport au prix affiché · budget variable, sans avance ou sans apport',()=>{
 const d=get('C1');
 const at=b=>ProjectCompare.pessimistic(d,b).funding;
 assert.ok(at(0).down>84473);assert.ok(at(200).down<84473);
 const intermediate=at(500);
 assert.ok(intermediate.withoutReserve>intermediate.down);
 const generous=at(1500);
 assert.equal(generous.down,0);assert.equal(generous.withoutReserve,0);
 assert.equal(generous.total,0);assert.equal(generous.previous,null);
 assert.equal(at(150).down,84473);
});
test('Changer le budget recalcule sans cumuler les pénalités et respecte un prix déjà compatible',()=>{
 const d=get('C2');
 const a=ProjectCompare.pessimistic(d,80),b=ProjectCompare.pessimistic(d,200),c=ProjectCompare.pessimistic(d,950);
 assert.ok(a.offer<59933&&b.offer>59933);
 assert.ok(a.atOffer.peak.value<=80&&b.atOffer.peak.value<=200);
 assert.equal(c.offer,d.p.price);assert.ok(c.target>c.offer);assert.equal(c.drop,0);
 assert.equal(c.atOffer.over,0);assert.equal(c.item.p.rent,585);
 assert.ok(c.noReserve>0&&c.noReserve<c.offer);
 assert.equal(ProjectCompare.pessimistic(d,1500).atOffer.cashOver,0);
 assert.equal(ProjectCompare.pessimistic(d).offer,59933);
 assert.throws(()=>ProjectCompare.pessimistic(d,-1));
});
test('Le taux de revente reste indépendant de la trésorerie locative',()=>{
 const {item,ceiling}=ProjectCompare.pessimistic(get('C3'));
 const q=Engine.atPrice(item.p,ceiling);
 const a=Accueil.project(q,item,0),b=Accueil.project(q,{...item,sale:{...item.sale,percent:0}},0);
 assert.deepEqual(a.years,b.years);
 near(b.gain-a.gain,a.last.price*.05);
});
