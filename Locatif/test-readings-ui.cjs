'use strict';
// Les montants des cartes, de la visite et du détail restent comparables.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const samples=require('./catalogue-38230.json');
require('./engine');require('./resale');
const sample=code=>structuredClone(samples.projects.find(x=>x.name.startsWith(code+' ·')));
const file=process.env.LOCATIF_HTML||path.join(__dirname,'Locatif-V4.0.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--disable-webgl']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:900},reducedMotion:'reduce',locale:'fr-FR'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const el=q=>page.locator(q),text=async q=>(await el(q).innerText()).replace(/\s/g,'');
  const hit=a=>el('[data-act="'+a+'"]:visible').first().click();
  const nav=k=>el('#rail [data-act="go:'+k+'"]').click();
  const upload=async(...projects)=>{
   const data={version:samples.version,current:projects[0].uid,projects};
   await el('#reader').setInputFiles({name:'cas.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await el('#confirm').click();
  };
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await nav('projects');
  await page.click('[data-pc-scope=catalog]');
  const p4=sample('P4'),c2=sample('C2');
  p4.p.rent=2500;p4.budget=-150;
  c2.strategy=2;c2.furnished={premium:123};
  await upload(p4,c2,c2);
  assert.equal(await el('.project').count(),3);
  assert.match(await text('.project.current .projstats'),/Surplusmoyen.*536,67€/);
  await upload(sample('P4'));
  assert.equal(await el('.project').count(),4);
  assert.equal(await el('.project').filter({hasText:'Dossier n°'}).count(),2);
  assert.match(await text('#pcRows [data-pc-code=P4]'),/536,67€/);
  const card=el('.project').filter({hasText:'C2 ·'});
  assert.match((await card.locator('.projstats').innerText()).replace(/\s/g,''),/LoyermeubléHC.*773€.*BaseHC650€/);
  await card.locator('[data-act^="open:"]').click();
  await nav('project');
  assert.match(await text('#vQuickSummary'),/LoyermeubléHC.*773,00€/);
  await nav('learn');
  assert.match(await text('[data-side=in] .vGroupHead'),/€\/an/);
  await hit('v3Unit:month');
  assert.match(await text('[data-side=in] .vGroupHead'),/€\/mois/);
  assert.match(await text('#vRead'),/Montantsannuels.*moismoyen/);
  await nav('projects');
  const exit=sample('P1');
  exit.sale={...exit.sale,selected:1,prices:{1:1000}};
  await upload(exit);
  await nav('project');
  assert.match(await text('#vQuickSummary'),/Complémentàlavente/);
  await hit('go:sale');
  assert.match(await text('#saleResult'),/Complémentàverser\d/);
  await nav('learn');
  await hit('v3Phase:sale');
  for(const id of [0,4,5]){
   await el('#v3Selector').selectOption(String(id));
   assert.match(await text('.vExplain'),/Lefoyerdoitajouter/);
   assert.match(await text('.vExit'),/Soldeàfinancer-.*Soldenetdufoyer/);
   assert.doesNotMatch(await text('#vRead'),/Totalrécupéré-/);
  }
  await nav('project');await hit('go:sci');
  assert.match(await text('.scBridge'),/BesoindelaSCI.*Àverseràlasortie/);
  // Une hausse du prix peut annuler le gain au franchissement de la surtaxe.
  await nav('projects');
  const q={...Engine.base,price:169900,rules:Engine.rules()};
  const sale={...Resale.defaults(),selected:5,prices:{5:232642.51}};
  const row=Resale.project(q,Engine.run(q,25),sale).rows[0];
  sale.fixed=214541.50-row.balance-row.invested+row.refund-row.adjustment;
  await upload({uid:'seuil-5',name:'Deux équilibres',p:q,sale});
  await nav('project');await hit('go:sale');
  assert.match(await text('#saleFloor'),/au-delàde232642,50€.*prochainseuild’équilibre/);
  assert.doesNotMatch(await text('#saleFloor'),/Ilfaudraitvendre/);
  // Les 960 € mis en réserve diminuent le besoin sans modifier le produit de cession.
  await nav('projects');
  await upload({uid:'sortie-1',name:'Réserve disponible',p:{...q,maintenancePaid:false},sale:exit.sale});
  await nav('project');await hit('go:sale');
  assert.match(await text('#saleResult'),/Manqueavantréserveetexcédents167884,14€.*ilreste166924,14€àverser/s);
  await nav('learn');await hit('v3Phase:sale');
  assert.match(await text('.vExplain'),/Lefoyerdoitajouter166924,14€/);
  assert.deepEqual(errors,[]);
  console.log('Variantes, surplus, loyer meublé, périodes, vente déficitaire, réserve et saut de surtaxe OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
