'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./engine');
require('./listing');
require('./estimates');
const samples=require('./catalogue-38230.json').projects;
const e={mode:'cc',amount:680,provision:30,condo:1280,recoveryMode:'provision',recovery:0};

test('Un seul loyer HC et une seule récupération, vacance comprise',()=>{
 const x=Listing.calculate(e);
 assert.deepEqual(x,{rent:650,cc:680,owner:920,recoverable:360,recovery:28.125});
 const p={...Engine.base,rules:Engine.rules(),rent:x.rent,condo:e.condo,recovery:x.recovery};
 const y=Engine.run(p).years[0];
 assert.equal(y.rent,650*12*.98);
 assert.equal(y.condo,1280-360*.98);
 const unlinked=Listing.calculate({...e,recoveryMode:'manual',recovery:50});
 assert.equal(unlinked.owner,640);
 assert.equal(unlinked.rent,650);
 const hc=Listing.calculate({...e,mode:'hc',amount:650,provision:null,recoveryMode:'manual'});
 assert.equal(hc.cc,null);assert.equal(hc.rent,650);
 assert.equal(Listing.calculate({...e,provision:0}).cc,680);
 assert.equal(Listing.calculate({...e,amount:.3,provision:.1}).rent,.2);
});
test('Refus des incohérences sans transformer une valeur manquante en zéro',()=>{
 for(const bad of [{mode:'bad'},{amount:null},{provision:null},{provision:-10},{condo:0},{condo:300},{amount:20},{condo:Infinity},{recoveryMode:'manual',recovery:101}])
  assert.throws(()=>Listing.calculate({...e,...bad}));
 assert.equal(Listing.calculate({...e,condo:305,recoveryMode:'manual',recovery:12}).recovery,12);
});
test('Import ancien ou dégradé et champs inattendus',()=>{
 const legacy=Listing.restore(undefined,Engine.base);
 assert.equal(legacy.mode,'hc');
 assert.equal(legacy.provision,null);
 assert.equal(Listing.provenance(legacy,Engine.base,'price').state,'estimated');
 assert.equal(Listing.provenance(Listing.empty(),{price:0},'price').state,'missing');
 assert.equal(Listing.provenance(Listing.empty(),Engine.base,'price').state,'estimated');
 const invalid=Listing.restore({url:'javascript:alert(0)',seen:'2026-02-29',area:-5,rooms:1.75,checks:['tax','tax','x'],
  ges:'Y',mode:'cc',provision:-2,lease:[],sources:{price:{state:'__proto__'},rent:{state:'confirmed',date:'2026-01-03',url:'file:///invalid'}}},Engine.base);
 assert.equal(invalid.url+invalid.seen+invalid.ges+invalid.lease,'');
 assert.equal(invalid.mode,'hc');assert.equal(invalid.sources.price,undefined);
 assert.equal(invalid.sources.rent.url,'');assert.equal(invalid.sources.rent.date,'2026-01-03');
 assert.deepEqual(invalid.checks,['tax']);assert.equal(invalid.rooms,null);assert.equal(invalid.area,null);
 assert.equal(Listing.restore(e,Engine.base).recoveryMode,'manual');
});
test('La confirmation vaut pour la valeur justifiée et reste traçable sur les variantes',()=>{
 const l=Listing.clean({sources:{price:{state:'confirmed',original:123000,detail:'mandat'}}});
 assert.equal(Listing.provenance(l,{price:123000},'price').state,'confirmed');
 assert.equal(Listing.provenance(l,{price:124000},'price').state,'estimated');
 assert.equal( l.sources.price.original,123000);
 assert.equal(Listing.provenance(l,{price:123000},'price').state,'confirmed');
});
test('Les huit exemples conservent les montants, les liens et la fiabilité des données',()=>{
 assert.equal(samples.length,8);
 assert.equal(new Set(samples.map(x=>x.listing.url)).size,8);
 for(const {p,listing:l} of samples){
  assert.deepEqual(Listing.restore(l,p),l);
  assert.equal(Engine.run(p).errors.length,0);
  assert.equal(l.sources.condo.original,p.condo);
  assert.equal(l.quality.area,'confirmed');
  assert.ok(l.area&&l.rooms&&l.seen);
  if(l.mode==='cc'){
   const calc=Listing.calculate({...l,amount:l.sources.rentCC.original,condo:p.condo});
   assert.equal(calc.rent,p.rent);assert.ok(Math.abs(calc.recovery-p.recovery)<.000051);
   assert.equal(Listing.provenance(l,p,'rent').state,l.example.includes('C2')?'calculated':'estimated');
  }
 }
});
test('Catalogue · seuls les postes estimés suivent la commune et la surface',()=>{
 const amounts={
  P1:[850,950],P2:[997,1150],P3:[850,1000],P4:[1500,1740],
  C1:[600,800],C2:[950,1300],C3:[800,918],C4:[1100,2320]
 };
 const known={propertyTax:['P2'],condo:['P4','C3','C4']};
 assert.equal(new Set(samples.map(x=>x.uid)).size,8);
 for(const {uid,p,listing,estimation} of samples){
  const code=uid.split('-')[1];
  assert.equal(listing.example,uid);
  assert.deepEqual([p.propertyTax,p.condo],amounts[code],code);
  const q=Estimates.quote(p,listing);
  for(const k of Object.keys(known)){
   const confirmed=known[k].includes(code),source=listing.sources[k];
   assert.equal(estimation.auto.includes(k),!confirmed,code+' · '+k);
   assert.equal(Listing.provenance(listing,p,k).state,confirmed?'confirmed':'estimated');
   assert.equal(source.at,p[k]);
   assert.ok(source.detail&&source.url);
   if(!confirmed)assert.equal(p[k],q[k].value);
  }
  if(code==='C2'){
   assert.equal(Listing.provenance(listing,p,'price').state,'confirmed');
   assert.equal(listing.recoveryMode,'provision');
   assert.ok(Math.abs(p.condo*p.recovery/100-360)<.001);
  }
  if(code==='C3')assert.deepEqual([p.price,p.agency],[210000,9000]);
 }
});

