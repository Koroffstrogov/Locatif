// Ouvrir le fichier livré avec Playwright, sans serveur ni accès réseau.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=process.env.LOCATIF_HTML||['../outputs/Locatif-V3.0.html','Locatif-V3.0.html'].find(f=>fs.existsSync(f));

async function test(local){
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:local?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1480,height:950},offline:true,reducedMotion:local?'reduce':'no-preference'});
  const errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  const read=async s=>(await p.locator(s).first().innerText()).replace(/\s/g,'');
  const hit=async k=>p.locator('[data-act="'+k+'"]:visible').first().click();
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await hit('go:learn');
  assert.equal(await p.locator('.vArchipelago').getAttribute('data-render'),local?'local':'three');
  assert.match(await read('[data-side=in]'),/81,7%/);
  assert.match(await read('[data-side=out]'),/74,2%/);
  assert.equal(await p.locator('.vIsland').count(),6);
  assert.match(await read('#vScale'),/1000€/);
  await hit('v3Unit:month');
  assert.match(await read('[data-side=in]'),/931,00€/);
  assert.match(await read('[data-side=out]'),/844,88€/);
  await hit('v3Unit:year');
  await hit('v3Walk:0');
  if(local){
   assert.equal(await read('#vDelivered'),'11172,00€');
   assert.match(await p.locator('[data-act=v3Motion]').getAttribute('title'),/Animer/);
   await hit('v3Replay');
  }
  await p.waitForFunction(()=>document.querySelector('#vDelivered').textContent.startsWith('1'));
  await hit('v3Motion');
  const paused=await read('#vDelivered');
  await p.waitForTimeout(740);
  assert.equal(await read('#vDelivered'),paused);
  await p.selectOption('#v3Speed','4');
  assert.equal(await read('#vDelivered'),paused);
  await hit('v3Motion');
  await p.waitForFunction(()=>document.querySelector('#vDelivery').style.width==='100%');
  assert.equal(await read('#vDelivered'),'11172,00€');
  await hit('v3Walk:1');
  await hit('v3Walk:2');
  assert.match(await read('.vExplain'),/36,07€/);
  assert.equal(await p.locator('.vParts details').count(),2);
  await p.locator('.vParts summary').nth(1).click();
  assert.match(await read('.vParts details[open]'),/assurance/);
  await p.waitForFunction(()=>document.querySelector('#vDelivery').style.width==='100%');
  assert.equal(await read('#vDelivered'),'10138,55€');
  await hit('v3Clear');await hit('v3Phase:buy');
  assert.equal(await p.locator('[data-ville=bank] span').count(),2);
  await p.selectOption('#v3Selector','4');await hit('v3Phase:sale');
  assert.match(await read('[data-side=other]'),/11399,13€/);
  assert.match(await read('.vExit'),/22226,61€/);
  await hit('v3Motion');
  for(const w of [320,375,390,492,533,590,768,1091,1150,1230,1400,1920]){
   await p.setViewportSize({width:w,height:880});
   for(const phase of ['year','buy','sale']){
    await hit('v3Phase:'+phase);
    const issues=await p.evaluate(()=>{
     const labels=[...document.querySelectorAll('.vIsland')];
     const rect=document.querySelector('#vCanvas').getBoundingClientRect();
     const errors=[];
     for(let i=0;i<labels.length;i++){
      const box=labels[i].getBoundingClientRect();
      if(box.left<rect.left-1||box.right>rect.right+1||box.top<rect.top-1||box.bottom>rect.bottom+1)errors.push('hors scène '+labels[i].innerText);
      for(const b of labels.slice(i+1)){
       const r=b.getBoundingClientRect();
       if(Math.min(box.right,r.right)>Math.max(box.left,r.left)+.5&&Math.min(box.bottom,r.bottom)>Math.max(box.top,r.top)+.5)errors.push(labels[i].innerText+' / '+b.innerText);
      }
     }
     if(document.documentElement.scrollWidth>innerWidth)errors.push('largeur');
     if(document.querySelector('.vFlows').scrollWidth>document.querySelector('.vFlows').clientWidth+1)errors.push('panneau');
     return errors;
    });
    assert.deepEqual(issues,[],w+' '+phase+' '+issues.join(', '));
   }
  }
  assert.deepEqual(errors,[]);
  console.log((local?'Projection locale et mouvement réduit':'Three.js')+' · compteurs, pause, vitesse, ventilation, 36 dispositions et fonctionnement hors ligne OK');
 }finally{await browser.close()}
}
(async()=>{await test(false);await test(true)})().catch(err=>{console.error(err);process.exit(1)});
