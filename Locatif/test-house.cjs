const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['engine','resale','investment','deal'])require('./'+f);
const s={joint:true,kids:3,income:70000,growth:0},h={active:true,stages:{1:s,11:{...s,kids:2},15:{...s,kids:1},19:{...s,kids:0}}};
const base={...Engine.base,rules:Engine.rules()},p={...base,house:h};
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);
test('Parts et décote du couple',()=>{
 const a=Engine.incomeTax(70000,s);eq(a.parts,4);eq(a.raw,2596);eq(a.cap,0);eq(a.rebate,1483-2596*.4525);eq(a.net,2287.69);
 eq(Engine.incomeTax(0,s).net,0);eq(Engine.incomeTax(13000,{joint:false,kids:0}).net,0)
});
test('Barème continu aux seuils, déclaration individuelle',()=>{
 let a=0,lo=0;for(const [x,t] of [[11600,0],[29579,11],[84577,30],[181917,41],[200000,45]]){
 a+=(x-lo)*t/100;lo=x;eq(Engine.incomeTax(x,{joint:false,kids:0}).raw,a)}
});
test('Plafond du quotient, trois enfants',()=>{
 const a=Engine.incomeTax(160000,s),b=Engine.incomeTax(160000,{...s,kids:0});eq(b.net-a.net,1807*4);assert.ok(a.cap>0)
});
test('Périodes de revenu et croissance',()=>{
 const f=structuredClone(h);f.stages[1].growth=2;eq(Engine.profile(f,10).income,70000*1.02**9);eq(Engine.profile(f,11).income,70000);
 assert.throws(()=>Engine.household({...h,stages:{1:{...s,kids:-1}}}));assert.deepEqual(Engine.household(h),h)
});
test('Écart avec et sans location, impôts sociaux indépendants',()=>{
 const a=Engine.run(p),b=Engine.run(base);eq(a.totalTax,37525.16545380219);
 eq(a.years[0].ir,a.years[0].baseIR*.11*1.4525);
 for(const [i,y] of a.years.entries()){eq(y.social,b.years[i].social);eq(y.family.after.net-y.family.before.net,y.ir);eq(y.before-y.after,y.tax)}
 eq(Engine.run({...p,house:{...h,active:false}}).totalTax,b.totalTax)
});
test('Déficit sans IR et bascule micro',()=>{
 const q={...p,rent:630,house:{active:true,stages:{1:{...s,income:0}}}};eq(Engine.run(q).years[0].ir,0);assert.ok(Engine.run({...q,regime:'micro'}).years[0].social>0)
});
test('Frise manuelle en attente, accord matrice et placement',()=>{
 const q={...p,plan:{...Engine.plan(),rates:{1:41}},rules:{...p.rules,bracket:500,nextRate:41}},r=Engine.run(q);
 eq(r.totalTax,Engine.run(p).totalTax);
 const sale=Resale.defaults(),z={year:25,rate:3,growth:0,budget:150,metric:'mean',manual:false},a=Deal.evaluate(q,sale,z);
 for(const row of a.rows)for(const [i,rate] of a.rates.entries()){
 const m=Resale.project(q,r,{...sale,selected:25,growth:row.g});eq(Investment.project(q,r,m,rate).rows.at(-1).delta,row.deltas[i]);
 }
});