test('Catalogue vérifié · payeur, base vendeur, statut des loyers et surfaces',()=>{
 for(const {uid,p,listing:l,estimation,notes,catalogVersion} of samples){
  const code=uid.split('-')[1],buyer=code==='C3';
  assert.equal(catalogVersion,3);
  assert.equal(estimation.agencyMode,buyer?'included':'seller');
  assert.equal(p.agency,buyer?9000:0);
  assert.equal(p.price+p.agency,estimation.asking);
  const quote=Estimates.quote(p,l,estimation).agency;
  assert.equal(quote.value,p.agency);
  assert.equal(quote.price,p.price);
  assert.equal(l.sources.agency.url,l.url);
  assert.equal(l.sources.agency.date,l.seen);
  assert.equal(Listing.provenance(l,p,'agency').state,'confirmed');
  assert.match(l.sources.agency.detail,buyer?/acquéreur/:/charge du vendeur/);
  assert.equal(Listing.provenance(l,p,'rent').state,({C1:'confirmed',C2:'calculated'})[code]||'estimated');
  if(!['C1','C2'].includes(code))assert.notEqual(l.sources.rent.url,l.url);
  assert.ok(notes.length<=3000);
  assert.equal(l.sources.works.state,code==='P3'?'estimated':'missing');
  assert.equal(l.sources.extra.state,code==='P1'?'estimated':'missing');
  assert.equal(p.notary,Engine.charges(p).total);
  assert.equal(l.sources.notary.at,p.notary);
  if(code==='C1')assert.deepEqual([l.area,l.carrez,l.quality.carrez],[43.68,43,'estimated']);
  if(code==='P3')assert.deepEqual([l.carrez,l.quality.carrez],[55.89,'confirmed']);
  if(code==='C2')assert.deepEqual([l.quality.town,l.quality.dpe,l.quality.ges],['confirmed','estimated','estimated']);
  if(code==='C4')assert.equal(p.notary,19456);
 }
});

