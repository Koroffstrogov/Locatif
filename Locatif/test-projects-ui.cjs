'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.env.LOCATIF_HTML||path.join(__dirname,'Locatif-V4.0.html');
const samples=require('./catalogue-38230.json');
const refs=require('./catalogue-v1-ref.json');
const code=s=>s.name.slice(0,2);
const pick=(data,key)=>data.projects.find(s=>code(s)===key);
function oldSample(s){
 const x=structuredClone(s),base=refs[s.uid];
 delete x.catalogVersion;delete x.estimation;
 for(const [key,src] of Object.entries(base.sources)){
  x.p[key]=src.at;
  x.listing.sources[key]=structuredClone(src);
 }
 x.notes=x.notes.split('\n').map(l=>base.notes.find(old=>l.split(' · ')[0]===old.split(' · ')[0])||l).join('\n');
 return x;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCATIF_BROWSER,args:['--disable-webgl']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:960},locale:'fr-FR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  page.setDefaultTimeout(7500);
  const el=q=>page.locator(q),read=async q=>(await el(q).innerText()).replace(/\s/g,'');
  const hit=a=>el('[data-act="'+a+'"]:visible').first().click();
  const row=key=>'#pcRows [data-pc-code="'+key+'"]';
  const openProjects=async()=>{await hit('go:projects');await el('#pcTable').waitFor()};
  const exportAll=async()=>{
   await hit('export');
   const [file]=await Promise.all([page.waitForEvent('download'),hit('json')]);
   return JSON.parse(fs.readFileSync(await file.path(),'utf8'));
  };
  const upload=async data=>{
   await el('#reader').setInputFiles({name:'anciens.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await el('#confirm').click();
   await el('#pcTable').waitFor();
  };
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await openProjects();
  await page.click('[data-pc-scope=catalog]');
  assert.equal(await el('#pcRows tr').count(),8);
  assert.equal(await el('.project').count(),1);
  assert.equal(await el('#pcRows tr').first().getAttribute('data-pc-code'),'C1');
  assert.match(await read(row('C1')),/124900€.*294,46€.*329,15€.*89755€.*35145€/);
  assert.match(await read(row('C3')),/219000€.*717,85€.*109027€.*100027€.*109973€/);
  assert.match(await read('#pcLead'),/25ans.*0sur8/);
  await page.click('[data-pc-sort=effort]');
  assert.equal(await el('#pcRows tr').first().getAttribute('data-pc-code'),'C4');
  await page.click('[data-pc-sort=discount]');
  assert.equal(await el('#pcRows tr').first().getAttribute('data-pc-code'),'C1');
  await page.click(row('C3')+' .pcName');
  assert.match(await read('.pcDetail'),/9000€.*100027€.*109027€.*800€.*918€/);
  await page.keyboard.press('Escape');
  await el('#pcAmount').fill('400');
  await page.waitForFunction(()=>document.querySelector('#pcLead').innerText.includes('2 sur 8'));
  assert.match(await read(row('C1')),/AucunePrixactuel/);
  await el('#pcMetric').selectOption('first');
  await page.waitForFunction(()=>document.querySelector('#pcLead').innerText.includes('3 sur 8'));
  await page.click('#pcClear');
  assert.equal(await el('#pcAmount').inputValue(),'150');
  assert.equal((await exportAll()).projects.length,1);
  await page.click(row('C2')+' .pcOpen button');
  await el('#homeFlows').waitFor();
  assert.match(await read('#homeCap'),/92194€/);
  await openProjects();
  assert.equal(await el('.project').count(),2);
  await hit('examples');await page.click('#confirm');
  assert.equal(await el('.project').count(),9);
  await page.click('[data-pc-scope=saved]');
  assert.equal(await el('#pcRows tr').count(),9);
  await page.click('[data-pc-scope=catalog]');
  assert.equal(await el('#pcRows tr').count(),8);
  for(const w of [320,375,390,540,650,768,920,1024,1180,1366,1440]){
   await page.setViewportSize({width:w,height:930});
   const issues=await page.evaluate(()=>{
    const list=[document.documentElement,...document.querySelectorAll('#pcPanel,#pcTable td,#pcTable th,.pcName,.pcGoal')];
    const bad=list.filter(e=>e.clientWidth+1<e.scrollWidth).map(e=>e.id||e.className||e.tagName);
    const arrow=document.querySelector('#pcRows button[data-pc-open]');
    arrow.scrollIntoView({block:'center'});
    const r=arrow.getBoundingClientRect();
    if(!arrow.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('Ouvrir');
    return bad;
   });
   assert.deepEqual(issues,[],w+' px · '+issues);
  }
  console.log('Tableau · 8 lignes, tri, objectif temporaire, accès, prix et 11 largeurs OK');
  // Simuler les deux formats de sauvegarde sans accéder au profil utilisateur.
  const legacy={...samples,projects:samples.projects.map(oldSample)};
  delete pick(legacy,'P1').listing;
  pick(legacy,'C4').p.rent=700;
  pick(legacy,'C4').notes+='\nNote de visite à conserver.';
  pick(legacy,'P3').p.propertyTax=1112;
  pick(legacy,'C1').listing.sources.condo.state='confirmed';
  pick(legacy,'C1').listing.sources.condo.detail='Montant signé';
  pick(legacy,'P4').listing.area=104;
  const variant=oldSample(pick(samples,'C2'));
  variant.name='Variante C2';variant.p.price=120000;
  legacy.projects.push(variant);
  await upload(legacy);
  const imported=await exportAll();
  // Le dossier existant reste prioritaire. Les variantes sont ajoutées à la fin.
  const migrated={...imported,projects:[...imported.projects].reverse()};
  assert.equal(pick(imported,'P3').p.propertyTax,pick(samples,'P3').p.propertyTax);
  assert.equal(imported.projects.filter(x=>code(x)==='P3').length,2);
  assert.equal(await el('.project').count(),imported.projects.length);
  const c2=pick(migrated,'C2');
  assert.equal(c2.p.propertyTax,950);
  assert.equal(c2.p.condo,1300);
  assert.equal(c2.p.recovery,30*1200/1300);
  assert.equal(c2.listing.recoveryMode,'provision');
  assert.deepEqual(c2.estimation.auto,['propertyTax','condo']);
  assert.match(c2.notes.replace(/\s/g,''),/COPRO·1300€.*TAXEFONCIÈRE·950€/);
  assert.equal(pick(migrated,'P1').p.propertyTax,850);
  assert.equal(pick(migrated,'P1').listing.recoveryMode,'provision');
  assert.equal(pick(migrated,'P2').p.propertyTax,997);
  assert.equal(pick(migrated,'P3').p.propertyTax,1112);
  assert.equal(pick(migrated,'P3').p.condo,1000);
  assert.equal(pick(migrated,'P4').p.propertyTax,1480);
  assert.equal(pick(migrated,'C1').p.condo,790);
  assert.equal(pick(migrated,'C1').listing.sources.condo.detail,'Montant signé');
  assert.equal(pick(migrated,'C3').p.agency,9000);
  assert.equal(pick(migrated,'C4').p.rent,700);
  assert.match(pick(migrated,'C4').notes,/Note de visite à conserver/);
  assert.equal(migrated.projects.find(x=>x.name===variant.name).p.propertyTax,1110);
  // Changer les identifiants de sauvegarde ne crée pas de variantes.
  const repeated=structuredClone(legacy);
  const pos=repeated.projects.findIndex(x=>x.uid===repeated.current);
  repeated.projects.forEach((x,i)=>{x.uid='other-'+i});
  repeated.current=repeated.projects[Math.max(0,pos)].uid;
  await upload(repeated);
  const savedAgain=await exportAll();
  assert.equal(savedAgain.current,imported.current);
  assert.deepEqual(savedAgain.projects.map(x=>x.uid),imported.projects.map(x=>x.uid));
  await page.reload();await el('#homeFlows').waitFor();
  const again=await exportAll();
  for(const x of migrated.projects){
   const y=again.projects.find(t=>t.uid===x.uid);
   for(const k of ['p','notes','listing','estimation','budget'])assert.deepEqual(y[k],x[k],k+' '+x.name);
  }
  assert.deepEqual(errors,[]);
  console.log('Anciennes annonces, montants confirmés ou modifiés, copies et second chargement OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
