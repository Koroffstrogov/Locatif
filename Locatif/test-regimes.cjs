const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes'])require('./'+k);
const p={...Engine.base,rules:Engine.rules()},s=Resale.defaults(),go=(params=p,x={},sale=s)=>RegimeStudy.compare(params,x,sale).sets.map(t=>t.annual);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);
test('Accord des deux régimes nus avec la revente de référence',()=>{
 for(const term of [15,25,30])for(const [i,regime] of ['reel','micro'].entries()){
 const q={...p,regime,term,rentGrowth:.4,extra:5000,maintenancePaid:false,rules:{...p.rules,cashRate:2,refund:200}},sale={...s,growth:1.2,fixed:1000,percent:2,penalty:400};
 const base=Resale.project(q,Engine.run(q),sale);
 for(const a of base.rows){const b=go(q,{},sale)[i][a.year-1];eq(a.gain,b.gain);eq(a.tax,b.exit)}
 }
});
test('Micro-BIC, recettes CC, abattement et PS',()=>{
 const y=go()[3][0];eq(y.receipts,(950*12+1200)*.98);eq(y.taxable,y.receipts*.5);eq(y.tax,y.taxable*.296);
 eq(go({...p,rent:10,condo:0})[3][0].taxable,0);
});
test('Amortissements disponibles et reports',()=>{
 const years=go()[2];for(const y of years){eq(y.scheduled,y.imm+y.mob+y.stock);assert.ok(y.cutI+y.cutM<=Math.max(0,y.margin)+1e-6);assert.ok(y.stock>=0)}
 eq(years.at(-1).scheduled,90000);eq(years.at(-1).taxes,0);
});
test('Cession à 25 ans, prélèvements seuls et gain après versements',()=>{
 const b=go()[2][24];eq(b.detail.ir,0);eq(b.detail.gain,b.imm-10500-21000);eq(b.exit,b.detail.gain*.45*.172);eq(b.gain,140000-b.exit-22000-b.paid);
 eq(b.costs,350*24+500*25);
});
test('Déficit BIC sans imputation globale et expiration',()=>{
 const b=go({...p,rent:100})[2];eq(b[0].tax,0);eq(b[0].cutI,0);eq(b[11].expired,b[0].loss);eq(b[0].pool,b[0].loss);
});
test('Équipement financé au comptant et renouvelé',()=>{
 const b=go(p,{renew:7})[2];eq(b[6].refresh,0);eq(b[7].refresh,5000);eq(b[24].costs,35900);eq(b[24].scheduled,85000+5000*25/7)
});
test('Seuils de loyer et avertissements',()=>{
 assert.equal(RegimeStudy.target(p,{},s,25),14);assert.equal(RegimeStudy.target(p,{renew:7},s,25),68);
 assert.ok(go({...p,rent:1800})[1][0].blocked);
 const micro=go(p,{other:75000})[3];
 assert.ok(micro[0].microWarning&&!micro[0].blocked&&!micro[1].blocked);
 assert.match(micro[2].blocked,/année 3/);
 assert.equal(RegimeStudy.target(p,{other:30000},s,25),null);
});
test('Règles de cession et prix spécifiques',()=>{
 const a=go(p,{}, {...s,taxes:{25:10000},prices:{25:180000}});eq(a[0][24].exit,10000);eq(a[1][24].exit,10000);eq(go(p,{},{...s,prices:{25:180000}})[0][24].exit,(180000-171500)*.45*.172);eq(a[2][24].extraExit,a[2][24].imm*.45*.172);
});
test('TMI, barème du foyer et validation',()=>{
 const q={...p,plan:{...Engine.plan(),rates:{1:30}}};eq(go(q)[3][0].ir,go(q)[3][0].taxable*.3);
 const h={active:true,stages:{1:{joint:true,income:70000,kids:3,growth:0}}},y=go({...q,house:h})[3][0];eq(y.ir,Engine.differential(h,1,y.base).delta);
 assert.throws(()=>RegimeStudy.clean({renew:3}));assert.throws(()=>RegimeStudy.clean({land:101}));
});
