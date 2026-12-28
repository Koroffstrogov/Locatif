const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','investment','deal','regimes'])require('./'+k);
const E=Engine,p=E.personal({...E.base,rules:E.rules()}),go=(f={},q={})=>E.run({...p,...q,fiscal21:f}),near=(a,b)=>assert.ok(Math.abs(a-b)<.005,a+' / '+b);
test('Référence sans hypothèses nouvelles',()=>near(go().totalTax,38095.39));
test('Appels et régularisation, sans double flux',()=>{
 const r=go({copro:true}),[a,b]=r.years;
 near(a.tax,115.65);near(a.copro.deduction,1500);near(b.copro.adjustment,1176);near(b.copro.deduction,324);near(a.expenses,3084);near(r.totalTax,37772.55);
});
test('Décompte réel et ouverture',()=>{
 const [a,b]=go({copro:true,opening:750,calls:[{year:1,paid:2000,reverse:1700}]}).years;
 near(a.copro.deduction,1250);near(a.condo,432);near(b.copro.deduction,-200)
});
test('Imposition différentielle et compensation des intérêts',()=>{
 const [a]=go({other:true,charges:1000,interest:500},{otherRent:6000}).years;
 near(a.fiscal.baseWithout,4500);near(a.fiscal.baseWith,4500+a.real);near(a.family.before.income,84500);near(a.tax,748.64);
 const [b]=go({other:true,interest:9000},{otherRent:1000}).years;
 near(b.fiscal.interestLoss,Math.max(0,b.finance+9000-b.rent-1000));near(b.fiscal.baseWithout,0);near(b.pool,b.fiscal.interestLoss)
});
test('Économie sociale sur les autres loyers',()=>{
 const [a]=go({other:true,jobs:[{year:1,amount:9000,ded:9000}]},{otherRent:4000}).years;
 near(a.social,-688);near(a.globalLoss,3413.90)
});
test('Travaux cumulés et plafond',()=>{
 const [a]=go({jobs:[{year:1,amount:24000,ded:18000},{year:1,amount:500,ded:0}]}).years;
 near(a.billed,24500);near(a.globalLoss,10700);near(a.pool,5713.90)
});
test('Plusieurs reports par ancienneté et expiration',()=>{
 const [a,b]=go({prior:[{left:3000,end:5},{left:2000,end:1}]}).years;
 near(a.used,1586.10);near(b.expired,413.90);near(b.used,b.real)
});
test('Reconstitution et maintien jusqu’à N+3',()=>{
 const f={jobs:[{year:5,amount:12000,ded:12000}]},a=go(f);
 assert.ok(a.years[4].fiscal.exitAdjustment>0);near(a.years[7].fiscal.exitAdjustment,0);near(go({...f,except:true}).years[4].fiscal.exitAdjustment,0)
});
test('Ventes successives et matrice',()=>{
 const q={...p,otherRent:5700,fiscal21:{other:true,charges:2100,copro:true,jobs:[{year:10,amount:14000,ded:13000},{year:24,amount:23000,ded:21200}]}};
 const s={...Resale.defaults(),selected:25,growth:1},r=E.run(q),a=Resale.project(q,r,s),b=Investment.project(q,r,a,3),c=RegimeStudy.compare(q,{},s).sets[0];
 for(const row of a.rows){
 const year=row.year,m=Deal.sample(q,s,{year,rate:3,metric:'mean',budget:150,growth:1,manual:false});
 near(row.gain,m.property-m.stake);near(row.gain,b.rows.find(v=>v.year===year).propertyGain);near(row.gain,c.annual[year-1].gain)}
});
test('Le micro ignore les déductions, seuil cumulé',()=>{
 const f={other:true,copro:true,jobs:[{year:1,amount:12000,ded:12000}]};
 near(go(f,{regime:'micro',otherRent:2000}).years[0].taxable,7820.4);
 assert.equal(go(f,{regime:'micro',otherRent:5000}).years[0].regime,'reel')
});
test('Valeurs impossibles rejetées',()=>{
 for(const a of [{jobs:[{year:1,amount:100,ded:101}]},{prior:[{left:100,end:11}]},{calls:[{year:1},{year:1}]}])assert.throws(()=>E.fiscalConfig(a))
});