// Exercer le code d'import des sources, sans navigateur et sans compiler le HTML.
const fs=require('node:fs'),path=require('node:path');
const refs=require('./catalogue-v1-ref.json');
const js=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const restore=new Function('exampleProjects','refs','clone','isExample',
 js('estimates-ui.js')+'\n'+js('catalogue-update.js').replace('/*CATALOGUE_REF*/{}','refs')+'\nreturn restoreListing;'
)(samples,refs,structuredClone,(item,s)=>!item.catalogCopy&&(item.listing?.example===s.uid||item.notes.includes(s.listing.url)));
function previousSample(code){
 const d=structuredClone(samples.find(s=>s.uid.includes('-'+code+'-')));
 const old=refs[d.uid].v2;
 d.catalogVersion=2;
 if(code!=='C3')d.estimation.agencyMode='unknown';
 for(const [k,v] of Object.entries(old.sources)){
  d.listing.sources[k]=structuredClone(v);d.p[k]=v.at;
 }
 for(const [k,v] of Object.entries(old.facts)){
  d.listing[k]=v.value;
  if(v.quality)d.listing.quality[k]=v.quality;else delete d.listing.quality[k];
 }
 d.notes=d.notes.split('\n').map(line=>old.notes.find(v=>v.startsWith(line.split(' · ')[0]+' · '))||line).join('\n');
 return d;
}
function migrate(input){
 const d=structuredClone(input);
 Engine.sync(d.p);
 restore(d,input);
 return d;
}
test('Les huit références v2 migrent une seule fois, y compris les frais automatiques de C4',()=>{
 for(const sample of samples){
  const previous=previousSample(sample.uid.split('-')[1]);
  const d=migrate(previous);
  assert.deepEqual(d,sample);
  assert.deepEqual(migrate(d),sample);
 }
});
test('Les anciens catalogues sans estimation retrouvent les huit originaux sans doublon',()=>{
 for(const sample of samples){
  const old=previousSample(sample.uid.split('-')[1]),prior=refs[old.uid];
  delete old.estimation;delete old.catalogVersion;
  for(const [key,src] of Object.entries(prior.sources)){
   old.p[key]=src.at;old.listing.sources[key]=structuredClone(src);
  }
  old.notes=old.notes.split('\n').filter(s=>!s.startsWith('ESTIMATIONS · '))
   .map(line=>prior.notes.find(v=>v.startsWith(line.split(' · ')[0]+' · '))||line).join('\n');
  assert.deepEqual(migrate(old),sample);
  delete old.listing;
  assert.deepEqual(migrate(old),sample);
  old.notes+='\nDétail personnel';
  assert.ok(migrate(old).notes.endsWith('Détail personnel'));
 }
});
test('Protéger les montants, justificatifs et textes personnels, même en cas de réimport',()=>{
 const custom=previousSample('P3');
 custom.uid='utilisateur-0001';
 custom.listing.carrez=54.8;custom.listing.quality.carrez='confirmed';
 custom.listing.workPlan='Cuisine à 7 500 €';
 custom.listing.checks=['quotes'];
 custom.p.works=7500;
 custom.p.rent=818;
 custom.p.condo=777;
 custom.estimation.auto=['propertyTax'];
 custom.notes+='\nCompte rendu de la visite';
 custom.listing.sources.agency.detail='Mandat personnel';
 custom.listing.sources.rent.detail='Bail signé';
 const current=migrate(custom);
 assert.deepEqual(current.p,custom.p);
 assert.deepEqual(current.estimation,custom.estimation);
 assert.deepEqual(current.listing,custom.listing);
 assert.ok(current.notes.endsWith('Compte rendu de la visite'));
 assert.deepEqual(migrate(current),current);
 const fee=previousSample('P2');fee.p.agency=4050;
 fee.estimation.agencyMode='extra';fee.p.rules.indexedAgency=true;
 assert.deepEqual(migrate(fee).estimation,fee.estimation);
 assert.deepEqual(migrate(fee).listing.sources.agency,fee.listing.sources.agency);
 const manual=previousSample('C4');manual.p.deed.auto=false;
 assert.equal(migrate(manual).p.notary,19455.99);
 assert.deepEqual(migrate(manual).listing.sources.notary,manual.listing.sources.notary);
 const copy=previousSample('C1');copy.catalogCopy=true;
 assert.deepEqual(migrate(copy),copy);
});
