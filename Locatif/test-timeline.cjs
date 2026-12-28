const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['engine','resale','investment','deal'])require('./'+f);
const base={...Engine.base,rules:Engine.rules()},p={...base,plan:Engine.plan()};
for(let k=11;k<=25;k++)p.plan.rates[k]=30;
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);
test('TMI annuelle et variation des versements',()=>{
 const a=Engine.run(base),b=Engine.run(p);
 eq(b.totalTax-a.totalTax,a.years.slice(10).reduce((s,y)=>s+y.baseIR*.19,0));
 eq((b.mean-a.mean)*300,b.totalTax-a.totalTax);
 for(let i=0;i<25;i++){
  eq(a.years[i].social,b.years[i].social);eq(a.years[i].balance,b.years[i].balance);
  eq(b.years[i].tmi,i>=10?30:11);
  eq(b.years[i].after,b.months.slice(i*12,i*12+12).reduce((s,m)=>s+m.after,0));
 }
});
test('TMI nulle, déficit et micro-foncier',()=>{
 const q={...p,rent:630,plan:{...p.plan,rates:{1:30,2:0}}};
 const [one,two,three]=Engine.run(q).years;eq(one.ir,one.baseIR*.30);assert.ok(one.ir<0);eq(two.ir,0);eq(three.tmi,11);
 const a=Engine.run({...q,regime:'micro'}).years[1];eq(a.ir,0);assert.ok(a.social>0);
});
test('Taux final après remboursement et offre plus courte',()=>{
 // Les saisies explicites des années 11 à 25 restent actives après le crédit.
 eq(Engine.yearsTo25({...p,term:10})[24].tmi,30);
 eq(Engine.yearsTo25({...base,term:10})[24].tmi,11);
 eq(Engine.yearsTo25({...base,plan:{rates:{10:41}},term:10})[24].tmi,41);
 eq(Engine.yearsTo25({...p,term:12})[24].tmi,30);
});
test('Années et événements du JSON',()=>{
 assert.throws(()=>Engine.plan({...p.plan,rates:{0:14}}));assert.throws(()=>Engine.plan({...p.plan,rates:{2:'30'}}));
 assert.deepEqual(Engine.plan(JSON.parse(JSON.stringify(p.plan))),p.plan)
});
test('TMI, matrice, revente, placement et négociation',()=>{
 const s=Resale.defaults(),z={year:25,rate:3,growth:0,budget:150,metric:'mean',manual:false},a=Deal.evaluate(p,s,z);
 const r=Engine.run(p);
 for(const row of a.rows)for(const [i,rate] of a.rates.entries()){
 const sale=Resale.project(p,r,{...s,selected:25,growth:row.g});
 eq(Investment.project(p,r,sale,rate).rows.at(-1).delta,row.deltas[i]);
 }
 const sol=Engine.solve(p,'price','mean',150);assert.ok(sol.result.mean<=150.00001);assert.ok(sol.value<Engine.solve(base,'price','mean',150).value)
});
