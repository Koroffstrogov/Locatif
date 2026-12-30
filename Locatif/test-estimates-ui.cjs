'use strict';
// Ouvre l'édition autonome dans un contexte vierge, hors connexion.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const samples=require('./catalogue-38230.json').projects;
const sample=code=>samples.find(x=>x.name.startsWith(code+' '));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--disable-webgl']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:900},locale:'fr-FR'});
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  page.setDefaultTimeout(6000);
  const el=q=>page.locator(q);
  const read=async q=>(await el(q).innerText()).replace(/\s/g,'');
  const hit=act=>el('[data-act="'+act+'"]:visible').first().click();
  const field=k=>el('[data-key="'+k+'"]');
  const amount=async k=>Number(await field(k).inputValue());
  const amounts=async expected=>{
   for(const [k,v] of Object.entries(expected))assert.equal(await amount(k),v,k);
  };
  const projects=async()=>{await hit('go:projects');await el('.project').first().waitFor()};
  const example=async code=>{
   const card=el('.project').filter({has:page.locator('h2',{hasText:code+' ·'})});
   await card.locator('[data-act^="open:"]').click();
   await el('#homeFlows').waitFor();
  };
  const estimates=async()=>{await hit('estimates');await el('#esForm').waitFor()};
  const cancel=()=>el('#esForm [data-act="close"]').click();
  const apply=async()=>{await el('#esApply').click();await el('#esForm').waitFor({state:'hidden'})};
  const saveFiche=()=>el('#fileform [type="submit"]').click();
  const resizeProperty=async area=>{
   await el('#listingSummary button').click();
   await el('#fi-area').fill(String(area));
   await saveFiche();
  };
  const selected=k=>el('#use-'+k);
  const exportActive=async()=>{
   await hit('export');
   const [file]=await Promise.all([page.waitForEvent('download'),hit('json')]);
   const saved=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
   return saved.projects.find(x=>x.uid===saved.current);
  };
  const url=pathToFileURL(path.resolve(process.env.LOCATIF_HTML||path.join(__dirname,'Locatif-V4.0.html'))).href;
  await page.goto(url);await el('#homeFlows').waitFor();
  await projects();await hit('examples');await el('#confirm').click();
  await example('C2');
  const original=sample('C2').p;
  const initial=Object.fromEntries(['price','agency','management','rent','propertyTax','condo'].map(k=>[k,original[k]]));
  const linked=async condo=>assert.equal(await amount('recovery'),+(36000/condo).toFixed(2));
  await amounts(initial);
  await amounts({propertyTax:950,condo:1300,rent:650});await linked(1300);
  await estimates();
  await amounts(initial);
  assert.ok(await selected('propertyTax').isChecked());
  assert.ok(await selected('condo').isChecked());
  assert.match(await read('#es-new-propertyTax'),/950€\/an/);
  assert.match(await read('#es-new-condo'),/1300€\/an/);
  assert.match(await read('#es-info-condo'),/1100€à1950€/);
  assert.ok(await selected('agency').isDisabled());
  await el('#es-info-propertyTax summary').click();
  assert.match(await read('#es-info-propertyTax'),/808€.*880€/);
  assert.ok(await el('#es-info-propertyTax a[href^="https:"]').count()>=2);
  await el('#es-area').fill('90');
  await el('#es-agent').selectOption('agent');
  assert.ok(await selected('management').isChecked());
  await cancel();await amounts(initial);await linked(1300);
  await estimates();assert.equal(await el('#es-area').inputValue(),'71');
  // Seule la taxe suit le passage à 80 m² après désactivation de la copropriété.
  await selected('propertyTax').check();await selected('condo').uncheck();
  await el('#es-area').fill('80');
  await apply();
  await amounts({...initial,propertyTax:1050});await linked(1300);
  await estimates();assert.ok(!(await selected('condo').isChecked()));
  await selected('condo').check();await apply();
  await amounts({propertyTax:1050,condo:1450,rent:650});await linked(1450);
  // Un taux personnalisé réactive la ligne décochée, avant validation.
  await estimates();await selected('condo').uncheck();
  await el('#esRates summary').click();await el('#es-condoRate').fill('20');
  assert.ok(await selected('condo').isChecked());
  await apply();await amounts({propertyTax:1050,condo:1600});await linked(1600);
  await estimates();await el('#esRates summary').click();
  await el('#es-condoRate').fill('');await el('#es-area').fill('71');
  await apply();await amounts({propertyTax:950,condo:1300,rent:650});await linked(1300);
  // La saisie directe coupe le lien pour ce seul montant.
  await field('condo').fill('1432');await field('rent').focus();
  await resizeProperty(80);
  await amounts({propertyTax:1050,condo:1432});await linked(1432);
  await estimates();
  assert.ok(await selected('propertyTax').isChecked());
  assert.ok(!(await selected('condo').isChecked()));
  await cancel();
  await estimates();
  assert.equal(await el('#es-mode').inputValue(),'seller');
  assert.ok(await el('#es-mode').isDisabled());
  assert.ok(await el('#es-agencyRate').isHidden());
  assert.ok(await selected('agency').isDisabled());
  assert.match(await read('#es-info-agency'),/chargeduvendeur/);
  assert.equal(await el('#es-info-agency a').getAttribute('href'),sample('C2').listing.url);
  await apply();
  await amounts({price:169900,agency:0});
  assert.equal((await exportActive()).p.recovery,36000/1432);
  console.log('C2 · aperçu, annulation, saisie manuelle, récupération exacte et honoraires vendeur OK');

  // Les justificatifs priment, même si on change les paramètres de l'estimation.
  await projects();await example('P2');await estimates();
  assert.ok(await selected('propertyTax').isDisabled());
  await el('#es-area').fill('90');
  assert.ok(await selected('propertyTax').isDisabled());
  await apply();await amounts({propertyTax:997});
  await projects();await example('C3');await estimates();
  assert.equal(await el('#es-mode').inputValue(),'included');
  assert.ok(await el('#es-mode').isDisabled());
  assert.ok(await el('#es-asking').isDisabled());
  assert.ok(await selected('agency').isDisabled());
  assert.ok(await selected('condo').isDisabled());
  assert.match(await read('#es-new-agency'),/9000€/);
  await apply();await amounts({price:210000,agency:9000,condo:918});

  await projects();await hit('new');
  assert.equal(await el('#model').inputValue(),'blank');
  await el('#title').fill('Contrôle des estimations');
  await el('#fi-area').fill('71');
  await saveFiche();
  await amounts({propertyTax:0,condo:0});
  await el('#listingSummary button').click();await el('#fi-town').fill('Chavanoz');
  await saveFiche();
  await amounts({price:0,propertyTax:950,condo:1300});
  await field('rent').fill('800');
  await estimates();
  await el('#es-asking').fill('210000');await el('#es-mode').selectOption('included');
  await el('#es-agencyRate').fill('5');
  assert.ok(await selected('agency').isChecked());
  assert.match(await read('#es-info-agency'),/200000.*210000/);
  await el('#es-agent').selectOption('agent');await el('#es-managementRate').fill('7');
  assert.match(await read('#es-new-management'),/7.*56.*mois/);
  await apply();
  const financed={price:200000,agency:10000,rent:800,management:7};
  await amounts(financed);
  await estimates();
  assert.equal(await el('#es-asking').inputValue(),'210000');
  await selected('agency').check();await apply();await amounts(financed);
  await estimates();await el('#es-mode').selectOption('extra');await el('#es-asking').fill('200000');
  await el('#es-agent').selectOption('self');
  assert.ok(await el('#es-managementRate').isDisabled());
  await apply();await amounts({...financed,management:0});
  await page.reload();await el('#homeFlows').waitFor();
  await amounts({...financed,management:0,propertyTax:950,condo:1300});
  await estimates();
  assert.equal(await el('#es-mode').inputValue(),'extra');
  assert.equal(await el('#es-asking').inputValue(),'200000');
  await selected('agency').check();await apply();await amounts({...financed,management:0});
  await resizeProperty(80);
  await amounts({propertyTax:1050,condo:1450});
  const saved=await exportActive();
  assert.equal(saved.estimation.asking,200000);assert.equal(saved.estimation.agencyMode,'extra');
  assert.deepEqual(saved.estimation.auto,['propertyTax','condo']);
  assert.equal(saved.listing.sources.propertyTax.state,'estimated');
  assert.equal(saved.p.price+saved.p.agency,210000);
  await el('#homeDetails summary').click();
  await field('agency').fill('8000');await field('rent').focus();
  await field('price').fill('180000');await field('rent').focus();
  await amounts({price:180000,agency:8000});
  console.log('Fiche vierge, protections, agence, gestion, rechargement et export OK');

  // Hors secteur, aucune extrapolation tant que le montant au m² manque.
  await estimates();await el('#es-town').fill('Lyon');
  for(const key of ['propertyTax','condo']){
   assert.ok(await selected(key).isDisabled());
   assert.match(await read('#es-new-'+key),/Indisponible/);
  }
  if(!(await el('#es-taxRate').isVisible()))await el('#esRates summary').click();
  await el('#es-taxRate').fill('12.5');
  assert.ok(await selected('propertyTax').isEnabled());
  assert.ok(await selected('condo').isDisabled());
  await el('#es-condoRate').fill('20');
  await apply();await amounts({propertyTax:1000,condo:1600});
  await page.reload();await el('#homeFlows').waitFor();
  await estimates();assert.equal(await el('#es-town').inputValue(),'Lyon');
  assert.equal(await el('#es-taxRate').inputValue(),'12.5');
  assert.equal(await el('#es-condoRate').inputValue(),'20');
  await cancel();await resizeProperty(60);
  await amounts({propertyTax:750,condo:1200});
  console.log('Hors secteur, paramètres personnalisés et suivi de la surface OK');

  for(const width of [320,390,768,1366]){
   await page.setViewportSize({width,height:820});
   await estimates();await el('#es-town').fill('Chavanoz');
   if(!(await el('#es-taxRate').isVisible()))await el('#esRates summary').click();
   await el('#es-taxRate').fill('');await el('#es-condoRate').fill('');
   await el('#es-info-condo summary').click();
   const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],#esForm,.esBar,.esTile')]
    .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.id||x.className||x.tagName));
   assert.deepEqual(overflow,[],width+' px · '+overflow.join(', '));
   await cancel();
  }
  // Un ajustement de loyer en meublé ne doit pas modifier l'annonce d'origine.
  const furnished=structuredClone(sample('C2'));
  Object.assign(furnished,{name:'Meublé · Test',uid:'meuble-test',notes:'',catalogCopy:true,strategy:2,furnished:{premium:125}});
  furnished.listing.example='';
  furnished.listing.recoveryMode='manual';furnished.p.recovery=27.692307692307693;
  const data={version:'locatif.v1.1',current:furnished.uid,projects:[furnished]};
  await projects();
  await el('#reader').setInputFiles({name:'meuble.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await el('#confirm').click();await example('Meublé');
  await amounts({rent:650,recovery:27.69});
  assert.match(await read('#rentalSummary'),/BaseHC650,00€.*125,00€.*775,00€HC/);
  await hit('rental');assert.equal(await el('#rtAmount').inputValue(),'680');
  assert.match(await read('#rtFurnished'),/775,00€HC/);
  await el('#rtAmount').fill('700');assert.match(await read('#rtFurnished'),/795,00€HC/);
  await el('#rtAmount').fill('680');await el('#rtApply').click();
  assert.equal((await exportActive()).p.recovery,furnished.p.recovery);
  await estimates();await el('#es-agent').selectOption('agent');
  assert.match(await read('#es-new-management'),/54,25€/);
  await cancel();await el('#v3Selector').selectOption('0');
  assert.doesNotMatch(await read('#rentalSummary'),/Scénariomeublé/);
  await amounts({rent:650});
  assert.deepEqual(errors,[]);
  console.log('Quatre largeurs, loyer meublé et conservation des valeurs exactes OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
