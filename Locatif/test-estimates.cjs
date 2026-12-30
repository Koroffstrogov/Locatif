'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./estimates');
const {quote,clean}=Estimates;
const examples=require('./catalogue-38230.json').projects;
const sample=id=>examples.find(d=>d.name.startsWith(id+' '));
const triple=x=>[x.low,x.value,x.high];

test('Options sérialisables, montants nuls distincts des zéros choisis',()=>{
 const defaults={taxRate:null,condoRate:null,agencyRate:5,agencyMode:'unknown',managementRate:7,management:false};
 assert.deepEqual(clean(),defaults);
 assert.deepEqual(clean({taxRate:Infinity,condoRate:1001,agencyMode:'__proto__',agencyRate:-1,asking:NaN,management:'true',managementRate:101}),defaults);
 assert.deepEqual(clean({asking:1e8+1,condoRate:'0',taxRate:-1,agencyRate:null}),defaults);
 const zero={taxRate:0,condoRate:0,management:true,managementRate:0,agencyRate:0,agencyMode:'extra',asking:0};
 assert.deepEqual(clean(zero),zero);
 assert.deepEqual(clean(JSON.parse(JSON.stringify(clean(zero)))),zero);
 assert.equal(quote({}, {area:70},zero).condo.value,0);
});

test('C2 · taxe locale et médiane des copropriétés sans modifier le budget enregistré',()=>{
 const {p,listing}=sample('C2'),before=JSON.stringify(examples);
 const q=quote(p,listing);
 assert.deepEqual(triple(q.propertyTax),[900,950,1000]);
 assert.deepEqual(triple(q.condo),[1100,1300,1950]);
 assert.match(q.propertyTax.detail,/13,22 €/);
 assert.match(q.condo.detail,/Médiane/);
 assert.match(q.propertyTax.refs[0].label,/808 €/);
 assert.match(q.propertyTax.refs[1].label,/880 €/);
 for(const code of ['C3','P4','C4']){
  const d=sample(code);
  const link=q.condo.refs.find(r=>r.url===d.listing.url);
  assert.equal(d.listing.sources.condo.state,'confirmed');
  assert.ok(link.label.replace(/\s/g,'').includes(d.p.condo+'€/an'));
 }
 assert.equal(JSON.stringify(examples),before);
});

test('Pont-de-Chéruy · aucun intervalle de taxe avec un seul exemple',()=>{
 for(const town of ['Pont-de-Chéruy',' PONT DE CHERUY (38230) ','38230 Pont‑de‑Chéruy']){
  const {propertyTax}=quote({}, {town,area:64});
  assert.deepEqual(triple(propertyTax),[null,1000,null]);
  assert.equal(propertyTax.refs[0].url,sample('P2').listing.url);
  assert.match(propertyTax.refs[0].label,/997 €/);
 }
 const {propertyTax}=quote({}, {town:'Chavanoz',carrez:71});
 assert.equal(propertyTax.value,950);assert.match(propertyTax.detail,/Carrez/);
});

test('Hors secteur, chaque montant annuel exige sa propre hypothèse et une surface',()=>{
 for(const town of [null,'','38230','Lyon','Chavanoz voisin','Pont-de-Chéruy 69001','constructor']){
  const {propertyTax,condo}=quote({}, {town,area:71});
  assert.deepEqual(triple(propertyTax),[null,null,null]);
  assert.deepEqual(triple(condo),[null,null,null]);
 }
 const other={town:'Lyon',area:61.5};
 assert.deepEqual(triple(quote({},other,{taxRate:12.5}).propertyTax),[null,768.75,null]);
 assert.equal(quote({},other,{taxRate:12.5}).condo.value,null);
 assert.equal(quote({},other,{condoRate:25}).condo.value,1537.5);
 assert.equal(quote({},{town:'Chavanoz',area:71},{taxRate:20}).propertyTax.value,1420);
 for(const area of [0,null,undefined,NaN,-50,1e9]){
  const {propertyTax,condo}=quote({},{town:'Chavanoz',area},{condoRate:19});
  assert.equal(propertyTax.value,null);assert.equal(condo.value,null);
 }
 const max=quote({},{area:100000},{taxRate:1000,condoRate:1000});
 assert.equal(max.condo.value,1e8);assert.equal(max.propertyTax.value,1e8);
});

test('Honoraires calculés sur le net vendeur, sans double comptage après ventilation',()=>{
 const p={price:200000,agency:10000};
 const agency=(agencyMode,asking,agencyRate=5)=>quote(p,{},{agencyMode,asking,agencyRate}).agency;
 const amounts=({price,value,total})=>[price,value,total];
 assert.deepEqual(amounts(agency('included')),[200000,10000,210000]);
 assert.deepEqual(amounts(agency('included',105000)),[100000,5000,105000]);
 assert.deepEqual(amounts(agency('included',219000,9000/210000*100)),[210000,9000,219000]);
 assert.deepEqual(amounts(agency('extra')),[200000,10000,210000]);
 assert.deepEqual(amounts(agency('extra',120000)),[120000,6000,126000]);
 assert.deepEqual(amounts(agency('seller')),[210000,0,210000]);
 assert.deepEqual(amounts(agency('seller',150000)),[150000,0,150000]);
 assert.deepEqual(amounts(agency('unknown')),[210000,10500,210000]);
 assert.deepEqual(amounts(agency('unknown',120000)),[120000,6000,120000]);
 assert.equal(agency('extra',1e8).value,null);
 const options={agencyMode:'included',agencyRate:4.7};
 const q=quote({price:179900.13},{},options).agency;
 assert.equal(Math.round((q.value+q.price)*100),17990013);
 assert.deepEqual(quote({price:q.price,agency:q.value},{},options).agency,q);
});

test('Gestion déléguée sur le loyer mensuel HC et gestion directe à zéro',()=>{
 const {p,listing}=sample('C2');
 const direct=quote(p,listing).management;
 assert.equal(direct.value,0);assert.equal(direct.monthly,0);
 const delegated=quote(p,listing,{management:true}).management;
 assert.equal(delegated.value,7);assert.equal(delegated.monthly,45.50);
 const custom=quote({rent:702.75},listing,{management:true,managementRate:6.25}).management;
 assert.equal(custom.value,6.25);assert.equal(custom.monthly,43.92);
 assert.equal(quote({},listing,{management:true}).management.monthly,null);
});

test('Les huit simulations et leurs sources restent intactes, même après deux demandes',()=>{
 const before=JSON.stringify(examples);
 for(const {p,listing} of examples){
  const options=Object.freeze({agencyMode:'included',management:true});
  const q=quote(p,listing,options);
  assert.deepEqual(quote(p,listing,options),q);
  for(const item of Object.values(q)){
   assert.ok(Number.isFinite(item.value));
   assert.ok(item.detail.length>0&&item.detail.length<=450);
   assert.ok(item.refs.length&&item.refs.every(r=>r.label&&new URL(r.url).protocol==='https:'));
  }
  q.condo.refs[0].label='';
  assert.ok(quote(p,listing).condo.refs[0].label);
 }
 assert.equal(JSON.stringify(examples),before);
});
