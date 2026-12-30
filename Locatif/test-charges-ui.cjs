'use strict';
// Parcours réel de l’édition autonome, dans deux profils de navigateur vierges.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.env.LOCATIF_HTML||path.join(__dirname,'Locatif-V4.0.html');
async function check(local){
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:[local?'--disable-webgl':'--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:960},reducedMotion:local?'reduce':'no-preference',locale:'fr-FR'});
  const errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  const el=s=>p.locator(s),read=async s=>(await el(s).innerText()).replace(/\s/g,'');
  const hit=a=>el('[data-act="'+a+'"]:visible').first().click();
  const go=i=>el('[data-ch-step="'+i+'"]').click();
  const seek=async t=>el('#chTime').evaluate((input,t)=>{input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}))},t);
  const end=async i=>{await go(i);await seek(1000)};
  const projection=()=>el('#homeFlows').innerText();
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await hit('go:projects');await hit('examples');await p.click('#confirm');
  await el('.project').filter({hasText:'C2 · Chavanoz'}).first().locator('[data-act^="open:"]').click();
  const before=await projection();
  await hit('chargeLesson:1');
  assert.equal(await el('#chCanvas').getAttribute('data-render'),local?'local':'three');
  assert.equal(await el('#chCanvas canvas').count(),2);
  if(local)assert.equal(await read('#chPlay'),'Rejouer');
  else{
   await p.waitForFunction(()=>+document.getElementById('chTime').value>5);
   await p.click('#chPlay');
   assert.equal(await read('#chPlay'),'Lire');
  }
  await seek(330);assert.equal(await read('#chMeter'),'325,00€');
  await seek(1000);assert.equal(await read('#chMeter'),'680,00€');
  assert.match(await read('#chExplain'),/650,00€.*30,00€.*680,00€/);
  await el('#chTrialAmount').fill('20');await p.click('#chTry');await seek(1000);
  assert.equal(await read('#chMeter'),'670,00€');
  await p.click('#chNext');await seek(1000);assert.match(await read('.chPoint'),/compléterde120,00€/);
  assert.equal(await read('#chMeter'),'108,33€');
  assert.match(await read('.chStrong'),/78,33€/);
  await el('#chTrialAmount').fill('40');await p.click('#chTry');
  assert.match(await read('.chPoint'),/rendre120,00€/);
  await p.click('#chReset');assert.match(await read('.chPoint'),/équilibre/);
  await end(2);assert.equal(await read('#chMeter'),'79,17€');
  await el('#chTaxAmount').fill('120');await p.click('#chTestTax');await seek(1000);
  assert.match(await read('#chExplain'),/9,80€.*69,37€/);
  assert.equal(await el('.chActor').count(),3);
  await end(3);assert.equal(await read('#chMeter'),'196,93€');
  assert.match(await read('#chExplain'),/78,93€.*12,00€.*26,00€.*80,00€/);
  await end(2);assert.match(await read('.chStrong'),/79,17€/);
  await end(4);assert.match(await read('#chMeter'),/-2103,11€/);
  assert.match(await read('.chDetails'),/3313,20€.*950,00€.*947,20€/);
  assert.ok(await el('.chTable').isVisible());
  for(const id of [1,2,3,4,5,0]){
   await el('#v3Selector').selectOption(String(id));
   await seek(1000);
   assert.doesNotMatch(await read('#chLesson'),/NaN|undefined|Infinity|-0,00€/);
   assert.match(await read('#chExplain'),/Intérêts.*Capitalnondéduit/);
   if([1,3].includes(id))assert.match(await read('#chLedger'),/Abattement/);
   if(id>=4)assert.match(await read('#chBanner'),/Basedel’IS/);
   if(id===2||id===3)assert.match(await read('#chLedger'),/7996,80€/);
  }
  await el('#chYear').selectOption('2');assert.match(await read('#chExplain'),/2028/);
  await p.click('#chNext');await el('#chYear').selectOption('1');await seek(1000);
  assert.equal(await read('#chMeter'),'680,00€');
  await el('#chSpeed').selectOption('2');await el('#chChain').check();
  await seek(982);await p.click('#chPlay');
  await el('[data-ch-step="1"][aria-pressed=true]').waitFor();await seek(1000);
  await el('#chChain').uncheck();
  for(const width of [320,375,390,500,768,1024,1440]){
   await p.setViewportSize({width,height:885});
   for(const i of [0,1,2,3,4]){
    await end(i);
    const issue=await p.evaluate(async()=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const doc=document.documentElement;
     if(doc.scrollWidth>doc.clientWidth+1)return 'débordement de la page';
     const frame=document.getElementById('chWorld'),bounds=frame.getBoundingClientRect();
     if(!frame.hidden)for(const e of frame.querySelectorAll('#chLabels span')){
      const r=e.getBoundingClientRect();
      if(r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>bounds.bottom+1)return e.textContent;
     }
     return '';
    });
    assert.equal(issue,'',width+' px, étape '+(i+1)+' · '+issue);
   }
  }
  await hit('chargeLesson:off');await el('#vCanvas').waitFor();
  assert.equal(await el('#chCanvas canvas').count(),0);
  await hit('chargeLesson:on');await el('#chLesson').waitFor();
  await hit('go:home');assert.equal(await projection(),before);
  await hit('chargeLesson:1');await seek(1000);
  assert.equal(await read('#chMeter'),'680,00€');
  await hit('go:home');await p.reload();assert.equal(await projection(),before);
  assert.deepEqual(errors,[]);
  console.log((local?'Projection locale et mouvement réduit':'Three.js')+' · 5 étapes, 6 régimes, essais, lecture et 35 dispositions hors ligne OK');
 }finally{await browser.close()}
}
(async()=>{await check(false);await check(true)})().catch(err=>{console.error(err);process.exitCode=1});
