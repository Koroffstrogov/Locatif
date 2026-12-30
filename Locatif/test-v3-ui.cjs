// Exécuter avec Playwright et LOCATIF_BROWSER pointant sur Chrome.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--enable-unsafe-swiftshader']});
try{
 const file='Locatif-V4.0.html',root=fs.existsSync(file)?'.':'../outputs';
 const pathFor=name=>pathToFileURL(path.resolve(root,name)).href;
 const p=await browser.newPage({viewport:{width:1366,height:900}}),errors=[];
 p.setDefaultTimeout(5200);p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').first().click(),txt=async sel=>(await p.locator(sel).innerText()).replace(/\s/g,'');
 const nav=async k=>{if(p.viewportSize().width<=900)await hit('menu');await p.locator('#rail [data-act="go:'+k+'"]').click()};
 const download=async()=>{await hit('export');const [dl]=await Promise.all([p.waitForEvent('download'),hit('json')]);return JSON.parse(fs.readFileSync(await dl.path(),'utf8'))};
 const check=async k=>{const dims=await p.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);assert.ok(dims[1]<=dims[0]+1,'Largeur '+dims+' · '+k)};
 await p.goto(pathFor(file));await p.waitForSelector('#homeFlows');await nav('learn');await p.waitForSelector('#vCanvas [data-ville=home]');assert.equal(await p.locator('#rail nav button').count(),6);
 assert.match(await txt('.vExplain'),/208,15/);await hit('v3Jump:10');assert.match(await txt('.vExplain'),/522,43/);assert.match(await txt('#vOnMap'),/3parts/);
 await hit('v3Choose');await hit('v3Strategy:4');assert.match(await txt('.vExplain'),/modifiepas/);
 await hit('v3How');await hit('v3GoStep:0');assert.match(await txt('.vExplain'),/16500,00/);
 await p.locator('[data-ville=bank]').click();assert.match(await txt('.vExplain'),/banque/i);await hit('v3Clear');await hit('v3Flow:0');assert.ok(await p.locator('.vFlow.focus').count());
 for(let i=0;i<6;i++){
  await p.selectOption('#v3Selector',String(i));
  for(let phase of ['buy','year','sale']){
   await hit('v3Phase:'+phase);assert.ok(await p.locator('.vFlow').count());assert.equal(await p.locator('#vCanvas canvas').count(),2);
   for(let lens of ['cash','book','tax','wealth']){await hit('v3Lens:'+lens);assert.doesNotMatch(await txt('.vNumbers'),/NaN|undefined|—€/);}
   if(phase==='sale')assert.match(await txt('.vNumbers'),new RegExp(['33640,78','10271,51','42960,79','7210,97','22226,61','22226,61'][i]));
  }
 }
 console.log('Six stratégies et 72 lectures OK');
 await hit('v3Phase:year');await p.selectOption('#v3Speed','4');await hit('v3Play');await p.waitForFunction(()=>+document.getElementById('v3Range').value>1);await hit('v3Play');await hit('v3Back');await hit('v3Next');
 await hit('v3Timeline');await hit('advanced');await p.check('#f21-other');await p.fill('[data-f21=otherFrom]','11');await p.fill('[data-f21=gross]','4100');await p.locator('#form21 button[type=submit]').click();
 await hit('v3Resume');await hit('v3Jump:11');assert.match(await txt('.vExplain'),/4100/);
 await nav('duel');await p.locator('.vAnnual summary').click();assert.equal(await p.locator('.vBars button').count(),25);await p.selectOption('[data-bridge=a]','2');await p.selectOption('[data-bridge=b]','4');
 assert.ok(await p.locator('.brLine').count());await hit('bridgeTry:office');assert.match(await txt('.brTrial'),/temporaire/);await hit('bridgeYear:20');await hit('bridgeTry:');await hit('bridgeScene:2');
 assert.equal(await p.inputValue('#v3Hold'),'20');await nav('project');await check('project');await p.locator('[data-slide=rent]').fill('1000');await nav('learn');await p.reload();await p.waitForSelector('#homeFlows');await nav('learn');await p.waitForSelector('.vFlow');assert.equal(await p.inputValue('#v3Selector'),'2');assert.equal(await p.inputValue('#v3Hold'),'20');console.log('Événements, comparateur et sauvegarde OK');
 for(const [hub,pages] of [['project',['acq','ope','timeline','tax','schedule','rules','study','sci','sale','dash']],['opt',['deal','solve','audit','compare','invest']]]){
   for(const k of pages){await nav(hub);await hit('go:'+k);assert.equal(await p.getAttribute('body','data-space'),k);assert.ok((await txt('#page')).length>80)}
 }
 console.log('15 écrans détaillés OK');
 const saved=await download();assert.equal(saved.projects[0].p.rent,1000);assert.equal(saved.projects[0].p.fiscal21.otherFrom,11);
 for(let width of [320,390,767,910,1150,1440]){
  await p.setViewportSize({width,height:820});
  for(let page of ['home','project','opt','duel','projects','learn']){
   await nav(page);await check(page);
  }
  await p.selectOption('#v3Selector','4');await hit('v3Phase:buy');await check('buy');await hit('v3Phase:year');await check('year');
  await hit('v3Phase:sale');await check('sale');
 }
 console.log('6 espaces à 6 largeurs OK');
 if(fs.existsSync(path.resolve(root,'Locatif-V2.2.html'))){
  const legacy=await browser.newPage();await legacy.goto(pathFor('Locatif-V2.2.html'));await legacy.waitForSelector('#plot');await legacy.locator('[data-act="export"]').click();
  const [dl]=await Promise.all([legacy.waitForEvent('download'),legacy.locator('[data-act="json"]').click()]);const old=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
  await p.locator('#reader').setInputFiles({name:'mes-projets.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});await p.locator('#confirm').click();
  const after=await download(),item=after.projects.find(x=>x.uid===after.current);
  assert.deepEqual(item.p,old.projects[0].p);assert.deepEqual(item.sci,old.projects[0].sci);console.log('Import V2.2 OK');
 }
 assert.deepEqual(errors,[]);console.log('Interface V4 OK');
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
