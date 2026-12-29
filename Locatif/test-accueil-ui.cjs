// Ouvrir le fichier local dans un profil de test éphémère, sans réseau.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--disable-webgl']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:768},locale:'fr-FR'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(4500);
  const el=q=>page.locator(q);
  const click=k=>el('[data-act="'+k+'"]:visible').first().click();
  const nav=k=>el('#rail [data-act="go:'+k+'"]').click();
  const read=async q=>(await el(q).innerText()).replace(/\s/g,'');
  const input=(key,v)=>el('[data-key="'+key+'"]').fill(String(v));
  const price=async()=>{await page.waitForSelector('.hmQuote');return read('.hmQuote strong')};
  const check=async()=>{
   const state=await page.evaluate(()=>({
    horizontal:document.documentElement.scrollWidth-document.documentElement.clientWidth,
    cropped:[...document.querySelectorAll('.hmNumber,.hmField,.hmQuote,.hmCard')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)
   }));
   assert.deepEqual(state,{horizontal:0,cropped:[]},JSON.stringify(state)+' à '+page.viewportSize().width+' px');
   assert.doesNotMatch(await read('.hmLayout'),/NaN|undefined|Infinity/);
  };
  await page.goto(pathToFileURL(path.resolve(process.env.LOCATIF_HTML||'Locatif-V3.0.html')).href);
  assert.equal(await price(),'108807€');
  assert.match(await read('#homeYearDetail'),/208,15€/);
  assert.match(await read('.hmBalance'),/33641€/);
  assert.equal(await el('.hmBar').count(),25);
  assert.equal(await el('.hmConfig').locator('button').count(),5);
  await click('homeYear:10');
  assert.equal(await el('#homeYear').inputValue(),'10');
  assert.match(await read('#homeYearDetail'),/281,73€/);
  await click('homeLearn');
  assert.match(await read('.vExplain'),/281,73/);
  assert.match(await read('[data-side=in]'),/Financementduprojet.*Complément/);
  assert.doesNotMatch(await read('[data-side=in]'),/Épargne/);
  await nav('home');
  await click('homeSale');
  assert.match(await read('.vNumbers'),/33640,78/);
  await nav('home');
  await click('homeTable');
  assert.equal(await el('.hmTable tbody tr').count(),25);
  assert.match(await read('.hmTable tfoot'),/89359,22/);
  await el('.hmTable [data-act="homeYear:3"]').click();
  assert.equal(await el('#homeYear').inputValue(),'3');
  await page.selectOption('#homeYear','5');
  assert.equal(await el('.hmBar[aria-pressed=true]').getAttribute('data-act'),'homeYear:5');
  console.log('Cumuls, détail annuel et passage à Comprendre OK');
  await page.selectOption('#homeMetric','first');
  assert.notEqual(await price(),'108807€');
  await page.selectOption('#homeMetric','mean');
  await el('#homeLimit').fill('0');
  assert.equal(await price(),'62790€');
  await page.selectOption('#homeDirection','min');
  await el('#homeLimit').fill('50');
  assert.equal(await price(),'65960€');
  await el('#homeLimit').fill('150');
  await page.selectOption('#homeDirection','max');
  assert.equal(await price(),'108807€');
  await click('homeTry');
  assert.equal(await el('[data-key=price]').inputValue(),'108807');
  assert.match(await read('.hmDiscount'),/respecte/);
  assert.match(await read('.hmConfig'),/valeurdemarché/);
  await nav('projects');
  assert.equal(await el('[data-act^="open:"]').count(),2);
  await el('[data-act^="open:"]').last().click();
  assert.equal(await el('[data-key=price]').inputValue(),'140000');
  await input('down',400000);
  await page.waitForSelector('.hmEmpty');
  assert.equal(await el('.hmQuote').count(),0);
  await input('down',17000);
  assert.equal(await price(),'108807€');
  await el('#homeDetails summary').click();
  await input('agency',6200);
  await input('propertyTax',1350);
  await input('rent',995);
  assert.notEqual(await price(),'108807€');
  await input('term','');
  await el('[data-key=rent]').focus();
  assert.equal(await el('[data-key=term]').inputValue(),'25');
  console.log('Objectifs, copie indépendante, validation de la saisie et frais OK');
  for(const id of [1,2,3,4,5,0]){
   await page.selectOption('#v3Selector',String(id));
   await price();
   await check();
  }
  await page.selectOption('#v3Hold','1');
  assert.equal(await el('.hmBar').count(),1);
  assert.equal(await el('#homeYear').inputValue(),'1');
  await page.selectOption('#v3Hold','30');
  await page.selectOption('#v3Selector','2');
  await el('#homeLimit').fill('210');
  await page.selectOption('#homeMetric','peak');
  const expected=await price();
  await page.reload();
  assert.equal(await price(),expected);
  assert.equal(await el('#homeMetric').inputValue(),'peak');
  assert.equal(await el('#homeLimit').inputValue(),'210');
  assert.equal(await el('#v3Selector').inputValue(),'2');
  assert.equal(await el('[data-key=rent]').inputValue(),'995');
  assert.equal(await el('.hmBar').count(),30);
  for(const width of [320,375,390,540,760,768,900,910,980,1024,1180,1280,1440,1920]){
   await page.setViewportSize({width,height:820});
   await check();
   if(width===390){
    await page.selectOption('#homeYear','29');
    await click('homeTable');
    assert.ok(await el('.hmScroll').evaluate(e=>e.scrollWidth>e.clientWidth));
    await page.keyboard.press('Escape');
   }
  }
  console.log('Six stratégies, sauvegarde et 14 largeurs OK');
  await nav('projects');
  await click('new');
  await el('#title').fill('Nouvel appartement');
  await el('#fileform button[type=submit]').click();
  await page.waitForSelector('.hmEmpty');
  await input('price',180000);
  await input('rent',1100);
  await price();
  assert.match(await read('.hmConfig'),/180000€/);
  await click('localFamily');
  await el('#net19').fill('63000');
  await click('localApply');
  assert.doesNotMatch(await read('.hmConfig'),/àconfirmer/);
  assert.deepEqual(errors,[]);
  console.log('Nouveau projet, rappel de configuration et profil fiscal OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
