'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['engine','resale','regimes','sci','investment','flux','accueil','project-compare'])require('./'+name);
const p=Engine.personal({...Engine.base,rules:Engine.rules()});
const d={p,sale:{...Resale.defaults(),selected:25},budget:150,metric:'mean'};
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,a+' ≠ '+b);

function compare(item,override=null){
 const before=JSON.stringify({item,override});
 const row=ProjectCompare.row(item,override);
 assert.equal(JSON.stringify({item,override}),before);
 assert.equal(row.error,null);
 const project={...item,...override},id=project.strategy??(project.p.regime==='micro'?1:0);
 const {budget,metric}=project;
 const a=Accueil.project(project.p,project,id),q=Accueil.ceiling(a,project,id);
 assert.deepEqual([row.id,row.metric,row.budget,row.duration],[id,metric,budget,a.proj.budgetYears]);
 near(row.price,a.p.price);
 near(row.agency,a.p.agency);
 near(row.asking,a.p.price+a.p.agency);
 near(row.effort,Accueil.effort(a,metric,budget));
 near(row.first,Accueil.effort(a,'first',budget));
 near(row.net,a.years[0].net/12);
 assert.equal(row.ok,row.effort<=budget+1e-7);
 if(q.error){
  assert.equal(row.reason,q.error);
  for(const key of ['ceiling','target','discount'])assert.equal(row[key],null);
 }else{
  assert.equal(row.reason,null);
  const offer=Engine.atPrice(a.p,q.price);
  near(row.ceiling,q.price);
  near(row.target,offer.price+offer.agency);
  near(row.discount,Math.max(0,row.asking-row.target));
 }
 return row;
}

test('Les huit annonces retrouvent les prix et les efforts de leur accueil',()=>{
 const examples=require('./catalogue-38230.json').projects;
 assert.equal(examples.length,8);
 for(const item of examples)compare(item);
});

test('Six stratégies, prêt SCI distinct, cession anticipée et ancien dossier au micro',()=>{
 for(let strategy=0;strategy<6;strategy++){
  const item={...d,strategy,furnished:{premium:70},sale:{...d.sale,selected:20},
   sciLoan:{rate:4.2,fees:1500,down:12000,term:15,insurance:45}};
  const row=compare(item);
  assert.equal(row.duration,strategy>=4?15:20);
  assert.ok(row.ceiling>0);
 }
 assert.equal(compare({...d,p:{...p,regime:'micro'}}).id,1);
});

test('Objectif commun temporaire, travaux ponctuels, excédent et budget nul',()=>{
 const item={...d,p:{...p,rent:1600,extra:7000,extraYear:1}};
 const first=compare(item,{budget:800,metric:'first'});
 assert.ok(first.ok&&first.first>-first.net);
 assert.equal(first.discount,0);
 assert.ok(compare(item,{budget:800,metric:'month'}).effort>first.effort);
 compare(item,{budget:0,metric:'peak'});
 const surplus=compare({...d,p:{...p,rent:2100}},{budget:-100,metric:'mean'});
 assert.ok(surplus.ok&&surplus.effort<0);
 near(surplus.first,-surplus.net);
});

test('Le prix avec honoraires varie selon leur indexation sur le prix négocié',()=>{
 const fixed=compare({...d,p:{...p,rules:{...p.rules,indexedAgency:false}}});
 near(fixed.target,fixed.ceiling+fixed.agency);
 near(fixed.discount,fixed.price-fixed.ceiling);
 const indexed=compare({...d,p:{...p,rules:{...p.rules,indexedAgency:true}}});
 assert.ok(indexed.discount>indexed.price-indexed.ceiling);
 near(indexed.target,indexed.ceiling+Math.round(indexed.ceiling*p.agency/p.price*100)/100);
});

test('Les flux restent visibles sans plafond pour une offre fixe ou un objectif hors de portée',()=>{
 const offer=compare({...d,p:{...Engine.base,rules:Engine.rules(),mode:'offer',offer:0}});
 assert.match(offer.reason,/prêt simulé/);
 assert.match(compare({...d,strategy:4},{budget:-100,metric:'mean'}).reason,/capitalisation/);
 assert.match(compare({...d,strategy:5},{budget:-100,metric:'month'}).reason,/fin d’année/);
 assert.ok(compare({...d,strategy:2},{budget:-5000,metric:'first'}).reason);
});

test('Un scénario bloqué ne produit ni faux zéro ni prix à négocier',()=>{
 for(const item of [null,{...d,p:{...p,price:0}},{...d,strategy:1,p:{...p,rent:1800}},
  {...d,p:{...p,mode:'offer',offer:0}},{...d,strategy:7},{...d,budget:NaN}]){
  const row=ProjectCompare.row(item);
  assert.ok(row.error);
  for(const key of ['effort','first','net','duration','ok','ceiling','target','discount','reason'])assert.equal(row[key],null);
 }
});
