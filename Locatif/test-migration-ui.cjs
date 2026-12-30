'use strict';
// Un contexte neuf par mode de stockage. Les données de l'utilisateur ne sont jamais ouvertes.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const seed=require('./catalogue-38230.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--disable-webgl']});
 try{
  for(const fallback of [false,true]){
   const page=await browser.newPage({offline:true});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   if(fallback)await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:null}));
   await page.goto(pathToFileURL(path.resolve(process.env.LOCATIF_HTML||'Locatif-V4.0.html')).href);
   await page.waitForSelector('#homeFlows');
   assert.match(await page.title(),/Locatif V4\.0/);
   assert.equal(await page.locator('#rail .brand small').textContent(),'V4.0');
   const state=async data=>page.evaluate(async ({fallback,data})=>{
    if(fallback){
     if(data){localStorage.setItem('locatif.v3.0',JSON.stringify(data));localStorage.removeItem('locatif.v4.0')}
     return ['locatif.v3.0','locatif.v4.0'].map(k=>JSON.parse(localStorage.getItem(k)));
    }
    const db=await new Promise((ok,no)=>{const a=indexedDB.open('locatif-offline-v1');a.onsuccess=()=>ok(a.result);a.onerror=no});
    try{
     return await new Promise((ok,no)=>{
      const tx=db.transaction('locatif',data?'readwrite':'readonly'),store=tx.objectStore('locatif');
      if(data){store.put(data,'base-v30');store.delete('base-v40')}
      const old=store.get('base-v30'),next=store.get('base-v40');
      tx.oncomplete=()=>ok([old.result,next.result]);tx.onabort=no;
     });
    }finally{db.close()}
   },{fallback,data});
   const v3=structuredClone(seed);
   v3.projects[0].name='Étude personnelle V3';
   v3.projects[0].p.down=21835;
   v3.projects[0].catalogCopy=true;
   await state(v3);
   await page.reload();await page.waitForSelector('#homeFlows');
   const [old,next]=await state();
   assert.deepEqual(old,v3);
   assert.equal(next.projects.length,8);
   assert.equal(next.current,v3.current);
   assert.equal(next.projects[0].name,'Étude personnelle V3');
   assert.equal(next.projects[0].p.down,21835);
   await page.locator('[data-key=down]').fill('24000');
   await page.locator('[data-key=down]').press('Tab');
   await page.waitForFunction(async fallback=>{
    if(fallback)return JSON.parse(localStorage.getItem('locatif.v4.0')).projects[0].p.down===24000;
    return new Promise(ok=>{
     const a=indexedDB.open('locatif-offline-v1');
     a.onsuccess=()=>{const r=a.result.transaction('locatif').objectStore('locatif').get('base-v40');r.onsuccess=()=>{ok(r.result.projects[0].p.down===24000);a.result.close()}};
    });
   },fallback,{timeout:5000});
   await page.reload();await page.waitForSelector('#homeFlows');
   assert.deepEqual((await state())[0],v3);
   assert.equal(await page.locator('[data-key=down]').inputValue(),'24000');
   assert.deepEqual(errors,[]);
   console.log(fallback?'localStorage':'IndexedDB','· reprise des huit dossiers, copie V3 préservée, nouvelle saisie V4 rechargée');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
