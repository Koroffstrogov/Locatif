const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['engine','resale','sci'])require('./'+k);
const p=Engine.personal({...Engine.base,rules:Engine.rules()});
const go=(x={},z={},s={})=>Sci.compare({...p,...z},x,s);
const yearly=(x,z,s)=>go(x,z,s).sets[0].annual;
const near=(a,b,t=.005)=>assert.ok(Math.abs(a-b)<t,a+' / '+b);
const noFees={setup:0,books:0,legal:0,bank:0,closing:0};
const cash={...Engine.base,price:100000,down:100000,agency:0,notary:0,fees:0,insurance:0,
 rent:1000,condo:0,propertyTax:0,maintenance:0,pno:0,management:0,vacancy:0,gli:0,
 rules:Engine.rules(),house:undefined,deed:undefined,preset:undefined};
test('Ventilation et bornes de configuration SCI',()=>{
 for(const bad of [{low:26},{pfu:-1},{land:101},{capital:Infinity},{lives:[20,20,20,0]},{weights:[99,0,0,0]},
  {lives:[1,2,3]},{workLife:0},{ccaShare:101},{reduced:'true'},{bar:1},{books:null}]){
  assert.throws(()=>Sci.clean(bad));
 }
 const input=Sci.clean();input.lives[1]=1;assert.equal(Sci.clean().lives[1],25);
});
test('Projet familial, dotations et flux de première année',()=>{
 const y=yearly()[0];
 near(y.amort,4737.62);near(y.result,-8351.53);near(y.expenses,1220);
 near(y.upfront,4000);near(y.down,17500);near(y.deposit,3270.55);near(y.is,0);
 near(y.shortfall,848.27);near(y.ccaOut,0);near(y.capitalOut,0);
});
test('Sortie de référence, liquidation sans déduction de ses frais',()=>{
 const rows=yearly(),y=rows.at(-1);
 [-18726.79,-11700.29,-328.23,9226.11,22226.61].forEach((a,i)=>near(rows[i*5+4].gain,a));
 near(y.vnc,56914.28);near(y.cca,98263.84);near(y.pool,42349.55);near(y.exitIS,6110.42);
 near(y.treasury,133889.58);near(y.bonus,33625.74);near(y.net,121490.45);
 near(y.rights,y.bonus*.025);near(y.exitTax,y.bonus*.314);
});
test('Trésorerie négative chaque année, politiques identiques',()=>{
 const [a,b]=go().sets;
 assert.deepEqual(a.annual,b.annual);
});
test('Pas de déduction du terrain, extinction des dotations',()=>{
 const a=yearly({...noFees,land:20,weights:[25,25,25,25],lives:[1,2,3,4]},cash);
 near(a[0].components[0],20000);near(a[1].components[0],0);
 near(a[3].vnc,20000);near(a[4].amort,0);near(a[24].vnc,20000);
});
test('Un seul plafond réduit avec vente et activité',()=>{
 const a=yearly({...noFees,land:100},cash,{prices:{1:150000}})[0];
 near(a.is,1800);near(a.exitBase,62000);near(a.exitIS+ a.is,42500*.15+19500*.25);
});
test('Sans taux réduit si option désactivée ou capital nul',()=>{
 for(const cfg of [{reduced:false},{capital:0}]){
  const a=yearly({...noFees,land:100,...cfg},cash)[0];
  near(a.is,3000);assert.equal(a.reduced,false);
 }
});
test('Une moins-value évite une partie de l’IS locatif, sans effet ultérieur',()=>{
 const x={...noFees,land:100};
 const a=yearly(x,cash,{prices:{1:90000}});
 near(a[0].is,1800);near(a[0].exitIS,-1500);near(a[0].total,300+1700*(.314+.025));
 assert.deepEqual(a[1],yearly(x,cash)[1]);
});
test('Déficit IS reporté hors foyer, report réévalué en cas de cession',()=>{
 const a=yearly({...noFees,land:100}, {...cash,extraYear:1,extra:30000,extraDeductible:true},{prices:{2:110000}});
 near(a[0].pool,18000);near(a[1].used,12000);near(a[1].pool,6000);
 near(a[1].exitUsed,18000);near(a[1].exitIS,600);near(a[2].is,900);
});
test('Une avance n’est pas une recette taxable, CCA prioritaire',()=>{
 const [a,b]=go({...noFees,land:100,capital:90000},cash).sets;
 near(a.annual[0].cash,10200);near(a.annual[0].repay,0);
 const [one,two]=b.annual;
 near(one.repay,10000);near(one.div,0);near(one.divTax,0);near(one.cca,0);near(one.cash,200);
 near(two.div,10200);near(two.divTax,10200*.314);near(two.received,10000+10200*.686);
});
test('Les versements et remboursements se rapprochent par associé',()=>{
 const study=go({share:20,ccaShare:65,capital:100000});
 near(study.capital,study.down);
 for(const {annual} of study.sets)for(const y of annual){
  near(y.ccaA,y.cca*.65);near(y.ccaA+y.ccaB,y.cca);
  near(y.capitalA,study.capital*.20);near(y.capitalA+y.capitalB,study.capital);
  near(y.deposits.reduce((a,b)=>a+b),y.deposit);
 }
});
test('Sans liquidation, capital résiduel exclu du gain personnel',()=>{
 const a=yearly({...noFees,liquidate:false,land:100,capital:80000},cash)[0];
 near(a.ccaOut,20000);near(a.residual,80000);near(a.capitalOut,0);near(a.rights,0);
 near(a.net,20000+10200*.686);near(a.gain,a.net-100000);
});
test('Barème du foyer calculé une seule fois sur les dividendes et la sortie',()=>{
 const z=Engine.personal(cash);z.deed.auto=false;
 const x={...noFees,land:100,capital:100000,bar:true,split:0};
 const s=go(x,z,{prices:{2:180000}}).sets[1].annual[1];
 const gross=s.div+s.bonus;
 const t=Engine.differential(z.house,2,gross*.532);
 near(s.divTax+s.exitTax,t.delta+gross*.186);
});
test('Travaux programmés, immobilisations et extinction par millésime',()=>{
 const z={...cash,works:9000,down:109000,fiscal21:{jobs:[{year:2,amount:5000,ded:2000}]}};
 const y=yearly({...noFees,land:100,workLife:3},z);
 near(y[0].amort,3000);near(y[1].amort,4000);near(y[1].result,6000);
 near(y[1].additions,3000);near(y[3].amort,1000);near(y[4].amort,0);near(y[4].vnc,100000);
});
test('TMI manuelle de la frise conservée avec option barème',()=>{
 assert.equal(typeof Engine.manualRate,'function');
 const z={...cash,plan:{start:2026,rates:{1:11,2:30},events:{}}};
 const rows=yearly({...noFees,bar:true,land:100},z);
 near(rows[0].exitTax,rows[0].bonus*(.186+.532*.11));
 near(rows[1].exitTax,rows[1].bonus*(.186+.532*.30));
});
test('Financement distinct, autres loyers et barème du foyer',()=>{
 const z={...p,rate:2.1,term:20,otherRent:12000,fiscal21:{other:true,charges:1000,interest:500}};
 const x={bar:true};
 const a=yearly(x,z,{prices:{1:240000}})[0];
 const profile=Engine.profile(p.house,1);
 const ir=v=>Engine.incomeTax(80000+10500+v,profile).net;
 near(a.exitTax,ir(a.bonus*.532)-ir(0)+a.bonus*.186);
 near(a.balance,Engine.run(z).years[0].balance);
 assert.notEqual(a.balance,Engine.run(p).years[0].balance);
});
test('Réserve utilisée, coût des travaux déduit une seule fois',()=>{
 const z={...cash,maintenance:100,maintenancePaid:false,extra:7000,extraYear:3,extraDeductible:true};
 const rows=yearly({...noFees,land:100},z);
 near(rows[1].reserve,2400);near(rows[1].operating,0);near(rows[2].reserve,1200);
 near(rows[2].operating,7000);near(rows[2].result,5000);
});
test('Égalité actif-passif et réconciliation du gain à tous les horizons',()=>{
 const z={rent:1600,rentGrowth:3,maintenancePaid:false,extra:26000,extraYear:8,rules:Engine.rules({refund:1000}),
  fiscal21:{jobs:[{year:14,amount:24000,ded:8000}]}};
 const s={selected:30,percent:4,fixed:400,penalty:1500,growth:1.5};
 for(const liquidate of [true,false]){
  const study=go({liquidate},z,s);
  for(const set of study.sets){
   let payments=0,net=0,amort=0,invested=study.basis;
   for(const a of set.annual){
    payments+=a.deposit;net+=a.repay+a.div-a.divTax;amort+=a.amort;invested+=a.additions;
    near(a.vnc,invested-amort);
    near(a.cash+a.reserve+a.vnc+a.refund,a.balance+a.cca+study.capital+a.retained);
    near(a.gain,net+a.net-a.down-payments);
    near(a.treasury,a.net+a.rights+a.exitTax+a.closing+a.residual);
   }
  }
 }
});


test('Liquidation déductible, calcul indépendant sur 25 ans',()=>{
 const y=yearly({closeDed:100}).at(-1);near(y.gain,22325.76);near(y.exitIS,5960.42);
 near(yearly({liquidate:false,closeDed:100}).at(-1).deductClosing,0);
});
test('CCA et parts distinctes, ventilation des pertes et des gains',()=>{
 for(const t of go({share:20,ccaShare:80}).sets)for(const y of t.annual){
 near(y.moneyA+y.moneyB,y.net);near(y.gainA+y.gainB,y.gain);
 near(y.gainA,y.moneyA-y.paid*.8-16500*.8-200);
 }
});
test('Sensibilité du gain aux honoraires',()=>{
 near(yearly({books:0,legal:0}).at(-1).gain,35976.33);
 near(yearly({books:900,legal:200}).at(-1).gain,yearly({books:1100,legal:0}).at(-1).gain);
});
