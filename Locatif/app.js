(()=>{
'use strict';
const $=id=>document.getElementById(id), E=globalThis.Engine, all=q=>[...document.querySelectorAll(q)];
const escapeHTML=v=>String(v??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const safe=escapeHTML,clone=o=>JSON.parse(JSON.stringify(o));
const num=(n,d=0)=>Number.isFinite(n)?(Math.abs(n)<.5/10**d?0:n).toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
const eur=(n,d=0)=>num(n,d)+' €',cash=n=>eur(n,2),pct=(n,d=2)=>num(n,d)+' %',abs=Math.abs;
const signed=v=>(v>.004?'+':'')+cash(v);
const regimes={reel:'Régime réel',micro:'Micro-foncier'};
const paths={
 play:'M6 4l13 8-13 8z', pause:'M7 4h3v16H7zM14 4h3v16h-3z', back:'M7 5v14m11-14L8 12l10 7z', next:'M17 5v14M6 5l10 7-10 7z',cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 22V12m-5-7 9 5',

 home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 bank:'m2 8 10-5 10 5H2M3 21h18M6 11v7m6-7v7m6-7v7',
 wallet:'M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h16v12H5a3 3 0 0 1-3-3V6m19 7h-6v4h6',
 receipt:'M5 3l3 2 4-2 4 2 3-2v19l-3-2-4 2-4-2-3 2zM9 10h6m-6 4h4',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
 compare:'M3 20h18M5 16V9h3v7zm6 0V3h3v14zm6 0v-5h3v5z',
 folder:'M2 7V5q0-1 2-1h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM3 10h18',
 target:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M17 12a5 5 0 1 1-5-5 5 5 0 0 1 5 5M12 11v2m-1-1h2',
 help:'M21.5 12A9.5 9.5 0 1 1 12 2.5a9.5 9.5 0 0 1 9.5 9.5M9 9a3 3 0 1 1 5 2c-2 1-2 1.5-2 3m0 3h.01',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6zm8 6h4v4h-4zm-6 6h4v4H8z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4q0 1 1 1h14q1 0 1-1v-4',
 upload:'M12 16V3m-5 5 5-5 5 5M4 16v4q0 1 1 1h14q1 0 1-1v-4',
 plus:'M4 12h16M12 4v19',close:'M5 5l14 14M5 19 19 5',menu:'M3 5h18M3 12h18M3 19h18',
 check:'m4 13 5 5L20 6',chev:'m9 6 6 6-6 6',copy:'M8 8h13v14H8zM15 5V3H3v12h2',chart:'M3 3v19h18M6 15l4-5 4 3 6-8',
 reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',percent:'M5 19 19 5M9 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M20 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zm11-2h1',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7'
};
const ic=k=>k?`<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`:'';
const btn=(a,t,i='',cls='btn',title='')=>`<button type="button" class="${cls}" data-act="${a}" ${title?'aria-label="'+safe(title)+'" title="'+safe(title)+'"':''}>${ic(i)}${t}</button>`;
const tag=(text,w=false)=>`<span class="badge ${w?'amber':''}">${text}</span>`;
const notice=(s,k='')=>`<div class="notice ${k}">${s}</div>`;
const choice=(id,options,value,cls='',attrs='')=>`<select aria-label="${safe(id)}" class="select ${cls}" ${attrs}>${Object.entries(options).map(([v,t])=>`<option value="${safe(v)}" ${String(value)===v?'selected':''}>${safe(t)}</option>`).join('')}</select>`;
const quotes=(x=p)=>E.offers.concat(x.quotes||[]);
const by=(k)=>k==='sim'?'Prêt simulé · '+p.term+(p.term===1?' an':' ans'):quotes()[Number(k)].name+(k>=3?' · '+quotes()[Number(k)].term+' ans':'');
const loanSelect=()=>choice('Financement',{'sim':by('sim'),...Object.fromEntries(quotes().map((o,i)=>['o'+i,by(i)]))},p.mode==='sim'?'sim':'o'+p.offer,'','data-loan');
const line=(label,val,sum=false)=>`<div class="line${sum?' sum':''}"><span>${label}</span><b>${val}</b></div>`;
const box=(title,body,note='',extra='')=>`<section class="box"> <div class="between"><h2>${title}</h2>${extra}</div>${note?`<p class="sub">${note}</p>`:''}${body}</section>`;
const tabs=(k,options,active)=>`<div class="tabs">${Object.entries(options).map(([v,t])=>`<button data-act="${k}:${v}" aria-pressed="${active===v}" class="${active===v?'on':''}">${t}</button>`).join('')}</div>`;
const kpi=(title,v,sub,i,highlight=false,unit='')=>`<div class="box kpi ${highlight?'hero':''}"><div class="between klabel"><span>${title}</span><span class="soft">${ic(i)}</span></div><div class="num">${v}${unit?'<small>'+unit+'</small>':''}</div><small>${sub}</small></div>`;
const pages={home:['Accueil','home'],project:['Mon projet','settings'],learn:['Comprendre','cube'],duel:['Comparer','compare'],opt:['Optimiser','target'],sci:['SCI à l’IS','bank'],study:['Patrimoine','compare'],rules:['Hypothèses','settings'],audit:['Avant / après','compare'],deal:['Négociation','target'],invest:['Placement','wallet'],sale:['Revente','chart'],dash:['Vue d’ensemble','grid'],acq:['Achat et crédit','bank'],ope:['Location et charges','home'],timeline:['Frise chronologique','calendar'],tax:['Fiscalité','receipt'],schedule:['Échéancier','calendar'],solve:['Marche à l’envers','target'],compare:['Comparateur','compare'],projects:['Mes projets','folder'],info:['Méthode et sources','help']};
const names={price:'Prix net vendeur',agency:'Commission d’agence',notary:'Frais de notaire',works:'Travaux initiaux',fees:'Garantie et dossier',down:'Apport personnel',term:'Durée du prêt',rate:'Taux nominal',insurance:'Assurance du prêt',rent:'Loyer hors charges',vacancy:'Vacance locative',gli:'Garantie loyers impayés',propertyTax:'Taxe foncière (TEOM incluse si renseignée)',pno:'Assurance du propriétaire',condo:'Copropriété totale',recovery:'Part récupérable',maintenance:'Entretien courant',management:'Gestion locative',rentGrowth:'Évolution des loyers',costGrowth:'Évolution des charges',tmi:'Taux marginal (TMI)',social:'Prélèvements sociaux',otherRent:'Autres loyers nus du foyer',extra:'Travaux ponctuels',extraYear:'Année des travaux',budget:'Effort maximal par mois'};
const limits={term:[1,50],extraYear:[1,50],rate:[0,100],vacancy:[0,100],gli:[0,100],management:[0,100],recovery:[0,100],rentGrowth:[-20,25],costGrowth:[-20,25],tmi:[0,100],social:[0,100],budget:[-100000,100000]};
const units={term:'ans',extraYear:'an',rate:'%',vacancy:'%',management:'%',gli:'%',recovery:'%',rentGrowth:'% / an',costGrowth:'% / an',tmi:'%',social:'%',pno:'€/mois',rent:'€/mois',insurance:'€/mois',maintenance:'€/mois',propertyTax:'€/an',condo:'€/an',otherRent:'€/an',budget:'€/mois'};
const fields=ks=>`<div class="fields">${ks.map(k=>field(k)).join('')}</div>`;
function field(k,title=names[k],wide=false){
 const [min,max]=limits[k]||[0,100000000];const n=k==='budget'?d.budget:k==='recovery'?+p[k].toFixed(2):p[k];if(k==='insurance'&&p.rules.indexedCover)return btn('go:rules','Assurance sur capital initial','settings','link');
 return `<div class="field ${wide?'wide':''}"><div class="fieldhead"><label for="entry-${k}">${title}</label>${aid(k,title)}</div><span class="editor"><input id="entry-${k}" required type="number" step="${k==='term'||k==='extraYear'?1:['rate','vacancy','recovery'].includes(k)?'any':.01}" inputmode="decimal" min="${min}" max="${max}" data-key="${k}" value="${n}"><span class="unit">${units[k]||'€'}</span></span>${sourceTag(k)}</div>`;
}
const check=(k,txt)=>`<label class="check wide"><input type="checkbox" data-flag="${k}" ${p[k]?'checked':''}>${txt}</label>`;
const wrap=(t,body)=>`<section class="box"><h2>${t}</h2>${body}</section>`;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const fresh=(name='Appartement · 140 000 €')=>({uid:id(),name,sci:Sci.clean(),listing:Listing.clean(),p:{...E.base,rules:E.rules()},sale:{...Resale.defaults(),selected:25},investRate:Investment.defaultRate,budget:150,metric:'mean',variable:'price',notes:'',status:'À étudier'});
function personalItem(){const x=fresh();x.p=E.personal(x.p);return x}
const version='locatif.v1.1',blank=personalItem(),statusList=['À étudier','Visite prévue','Visité','Offre envisagée','Offre déposée','Acquis','Abandonné'];
let projects=[blank],d=blank,p=d.p,r=studyProjection(),view='home',year=1,graph='effort',period='years',db=null,useLocal=false,storage='Initialisation',isSaved=false,timer,watcher;
function setCurrent(item){v3Session(item);scAt=1;scMode=0;invMetric='gain';saleMetric='gain';d=item;p=d.p;year=1;r=studyProjection()}
// La V4 reprend les données de la V3 et écrit dans une base distincte.
const storageKey='base-v40',localKey='locatif.v4.0';
const snapshot=()=>({version,current:d.uid,projects});
const exampleProjects=/*CATALOGUE*/[];
/*CATALOGUE_UPDATE*/
function isExample(project,example){
 if(project.catalogCopy===true)return false;
 return project.listing?.example===example.uid||
  (typeof project.notes==='string'&&project.notes.includes(example.notes.split('\n')[0])&&project.notes.includes(example.listing.url));
}
function clean(item){
 if(!item||!item.p||typeof item.name!=='string'||!item.name.trim())throw Error('Dossier incomplet.');
 const x=fresh(item.name.trim().slice(0,90));x.sale=Resale.clean(item.sale);x.investRate=Investment.cleanRate(item.investRate);
 if(typeof item.uid==='string'&&/^[a-zA-Z0-9-]{5,80}$/.test(item.uid))x.uid=item.uid;
 for(const [k,v] of Object.entries(E.base)){
   const a=item.p[k];if(typeof a!==typeof v)throw Error('Paramètre manquant ou invalide.');
   if(typeof a==='number'){const [lo,hi]=limits[k]||[0,100000000];if(!Number.isFinite(a)||a<lo||a>hi||(['offer','term','extraYear'].includes(k)&&!Number.isInteger(a)))throw Error('Donnée hors limites.')}
   x.p[k]=a;
 }
 if(item.p.quotes!==undefined){
  if(!Array.isArray(item.p.quotes)||item.p.quotes.length>100)throw Error('Liste d’offres incorrecte.');
  x.p.quotes=item.p.quotes.map(o=>{
   if(!o||typeof o.name!=='string'||!Number.isInteger(o.term)||o.term<1||o.term>50||o.payment<=0||o.principal<=0||![o.fees,o.down,o.payment,o.principal].every(v=>Number.isFinite(v)&&v>=0&&v<=1e8))throw Error('Offre bancaire invalide.');
   return {name:o.name.slice(0,45),term:o.term,down:o.down,payment:o.payment,principal:o.principal,fees:o.fees}
  })
 }
 if(!['sim','offer'].includes(x.p.mode)||!['micro','reel'].includes(x.p.regime)||!quotes(x.p)[x.p.offer])throw Error('Scénario inconnu.');
 if(['first','mean','peak','month'].includes(item.metric))x.metric=item.metric;
 if(['price','rent','down'].includes(item.variable))x.variable=item.variable;
 if(Number.isFinite(item.budget)&&abs(item.budget)<=100000)x.budget=item.budget;
 x.notes=typeof item.notes==='string'?item.notes.slice(0,3000):'';
 x.sci=Sci.clean(item.sci);if(item.sciLoan)x.sciLoan=sciLoanClean(item.sciLoan);
 if(Number.isInteger(item.strategy)&&item.strategy>=0&&item.strategy<6)x.strategy=item.strategy;
 if(item.furnished!==undefined)x.furnished=RegimeStudy.clean(item.furnished);
 if(item.p.house!==undefined)x.p.house=E.household(item.p.house);if(item.p.plan!==undefined)x.p.plan=E.plan(item.p.plan);x.p.rules=E.rules(item.p.rules);if(Deal.valid(item.deal))x.deal=clone(item.deal);
 if(item.p.preset)x.p.preset=E.preset(item.p.preset);
 if(item.p.deed)x.p.deed=E.deed(item.p.deed);
 if(item.p.fiscal21)x.p.fiscal21=E.fiscalConfig(item.p.fiscal21);
 if(item.p.prorata)x.p.prorata=E.anchors(item.p.prorata);
 if(item.p.priorProfile)x.p.priorProfile=E.preset(item.p.priorProfile);
 if(item.independent===true&&x.deal)x.independent=true;
 if(Deal.valid(item.savedTrial))x.savedTrial=clone(item.savedTrial);
 backupRules(x);
 E.sync(x.p);
 restoreListing(x,item);
 if(statusList.includes(item.status))x.status=item.status;
 return x;
}
function toast(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,3600)}
function markSaved(ok){isSaved=ok;storage=ok?'Enregistré sur cet appareil':'Sauvegarde JSON conseillée';if($('state'))$('state').innerHTML=ok?ic('check')+storage:storage}
function save(){
 if(d.deal&&!d.independent)d.deal=Deal.defaults(d);
 try{
 if(db){const t=db.transaction('locatif','readwrite');t.objectStore('locatif').put(snapshot(),storageKey);t.oncomplete=()=>markSaved(true);t.onabort=()=>markSaved(false)}
 else if(useLocal){localStorage.setItem(localKey,JSON.stringify(snapshot()));markSaved(true)}
 else markSaved(false)
 }catch{markSaved(false)}
}
async function load(){
 let items;
 try{
 db=await new Promise((ok,no)=>{const a=indexedDB.open('locatif-offline-v1',1);a.onupgradeneeded=()=>a.result.createObjectStore('locatif');a.onsuccess=()=>ok(a.result);a.onerror=no;a.onblocked=no});
 const readState=key=>new Promise((ok,no)=>{const a=db.transaction('locatif').objectStore('locatif').get(key);a.onsuccess=()=>ok(a.result);a.onerror=no});
  items=(await readState(storageKey))??(await readState('base-v30'))??(await readState('base-v22'))??(await readState('base-v21'))??(await readState('base-v20'))??(await readState('base'));
 }catch{db=null;try{items=JSON.parse(localStorage.getItem(localKey)||localStorage.getItem('locatif.v3.0')||localStorage.getItem('locatif.v2.2')||localStorage.getItem('locatif.v2.1')||localStorage.getItem('locatif.v2.0')||localStorage.getItem(version)||'null');useLocal=true}catch{}}
 if(items?.version===version&&Array.isArray(items.projects)&&items.projects.length){try{projects=items.projects.map(clean);setCurrent(projects.find(x=>x.uid===items.current)||projects[0])}catch{db=null;useLocal=false;toast('Sauvegarde non reconnue. Les données existantes sont conservées.')}}
 render();save();
}
function renderNav(){
 const nav=keys=>keys.split(' ').map(k=>btn('go:'+k,pages[k][0],pages[k][1],v3Parent(view)===k?'on':'')).join('');
 $('rail').innerHTML=`<div class="brand"><svg aria-hidden="true" width="36" height="37" viewBox="0 0 36 37" fill="none" stroke="currentColor" stroke-width="2.65" stroke-linejoin="round"><path d="M3 32V15L18 3l15 12v19H3Zm7 0V19l8-6 8 6v14m-8 0V21"/></svg>Locatif<small>V4.0</small></div><nav aria-label="Espaces">${nav('home project learn duel opt projects')}</nav><div class="railfoot"><div class="rule"></div>${btn('go:info','Méthode et sources','help','vNavFoot')}</div>`;
 $('toolbar').innerHTML=`<div class="crumb">${btn('menu','','menu','ico mobile','Navigation')}${btn('go:projects','Mes projets','folder','folder')}${ic('chev')}${btn('edit','<span class="ellipsis">'+safe(d.name)+'</span>','edit','name','Modifier la fiche du projet')}</div><div class="actions"><span id="state" class="row sm save-label">${isSaved?ic('check'):''}${storage}</span>${btn('guide','<span class="short">Guide</span>','help','btn guidebtn','Guide du simulateur')}${btn('export','Exporter','download','btn primary')}</div>`;
}
function header(){
 if(['home','project','learn','duel','opt'].includes(view)){v3Header();return}

 const subtitles={sci:'De la trésorerie de la société à l’argent qui revient à ton foyer.',study:'Quatre régimes en direct et deux stratégies en SCI pour le même bien.',timeline:'Choisis une année pour y placer un événement ou ajuster ta tranche marginale d’imposition.',rules:'Ajuste les données incertaines à partir de tes devis, avis et justificatifs.',audit:'Compare les règles de la V1.4 et de la V4.0 avec le prêt et la date de revente du projet.',deal:'Quel prix respecte mon budget et me rapporte au moins autant que le placement ?',invest:'Que rapporte le même apport avec les mêmes versements mensuels ?',sale:'Combien me reste-t-il une fois le prêt soldé, l’apport et les versements déduits ?',dash:'Location nue · '+(p.regime==='reel'?'Régime réel':'Micro-foncier demandé')+' · Revente après '+yearsLabel(r.horizon),acq:'Que dois-je emprunter une fois les frais ajoutés et mon apport déduit ?',ope:'Que me reste-t-il du loyer pour payer le prêt et les impôts ?',tax:'Retrouve le coût fiscal de la location et les hypothèses de ton foyer.',schedule:'Suis le remboursement du prêt et les entrées et sorties d’argent.',solve:'Quel prix, quel apport ou quel loyer me permet de respecter mon budget ?',compare:'Même logement et mêmes hypothèses de location pour chaque financement.',projects:'Compare l’apport nécessaire au prix affiché et le prix à négocier avec ton apport actuel.',info:'Hypothèses, limites de la simulation et données du classeur.'};
 let action=view==='sci'&&d.sciLoan?btn('sc-edit','Prêt propre à la SCI','bank'):['sci','study','timeline','dash','acq','ope','tax','schedule','solve','sale','invest','deal','rules','audit'].includes(view)?loanSelect():view==='projects'?btn('examples','Exemples','home')+btn('import','Importer','upload')+btn('new','Nouveau projet','plus','btn primary'):view==='compare'?btn('go:acq','Modifier le prêt','settings'):btn('reference','Recharger le cas Excel','copy');
 $('heading').innerHTML=`<div class="top between"><div class="pageHero">${['acq','ope','tax','solve','schedule','compare','sale','invest'].includes(view)?illustr(({acq:0,ope:1,tax:2,solve:3,schedule:2,compare:0,sale:0,invest:3})[view]):''}<div><h1>${view==='dash'?'Mon projet en clair':view==='sale'?'Mon gain à la revente':view==='invest'?'<span class="invTitle">Immobilier ou placement ?</span>':pages[view][0]}</h1><p class="sub">${subtitles[view]}</p></div></div><div class="row">${action}</div></div>`+holdBar();
}
function loadExamples(){
 const missing=exampleProjects.filter(example=>!projects.some(item=>isExample(item,example)));
 const intro='Pont-de-Chéruy et Chavanoz · 29 décembre 2026. Les fiches distinguent les données des annonces et les hypothèses à vérifier.';
 if(!missing.length)return show('Les 8 exemples sont déjà présents','<p>'+intro+'</p><p class="note">Tes modifications sont conservées.</p>');
 confirmDo('Les 8 appartements du catalogue',intro+' '+missing.length+' projet(s) à ajouter. Les dossiers existants seront conservés.','Ajouter',()=>{
  const ready=missing.map(example=>({...clean(example),uid:id()}));
  projects=ready.concat(projects);current(ready[0],'projects');
 });
}
function alerts(){
 if(['home','project','learn','duel','opt'].includes(view)){$('alert').innerHTML='';return}
 const visible=!['projects','info','compare'].includes(view);
 const fiscal=r.errors.some(s=>/TMI|imposition|tranche/.test(s));
 const where=fiscal?btn('go:tax','Ouvrir la fiscalité','','link'):btn('go:acq','Ouvrir le financement','','link');
 const warn=r.warnings.slice(0,-1).map(safe);
 if(d.sale.prices[r.horizon]!=null||d.sale.taxes[r.horizon]!=null)warn.push('Revente à '+yearsLabel(r.horizon)+' · '+[d.sale.prices[r.horizon]!=null?'prix manuel':'',d.sale.taxes[r.horizon]!=null?'impôt manuel':''].filter(Boolean).join(' et ')+'. '+btn('go:sale','Détail','','link'));
 $('alert').innerHTML=visible?alertIncome()+(r.errors.length?notice('<b>Simulation à corriger.</b> '+r.errors.map(safe).join(' ')+' '+where,'danger'):'')+(warn.length?notice(warn.join(' '),'caution'):''):'';
}
const metrics={month:'Chaque mois, travaux compris',mean:'Moyenne du prêt avant la vente',peak:'Plafond respecté chaque année',first:'Première année uniquement'},vars={price:'Prix net vendeur maximal',rent:'Loyer hors charges minimal',down:'Apport minimal'};
let detailsOpen=false;

const hue=['#0f856e','#dd7c40','#5a7bb6','#c99128','#8065ac','#648d4c','#587587','#a86270'];
const illustr=n=>`<span class="sketch sk${n}" aria-hidden="true"></span>`;
const aid=(key,title='En savoir plus')=>AideLoc.has(key)?btn('help:'+key,'','help','minihelp','Comprendre · '+title):'';
const spot=(k,title,val,desc,i)=>`<button class="spot" data-act="help:${k}"><span class="soft">${ic(i)}</span><span class="texts"><span class="namer">${title} ${ic('help')}</span><strong>${val}</strong><small>${desc}</small></span></button>`;
function dashboardStats(){
 if(r.errors.length)return notice('La projection est suspendue. Vérifie le coût du logement et le montant à emprunter.','caution');
 const avg=r.mean;
 const summary=avg>.004?'à ajouter par mois':avg<-.004?'disponibles chaque mois':'à ajouter en moyenne';

 return `<article class="welcome"><div class="welcomecopy">
 <div class="overline">Mon budget après impôts · sur ${yearsLabel(r.budgetYears)} de crédit</div>
 <div class="heronum"><strong>${cash(abs(avg))}</strong> <span>${summary}</span></div>
 <p>${avg>.004?'En moyenne, le loyer laisse cette somme à ta charge, hors apport initial.':avg<-.004?'C’est ce qu’il te reste en moyenne après les charges, le prêt et les impôts, hors apport initial.':'Aucun versement mensuel nécessaire dans cette projection.'} ${r.budgetYears>1?('La première année, '+(r.first>.004?'prévois <b>'+cash(r.first)+'</b> par mois.':r.first<-.004?'il reste <b>'+cash(-r.first)+'</b> par mois.':'aucun versement requis.')):''}</p>
 <div class="welcomebtns">${btn('learn:0','Comprendre mes chiffres','help','btn primary')}${btn('go:audit','Comparer avant / après','compare','btn quiet')}</div></div><div class="residence" aria-hidden="true"></div></article>
 <div class="strips">${spot('cost','Coût total',eur(r.cost),'Dont '+eur(r.down)+' d’apport','home')+spot('payment','Crédit par mois',cash(r.payment),'Assurance comprise','bank')+spot('netYield','Rendement net',r.cost?pct(r.netYield):'—','Avant prêt et impôts · An 1','percent')}</div>`;
}
function teach(n){
 if(r.errors.length){show('Calcul à vérifier',notice(safe(r.errors.join(' ')),'caution'));return}
 const y=r.years[0],delta=E.budgetValue(r,d.metric,d.budget)-d.budget;
 const steps=[
  ['Que me rapporte le loyer ?',1,
   `<p>Tu demandes <b>${cash(p.rent)}</b> par mois hors charges. Avec ${pct(p.rent?100*(1-y.rent/12/p.rent):0,1)} de loyers non encaissés, tu reçois en moyenne <b>${cash(y.rent/12)}</b> la première année.</p>`,
   line('Loyer moyen encaissé',cash(y.rent/12))+line('Dépenses et réserves',cash(-y.expenses/12))+line('Avant le prêt et les impôts',cash(y.net/12),true),
   y.net<0?'Les dépenses dépassent déjà les loyers encaissés.':'C’est la somme que tu peux consacrer au crédit et aux impôts chaque mois.','ope','Vérifier mes charges'],
  ['Que rembourse mon crédit ?',0,
   `<p>Sur ta mensualité de <b>${cash(r.payment)}</b>, ${y.interest+y.insurance>.005?'une partie réduit ce que tu dois à la banque. Le reste paie les intérêts et l’assurance.':'tout sert à rembourser le capital.'} Voici la répartition moyenne en année 1.</p>`,
   loanStrip(y)+line('Dette au départ',eur(r.principal))+line('Dette après un an',cash(y.balance),true),
   'Rembourser du capital fait baisser ta dette. En location nue au réel, ce remboursement ne réduit pas le revenu imposable.','acq','Voir mon crédit'],
  ['Pourquoi faut-il ajouter de l’argent ?',2,
   `<p>Sur l’année 1, le remboursement du prêt et les impôts s’ajoutent aux dépenses du logement. Voici ce que cela donne par mois.</p>`,
   line('Après les charges',cash(y.net/12))+line('Échéance du prêt',cash(-r.payment))+line('Impôts estimés',cash(-y.tax/12))+line(y.after<0?'À verser de ta poche':'Reste disponible',cash(abs(y.after/12)),true),
   evolution(),'tax','Comprendre mes impôts'],
  ['Est-ce compatible avec mon budget ?',3,
   `<p>Tu as fixé un objectif de <b>${cash(abs(d.budget))}</b> ${d.budget<0?'d’excédent minimal':'d’effort maximal'} par mois. La règle retenue est « ${metrics[d.metric].toLowerCase()} ».</p>`,
   line('Effort mensuel moyen',cash(r.mean))+line('Maximum annuel ramené au mois',cash(r.peak))+line(delta>0?'Au-dessus du plafond':'Marge sur ton objectif',cash(abs(delta)),true),
   'Un effort négatif correspond à un excédent. Si tu prévois des travaux, pense aussi à vérifier le mois où la facture sera réglée.','solve','Rechercher mon seuil']
 ];
 if(!r.principal)steps[1]=['Comment est financé mon achat ?',0,'<p>Ton apport couvre le coût du projet. Aucune mensualité n’est à payer.</p>',line('Coût total',cash(r.cost))+line('Apport',cash(r.down))+line('À emprunter',cash(0),true),'Le budget mensuel exclut la somme versée au moment de l’achat.','acq','Voir mon achat'];
 if(y.after>=0)steps[2][0]='Que me reste-t-il après impôts ?';
 let [title,pic,body,ledger,why,page,button]=steps[n];
 show(title,`<div class="lessons"><div class="lessonsteps" aria-label="Progression">${steps.map((s,j)=>`<button type="button" class="${j===n?'chosen':''}" aria-label="${s[0]}" aria-pressed="${j===n}" data-act="learn:${j}">${['Loyer','Crédit','Solde','Budget'][j]}</button>`).join('')}</div>
 <div class="lessonintro">${illustr(pic)}${body}</div><div class="inset">${ledger}</div><p class="why">${why}</p>
 <div class="between">${btn('go:'+page,button,'','link')}${n<3?btn('learn:'+(n+1),'Étape suivante','','btn primary'):btn('close','Terminer','','btn primary')}</div></div>`);
}
function ribbon(data,left,total){
 const n=data.length,B=80,S=200,mid=(S-B)/2;
 let sum=0;
 return data.map(([label,amount,c,k],i)=>{
  const prior=sum,weight=total>0?amount/total*B:0;sum+=weight;
  const outer=(i+.5)*(S-B)/n+prior,inner=mid+prior;
  const a=left?outer:inner,b=left?inner:outer,x=left?1:150,w=149;
  return `<path d="M${x} ${a} C${x+67} ${a} ${x+76} ${b} ${x+w} ${b}v${weight} C${x+76} ${b+weight} ${x+67} ${a+weight} ${x} ${a+weight}Z" fill="${c}" opacity=".28"/><rect x="${left?0:294}" y="${outer}" width="6" height="${weight}" rx="1.5" fill="${c}"/>`;
 }).join('');
}
function flowDiagram(ins,outs,total){
 const labels=(items,cls)=>{let accum=0;return `<div class="flowlabels ${cls}">${items.map(([t,v,c,k],i)=>{
  let ratio=(i+.5)*60/items.length+40*(accum+v/2)/total;accum+=v;
  return `<button type="button" class="flowlabel" data-act="help:${k}" style="--hue:${c};--at:${ratio}%"><span>${t}</span><b>${cash(v)}</b></button>`;
 }).join('')}</div>`};
 if(total<.005)return notice('Aucun flux pour cette année. Renseigne un loyer ou des dépenses dans ton projet.');
 const chart=`<svg role="img" aria-label="Entrées et sorties équilibrées à ${cash(total)} par mois" viewBox="0 0 300 200" preserveAspectRatio="none">${ribbon(ins,true,total)}${ribbon(outs,false,total)}<rect x="147" y="60" height="80" width="6" rx="2" fill="#436d68"/></svg>`;
 return `<div class="flowgrid" style="--flh:${outs.length>3?366:outs.length===3?252:224}px">${labels(ins,'moneyin')}${chart}${labels(outs,'moneyout')}</div>`;
}
function monthly(){
 let y=r.years[year-1];if(!y||r.errors.length)return notice('Le budget sera visible une fois le financement équilibré.');
 const take=y.rent/12,eff=y.effort,exp=y.expenses/12,imp=y.tax/12;
 const ins=[[imp<0?'Loyer + économie IR':'Loyer reçu',take+Math.max(0,-imp),hue[0],'rent'],['De ta poche',Math.max(0,eff),hue[1],'effort']].filter(a=>a[1]>.0001);
 const outs=[['Crédit',y.payment/12,'#21665e','payment'],[y.reserve>0?'Charges et réserve':'Charges',exp,hue[2],'outgoings'],['Impôts',Math.max(0,imp),hue[3],'tax'],['Reste disponible',Math.max(0,-eff),hue[4],'cash']].filter(a=>a[1]>.0001);
 const real=(1+p.rentGrowth/100)**(year-1)*p.rent;
 const desc=(imp<0?'Les entrées incluent une économie fiscale moyenne de '+cash(-imp)+'. ':'')+(eff>.004?`Tu ajoutes <b>${cash(eff)}</b> chaque mois.`:eff<-.004?`Il te reste <b>${cash(-eff)}</b> par mois.`:'Les loyers couvrent exactement les dépenses.')+(y.extra>0?' Les travaux de '+eur(y.extra)+' sont lissés ici, mais payés en une fois.':p.vacancy?` Sur un loyer de ${cash(real)}, le calcul retire ${cash(real-take)} pour les périodes sans locataire et les impayés.`:'');
 return `<div class="between"><div><h2>Où passe le loyer ?</h2><p class="sub">Un mois moyen de l’année choisie</p></div>${yrMenu()}</div>
 ${flowDiagram(ins,outs,take+Math.max(0,eff)+Math.max(0,-imp))}
 <div class="flowreading">${desc}</div>
 <details class="fold" ${detailsOpen?'open':''} id="monthDetails"><summary>Retrouver le calcul, ligne par ligne</summary><div class="lines compact">${line('Loyers encaissés',cash(y.rent/12))}${line('Charges, travaux et réserves',cash(-exp))}${line('Crédit avec assurance',cash(-y.payment/12))}${line('Solde avant impôts',signed(y.before/12))}${line('Impôt et prélèvements',cash(-imp))}${line('Solde après impôts',signed(y.after/12),true)}</div><p class="note">Si le solde est négatif, tu dois verser la différence. Les montants sont arrondis au centime.</p>${btn('an:'+year,'Voir les 12 mois dans l’échéancier','calendar','link')}</details>`;
}
function evolution(){
 const first=r.years[0],last=r.years.at(-1);
 if(r.horizon===1)return 'Le solde est calculé sur une année complète de location.';
 const gap=last.effort-first.effort,taxgap=(last.tax-first.tax)/12;
 const change='Entre la première et la dernière année, '+(abs(gap)<.005?'le solde mensuel reste stable.':(gap>0?'ton solde mensuel diminue de ':'ton solde mensuel augmente de ')+cash(abs(gap))+'.');
 if(r.term<r.horizon)return change+' Dès l’année '+(r.term+1)+', tu ne paies plus le crédit ni son assurance. Les loyers et les charges continuent. L’impôt augmente si les déductions diminuent.';
 if(p.house?.active)return change+' Les intérêts déductibles diminuent et la composition du foyer peut modifier l’impôt. La frise détaille chaque changement.';
 if(r.years.some(a=>a.tmi!==p.tmi))return change+' La frise modifie la TMI. Sur la période, l’écart d’impôt est de '+signed(r.totalTax-studyProjection({...p,plan:undefined}).totalTax)+' par rapport au taux fixe de '+tlPct(p.tmi)+'.';
 if(!p.extra&&!p.costGrowth&&!p.rentGrowth&&last.regime==='reel'&&first.regime==='reel'&&taxgap>.005)return 'À mensualité constante, tu rembourses progressivement plus de capital et moins d’intérêts. Au réel, tu déduis donc moins de charges. Les impôts augmentent de '+cash(taxgap)+' par mois entre la première et la dernière année.';
 if(p.extra>0&&p.extraYear<=r.horizon)return 'Les travaux de '+eur(p.extra)+' en année '+p.extraYear+' pèsent sur ton budget. Leur paiement en une fois est visible dans l’échéancier mensuel.';
 if(p.rentGrowth||p.costGrowth)return change+' Les loyers évoluent de '+pct(p.rentGrowth)+' par an et les charges fixes de '+pct(p.costGrowth)+'.';
 if(first.regime==='micro'&&last.regime==='micro')return change+' Au micro-foncier, la part d’intérêts ne modifie pas directement la base imposable.';
 return change;
}
function objective(){
 if(r.errors.length)return '';
 const delta=E.budgetValue(r,d.metric,d.budget)-d.budget,over=delta>.000001;
 return `<div class="between">${tag(over?'Plafond dépassé':'Objectif respecté',over)}${aid('budget','Objectif de budget')}</div>
 <div class="pigarea">${illustr(3)}<div><h2>Mon objectif</h2><div class="targetnum">${cash(abs(d.budget))} <small>/ mois</small></div><p>${d.budget<0?'Excédent minimal':'Effort maximal'} · ${metrics[d.metric].toLowerCase()}</p></div></div>
 <div><p>${over?'Il te manque':'Tu as'} <b>${cash(abs(delta))}</b> ${over?'par mois pour tenir cet objectif.':'de marge par mois.'}</p><p style="margin-top:7px">${E.budgetValue(r,'peak',d.budget)>d.budget+1e-7?'L’année '+(d.budget<0?r.worstNetYear:r.worstYear)+' est la plus coûteuse. '+(r.peak>0?'Prévois '+cash(r.peak):'Il reste '+cash(-r.peak))+' par mois en moyenne.':'Toutes les moyennes annuelles respectent ton objectif.'}</p></div>${btn('go:solve','Ajuster mon objectif','target','btn primary')}`;
}
function keyItem(label,value,c,more=''){
 return `<div class="keyItem"><span class="keyLabel"><i style="background:${c}"></i>${label}</span><b>${value}</b>${more}</div>`;
}
function partsBar(parts,kind=''){
 const sum=parts.reduce((s,z)=>s+z[1],0);
 if(!sum)return '';
 return `<div class="parts ${kind}" aria-hidden="true">${parts.map(([k,a,c])=>a>0?`<span style="width:${100*a/sum}%;background:${c}"></span>`:'').join('')}</div>`;
}
function loanParts(y){
 const offer=p.mode==='offer';
 return [['Capital remboursé',y.principal/12,hue[0]], [offer?'Intérêts et assurance':'Intérêts',y.interest/12,hue[1]],...offer?[]:[['Assurance',y.insurance/12,hue[2]]]];
}
function loanStrip(y){
 const a=loanParts(y);
 return partsBar(a)+`<div class="plotkeys">${a.map(([name,v,c])=>keyItem(name,cash(v),c)).join('')}</div>`
}
function creditArt(){
 if(!r.principal||r.errors.length)return '';
 if(year>r.term)return box('Prêt remboursé',`<p class="flowreading">Depuis la fin de l’année ${r.term}, aucune mensualité ni assurance emprunteur ne reste à payer. Les loyers et les charges continuent jusqu’à la vente.</p>${btn('loanYr:'+r.term,'Voir la dernière échéance','calendar','link')}`,'Année '+year,yrMenu());
 const y=r.years[year-1];
 const bars=r.years.slice(0,r.budgetYears).map((a,i)=>`<button type="button" aria-label="Année ${a.year}, capital remboursé ${cash(a.principal/12)} par mois" aria-pressed="${a.year===year}" data-act="loanYr:${a.year}" class="loanCol ${year===a.year?'selected':''}">${loanParts(a).map(([label,v,c])=>`<span style="background:${c};height:${100*v/r.payment}%"></span>`).join('')}</button>`).join('');
 return box('Que rembourse chaque mensualité ?',`<div class="colset" aria-label="Répartition mensuelle du crédit par année">${bars}</div><div class="between sm"><span>An 1</span>${r.budgetYears>1?'<span>'+(r.horizon<r.term?'Vente':'Fin du prêt')+' · An '+r.budgetYears+'</span>':''}</div>
 <div class="plotkeys">${loanParts(y).map(([label,v,c])=>keyItem(label,cash(v),c)).join('')}</div>
 <div class="flowreading">Sur <b>${cash(y.payment/12)}</b> versés à la banque chaque mois en année ${year}, <b>${cash(y.principal/12)}</b> réduisent ta dette. À la fin de cette année, il te reste <b>${eur(y.balance)}</b> à rembourser.</div>`,'Choisis une année pour lire sa répartition moyenne.',yrMenu());
}
function storyGraph(){
 const y=r.years[year-1];if(r.errors.length)return '';
 if(graph==='balance')return `À la fin de l’année ${year}, tu as remboursé <b>${eur(r.principal-y.balance)}</b> de capital sur ${eur(r.principal)} empruntés. La valeur de revente n’intervient pas dans ce graphique.`;
 if(graph==='tax'&&y.tax<-.004)return `En année ${year}, l’économie d’impôt estimée est de <b>${cash(-y.tax)}</b>. Le détail ci-dessous distingue le déficit imputé et la CSG déductible.`;
 if(graph==='tax')return `En année ${year}, avec une TMI de ${tlPct(y.tmi)}, la variation de la base sociale est de <b>${eur(y.taxable)}</b>. L’impôt sur le revenu représente ${eur(y.ir)} et les prélèvements sociaux ${eur(y.social)}.`;
 return evolution()
}
function season(){
 if(r.errors.length)return '';
 return `<div class="readGraph"><div class="between"><strong>${graph==='balance'?'Ma dette':graph==='tax'?'Mon impôt':'Pourquoi ça évolue ?'}</strong>${aid(graph==='balance'?'balance':graph==='tax'?'tax':'effort','Lire cette courbe')}</div><p>${storyGraph()}</p></div>`;
}

// Revente · une seule projection pour les graphiques, les tableaux et le rapport.
const sales=()=>Resale.project(p,r,d.sale);
const getSaleRow=s=>s.rows.find(row=>row.year===s.selected);
const signedSale=(v,n=0)=>(v>=.5/10**n?'+':v<=-.5/10**n?'−':'')+eur(abs(v),n);
const saleClass=v=>v<=-.005?'loss':v>=.005?'profit':'even';
const metricsSale={gain:'Gain ou perte',proceeds:'Solde de vente',invested:'Argent investi',balance:'Dette'};
let saleMetric='gain';
function saleLimits(s){
 const t=s.rows.filter(x=>x.taxSet).length;
 return [s.settings.percent||s.settings.fixed||s.settings.penalty?'Frais selon ta saisie':'Sans frais de sortie',t===0?'hors impôt de revente':t===s.rows.length?'fiscalité de vente incluse':'impôt saisi pour '+t+(t>1?' dates':' date')+' sur '+s.rows.length].join(' · ');
}
function saleScene(s){
 const n=s.rows.filter(x=>x.manualPrice).length;
 return n===s.rows.length?'Prix personnalisés':(s.settings.growth===0?'Prix stable à '+eur(Resale.market(p)):'Prix de départ de '+eur(Resale.market(p))+' · '+(s.settings.growth>0?'+':'')+pct(s.settings.growth)+' par an')+(n?' · '+n+' prix personnalisé'+(n>1?'s':''):'');
}

// Comparaison à versements identiques. La date active est partagée avec Revente.
let invMetric='gain';
const compareInvestment=(s=sales())=>Investment.project(p,r,s,d.investRate);
const pickInvestment=c=>c.rows.find(x=>x.year===c.selected);
const invNumber=n=>n.toLocaleString('fr-FR',{useGrouping:false,maximumFractionDigits:8});
const invRate=n=>invNumber(n)+' %';
const invWinner=x=>abs(x.delta)<.005?'Égalité':x.delta>0?'Immobilier':'Placement';
const invSide=x=>abs(x.delta)<.005?'tie':x.delta>0?'house':'fund';
const invThreshold=x=>x.equalRate===null?'Aucun taux unique':pct(x.equalRate,4);
function investPreview(s){
 const c=compareInvestment(s),x=pickInvestment(c);
 const words=abs(x.delta)<.005?'les deux options sont à égalité':(x.delta>0?'l’immobilier':'le placement')+' a '+cash(abs(x.delta))+' d’avance';
 return `<div class="invPromo"><div>${ic('compare')}<span>À ${yearsLabel(x.year)}, <b>${words}</b> avec un taux net annuel de ${invRate(c.rate)}.</span></div>${btn('go:invest','Comparer les gains','chev','link')+btn('go:deal','Négocier le prix','target','link')}</div>`;
}
function invInputs(){
 return `<div class="invControls box">
 <div class="invRateBox"><label for="fundRate">Taux annuel net</label><span class="editor"><input type="text" inputmode="decimal" autocomplete="off" id="fundRate" aria-describedby="invError invNet" value="${invNumber(d.investRate)}"><span class="unit">%</span></span></div>
 <div class="invRange"><input type="range" min="-2" max="10" step="any" aria-label="Régler le taux annuel net" id="fundSlider" value="${d.investRate}"><div class="between sm"><span id="invLow">−2 %</span><span id="invHigh">10 %</span></div></div>
 <div class="invPresets">${[0,2,3,5,7].map(n=>btn('invRate:'+n,n+' %','','preset')).join('')}</div>
 <div class="invControlFoot"><span id="invNet">Taux hypothétique après frais et impôts, constant sur toute la durée.</span>${btn('invHelp','Comment comparer ?','help','link')}</div><div id="invError" role="status"></div>
 </div>`;
}
function updateRateWidgets(){
 if(!$('fundRate'))return;
 const n=d.investRate,range=$('fundSlider'),start=Math.min(-2,Math.floor(n)),end=Math.max(10,Math.ceil(n));
 if(document.activeElement!==$('fundRate'))$('fundRate').value=invNumber(n);
 if(document.activeElement!==range){range.min=start;range.max=end;range.value=n}
 $('invLow').textContent=invRate(Number(range.min));$('invHigh').textContent=invRate(Number(range.max));
 range.style.setProperty('--progress',100*(range.valueAsNumber-Number(range.min))/(Number(range.max)-Number(range.min))+'%');
 range.setAttribute('aria-valuetext',invRate(n));
 all('.invPresets button').forEach(button=>button.setAttribute('aria-pressed',+button.dataset.act.split(':')[1]===n));
}
function invChart(c,s){
 const diff=invMetric==='gap',capital=invMetric==='capital';
 const list=c.rows.map(x=>diff?[x.delta]:capital?[x.propertyCapital,x.fundCapital]:[x.propertyGain,x.fundGain]);
 const lo=Math.min(0,...list.flat()),hi=Math.max(0,...list.flat()),width=hi-lo||1;
 const zero=hi===lo?50:-100*lo/width;
 const parts=c.rows.map((x,i)=>{
  const figures=list[i].map((v,j)=>{
   const family=diff?invSide(x):j===0?'house':'fund';
   const label=diff?'Écart en faveur de '+invWinner(x):j===0?'Immobilier':'Placement';
   const short=abs(v)>=1e6?num(v/1e6,2)+' M€':capital?eur(v):signedSale(v);
   return `<span class="invBarLine ${family}"><span class="invTrack"><i style="left:${100*(Math.min(0,v)-lo)/width}%;width:${100*abs(v)/width}%"></i></span><b title="${label} · ${cash(v)}">${short}</b></span>`;
  }).join('');
  const meaning=diff?invWinner(x)+' · '+cash(abs(x.delta)):'Immobilier '+cash(list[i][0])+', placement '+cash(list[i][1]);
  return `<button type="button" class="invRow ${x.year===c.selected?'current':''}" data-act="invYear:${x.year}" aria-pressed="${x.year===c.selected}" aria-label="${yearsLabel(x.year)} · ${meaning}"><span class="invAge">${yearsLabel(x.year)}</span><span class="invBars">${figures}</span></button>`;
 }).join('');
 const text=diff?'Écart = gain immobilier − gain du placement. Le bleu indique l’avance du placement.':capital?'Capital disponible à la date choisie, avant déduction de tes versements.':'Les gains tiennent compte de tous tes versements. Une barre à gauche du zéro indique une perte.';
 return `<div class="between"><h2>${diff?'Qui prend l’avantage ?':capital?'Capital disponible':'Gains cumulés'}</h2>${tabs('invMode',{gain:'Gains',capital:'Capital',gap:'Écart'},invMetric)}</div>
 <div class="invLegend"><span class="house">Immobilier</span><span class="fund">Placement à ${invRate(c.rate)}</span></div>
 <div class="invPlot ${diff?'diffMode':''}" role="group" aria-label="Résultats aux dates de revente" style="--zero:${zero}%"><div class="invAxis"><span>0 €</span></div>${parts}</div>
 <p class="note">${text} Sélectionne une durée pour voir le détail.</p>
 <div class="invScenario"><div><strong>${saleScene(s)}</strong><small>${saleLimits(s)}</small></div>${btn('go:sale','Modifier la revente','settings','link')}</div>`;
}
function invVerdict(c){
 const x=pickInvestment(c),side=invSide(x),winner=invWinner(x);
 const eq=x.equalRate;
 const canApply=Investment.valid(eq);
 return `<div class="invLead ${side}">
 <div class="between"><b>${side==='tie'?'Égalité':('Avantage '+winner.toLowerCase())}</b><span>À ${yearsLabel(x.year)}</span></div>
 <strong>${cash(abs(x.delta))}</strong>
 <p>${side==='tie'?'Les deux options aboutissent au même capital au centime près.':(side==='house'?'L’immobilier':'Le placement')+' te laisse cette somme en plus, à versements identiques.'}</p>
 </div>
 <div class="invLedger">
 <div class="invPair"><div class="house"><span>Gain immobilier</span><b>${signedSale(x.propertyGain,2)}</b></div><div class="fund"><span>Gain financier</span><b>${signedSale(x.fundGain,2)}</b></div></div>
 ${line('Apport initial',cash(x.down))+line('Versements sur '+x.year*12+' mois',cash(x.deposits))+line('Total versé de ta poche',cash(x.contributed),true)}
 <div class="invEqual"><div class="between"><b>Taux d’équilibre</b>${btn('invHelp','','help','minihelp','Explication du taux d’équilibre')}</div>
 <strong>${invThreshold(x)}</strong>
 <p>${eq===null?'Les flux de ce scénario ne permettent pas de déterminer un taux unique.':'C’est le taux net annuel qui donnerait le même capital que l’immobilier à '+x.year+' ans. '+(eq<0?'Il est négatif car la revente ne couvre pas toute ta mise.':'Au-dessus, le placement prend l’avantage.')}</p>
 ${canApply?btn('invMatch','Tester ce taux','target','link'):''}</div></div>`;
}
function invCompareTable(c){
 const x=pickInvestment(c),rows=c.rows;
 const fmt=k=>k==='equalRate'?x=>invThreshold(x):k==='fundGain'||k==='propertyGain'||k==='delta'?x=>signedSale(x[k],2):x=>cash(x[k]);
 const keys=[['contributed','Total versé'],['propertyCapital','Capital immobilier¹'],['fundCapital','Capital placé²'],['propertyGain','Gain immobilier'],['fundGain','Gain financier'],['delta','Écart immo − placement'],['equalRate','Taux d’équilibre']];
 return `<div class="between"><h2>Comparaison aux dates de revente</h2><div class="row">${btn('invPng','Graphique PNG','download','link')}${btn('invCsv','Tableau CSV','download','link')}</div></div>
 ${tbl(['Fin de période',...rows.map(z=>btn('invYear:'+z.year,z.year+' ans','','cellbtn'))],keys.map(([k,t])=>`<tr class="inv-${k}"><td>${t}</td>${rows.map(a=>`<td class="${a.year===x.year?'colPick':''} ${k==='delta'?invSide(a):''}">${fmt(k)(a)}</td>`).join('')}</tr>`).join(''))}
 <p class="note">¹ Après remboursement de la dette, frais et impôt de vente, avec les excédents et la réserve disponibles.<br>² Versements et intérêts cumulés. Les deux scénarios sont exprimés en euros courants. L’écart est calculé avant arrondi.</p>`;
}
function invDetails(c){
 const x=pickInvestment(c),first=c.months[0],last=c.months[x.year*12-1];
 const extra=p.extra>0&&p.extraYear<=x.year?c.months[(p.extraYear-1)*12]:null;
 return `<div class="grid">
 ${box('Si je revends dans '+yearsLabel(x.year),`<div class="lines compact">${line('Prix de revente',cash(x.price))+line('Capital restant dû',cash(-x.balance))+line('Frais, indemnité et impôt',cash(-(x.price-x.balance+x.refund-x.proceeds)))+(x.adjustment?line('Régularisation du déficit',cash(-x.adjustment)):'')+(x.refund?line('Garantie récupérée',cash(x.refund)):'')+line('Solde de vente',cash(x.proceeds),true)}</div>
 <div class="inset">${line('Excédents locatifs conservés',cash(x.surplus))+line('Réserve d’entretien disponible',cash(x.reserve))+line(x.propertyCapital<-.005?'Solde à financer':'Capital disponible',cash(x.propertyCapital))+line('Total versé',cash(-x.contributed))+line('Gain immobilier',signedSale(x.propertyGain,2),true)}</div>
 <p class="note">${x.taxSet?'La fiscalité de cession est incluse, après saisie ou estimation.':'L’impôt de cession n’a pas été renseigné pour cette date. Il est exclu du calcul.'}</p>`,'Les excédents suivent le taux net indiqué dans Hypothèses.')}
 ${box('Si je place mon argent '+yearsLabel(x.year),`<div class="lines compact">${line('Apport placé dès le départ',cash(x.down))+line('Versements cumulés',cash(x.deposits))+line('Gains sur l’apport',signedSale(x.downGain,2))+line('Gains sur les versements',signedSale(x.depositsGain,2))}</div>
 <div class="inset">${line('Capital disponible',cash(x.fundCapital))+line('Total versé',cash(-x.contributed))+line('Gain financier',signedSale(x.fundGain,2),true)}</div>
 <p class="note">Le premier mois, tu places ${cash(first.deposit)}. Au mois ${last.month}, tu places ${cash(last.deposit)}. ${extra?'Les travaux de '+cash(p.extra)+' sont pris en compte au mois '+extra.month+'.':''}</p>
 ${btn('invMonths','Exporter les '+x.year*12+' mois','download','link')}`,'Taux mensuel équivalent de '+pct(c.monthlyRate*100,5)+'.')}
 </div>`;
}
function invNotes(){
 return `<div class="text explainSale">
 <p><b>Même budget personnel.</b> Tu places l’apport le jour de l’achat fictif. Chaque fin de mois, tu places exactement ce que le bien aurait coûté de ta poche, après loyers, charges, travaux, crédit et impôts locatifs. Les versements changent donc avec le projet.</p>
 <p><b>Quand les loyers dépassent les dépenses</b>, aucun versement ni retrait n’est effectué sur le placement. Les excédents fructifient au taux net saisi dans Hypothèses. La réserve reste sans intérêts. Après la fin du crédit, la location se poursuit sans mensualité ni assurance du prêt.</p>
 <p><b>Gains cumulés.</b> Pour chaque option, on retire du capital disponible la somme de tes versements personnels, apport compris. La vente intervient en fin d’année après la dernière échéance du mois. Les hypothèses de prix, de frais et d’impôt de cession viennent de Revente.</p>
 <p><b>Intérêts composés.</b> Le taux saisi est annuel, net de frais et d’impôts. Le taux mensuel est la racine douzième de (1 + taux annuel) moins 1. Les intérêts restent placés. Un versement de fin de mois commence à produire des intérêts le mois suivant.</p>
 <p><b>Taux d’équilibre.</b> Pour chaque durée, on recherche le taux annuel net auquel le placement atteindrait le même capital que le logement, avec les mêmes versements. Le taux affiché est arrondi. Il peut être négatif.</p>
 <p>Cette simulation compare des montants en euros courants. Elle ne modélise ni les variations de rendement du placement, ni les différences de risque et de disponibilité de l’argent. Le taux de départ de 3 % est une hypothèse modifiable.</p>
 </div>`;
}
function investmentPage(){
 if(r.errors.length)return notice('Vérifie le financement avant de comparer tes deux options.','caution');
 const s=sales(),c=compareInvestment(s);
 return `<div class="stack invPage">${invInputs()}<div class="invLayout"><section class="box" id="invChart">${invChart(c,s)}</section><section id="invResult" class="box" aria-live="polite">${invVerdict(c)}</section></div>
 <section class="box between" style="flex-wrap:wrap;gap:12px"><b>Et si je négocie le prix d’achat ?</b>${btn('go:deal','Tester mon prix plafond','target','link')}</section><section class="box saleExact" id="invTable">${invCompareTable(c)}</section>
 <div id="invDetails">${invDetails(c)}</div>
 <details class="box invInfo"><summary>Comment les deux options sont-elles calculées ?</summary>${invNotes()}</details></div>`;
}
function redrawInvestment(){
 const s=sales();if(!s||!$('invChart'))return;
 const c=compareInvestment(s),prev=document.activeElement,scope=prev?.closest('#invChart,#invTable,#invResult')?.id,action=prev?.dataset?.act;
 for(const [id,fn] of Object.entries({invChart,invResult:invVerdict,invTable:invCompareTable,invDetails}))$(id).innerHTML=fn(c,s);
 updateRateWidgets();
 if(scope&&action)$(scope)?.querySelector('[data-act="'+action+'"]')?.focus({preventScroll:true});
}
function applyInvRate(n){
 if(!Investment.valid(n))return;
 d.investRate=n;$('invError').textContent='';$('fundRate').removeAttribute('aria-invalid');redrawInvestment();save();
}
function editInvRate(el){
 const rate=Investment.parseRate(el.value);
 if(rate!==null)return applyInvRate(rate);
 $('invError').textContent='Saisis un taux entre −99 % et 100 %. Les résultats gardent le dernier taux valide.';
 el.setAttribute('aria-invalid','true');
}
function investmentCsv(monthly){
 const c=compareInvestment();if(!c)return;
 const header=monthly?'Mois;Année;Apport initial;Versement de fin de mois;Excédent immobilier du mois;Intérêts du mois;Total versé;Capital du placement;Gain financier cumulé;Taux net annuel (%)':'Durée (ans);Apport;Versements cumulés;Total versé;Solde de vente;Excédents;Réserve;Capital immobilier;Capital placé;Gain immobilier;Gain financier;Écart immo moins placement;Taux annuel net (%);Taux équivalent (%);Impôt de cession inclus';
 const n=(v,d=2)=>v==null?'':v.toFixed(d).replace('.',',');
 const rows=monthly?c.months.slice(0,c.selected*12).map(m=>[m.month,m.year,...[m.month===1?r.down:0,m.deposit,m.surplus,m.interest,m.contributed,m.fundCapital,m.fundGain].map(v=>n(v)),n(c.rate,8)]):c.rows.map(x=>[x.year,...[x.down,x.deposits,x.contributed,x.proceeds,x.surplus,x.reserve,x.propertyCapital,x.fundCapital,x.propertyGain,x.fundGain,x.delta].map(v=>n(v)),n(c.rate,8),n(x.equalRate,8),x.taxSet?'Oui':'Non']);
 const file=new Blob(['\uFEFF'+[header,...rows.map(row=>row.join(';'))].join('\r\n')],{type:'text/csv;charset=utf-8'});
 invBlob(file,monthly?'Locatif-versements.csv':'Locatif-comparaison.csv');
}
function invBlob(file,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
}

// Synthèse graphique des gains, partagée indépendamment du rapport complet.
function investmentImage(){
 const s=sales(),c=compareInvestment(s);if(!c)return;
 const x=pickInvestment(c),W=1060,H=686,canvas=document.createElement('canvas');
 canvas.width=W*2;canvas.height=H*2;
 const g=canvas.getContext('2d');g.scale(2,2);
 const ink='#143733',muted='#506862',teal='#087963',blue='#4c70a9';
 function label(t,x,y,size,weight=500,color=ink,align='left',max=970){
  g.font=weight+' '+size+'px "Segoe UI",sans-serif';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y,max);
 }
 function rect(x,y,w,h,fill,r=0){
  g.fillStyle=fill;g.beginPath();if(r&&g.roundRect)g.roundRect(x,y,w,h,Math.min(w/2,r));else g.rect(x,y,w,h);g.fill();
 }
 rect(0,0,W,H,'white');rect(0,0,W,7,teal);
 label('LOCATIF    /    V4.0',38,40,15,700,teal);label('Comparaison à versements identiques',1022,40,16,520,muted,'right');
 label('Immobilier ou placement à '+invRate(c.rate)+' net par an ?',38,83,34,680);
 label(saleScene(s)+'   ·   Apport de '+eur(r.down)+'   ·   Prêt sur '+r.term+(r.term===1?' an':' ans'),38,124,18,450,muted);
 const vals=c.rows.flatMap(a=>[a.propertyGain,a.fundGain]),lo=Math.min(0,...vals),hi=Math.max(0,...vals),scale=405/(hi-lo||1),axis=hi===lo?332:128-lo*scale;
 label('Durée',38,175,16,650,muted);label('0 €',axis,175,15,620,muted,'center');
 label('Gain immobilier',704,175,17,660,teal,'right');label('Gain financier',862,175,17,660,blue,'right');label('Écart¹',1022,175,17,660,muted,'right');
 for(const [i,a] of c.rows.entries()){
  const y=220+i*(c.rows.length>5?54:66);
  if(a.year===c.selected||i%2===0)rect(24,y-(c.rows.length>5?25:31),1012,c.rows.length>5?50:62,a.year===c.selected?'#eaf3f0':'#f6f8f7',8);
  label(yearsLabel(a.year),38,y,20,640);
  for(const [value,j,col] of [[a.propertyGain,0,teal],[a.fundGain,1,blue]]){
   const w=abs(value)*scale;
   if(w>.01)rect(value<0?axis-w:axis,y-18+j*21,w,15,col,3);
   label(signedSale(value),704+j*158,y,20,650,col,'right',148);
  }
  label(signedSale(a.delta),1022,y,20,680,ink,'right',147);
 }
 rect(axis-.75,187,1.5,328,'#738e88');
 rect(24,531,1012,64,'#123d37',9);
 label('À '+x.year+' ans    ·    '+(abs(x.delta)<.005?'Égalité':invWinner(x)+' en tête de '+cash(abs(x.delta))),44,563,22,650,'white','left',520);
 label('Taux d’équilibre   '+invThreshold(x),1012,563,20,600,'#d7f0ab','right',407);
 label('¹ Gain immobilier moins gain financier, avant arrondi. Les gains sont calculés après déduction de l’apport et des versements.',38,621,16,450,muted);
 label(saleLimits(s)+' · Selon les réglages des excédents et de la réserve · Euros courants.',38,651,16,550,ink);
 canvas.toBlob(f=>f?invBlob(f,'Locatif-comparaison.png'):toast('Graphique indisponible.'),'image/png');
}

function salePreview(){
 const s=sales();if(!s)return '';
 return `<section class="box previewSale"><div class="between"><div><h2>Et si je revends ?</h2><p class="sub">Gain ou perte après apport et effort d’épargne</p></div>${btn('go:sale','Étudier la revente','chart','link')}</div>
 <div class="saleChips ${s.rows.length>5?'six20':''}">${s.rows.map(x=>`<button type="button" class="${saleClass(x.gain)} ${x.year===s.selected?'sel20':''}" data-act="saleJump:${x.year}"><span>${yearsLabel(x.year)}</span><strong>${signedSale(x.gain)}</strong></button>`).join('')}</div>
 <p class="note">${saleScene(s)}. ${saleLimits(s)}.</p>${investPreview(s)}</section>`;
}
function saleChart(s){
 const vals=s.rows.map(x=>x[saleMetric]);
 const hi=Math.max(...vals,0),lo=Math.min(...vals,0),span=hi-lo||1;
 const zero=(hi-lo?100*hi/span:50),unsigned=['balance','invested','proceeds'].includes(saleMetric);
 const marks=s.rows.map((x,i)=>{
  const v=vals[i],t=100*abs(v)/span,sel=x.year===s.selected;
  const label=abs(v)>=1e6?((v>0&&!unsigned?'+':'')+num(v/1e6,1)+' M€'):unsigned?eur(v):signedSale(v);
  return `<button type="button" data-act="horizon:${x.year}" class="saleMark ${v<0?'negative':'positive'} ${sel?'picked':''} ${saleMetric}" style="--height:${t}%;--tip:${zero-100*v/span}%" aria-pressed="${sel}" aria-label="${yearsLabel(x.year)} · ${metricsSale[saleMetric]} · ${cash(v)}">
  <span class="saleStem"><i class="saleFill"></i></span><b>${label}</b><span class="saleDate">${yearsLabel(x.year)}</span></button>`;
 }).join('');
 const a=getSaleRow(s);
 const sentences={
 gain:s.first?(s.uniform?'Premier gain en fin d’année <b>'+s.first+'</b>.':'La première date présentée avec un gain positif est <b>'+s.first+' ans</b>.'):(s.uniform?'Aucune fin d’année ne dégage de gain sur la période affichée.':'Aucune date présentée ne dégage de gain.'),
 balance:'Après la dernière mensualité de l’année '+a.year+', '+(a.balance>.005?'il reste <b>'+cash(a.balance)+'</b> à rembourser à la banque.':'le capital du prêt est entièrement remboursé.'),
 invested:'L’apport est versé une seule fois. Les mensualités non couvertes par les loyers après charges et impôts augmentent la somme investie. Les excédents la réduisent.',
 proceeds:'Ce montant correspond à ce qui reste du prix après remboursement du prêt et frais de sortie saisis. Un solde négatif indique un manque avant prise en compte des réserves et des excédents.'
 };
 return `<div class="between"><h2>Si je vends dans…</h2>${btn('saleHelp','Lire le graphique','help','link')}</div>
 <div class="saleTrend"><div><p class="sub">${saleScene(s)}</p></div>${s.rows.every(x=>x.manualPrice)?'':`<div class="presets" role="group" aria-label="Évolution du prix par an">${[-1,0,1,2].map(n=>btn('growth:'+n,n===0?'Stable':(n>0?'+':'')+n+' %/an','','preset')).join('')}</div>`}</div>${tabs('saleMetric',metricsSale,saleMetric)}
 <div class="saleChart" style="--zero:${zero}%" role="group" aria-label="${metricsSale[saleMetric]} en euros selon la durée de détention"><div class="axisSale" aria-hidden="true"><span>0 €</span></div>${marks}</div>
 <div class="flowreading">${sentences[saleMetric]} ${saleMetric==='gain'?'Choisis une barre pour voir le calcul.':''}</div>
 <p class="note">${saleLimits(s)}. Les montants ne sont pas corrigés de l’inflation.</p>`;
}
function saleLedger(s){
 const x=getSaleRow(s),q=saleClass(x.gain),cashBack=x.proceeds,sep=abs(x.gain)<.005;
 const prefix=x.gain<-.004999?'Perte':sep?'Équilibre':'Gain';
 const diff=x.price-p.price;
 const detail=Resale.taxAt(p,s.settings,x.year,x.price,true);
 const savings=x.reserve+x.liquid,netExit=x.proceeds+savings;
 const label=x.proceeds<-.005?savings>.005?'Manque avant réserve et excédents':'Complément à verser':'Récupéré à la vente';
 const need=savings>.005?'Après prise en compte des réserves et excédents, '+(netExit<-.005?'il reste '+cash(-netExit)+' à verser.':'le solde disponible est de '+cash(netExit)+'.'):'La vente ne couvre pas le prêt et les frais.';
 const take=x.invested<-.005?'Excédents nets dès avant la vente':'Investissement net';
 return `<div class="saleLead ${q}"><span>${prefix} à ${yearsLabel(x.year)}</span><strong>${signedSale(x.gain,2)}</strong>
 <small>${x.taxSet?'Impôt de cession inclus':'Hors impôt de cession'} · euros courants</small></div>
 <div class="saleLedger">
 ${line('Prix de revente',cash(x.price))+line('Capital restant dû',cash(-x.balance))+line('Frais de vente',cash(-x.fees))+(x.penalty?line('Indemnité à la banque',cash(-x.penalty)):'')+line('Impôt à la vente',x.taxSet?cash(-x.tax):'Non saisi')+(x.adjustment?line('Régularisation du déficit',cash(-x.adjustment)):'')+(x.refund?line('Garantie récupérée',cash(x.refund)):'')+line(label,cash(abs(cashBack)),true)}
 ${typeof detail==='object'?'<details class="fold"><summary>Calcul de la plus-value</summary>'+line('Prix majoré des frais',cash(detail.purchase))+line('Travaux retenus',cash(detail.extra))+line('Plus-value brute',cash(detail.gain))+line('IR après abattement',cash(detail.ir*.19))+line('Prélèvements sociaux',cash(detail.ps*.172))+line('Surtaxe',cash(detail.surtax))+line('Total estimé',cash(detail.total),true)+'</details>':'<p class="note">'+(x.manualTax?'Impôt manuel prioritaire pour cette durée.':x.taxSet?'Cession de faible montant, estimation nulle.':'Calcul automatique désactivé.')+'</p>'}
 <div class="rule"></div>
 ${line('Apport de départ',cash(x.down))+line('Versements cumulés',cash(x.paid))+(x.liquid?line('Excédents capitalisés',cash(-x.liquid)):'')+(x.reserve?line('Réserve encore disponible',cash(-x.reserve)):'')+line(take,cash(x.invested),true)}
 <div class="saleFormula"><div>${x.proceeds<0?'Solde de vente':'Récupéré'} − investissement net</div><b>${cash(x.proceeds)} − ${x.invested<0?'('+cash(x.invested)+')':cash(x.invested)}</b></div>
 <p class="note">${abs(diff)<.005?'Le prix est identique au prix net vendeur de départ.':'Le prix de vente est '+(diff>0?'supérieur':'inférieur')+' de '+cash(abs(diff))+' au prix d’achat.'} ${x.proceeds<-.005?need:x.proceeds>.005&&x.gain<-.005?'La vente te rend une partie de ce que tu as versé. Le bilan reste négatif.':'Le gain tient aussi compte de la location.'}</p>
 </div>`;
}
function saleBreak(s){
 const x=getSaleRow(s),above=x.gain>=-.004999;
 if(x.breakeven==null)return notice('Aucun seuil de revente trouvé avec ces taux de frais et d’imposition.','caution');const gap=abs(x.breakeven-x.price);
 const warning=x.breakGap? 'Une hausse au-delà de <b>'+cash(x.breakGap.after)+'</b> peut recréer une perte. '+(x.breakGap.next==null?'Aucun autre seuil d’équilibre n’a été trouvé.':'Le prochain seuil d’équilibre est de <b>'+cash(x.breakGap.next)+'</b>.'):'';
 return `<div class="saleFloor">${illustr(0)}<div><h2>Prix d’équilibre à ${yearsLabel(x.year)}</h2>
 <strong>${cash(x.breakeven)}</strong>
 <p>${warning||(!x.breakeven?'Les excédents cumulés couvrent déjà la somme investie et les coûts saisis.':gap<.005?'Le scénario est à l’équilibre.':above?'Ton prix de vente dépasse ce seuil de <b>'+cash(gap)+'</b>.':'Il faudrait vendre <b>'+cash(gap)+'</b> plus cher pour rentrer dans tes frais.')}</p>
 <small>À paramètres de vente constants. L’impôt automatique suit le prix.</small></div></div>`;
}
function saleTable(s){
 const keys=[['price','Prix de vente'],['balance','Capital restant dû'],['exit','Frais et impôt'],...(r.returned?[['refund','Garantie récupérée']]:[]),['proceeds','Solde de vente'],['down','Apport'],['effort','Versements nets des excédents'],...s.rows.some(x=>x.reserve)?[['reserve','Réserve disponible']]:[],['invested','Investissement net'],['gain','Gain ou perte']];
 return `<div class="between"><h2>Les reventes en détail</h2><div class="row">${btn('salePng','Graphique PNG','download','link')}${btn('saleCsv','Tableau CSV','download','link')}</div></div><p class="sub">Montants en euros, arrondis après calcul. Un effort négatif indique un excédent de loyers.</p>`+
 tbl(['Fin de période',...s.rows.map(x=>btn('horizon:'+x.year,yearsLabel(x.year),'','cellbtn'))],keys.map(([k,t])=>`<tr class="row-${k}"><td>${t}</td>${s.rows.map(x=>`<td class="${x.year===s.selected?'colPick':''} ${k==='gain'?saleClass(x.gain):''}">${k==='gain'?signedSale(x.gain,2):cash(k==='exit'?x.fees+x.penalty+x.tax+x.adjustment:x[k])}</td>`).join('')}</tr>`).join(''));
}
function saleField(k,label,unit,n=0){
 const val=n?d.sale[k][n]??'':d.sale[k], [min,max]=Resale.bounds[k];
 const help=n?` aria-label="${label} à ${n} ans" placeholder="${k==='taxes'?(p.rules.autoTax?'Auto':'Exclu'):'Auto'}"`:' required';
 return `<label class="field">${n?'':label}<span class="editor"><input type="number" step="any" min="${min}" max="${max}" data-sale="${k}" data-date="${n}" inputmode="${k==='growth'?'text':'decimal'}"${help} value="${val}"><span class="unit">${unit}</span></span></label>`;
}
function saleInputs(s){
 const z=s.settings;
 return `<div class="between"><h2>Mes hypothèses de revente</h2>${btn('saleReset','Réinitialiser','reset','link')}</div>
 <div class="saleAssume"><div class="growthLine">${saleField('growth','Évolution du prix','% / an')}</div>
 ${saleField('percent','Frais sur le prix de vente','%')+saleField('fixed','Autres frais de vente','€')+saleField('penalty','Indemnité si prêt en cours','€')}</div>
 <p class="note">L’évolution annuelle s’applique au montant de référence de ${eur(Resale.market(p))}. Indique uniquement les frais à ta charge. L’indemnité forfaitaire disparaît lorsque le prêt est soldé.</p>
 <details class="fold saleOverrides" ${Object.keys(z.prices).length||Object.keys(z.taxes).length?'open':''}><summary>Préciser le prix et l’impôt de vente pour chaque date</summary>
 <p class="sub">Le tableau inclut aussi les éventuelles saisies d’autres années. Laisse le prix vide pour suivre l’évolution annuelle. Une saisie remplace la projection à cette date uniquement. Une case d’impôt vide utilise le réglage de l’onglet Hypothèses. Un montant saisi, même nul, remplace le calcul pour cette date.</p>
 <div class="overDates"><div class="overHead"><span>Durée</span><span>Prix de vente</span><span>Impôt de cession</span></div>
 ${[...new Set([...s.rows.map(x=>x.year),...Object.keys(z.prices).map(Number),...Object.keys(z.taxes).map(Number)])].sort((a,b)=>a-b).map(year=>({year})).map(x=>`<div><b>${yearsLabel(x.year)}</b>${saleField('prices','Prix de vente','€',x.year)+saleField('taxes','Impôt de cession','€',x.year)}</div>`).join('')}</div></details>
 <div id="saleValidation" role="status"></div>`;
}
function salePage(){
 const s=sales();if(!s)return notice('Équilibre le financement pour afficher les gains à la revente.','caution');
 return `<div class="stack"><div class="saleLayout"><div class="stack">
 <section id="saleGraph" class="box">${saleChart(s)}</section>
 <div id="saleFloor">${saleBreak(s)}</div></div>
 <section class="box saleDetails" id="saleResult" aria-live="polite">${saleLedger(s)}</section></div>
 <section class="box saleBridge">${btn('go:invest','Comparer avec un placement financier','wallet','link')}</section><section class="box" id="saleParams">${saleInputs(s)}</section>
 <section class="box saleExact" id="saleExact">${saleTable(s)}</section>
 ${box('Comment lire le résultat ?',saleNotes())}</div>`;
}
function saleNotes(){
 return `<div class="text explainSale">
 <p><b>À la vente</b>, le prix sert d’abord à solder le crédit et à payer les frais et l’impôt de cession estimé ou saisi. Un solde négatif indique le manque à financer avant utilisation de la réserve et des excédents disponibles.</p>
 <p><b>Sur toute la période</b>, on retire ensuite ton apport et l’effort cumulé après impôts locatifs. Les excédents sont ajoutés. Les frais d’achat sont déjà compris dans le prêt et l’apport. Le capital remboursé a déjà diminué la dette.</p>
 <p>La vente intervient après la dernière mensualité de l’année choisie. ${r.term<Math.max(25,d.sale.selected)?'Après '+r.term+' ans, les loyers, charges, travaux et impôts se poursuivent sans crédit ni assurance emprunteur. ':''}${p.mode==='offer'?'La dette est estimée à partir de la mensualité de l’offre. ':''}${!p.maintenancePaid?'Seul le solde de la réserve après retraits est ajouté à la sortie. ':''}Le gain est exprimé en euros courants, hors rendement d’un autre placement.</p>
 <p>L’impôt de cession est estimé selon tes réglages dans Hypothèses. Tu peux saisir une estimation du notaire pour chaque date. L’indemnité bancaire reste manuelle.</p>
 <div class="row"><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F10864" target="_blank" rel="noopener noreferrer">Plus-value immobilière</a><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F1669" target="_blank" rel="noopener noreferrer">Remboursement anticipé</a></div>
 </div>`;
}
function highlightPresets(){
 all('[data-act^="growth:"]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.act.split(':')[1]===d.sale.growth));
}
function redrawSale(){
 const s=sales();if(!s||!$('saleGraph'))return;
 const prev=document.activeElement,scope=prev?.closest('#saleGraph,#saleExact')?.id,action=prev?.getAttribute('data-act');
 for(const [id,fn] of Object.entries({saleGraph:saleChart,saleFloor:saleBreak,saleResult:saleLedger,saleExact:saleTable}))$(id).innerHTML=fn(s);
 highlightPresets();
 if(scope&&action)$(scope)?.querySelector('[data-act="'+action+'"]')?.focus({preventScroll:true});
}
function saleEdit(el){
 const k=el.dataset.sale,n=+el.dataset.date;
 if(!k)return;
 if(!el.validity.valid){
  if($('saleValidation'))$('saleValidation').textContent='Valeur non retenue. Saisis un montant entre '+el.min+' et '+el.max+'.';
  return;
 }
 if($('saleValidation'))$('saleValidation').textContent='';
 if(n){
  if(el.value==='')delete d.sale[k][n];else d.sale[k][n]=el.valueAsNumber;
 }else d.sale[k]=el.valueAsNumber;
 redrawSale();alerts();save();
}

// Graphique autonome, dessiné à partir des mêmes valeurs que le rapport.
function saleImage(){
 const s=sales();if(!s)return;
 const W=1000,H=564,canvas=document.createElement('canvas');
 canvas.width=W*2;canvas.height=H*2;
 const c=canvas.getContext('2d');c.scale(2,2);
 const ink='#133e39',muted='#516f6b',teal='#087864',clay='#b94620';
 function textAt(t,x,y,size,weight=500,color=ink,align='left',max=900){
  c.font=weight+' '+size+'px "Segoe UI",sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y,max);
 }
 function rect(x,y,w,h,fill,r=0){
  c.fillStyle=fill;c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,Math.min(w/2,r));else c.rect(x,y,w,h);c.fill();
 }
 rect(0,0,W,H,'white');rect(0,0,W,7,teal);
 textAt('GAIN OU PERTE À LA REVENTE',36,46,16,700,teal);textAt('Locatif   /   V4.0',964,46,16,600,muted,'right');
 textAt(saleScene(s),36,88,31,680,ink,'left',924);
 textAt('Prêt sur '+r.term+(r.term===1?' an':' ans')+'   ·   Apport de '+eur(r.down)+'   ·   Après impôts locatifs',36,126,18,450,muted);
 const lo=Math.min(0,...s.rows.map(x=>x.gain)),hi=Math.max(0,...s.rows.map(x=>x.gain)),scale=354/(hi-lo||1),axis=hi===lo?324:147-lo*scale;
 textAt('Durée',36,173,16,620,muted);textAt('0 €',axis,173,15,650,muted,'center');
 for(const [x,label] of [[636,'Solde¹'],[791,'Investi²'],[964,'Gain ou perte']])textAt(label,x,173,16,640,muted,'right');
 for(const [i,x] of s.rows.entries()){
  const y=216+i*(s.rows.length>5?42:52);
  if(i%2===0)rect(22,y-(s.rows.length>5?20:24),956,s.rows.length>5?40:48,'#f3f7f5',7);
  textAt(yearsLabel(x.year),36,y,20,630);
  const a=abs(x.gain)*scale;
  if(a>.01)rect(x.gain<0?axis-a:axis,y-13,a,26,x.gain<0?'#d9673c':'#139377',4);
  textAt(eur(x.proceeds),636,y,18,540,ink,'right',122);
  textAt(eur(x.invested),791,y,18,540,ink,'right',138);
  textAt(signedSale(x.gain),964,y,21,700,x.gain<-.005?clay:teal,'right',158);
 }
 rect(axis-1,190,2,260,'#637f7c');
 textAt('¹ Prix de vente diminué du capital restant dû, des frais et de l’impôt de cession.',36,475,16,450,muted);
 textAt('² Apport et effort cumulé, déduction faite des excédents et de la réserve encore disponible.',36,500,16,450,muted);
 textAt(saleLimits(s)+' · Euros courants, montants arrondis après calcul.',36,535,16,600,ink);
 canvas.toBlob(f=>{if(!f)return toast('Graphique indisponible.');const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download='Locatif-revente.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)},'image/png');
}

function saleDownload(){
 const s=sales();if(!s)return;
 const header='Durée (ans);Prix de vente;Capital restant dû;Frais de vente;Indemnité;Impôt de vente;Régularisation déficit;Garantie rendue;Solde de vente;Apport;Effort cumulé signé;Réserve;Investissement net;Gain ou perte;Prix d’équilibre';
 const lines=s.rows.map(x=>[x.year,...[x.price,x.balance,x.fees,x.penalty,x.taxSet?x.tax:null,x.adjustment,x.refund,x.proceeds,x.down,x.effort,x.reserve,x.invested,x.gain,x.breakeven].map(v=>v==null?'':v.toFixed(2).replace('.',','))].join(';'));
 const file=new Blob(['\uFEFF'+[header,...lines].join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Locatif-revente.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}

function dashboard(){
 return `<div class="stack"><div id="stats">${dashboardStats()}</div>
 ${!p.preset&&!p.deed?`<div class="family19">Étude conservée avec ses réglages d’origine. ${btn('localCopy','Créer une copie avec le foyer 2026 et l’Isère','copy','link')}</div>`:''}
 <div class="between scEntry"><span>Étudier un autre mode de détention</span><div class="scTabs">${btn('go:sci','SCI à l’IS','bank')+btn('go:duel','Comparer les 6 scénarios','compare')}</div></div><div id="salePreview">${salePreview()}</div>
 <div class="split firstgrid"><section id="monthly" class="box">${monthly()}</section>${quick()}</div>
 <div class="split">${graphBox()}<section class="box call" id="objective">${objective()}</section></div>${graph==="tax"?'<div id="fxDash">'+fiscalView()+'</div>':""}
 <div class="split" id="creditDash">${creditArt()}${debtProgress()}</div></div>`;
}
function debtProgress(){
 if(!r.principal||r.errors.length)return '';
 const a=r.years[year-1],paid=r.principal-a.balance;
 return box('Où en est mon prêt ?',`<div class="dialwrap">${ring([[paid,hue[0]],[a.balance,'#e1ece9']],pct(100*paid/r.principal,1),'remboursés')}</div>
 <div class="plotkeys">${keyItem('Déjà remboursé',eur(paid),hue[0])+keyItem('Capital restant',eur(a.balance),'#abbfb9')}</div>${btn('go:schedule','Voir l’échéancier','calendar','link')}`,'À la fin de l’année '+year);
}
function ring(parts,label,sub){
 let acc=0;const sum=parts.reduce((v,b)=>v+b[0],0);
 const arcs=parts.map(([n,c])=>{if(n<=0||!sum)return '';const pct=100*n/sum,offset=acc;acc+=pct;return `<circle cx="60" cy="60" r="52" pathLength="100" stroke="${c}" stroke-dasharray="${pct} ${100-pct}" stroke-dashoffset="${-offset}"/>`}).join('');
 return `<div class="dial"><svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke-width="13" transform="rotate(-90 60 60)">${arcs}</g></svg><span><b>${label}</b><small>${sub}</small></span></div>`;
}

function slider(k,label,lo,hi,step){
 const v=p[k];return `<label class="slide"><span class="between">${label}<output class="money" id="o-${k}">${k==='rate'?pct(v):eur(v)}</output></span><input type="range" min="${Math.min(lo,v)}" max="${Math.max(hi,v)}" step="any" data-jump="${step}" value="${v}" data-slide="${k}"></label>${sourceTag(k)}`;
}
function quick(){
 return `<section class="box quick"><div class="between"><h2>Réglages rapides</h2>${btn('resetQuick','','reset','ico','Rétablir ces réglages du classeur')}</div>${p.mode==='sim'?slider('price','Prix net vendeur',50000,350000,500)+slider('rent','Loyer hors charges',300,2000,5)+slider('down','Apport personnel',0,r.cost,500)+slider('rate','Taux du crédit',0,8,.05):slider('rent','Loyer hors charges',300,2000,5)+slider('maintenance','Entretien mensuel',0,300,5)+slider('vacancy','Vacance (%)',0,20,.5).replace(eur(p.vacancy),pct(p.vacancy,1))+notice('Les conditions bancaires de l’offre sont figées.')}${growthSlide()}${marketBox()}${btn('go:acq','Achat et financement','settings','link')}</section>`;
}

/*FISCAL*/
function graphBox(){
 return `<section class="box graph"><div class="between"><h2 id="graphTitle"></h2>${tabs('graph',{effort:'Effort',balance:'Capital',tax:'Impôts'},graph)}</div><div class="legend" id="legend"></div><div id="plot" class="plot" tabindex="0" role="slider" aria-label="Année à examiner"></div><div class="between sm" id="plotfoot"></div><div id="storyGraph">${r.errors.length?'':season()}</div></section>`;
}
function drawGraph(){
 const plot=$('plot');if(!plot)return;
 if(r.errors.length){plot.innerHTML=notice('Projection indisponible.');$('legend').innerHTML=$('graphTitle').textContent=$('plotfoot').textContent='';return}
 const a=graph==='effort',b=graph==='balance',v=r.years.map(y=>a?y.effort:b?y.balance:y.tax),w=plot.clientWidth,h=plot.clientHeight;
 if(!w||!h)return;
 $('graphTitle').textContent=a?'Effort d’épargne':b?'Capital restant dû':'Fiscalité annuelle';
 $('legend').innerHTML=`<span><i class="stroke"></i>${a?'Après impôts, en €/mois':b?'Fin d’année, en €':'IR et prélèvements, en €'}</span>${a?'<span><i class="stroke target"></i>Objectif '+eur(d.budget)+'</span>':''}`;
 const ext=a?v.concat(d.budget):v,lo=Math.min(...ext,0),hi=Math.max(...ext,0),range=hi-lo||10;
 const unit=10**Math.floor(Math.log10(range/4)),step=[1,1.5,2,2.5,3,4,5,6,8,10].map(i=>unit*i).find(t=>t>=range/4)||unit*10;
 const min=Math.floor(lo/step)*step,max=Math.ceil((hi||(!lo?10:0))/step)*step,wl=w<430?45:53,wr=w-13,ht=17,hb=h-28;
 const Y=t=>ht+(hb-ht)*(max-t)/(max-min||1),X=i=>v.length===1?(wl+wr)/2:wl+i*(wr-wl)/(v.length-1);
 const svg=[`<defs><linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#159376" stop-opacity=".24"/><stop offset="100%" stop-color="#159376" stop-opacity=".015"/></linearGradient></defs>`];
 for(let n=0;n<=Math.round((max-min)/step);n++){
   const j=min+step*n,y=Y(j),t=abs(j)>=1000?num(j/1000,(j/1000)%1?1:0)+' k':num(j,step%1?1:0);
   svg.push(`<path d="M${wl} ${y}H${wr}" stroke="#e1e9e9" stroke-dasharray="3 4"/><text x="${wl-10}" y="${y+4}" text-anchor="end">${t}</text>`)
 }
 const pts=v.map((t,i)=>X(i)+','+Y(t)).join(' ');
 if(v.length>1)svg.push(`<polygon points="${wl},${hb} ${pts} ${wr},${hb}" fill="url(#tint)"/><polyline points="${pts}" fill="none" stroke="#087963" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
 if(a)svg.push(`<path d="M${wl} ${Y(d.budget)}H${wr}" stroke="#ca772e" stroke-width="1.8" stroke-dasharray="6 5"/>`);
 const interval=Math.max(1,Math.ceil(v.length/(w<420?4:6)));
 for(let i=0;i<v.length;i++){
   if(!i||i===v.length-1||((i+1)%interval===0&&v.length-1-i>interval*.55&&i>=interval*.6))svg.push(`<text x="${X(i)}" y="${h-6}" text-anchor="middle">${i===0?'An ':''}${i+1}</text>`);
 }
 const x=X(year-1),y=Y(v[year-1]);
 svg.push(`<path d="M${x} ${ht}V${hb}" stroke="#39766d" opacity=".55" stroke-dasharray="3 3"/><circle cx="${x}" cy="${y}" r="5.5" stroke="white" fill="#087963" stroke-width="2"/>`);
 plot.innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${w} ${h}">${svg.join('')}</svg>`;
 const detail='An '+year+' · '+cash(v[year-1])+(a?' / mois':'');
 $('plotfoot').innerHTML=tag(detail)+`<span>${a?'Pic en année '+r.worstYear+' · '+eur(r.peak):b?'Emprunt initial · '+eur(r.principal):'Cumul · '+eur(r.totalTax)}</span>`;
 Object.entries({min:1,max:r.horizon,now:year,text:detail}).forEach(([k,v])=>plot.setAttribute('aria-value'+k,v));
 plot.onpointermove=e=>{if(e.pointerType==='mouse')point(e)};plot.onclick=point;
 function point(e){let n=1+Math.round((e.clientX-plot.getBoundingClientRect().left-wl)/(wr-wl)*(v.length-1));n=Math.max(1,Math.min(r.horizon,n));if(n!==year){year=n;updateYear()}}
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();year=e.key==='Home'?1:e.key==='End'?r.horizon:Math.max(1,Math.min(r.horizon,year+(e.key==='ArrowRight'?1:-1)));updateYear()}};
}

let matchKey='mean';
function chartRows(rows){
 const min=Math.min(0,...rows.map(a=>a[1])),max=Math.max(0,...rows.map(a=>a[1])),range=max-min||1;
 return `<div class="amountChart">${rows.map(([t,v,c])=>`<div><div class="between"><span>${t}</span><b>${cash(v)}</b></div><div class="track"><span style="left:${(Math.min(0,v)-min)*100/range}%;width:${abs(v)*100/range}%;background:${c}"></span></div></div>`).join('')}</div>`;
}
function compareLoans(items){
 const available=items.filter(z=>!z.a.errors.length);
 if(!available.length)return '';
 const rows=available.map(({k,a},i)=>[safe(by(k)),matchKey==='cost'?a.totalInterest+a.totalInsurance+a.fees-a.returned:a[matchKey],k===(p.mode==='sim'?'sim':p.offer)?hue[0]:'#7294ab']);
 return box('Quel prêt convient à mon budget ?',chartRows(rows)+`<div class="flowreading">${matchKey==='cost'?'Le coût inclut les intérêts, l’assurance et les frais nets de garantie récupérée. Le capital remboursé en est exclu.':matchKey==='payment'?'Chaque barre représente la somme versée à la banque tous les mois, assurance comprise.':'Chaque barre indique le montant à ajouter par mois en moyenne après impôts. Une valeur négative correspond à un excédent.'} ${btn('help:comparison','Comment lire ces écarts ?','','link')}</div>`,'Le financement choisi apparaît en vert. Pense à comparer aussi la durée et l’apport.',tabs('match',{mean:'Effort moyen',payment:'Mensualité',cost:'Coût du crédit'},matchKey));
}
function taxesChart(y){
 const real=studyProjection({...p,regime:'reel'}).years[year-1],micro=studyProjection({...p,regime:'micro'}).years[year-1];
 const ok=micro.regime==='micro',gap=micro.tax-real.tax;
 const notes=!ok?'Le seuil du micro-foncier est dépassé cette année. Seul le calcul au réel est présenté.':abs(gap)<.005?'Les impôts estimés sont identiques cette année.':'En année '+year+', le '+(gap>0?'régime réel':'micro-foncier')+' représente '+cash(abs(gap))+' d’impôts en moins, soit '+cash(abs(gap)/12)+' par mois.';
 return box('Combien d’impôts selon le régime ?',chartRows([['Régime réel',real.tax,hue[0]],...ok?[['Micro-foncier',micro.tax,hue[2]]]:[]])+`<div class="flowreading">${notes} ${btn('help:regime','Comprendre la différence','','link')}</div><p class="note">Chaque régime est projeté depuis la première année, avec ses reports éventuels.</p>`,'Impôt annuel estimé, prélèvements sociaux compris.');
}
function goalCost(y){return d.metric==='month'?(d.budget<0?y.netMonthlyMax:y.monthlyMax):d.budget<0?y.effort:y.monthlyEffort}
function goalTimeline(a){
 const over=a.years.filter(z=>goalCost(z)>d.budget+1e-7);
 return `<div class="timeline" aria-label="Respect du budget année par année">${a.years.map(z=>`<span class="${goalCost(z)>d.budget+1e-7?'miss':''}" title="An ${z.year} · ${cash(goalCost(z))} par mois"></span>`).join('')}</div>
 <div class="between sm"><span>An 1</span>${a.horizon>1?'<span>An '+a.horizon+'</span>':''}</div>
 <p class="note">Une case par année. ${over.length?'En orange, les années qui dépassent le budget. Le premier dépassement arrive en année '+over[0].year+' avec un effort de '+cash(goalCost(over[0]))+' par mois.':'Toutes les moyennes annuelles restent dans le budget.'}</p>`;
}
function expenseArt(y){
 const g=(1+p.costGrowth/100)**(y.year-1),multi=(1+p.rentGrowth/100)**(y.year-1);
 const items=[['Taxe foncière',y.property/12,hue[0]],['Garantie et gestion',y.gli/12+y.rent/12*p.management/100,hue[1]],['Assurance du propriétaire',g*p.pno,hue[2]],['Copropriété nette',y.condo/12,hue[4]],[p.maintenancePaid?'Entretien':'Entretien et réserve',g*p.maintenance,hue[3]],['Travaux ponctuels',y.extra/12,hue[5]]].filter(x=>x[1]>.0001);
 if(!items.length)return '';
 return box('Que coûtent les charges ?',`<div class="expenseArt">${ring(items.map(([t,n,c])=>[n,c]),eur(y.expenses/12),'par mois')}<div class="plotkeys">${items.map(([t,n,c])=>keyItem(t,cash(n),c)).join('')}</div></div>${y.rent>0?`<div class="flowreading">Pour 100 € de loyer encaissé, tu consacres en moyenne <b>${cash(y.expenses/y.rent*100)}</b> aux dépenses du logement${y.reserve?' et à ta réserve':''}, avant le crédit et les impôts.</div>`:''}`,'Année '+y.year+' · Moyennes mensuelles');
}
function updateYear(){
 const prev=document.activeElement,wasColumn=prev?.classList.contains('loanCol'),wasMenu=prev?.hasAttribute('data-year'),pos=wasMenu?all('[data-year]').indexOf(prev):-1;
 if($('monthly'))$('monthly').innerHTML=monthly();
 if($('creditDash'))$('creditDash').innerHTML=creditArt()+debtProgress();
 if($('fxDash'))$('fxDash').innerHTML=fiscalView();
 if($('storyGraph'))$('storyGraph').innerHTML=r.errors.length?'':season();
 drawGraph();
 if(wasColumn)document.querySelector('.loanCol.selected')?.focus({preventScroll:true});
 if(wasMenu)all('[data-year]')[pos]?.focus({preventScroll:true});
}
document.addEventListener('toggle',e=>{if(e.target.id==='monthDetails'&&e.target.isConnected)detailsOpen=e.target.open},true);

function acquisition(){
 const form=fields(['price','agency','works'])+marketBox()+deedBox()+`<p class="note">Ces montants décrivent le projet affiché. L’estimation automatique suit le prix négocié. Le devis manuel peut être indexé dans Hypothèses.</p>`;
 const bank=p.mode==='sim'?fields(['fees','down','term','rate','insurance'])+`<p class="note">Prêt amortissable à taux fixe. ${p.rules.indexedCover?'Assurance calculée à '+pct(p.rules.coverRate)+' du capital initial, réglable dans Hypothèses.':'Assurance mensuelle constante.'}</p>`:
 `<div class="lines">${line('Durée',r.term+' ans')+line('Apport',eur(r.down))+line('Garantie et dossier retenus',eur(r.fees))+line('Taux global implicite',pct(r.rate,3))+line('Échéance assurée',cash(r.payment),true)}</div><p class="note">${['Taux nominal et quotités non précisés.','Taux annoncé de 3,2 à 3,3 %. Assurance décès et PTIA à 100 % chacun.','Taux annoncé de 3,4 à 3,5 %. Assurance décès et PTIA à 100 % chacun.'][p.offer]||'Offre personnalisée.'} Le taux implicite reconstitue la dette et ne constitue pas un TAEG.</p>${btn('simulate','Simuler à partir de cette offre','copy','btn') }`;
 return `<div class="grid"><div class="stack">${box('Le bien',form)}${box('Financement',bank,p.mode==='sim'?'L’échéance suit les paramètres de financement.':'Données fixes, assurance déjà comprise.',p.mode==='offer'&&p.offer>=3?btn('editquote','Modifier','edit','link'):btn('quote','Ajouter une offre','plus','link'))}</div><div class="stack" id="live">${acqResult()}</div></div>`;
}
function acqResult(){
 const r=E.run(p);
 const ok=!r.errors.length,basecost=p.price+p.agency+p.notary;
 return reconciliation()+`<section class="box hero"><div class="klabel">Mensualité avec assurance</div><div class="big">${ok?cash(r.payment):'—'}</div><p class="sub">${r.term*12} échéances · ${p.mode==='sim'?'Prêt calculé':safe(by(p.offer))}</p></section>`+
 box('Plan de financement',`${ok?partsBar([['Apport',r.down,hue[1]],['Prêt',r.principal,hue[0]]])+`<div class="between sm"><span class="keyLabel"><i style="background:${hue[1]}"></i>Apport · ${eur(r.down)}</span><span class="keyLabel"><i style="background:${hue[0]}"></i>Crédit · ${eur(r.principal)}</span></div>`:''}<div class="lines">${line('Prix, agence et notaire',eur(basecost))+line('Travaux initiaux',eur(p.works))+line('Frais de financement',eur(r.fees))+line('Coût du projet',eur(r.cost),true)}</div><div class="inset">${line('Apport',eur(r.down))+line('Emprunt',eur(r.principal))+line('Écart à financer',cash(r.gap),true)}</div>${btn('help:cost','Comment se calcule le coût total ?','','link')}`)+
 (ok?box('Crédit sur la durée contractuelle',`<div class="lines">${line('Échéances cumulées',cash(r.payment*r.term*12))+(p.mode==='sim'?line('Intérêts',cash(r.totalInterest))+line('Assurance',cash(r.totalInsurance)):line('Intérêts et assurance estimés',cash(r.totalInterest)))+line('Frais nets de restitution',cash(r.fees-r.returned))+line('Coût du financement',cash(r.totalInterest+r.totalInsurance+r.fees-r.returned),true)}</div>`):'')+btn('go:compare','Comparer les financements','compare','btn');
}
function operation(){
 return `<div class="grid"><div class="stack">${box('Loyers et occupation','<div id="rentalSummary">'+rentalSummary()+'</div>'+fields(['rent','vacancy','gli','management','rentGrowth','costGrowth']), 'Les évolutions annuelles commencent en deuxième année.')}${box('Dépenses du bailleur',fields(['propertyTax','pno','condo','recovery','maintenance'])+'<div class="fields">'+check('maintenancePaid','Entretien payé et déductible au réel')+'</div><p class="note">Décoche pour répartir cette somme entre dépenses réelles et réserve dans Hypothèses. Seule la part payée est déduite au réel.</p>')}${advancedPanel()}${box('Travaux exceptionnels',fields(['extra','extraYear'])+'<div class="fields">'+check('extraDeductible','Dépense déductible au réel')+'</div>','Paiement en janvier. Les réserves déjà constituées sont utilisées si cette option est active.')}</div><div id="live" class="stack">${opeResult()}</div></div>`;
}
function opeResult(){
 const y=r.years[0];return kpi('Disponible avant crédit · An 1',cash(y.net/12),'Moyenne mensuelle après charges','wallet',true)+
 expenseArt(y)+box('Détail mensuel',`<div class="lines">${line('Loyer hors charges',cash(p.rent))+line('Vacance et impayés',cash(y.rent/12-p.rent))+line('Loyer encaissé',cash(y.rent/12))+line('Taxe foncière',cash(-y.property/12))+line('Garantie loyers impayés',cash(-y.gli/12))+line('Gestion',cash(-y.rent/12*p.management/100))+line('Assurance du propriétaire',cash(-p.pno))+line('Copropriété nette',cash(-y.condo/12))+line(p.maintenancePaid?'Entretien':'Entretien et réserve',cash(-p.maintenance))+line('Travaux de l’an 1, lissés',cash(-y.extra/12))+line('Total des dépenses et réserves',cash(y.expenses/12),true)}</div>`,'Année 1 · Les réglages de la GLI et de la vacance figurent dans Hypothèses.')+
 box('Sur '+yearsLabel(r.horizon)+' de détention',`<div class="lines">${line('Mises en réserve',cash(r.years.reduce((s,y)=>s+y.contribution,0)))+line('Réserve utilisée pour travaux',cash(r.years.reduce((s,y)=>s+y.drawn,0)))+line('Réserve restante',cash(r.years.at(-1).wallet))+line('Solde du mois le plus bas',r.errors.length?'—':cash(Math.min(...r.months.map(m=>m.after))))+line('Versement moyen sur la détention',r.errors.length?'—':cash(r.heldMean),true)}</div>`)+btn('go:schedule','Voir les flux mois par mois','calendar');
}
function yrMenu(){return choice('Année',Object.fromEntries(r.years.map(y=>[y.year,'Année '+y.year])),year,'','data-year')}
function tax(){
 return `<div class="stack"><div id="taxHead">${taxHead()}</div>${advancedPanel()}<div>${btn('go:duel','Comparer les six scénarios de détention','compare','btn primary')}</div>${houseControls()}<div class="tlparams">${box('Paramètres de location',`<div class="fields"><label class="field wide">Régime demandé${choice('Régime fiscal',regimes,p.regime,'','data-rule="regime"')}</label>${field('tmi','TMI de référence')+field('social')+field('otherRent',names.otherRent,true)}</div><p class="note">${p.house?.active?'Le barème remplace les TMI manuelles et la seconde tranche optionnelle. La TMI de référence sert de comparaison.':'Les taux de la frise remplacent la TMI de référence pour les années choisies.'} ${p.fiscal21?.other?'Les autres locations sont intégrées avec et sans le projet.':'Les autres loyers servent au seuil micro. Active le calcul du foyer pour les inclure au réel.'}</p>`)}</div><div id="live" class="stack">${taxResult()}</div><details class="tlhelp"><summary>Principes de calcul et conditions fiscales</summary>${box('Principes de calcul',btn('help:regime','Quel régime pour mon bien ?','help','link')+'<div class="text"><p>Au réel, le capital remboursé reste hors des charges. Les intérêts, l’assurance du prêt et les dépenses retenues comme déductibles réduisent la base imposable.</p><p>Au micro-foncier, l’abattement est de 30 %. Au-delà de 15 000 € de recettes brutes du foyer, le calcul bascule au réel pour l’année concernée.</p><p>La simulation suppose que la location remplit les autres conditions d’accès au régime choisi. L’engagement de trois ans en cas d’option pour le réel n’est pas contrôlé automatiquement.</p></div>')+btn('go:info','Consulter les hypothèses fiscales','help','link')}</details></div>`;
}
function taxResult(){
 if(r.errors.length)return notice('Corrige les hypothèses pour calculer la fiscalité.','caution');
 const y=r.years[year-1],micro=y.regime==='micro',ded=y.deductible;
 return fiscalDetails(y)+houseRead(y)+fiscalView()+houseCompare()+taxesChart(y)+'<details class="tlhelp"><summary>Revenu imposable · calcul détaillé de l’année '+year+'</summary>'+box('Revenu imposable',`<div class="lines">${line('Loyers encaissés',cash(y.rent))+(micro?line('Abattement',cash(-.3*y.rent)):line('Charges déductibles retenues',cash(-ded))+line('Frais bancaires déductibles',cash(-y.bank))+line('Intérêts et assurance du prêt',cash(-y.interest-y.insurance))+line('Forfait de gestion','−20,00 €'))+(!micro?line('Résultat avant imputation',cash(y.real)):'')+line('Report utilisé',cash(y.used))+line('Variation de base sociale',cash(y.taxable),true)+line('Déficit imputé au revenu global',cash(y.globalLoss))+line('Report foncier restant',cash(y.pool))+line('Report expiré',cash(y.expired))+line('CSG déductible estimée',cash(y.csg))+line('Variation du revenu soumis à l’IR',cash(y.baseIR),true)}</div><div class="inset">${line('Impôt sur le revenu',cash(y.ir))+line('Prélèvements sociaux',cash(y.social))+line('Impôts annuels estimés',cash(y.tax),true)}</div><div class="flowreading">${y.before<0&&y.tax>0?'Avant impôts, il manque déjà <b>'+cash(-y.before/12)+'</b> par mois. '+(micro?'Au micro-foncier, tes remboursements ne modifient pas l’abattement.':'Sur tes mensualités, <b>'+cash(y.principal/12)+'</b> de capital remboursé par mois ne sont pas déductibles.')+' ':''}${y.tax<0?'Économie fiscale estimée':'Impôt moyen'} de <b>${cash(abs(y.tax/12))}</b> par mois. ${btn('help:tax','Détail du calcul','','link')}</div>`,regimes[y.regime]+' · TMI '+tlPct(y.tmi),yrMenu())+
 '</details>';
}
function tbl(head,body){return `<div class="scroll"><table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`}
function schedule(){
 if(r.errors.length)return '';
 const annual=period==='years',incl=p.mode==='offer';
 const cols=annual?['tmi','rent','expenses','net','payment','interest',...incl?[]:['insurance'],'principal','balance','taxable','tax','before','after','monthlyEffort','monthlyMax','cumulative','contribution','drawn','wallet','globalLoss','pool','csg']:['payment','interest',...incl?[]:['insurance'],'principal','balance','before','after'];
 const labels={tmi:'TMI (%)',rent:'Loyers',expenses:'Charges et réserve',net:'Net hors crédit',payment:'Échéances',interest:incl?'Int. + ass.':'Intérêts',insurance:'Assurance',principal:'Capital remboursé',balance:'Capital restant',taxable:'Base fiscale',tax:'Impôts',before:'Avant impôts',after:'Après impôts',monthlyEffort:'Versé / mois',monthlyMax:'Pic mensuel',cumulative:'Effort net cumulé',contribution:'Mise en réserve',drawn:'Réserve utilisée',wallet:'Réserve disponible',globalLoss:'Déficit imputé',pool:'Report foncier',csg:'CSG déduite'};
 const rows=(annual?r.years:r.months.filter(m=>m.year===year)).map(y=>`<tr class="${annual&&y.year===year?'active':''}"><td>${annual?btn('an:'+y.year,'An '+y.year,'','cellbtn'):'Mois '+y.month}</td>${cols.map(c=>`<td>${num(y[c],2)}</td>`).join('')}</tr>`).join('');
 return `<div class="stack"><div class="kpis">${kpi('Versements cumulés',eur(r.totalPositive),'Hors apport','wallet',true)+kpi('Capital remboursé',eur(r.principal-r.years.at(-1).balance),'Sur '+yearsLabel(r.horizon),'bank')+kpi('Impôts cumulés',cash(r.totalTax),'IR et prélèvements','receipt')+kpi('Apport et versements',eur(r.totalPositive+r.down),'Sans la revente','home')}</div>${annual?creditArt():''}<section class="box"><div class="between"><h2>Projection ${annual?'annuelle':'mensuelle'} en euros</h2>${tabs('period',{years:'Années',months:'Mois'},period)}</div><div class="between" style="margin-top:12px"><div class="muted">${annual?'Choisis une année pour afficher ses 12 mois.':yrMenu()}</div>${btn('csv','CSV des '+r.horizon*12+' mois','download','link')}</div>${tbl([annual?'Année':'Mois',...cols.map(c=>labels[c])],rows)}<p class="note">Le solde après impôts est négatif si tu dois verser de l’argent. Un effort positif correspond à ce versement. Les impôts sont lissés sur 12 mois et les travaux ponctuels sont payés en début d’année.</p></section></div>`;
}
function solvePage(){
 if(p.mode==='offer')return box('L’offre sélectionnée est fixe',`<div class="stack" style="margin-top:18px">${notice('Le prix et l’apport modifient le montant à emprunter. Pour chercher un seuil, utilise un prêt recalculable. Tu peux conserver l’offre actuelle et créer une copie au taux global implicite estimé, assurance incluse.')}<div class="row">${btn('simulate','Créer une simulation dérivée','copy','btn primary')+btn('theory','Reprendre le prêt simulé','bank')}</div></div>`);
 return `<div class="grid"><div class="stack">${box('Ton objectif',`<div class="fields"><label class="field wide">Valeur à rechercher${choice('Valeur à rechercher',vars,d.variable,'','data-rule="variable"')}</label>${field('budget',names.budget,true)}<label class="field wide">Période à respecter${choice('Période à respecter',metrics,d.metric,'','data-rule="metric"')}</label></div><div class="note">0 € vise l’autofinancement. Pour dégager 50 € par mois, saisis −50 €. Le budget porte sur les versements positifs sur les mois de crédit avant la vente. Un objectif négatif utilise les soldes nets.</div>`)}${box('Paramètres fixes',fields(['price','rent','down','term','rate','insurance'].filter(k=>k!==d.variable))+'<p class="note">Les indexations de frais et d’assurance sont réglables dans Hypothèses. La recherche porte sur des euros entiers.</p>')}</div><div id="live" class="stack">${solverResult()}</div></div>`;
}
function solverResult(){
 const a=E.solve(p,d.variable,d.metric,d.budget,d.sale.selected);
 if(!a.result)return notice(safe(a.error),'caution');
 const q=a.result,delta=a.value-p[d.variable],count=q.years.filter(y=>goalCost(y)>d.budget+1e-7).length;
 return `<div class="box hero"><div class="klabel">${vars[d.variable]}</div><div class="big">${eur(a.value)}${d.variable==='rent'?'<small> / mois</small>':''}</div><p class="sub">${delta===0?'Valeur actuelle au seuil':cash(abs(delta))+(delta<0?' sous':' au-dessus de')+' la valeur saisie'} · ${cash(p[d.variable])}</p></div>`+
 box('Au seuil calculé',`<div class="lines">${line('Mensualité du prêt',cash(q.payment))+line('Effort en première année',cash(q.first))+line('Versement moyen',cash(q.mean))+line('Pic mensuel',cash(q.month))+line('Solde net moyen',cash(-q.netMean))+line('Mois moyen le plus cher · an '+q.worstYear,cash(q.peak))+line('Années au-dessus du budget',count+' sur '+q.horizon,true)}</div>${goalTimeline(q)}<div style="margin-top:18px">${btn('apply','Créer un projet à ce seuil','copy','btn primary')}</div>`)+
 (count?notice('La contrainte sélectionnée autorise des dépassements certaines années. Pour les exclure, choisis « Plafond respecté chaque année ».','caution'):'')+
 (q.warnings.length>1?notice(q.warnings.slice(0,-1).map(safe).join(' ')):'')+
 notice('Ce seuil est un résultat mathématique. Il ne valide ni le loyer de marché, ni une offre de crédit.');
}
function compare(){
 const candidates=['sim',...quotes().map((o,i)=>i)].map(k=>({k,a:studyProjection(k==='sim'?{...p,mode:'sim'}:{...p,mode:'offer',offer:k})}));
 const body=candidates.map(({k,a})=>{
 const active=k===(p.mode==='sim'?'sim':p.offer);
 return `<tr class="${active?'active':''}"><td>${btn('offer:'+k,safe(by(k)),'','cellbtn')}</td>${a.errors.length?'<td colspan="7">'+safe(a.errors.join(' '))+'</td>':[eur(a.down),eur(a.principal),cash(a.payment),signed(a.years[0].before/12),cash(a.first),cash(a.mean),cash(a.peak)].map(t=>'<td>'+t+'</td>').join('')}</tr>`
 }).join('');
 const options=[['Projet actuel',{}],['Un mois vacant par an',{vacancy:100/12}],['8 000 € de travaux en an 7',{extra:8000,extraYear:7,extraDeductible:false}],['Loyer inférieur de 10 %',{rent:p.rent*.90}],['Charges en hausse de 3 % par an',{costGrowth:3}]];
 const test=options.map(([label,edits],i)=>{const a=studyProjection({...p,...edits});return `<tr><td>${i?btn('variant:'+i,label,'','cellbtn'):label}</td><td>${cash(a.first)}</td><td>${cash(a.mean)}</td><td>${cash(a.peak)}</td><td>${a.worstYear}</td><td>${signed(a.mean-r.mean)}</td></tr>`}).join('');
 return `<div class="stack">${compareLoans(candidates)}${box('Financements comparés',tbl(['Financement','Apport','Emprunt','Mensualité','Solde avant impôt · an 1','Effort an 1','Effort moyen','Effort maximal'],body)+'<p class="note">Les offres incluent l’assurance. Les intérêts sont reconstitués. Le capital des deux offres du courtier est estimé. Chaque moyenne porte sur les années de crédit précédant la vente. Les frais implicites de l’offre initiale sont de 1 609 €, contre 3 500 € supposés chez le courtier.</p>','Les efforts mensuels incluent les impôts. Sélectionne un financement pour l’étudier.',btn('quote','Ajouter une offre','plus','link'))}${!r.errors.length?box('Tester un imprévu',tbl(['Hypothèse','Effort an 1','Moyenne','Pic','Année du pic','Écart / mois'],test)+'<p class="note">Chaque test remplace uniquement le paramètre indiqué. Sélectionne un test pour en créer une copie indépendante. Les travaux de l’an 7 ne sont pas déduits.</p>',safe(by(p.mode==='sim'?'sim':p.offer))+' · Effort mensuel après impôts.') :notice(safe(r.errors.join(' ')),'danger')}</div>`;
}

/*PROJECTS_UI*/
function projectsView(){
 const counts=new Map();
 for(const x of projects)counts.set(x.name,(counts.get(x.name)||0)+1);
 return `<div class="stack">${pcPanel()}<h2 class="pcFolders">Mes dossiers enregistrés</h2><div class="grid">${projects.map((item,index)=>{
 const strategy=item.strategy??(item.p.regime==='micro'?1:0),on=item===d;
 const furnished=strategy===2||strategy===3,base=item.p.rent,rent=base+(furnished?item.furnished?.premium||0:0);
 const folder=counts.get(item.name)>1?'<small class="muted">Dossier n° '+(index+1)+'</small>':'';
 let average=null;
 try{if(item.p.price>0)average=Accueil.effort(Accueil.project(item.p,item,strategy),'mean',item.budget)}catch{ /* Dossier incomplet */ }
 const effort=average<-.005?'Surplus moyen':item.budget<0&&average>.005?'Déficit moyen':'Effort moyen';
 return `<section class="project box ${on?'current':''}"><div class="between">${tag(safe(item.status))}${on?'<span class="green sm">Projet actif</span>':''}</div>${folder}<h2>${safe(item.name)}</h2>${ficheSummary(item)}<p class="muted">${safe(item.p.mode==='sim'?'Prêt simulé · '+(strategy>=4&&item.sciLoan?item.sciLoan.term:item.p.term)+' ans':quotes(item.p)[item.p.offer].name)} · ${v3Names[strategy]}</p><div class="projstats">
  <span><small>Prix net vendeur</small><strong>${pcMoney(item.p.price)}</strong>${item.p.agency?'<small>Avec agence '+pcMoney(item.p.price+item.p.agency)+'</small>':''}</span>
  <span><small>${furnished?'Loyer meublé HC':'Loyer HC'} / mois</small><strong>${rent<0?'À vérifier':pcMoney(rent)}</strong>${rent!==base?'<small>Base HC '+pcMoney(base)+'</small>':''}</span>
  <span><small>${effort} / mois</small><strong>${average===null?'À vérifier':cash(abs(average))}</strong></span>
 </div>${item.notes?'<details class="listingNotes"><summary>Notes et sources</summary><p class="muted">'+safe(item.notes)+'</p></details>':''}<div class="actions">${btn('open:'+item.uid,'Ouvrir','','btn primary')+btn('copy:'+item.uid,'Dupliquer','copy')+btn('delete:'+item.uid,'','trash','ico dangerbtn','Supprimer le projet')}</div></section>`
 }).join('')}</div>${notice('Pour conserver tes études ou les transférer vers un autre appareil, utilise « Exporter » puis « Tous mes projets ». Le fichier JSON contient tes hypothèses et tes notes.')}<div class="row">${btn('reference','Ajouter le projet Excel d’origine','plus')}</div></div>`
}
function info(){
 return `<div class="stack">${box('Comparer un placement à l’immobilier',invNotes())}${box('Revente et gain du projet',saleNotes())}${box('Contrôle sur le classeur d’origine',`<p class="sub">Calcul_Location.xlsx · Feuille Loc. Les résultats ci-dessous sont recalculés sur les données initiales, indépendamment de tes changements.</p>${tbl(['Contrôle','Référence','Calcul V4.0'],[[ 'Coût d’acquisition · C5',156900,E.base.price+E.base.notary+E.base.agency],['Encaissement · C13',931,E.run(E.base).years[0].rent/12],['Charges mensuelles · C30',255,E.run(E.base).years[0].expenses/12],['Net avant crédit · C32',676,E.run(E.base).years[0].net/12],['Capital théorique · C40',143400,E.run(E.base).principal],['Solde avant impôt · offre 22 ans, C46',-60.51,E.run({...E.base,mode:'offer'}).years[0].before/12]].map(([label,v,x])=>'<tr><td>'+label+'</td><td>'+cash(v)+'</td><td>'+cash(x)+' '+(abs(v-x)<.005?'✓':'à vérifier')+'</td></tr>').join(''))}<p class="foot">Les cellules C42 et C43 reprenaient la mensualité de l’offre sur 22 ans. Le prêt simulé utilise C34 à C40, soit 143 400 € sur 25 ans à 3,50 % et 126,46 € d’assurance mensuelle. L’offre à 736,51 € reste indépendante. Le taux moyen de 3,9 % en C51 est purement informatif.</p>`)}
 <div class="grid">${box('Trésorerie et financement',`<div class="text"><p>Les projections débutent au premier mois du prêt avec une année complète de location. La mensualité comprend l’assurance. Le capital est remboursé mensuellement, avec des calculs non arrondis avant affichage.</p><p>Le rendement brut correspond au loyer annuel théorique divisé par le coût total, frais et travaux inclus. Le rendement net utilise le solde d’exploitation de l’année 1, avant crédit et fiscalité.</p><p>Une réserve réduit la trésorerie disponible, sans constituer une dépense fiscale. La réserve des années précédentes peut financer les travaux ponctuels.</p><p>Les flux sont lissés mensuellement sauf travaux. Le budget additionne les versements positifs sans compensation par les excédents. Les graphiques de trésorerie présentent les soldes nets. Son cumul exclut l’apport. Le pic correspond à l’année qui impose l’effort mensuel moyen le plus élevé.</p><p>Pour les devis figés, la mensualité assurée permet d’estimer une ventilation au taux global implicite. Vérifie l’échéancier bancaire, les garanties et la quotité. Les 1 609 € de frais de l’offre initiale résultent de l’écart entre les ressources et les 156 900 € d’acquisition.</p></div>`)}
 ${box('Fiscalité de la location nue',`<div class="text"><p>Repères fiscaux 2026 pour un foyer imposé en France. Le mode manuel utilise la TMI choisie. Le mode foyer compare deux calculs au barème avant réductions et crédits d’impôt. L’application n’effectue pas le calcul complet de l’impôt du foyer.</p><p>Le modèle suppose l’éligibilité des charges retenues et une copropriété en régime de croisière. L’option pour le réel engage normalement trois ans. Le micro est comparé année par année, sous réserve d’éligibilité.</p><p>Les intérêts et frais assimilés excédant les loyers alimentent le report foncier. L’imputation sur le revenu global est plafonnée. Les autres biens nus peuvent être intégrés au réel. Les déficits globaux et régimes dérogatoires restent exclus. Le micro ne permet aucune déduction des charges payées. Les frais réels et travaux de revente doivent être justifiés et sans double emploi. La TMI suit les années de la frise. Le taux de prélèvements sociaux reste constant. Les estimations ne sont pas une déclaration fiscale.</p>
 <a href="https://www.impots.gouv.fr/particulier/questions/je-mets-en-location-un-logement-vide-comment-declarer-les-loyers-percus" target="_blank" rel="noopener noreferrer">Impôts · Régimes de location nue</a>
 <a href="https://www.impots.gouv.fr/particulier/questions/jai-achete-un-logement-que-je-loue-puis-je-deduire-les-interets-demprunt-lies" target="_blank" rel="noopener noreferrer">Impôts · Frais et intérêts d’emprunt</a>
 <a href="https://www.impots.gouv.fr/sites/default/files/formulaires/2044/2026/2044_5485.pdf" target="_blank" rel="noopener noreferrer">Déclaration 2044 · 2026</a><a href="https://www.impots.gouv.fr/particulier/location-vide-de-meubles" target="_blank" rel="noopener">Déficits et revenus fonciers</a><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2329" target="_blank" rel="noopener">Prélèvements sociaux et CSG</a><a href="https://www.impots.gouv.fr/particulier/plus-values-imposees" target="_blank" rel="noopener">Plus-values des particuliers</a><p>Vente d’un logement détenu directement. IR de 19 % après 6 % d’abattement par an de la 6e à la 21e année et 4 % la 22e. Prélèvements de 17,2 % après 1,65 % par an de la 6e à la 21e année, 1,60 % la 22e puis 9 % par an. Surtaxe au-delà de 50 000 € de base IR par cédant estimée selon l’article 1609 nonies G du CGI. Hors exonérations et cas particuliers. Utilise une saisie notariale pour les situations spécifiques.</p></div>`)}</div>
 ${box('Utilisation et sauvegarde',`<p class="sub">Les projets sont enregistrés dans le navigateur, sans synchronisation entre appareils. Le stockage peut être effacé en navigation privée, lors d’un nettoyage du navigateur ou en déplaçant le fichier. Exporte régulièrement un JSON. Imprimer permet de choisir « Enregistrer au format PDF ». Le CSV mensuel s’ouvre dans Excel.</p>`)}</div>`;
}
/*DECISION*/
/*POLICY*/
/*ADVANCED*/
/*HORIZON*/
/*LOCAL*/
/*HOUSE*/
/*TIMELINE*/
/*STUDY*/
/*V3*/
/*SCIUI*/
/*PATRIMOINE*/
const views={home:homePage,project:v3Project,learn:v3Learn,duel:v3Compare,opt:v3Optim,sci:sciPage,study:studyPage,timeline:timelinePage,rules:policyPage,audit:auditPage,deal:dealPage,invest:investmentPage,sale:salePage,dash:dashboard,acq:acquisition,ope:operation,tax,schedule,compare,solve:solvePage,projects:projectsView,info};
function paintSliders(){
 all('[data-slide]').forEach(el=>{
  const k=el.dataset.slide,v=p[k];el.value=v;el.style.setProperty('--progress',100*(v-Number(el.min))/Math.max(.0000001,Number(el.max)-Number(el.min))+'%');
  $('o-'+k).textContent=['rate','vacancy'].includes(k)?pct(v,k==='rate'?2:1):eur(v,Number.isInteger(v)?0:2);
  el.setAttribute('aria-valuetext',$('o-'+k).textContent);
 });
}
function render(){
 homeCancel();v3Dispose();watcher?.disconnect();E.sync(p);r=studyProjection();year=Math.min(year,r.horizon);
 renderNav();header();alerts();
 document.body.dataset.space=view;
 if(v3Parent(view)!==view&&view!=='info')$('heading').insertAdjacentHTML('afterbegin','<div class="vReturn">'+btn('go:'+v3Parent(view),'Retour · '+pages[v3Parent(view)][0],'chev','link')+'</div>');
 $('page').innerHTML=(view==='duel'&&r.errors.length?v3Error():views[view]())+(!['projects','info'].includes(view)?'<p class="foot">Estimation indicative · situation individuelle simplifiée, règles 2026 supposées constantes. '+btn('go:info','Méthode et limites','','link')+'</p>':'');
 refreshListing();
 if(view==='home')homeUpdate(true);
 if(view==='projects')pcMount();
 if(view==='learn')v3Mount();if(view==='project')paintSliders();priceExtras();if(view==='timeline')alignTimeline();if(view==='rules')syncOptions();if(view==='sale')highlightPresets();if(view==='invest')updateRateWidgets();
 if($('plot')){
  paintSliders();drawGraph();
  if(window.ResizeObserver){watcher=new ResizeObserver(()=>drawGraph());watcher.observe($('plot'))}
 }
}
function refresh(){demoTax=false;updateDeed();
 r=studyProjection();year=Math.min(year,r.horizon);alerts();header();priceExtras();if(v3Parent(view)!==view&&view!=='info')$('heading').insertAdjacentHTML('afterbegin','<div class="vReturn">'+btn('go:'+v3Parent(view),'Retour · '+pages[v3Parent(view)][0],'chev','link')+'</div>');
 refreshListing();
 if(view==='home')homeUpdate();
 if(view==='project'){const sl=document.querySelector('[data-slide=down]');if(sl)sl.max=Math.max(p.down,r.cost);paintSliders();$('vQuickSummary').innerHTML=v3Summary()}
 if(view==='dash'){
  const sl=document.querySelector('[data-slide=down]');if(sl)sl.max=Math.max(p.down,r.cost);
  paintSliders();$('stats').innerHTML=dashboardStats();$('salePreview').innerHTML=salePreview();$('objective').innerHTML=objective();updateYear();
 }else if($('live'))$('live').innerHTML=({tax:taxResult,ope:opeResult,acq:acqResult,solve:solverResult})[view]();
 if(view==='tax')$('taxHead').innerHTML=taxHead();if($('adv21'))$('adv21').outerHTML=advancedPanel();
 save();
}
function go(k){if(view==='duel'){v3CompareReset();v3Remember()}demoTax=false;if($('dialog').open)$('dialog').close();document.body.classList.remove('open');view=k;period='years';render();window.scrollTo(0,0)}
function show(title,html){
 const el=$('dialog');el.innerHTML=`<div class="dialogbar"><h2>${safe(title)}</h2>${btn('close','','close','ico','Fermer')}</div>${html}`;
 el.setAttribute('aria-label',title);if(!el.open)el.showModal();else el.querySelector('.dialogbar button')?.focus();el.scrollTop=0;
}
function current(item,screen='project'){setCurrent(item);save();go(screen)}
function add(item,screen='project'){projects.unshift(item);current(item,screen)}
function duplicate(from,tag){
 const item=clone(from);if(item.listing?.example)item.catalogCopy=true;item.uid=id();item.name=(from.name.slice(0,58)+' · '+tag).slice(0,90);return item;
}
/*LISTINGUI*/
function confirmDo(question,body,label,action){
 show(question,`<p>${safe(body)}</p><div class="actions">${btn('close','Annuler')}<button id="confirm" type="button" class="btn primary">${safe(label)}</button></div>`);
 $('confirm').onclick=()=>{$('dialog').close();action()};
}
function downloadJSON(){
 const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Locatif-projets-v1.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
// Deux sauvegardes peuvent décrire le même projet sous des identifiants
// différents. Une différence de notes, de source ou de scénario crée une variante.
function importKey(item){
 const {uid,...value}=item;
 value.strategy??=item.p.regime==='micro'?1:0;
 return JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
$('reader').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>5e6)throw Error('Fichier supérieur à 5 Mo.');
  const obj=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
  if(obj?.version!==version||!Array.isArray(obj.projects)||!obj.projects.length||obj.projects.length>500)throw Error('Format de sauvegarde Locatif V1 attendu.');
  const checked=obj.projects.map(clean),pos=Math.max(0,checked.findIndex(x=>x.uid===obj.current));
  const known=new Map(),additions=[];
  for(const item of projects){
   // Normaliser comme à la lecture JSON, sans toucher au dossier ouvert.
   let key;
   try{key=importKey(clean(item))}catch{continue}
   if(!known.has(key)||item===d)known.set(key,item);
  }
  const selection=checked.map(item=>{
   const key=importKey(item);
   if(known.has(key))return known.get(key);
   item.uid=id();additions.push(item);known.set(key,item);return item;
  })[pos];
  const skipped=checked.length-additions.length;
  const message=(additions.length?'Dossiers à ajouter · '+additions.length+'. ':'')+
   (skipped?'Dossiers identiques déjà présents ou répétés dans le fichier · '+skipped+'. ':'')+
   'Tes dossiers existants sont conservés.';
  confirmDo('Importer les projets',message,additions.length?'Importer':'Retrouver le projet',()=>{
   projects=projects.concat(additions);current(selection,'projects')
  });
 }catch(err){show('Import impossible',notice(safe(err.message),'danger'))}
};
function exportModal(){
 const opt=(key,name,detail,i)=>btn(key,'<span><b>'+name+'</b><small>'+detail+'</small></span>',i,'choice');
 show('Exporter',(!r.errors.length?opt('print','Imprimer ou enregistrer en PDF','Détention directe · prêt, revente, placement et tableaux annuels','print')+opt('sc-csv','Journal de la SCI','Les deux stratégies année par année, au format CSV','download')+opt('csv','Échéancier Excel au format CSV',r.horizon*12+' lignes mensuelles, séparateur point-virgule','calendar'):notice('Corrige le financement avant de générer un rapport.','caution'))+opt('json','Tous mes projets','Sauvegarde JSON des hypothèses et notes','download')+opt('import','Importer une sauvegarde','Ajouter les projets d’un fichier JSON','upload'));
}
function quoteEdit(index){
 const edit=index>=3,ref=edit?p.quotes[index-3]:null;
 const values=ref||{name:'Mon offre',term:r.term,down:r.down,payment:+r.payment.toFixed(2),principal:r.principal,fees:r.fees};
 const inp=(k,label,unit='€')=>`<label class="field">${label}<span class="editor"><input id="q-${k}" required type="number" step="${k==='term'?1:.01}" inputmode="decimal" min="${k==='term'?1:k==='payment'||k==='principal'?.01:0}" max="${k==='term'?50:100000000}" value="${values[k]}"><span class="unit">${unit}</span></span></label>`;
 show(edit?'Modifier l’offre':'Ajouter une offre bancaire',`<form id="quoteForm"><label class="field">Nom de l’offre<span class="editor"><input required maxlength="45" id="q-name" value="${safe(values.name)}"></span></label><div class="fields">
 ${inp('term','Durée','ans')+inp('payment','Échéance assurée','€/mois')+inp('down','Apport')+inp('principal','Capital prêté')+inp('fees','Garantie et dossier')}</div>
 <div id="q-note" class="note"></div><div class="actions">${edit?btn('delquote','Supprimer','trash','btn dangerbtn'):''}${btn('close','Annuler')}<button class="btn primary" type="submit">Enregistrer</button></div></form>`);
 const read=()=>Object.fromEntries(['term','payment','down','principal','fees'].map(k=>[k,$('q-'+k).valueAsNumber]));
 const checkSum=()=>{const v=read(),gap=p.price+p.agency+p.notary+p.works+v.fees-v.principal-v.down;
 $('q-note').innerHTML=notice(abs(gap)<.005?'Plan de financement équilibré. Le capital est fixe et la mensualité inclut l’assurance.':'Écart de financement de '+cash(gap)+'. Vérifie l’apport, les frais et le capital.',abs(gap)<.005?'':'caution')};
 $('quoteForm').oninput=checkSum;checkSum();
 $('quoteForm').onsubmit=e=>{
   e.preventDefault();const name=$('q-name').value.trim();if(!name){$('q-name').focus();return}
   const quote={name,...read()};
   p.quotes??=[];if(edit)p.quotes[index-3]=quote;else p.quotes.push(quote);
   p.offer=edit?index:p.quotes.length+2;p.mode='offer';$('dialog').close();year=1;save();go('acq')
 };
}
function handler(a){
 const [k,v]=a.split(':'),item=projects.find(x=>x.uid===v);
 if(k==='source')return sourceEdit(v);
 if(k==='estimates')return estimatesDialog();
 if(k==='chargeLesson'){
  chargeMode=v!=='off';
  if(chargeMode){v3Phase='year';if(+v>0){chargeStep=0;v3N=Math.min(+v,r.horizon)}}
  return go('learn');
 }
 if(k==='rental')return rentalForm();
 if(k.startsWith('bridge'))return v3CompareAction(k,v);
 if(k.startsWith('home'))return homeAction(k,v);
 if(k.startsWith('v3'))return v3Act(k,v);
 if(k.startsWith('sc-'))return scAction(k,v);
 if(k==='advanced')return editFiscal();if(k==='fy21'){demoTax=false;return pickFiscal(+v)}
 if(k.startsWith('local'))return localAction(k);
 if(k.startsWith('rg'))return studyAction(k,v);
 if(k.startsWith('hh'))return houseAction(k,v);
 if(k.startsWith('tl'))return timelineAction(k,v);
 if(k.startsWith('dc'))return dcAction(k,v);
 switch(k){
 case 'rrPrint':window.print();return;
 case 'invRate':return applyInvRate(+v);
 case 'invYear':return changeHorizon(+v);
 case 'invMatch':{const x=pickInvestment(compareInvestment());if(Investment.valid(x.equalRate))applyInvRate(+x.equalRate.toFixed(8));return}
 case 'invMode':invMetric=v;redrawInvestment();return;
 case 'invHelp':return show('Comparer à budget identique',invNotes());
 case 'invCsv':return investmentCsv(false);
 case 'invMonths':return investmentCsv(true);
 case 'invPng':return investmentImage();
 case 'saleJump':d.sale.selected=+v;saleMetric='gain';save();return go('sale');
 case 'horizon':return changeHorizon(+v);
 case 'marketMode':return priceMode(v);
 case 'balanceQuote':return adjustQuote();
 case 'saleMetric':saleMetric=v;redrawSale();return;
 case 'saleHelp':return show('Ce que je gagne à la revente',saleNotes());
 case 'saleCsv':return saleDownload();
 case 'salePng':return saleImage();
 case 'growth':d.sale.growth=+v;document.querySelector('[data-sale="growth"]').value=v;redrawSale();alerts();save();return;
 case 'saleReset':return confirmDo('Réinitialiser la revente ?','Les prix, les frais et les impôts saisis pour la revente seront effacés. Les autres paramètres restent inchangés.','Réinitialiser',()=>{d.sale={...Resale.defaults(),selected:d.sale.selected};saleMetric='gain';render();save()});
 case 'go':return go(v);
 case 'learn':return teach(+v);
 case 'guide':if(['home','project','learn','duel','opt'].includes(view))return v3Guide();{const t=AideLoc.guide(p,r,year);show(t.title,t.html);return}
 case 'help':{if(v==='outgoings')return show('Les dépenses du logement',expenseArt(r.years[year-1])+btn('go:ope','Détailler les charges','','link'));const t=AideLoc.detail(v,p,r,year,d.budget);if(t)show(t.title,t.html);return}
 case 'loanYr':year=+v;if(view==='dash')updateYear();else {render();document.querySelector('.loanCol.selected')?.focus({preventScroll:true})}return;
 case 'match':matchKey=v;render();return;
 case 'quote':return quoteEdit(-1);
 case 'editquote':return quoteEdit(p.offer);
 case 'delquote':return confirmDo('Supprimer cette offre ?',by(p.offer)+' sera retirée du projet.','Supprimer',()=>{p.quotes.splice(p.offer-3,1);p.offer=0;p.mode='sim';save();render()});
 case 'menu':document.body.classList.toggle('open');return;
 case 'close':$('dialog').close();return;
 case 'export':return exportModal();
 case 'import':$('dialog').close();$('reader').click();return;
 case 'csv':case 'print':case 'json':
  $('dialog').close();try{if(k==='json'){v3Remember();downloadJSON()}else if(k==='print'){const s=sales();ExportLoc.print(p,r,d.name,s,compareInvestment(s))}else ExportLoc.csv(p,r,d.name)}catch(e){show('Export impossible',notice(safe(e.message),'danger'))}return;
 case 'open':return current(item,'home');
 case 'copy':return add(duplicate(item,'Copie'));
 case 'reference':return add(fresh());
 case 'edit':return edit(item||d);
 case 'examples':return loadExamples();
 case 'new':return edit(null);
 case 'delete':return confirmDo('Supprimer ce dossier ?',item.name+' sera supprimé de cet appareil.','Supprimer',()=>{projects=projects.filter(i=>i!==item);if(!projects.length)projects=[personalItem()];current(item===d?projects[0]:d,'projects')});
 case 'fxDemo':demoTax=!demoTax;demoYear=14;pickFiscal(demoTax?14:year,'[data-act="fxDemo:toggle"]');return;
 case 'fx':pickFiscal(+v,'[data-act="fx:'+v+'"]');return;
 case 'graph':demoTax=false;graph=v;render();return;
 case 'period':period=v;render();return;
 case 'an':year=+v;period='months';if(view!=='schedule'){view='schedule';window.scrollTo(0,0)}render();return;
 case 'resetQuick':
  return confirmDo('Rétablir les réglages rapides ?','Les champs visibles de ce panneau retrouveront les valeurs du classeur. Les autres hypothèses sont conservées.','Rétablir',()=>{all('[data-slide]').forEach(x=>setProjectInput(x.dataset.slide,E.base[x.dataset.slide]));d.sale.growth=0;render();save()});
 case 'offer':p.mode=v==='sim'?'sim':'offer';if(v!=='sim')p.offer=+v;return current(d);
 case 'theory':p.mode='sim';return current(d,view);
 case 'simulate':{
  if(r.errors.length){show('Offre incompatible',notice('Corrige le financement ou reprends le prêt simulé.','danger'));return}
  const x=duplicate(d,'Taux équivalent '+r.term+' ans');
  Object.assign(x.p,{mode:'sim',term:r.term,down:r.down,fees:r.fees,rate:+r.rate.toFixed(8),insurance:0});
  x.p.rules.indexedCover=false;if(x.p.prorata)delete x.p.prorata.fees;x.notes=('Taux équivalent estimé incluant l’assurance de l’offre. Ne pas ajouter celle-ci une deuxième fois. '+x.notes).slice(0,3000);
  add(x,view);toast('Copie au taux équivalent, assurance incluse.');return
 }
 case 'apply':{
  const a=E.solve(p,d.variable,d.metric,d.budget,d.sale.selected);if(!a.result)return;
  const x=duplicate(d,names[d.variable]+' '+eur(a.value));if(d.variable==='price'){if(!x.p.rules.linked&&!x.p.rules.market)x.p.rules.market=p.price;stopEstimate(x,'price');x.p=E.atPrice(x.p,a.value)}else x.p[d.variable]=a.value;if(d.variable==='rent')x.listing.mode='hc';delete x.deal;delete x.independent;add(x);toast('Copie créée. Le projet initial est conservé.');return
 }
 case 'variant':{
  const changes=[null,{vacancy:+(100/12).toFixed(8)},{extra:8000,extraYear:7,extraDeductible:false},{rent:+(p.rent*.90).toFixed(2)},{costGrowth:3}];
  const x=duplicate(d,['','Vacance','Travaux','Loyer réduit','Hausse des charges'][+v]);Object.assign(x.p,changes[+v]);if(+v===3)x.listing.mode='hc';return add(x)
 }
 }
}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-act]');if(el)handler(el.dataset.act)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')});
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.key,s=el.dataset.slide;
 if(el.id==='v3Range')return v3Seek(+el.value);
 if(el.dataset.opt)return policyEdit(el);
 if(el.dataset.deal||el.id==='dcMetric')return dcEdit();
 if(el.id==='fundRate')return editInvRate(el);
 if(el.id==='fundSlider')return applyInvRate(Math.round(el.valueAsNumber*10)/10);
 if(el.dataset.sale)return saleEdit(el);
 if(s){
  const step=Number(el.dataset.jump),n=el.valueAsNumber;
  const exact=n===+el.min||n===+el.max||!e.isTrusted?n:+(Math.round(n/step)*step).toFixed(8);
  setProjectInput(s,Math.min(+el.max,Math.max(+el.min,exact)));refresh();return
 }
 if(k&&el.validity.valid){
  if(k==='budget'){d.budget=el.valueAsNumber;}else setProjectInput(k,el.valueAsNumber);
  refresh()
 }
});
document.addEventListener('focusout',e=>{const el=e.target;
 if(el.dataset.opt&&!el.validity.valid){const k=el.dataset.opt;el.value=k.startsWith('p.')?p[k.slice(2)]:p.rules[k];toast('Valeur précédente conservée.');return}
 if(el.id==='fundRate'){
  if(el.getAttribute('aria-invalid')==='true')toast('Taux précédent rétabli.');
  el.value=invNumber(d.investRate);el.removeAttribute('aria-invalid');if($('invError'))$('invError').textContent='';return
 }
 if(el.dataset?.sale&&!el.validity.valid){
  const k=el.dataset.sale,n=+el.dataset.date; el.value=n?d.sale[k][n]??'':d.sale[k];
  if($('saleValidation'))$('saleValidation').textContent='';
  toast('Valeur non retenue. La valeur précédente a été rétablie.');return
 }
 if(el.dataset?.key&&!el.validity.valid){
 const k=el.dataset.key;el.value=k==='budget'?d.budget:k==='recovery'?+p[k].toFixed(2):p[k];toast(k==='condo'&&d.listing.recoveryMode==='provision'?'Le budget du syndic doit couvrir les provisions liées. Vérifie « Loyer CC et provisions ».':'Valeur non retenue. Saisis un nombre de '+el.min+' à '+el.max+'.')
}});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.matches('[data-bridge]'))return v3CompareChange(el);
 if(el.id==='v3Selector'||el.id==='v3Hold'||el.id==='v3Speed')return v3Change(el);
 if(el.id==='scYearPick')return scAction('sc-at',el.value);
 if(el.id==='tlSelect')return timelineAction('tlYear',el.value);
 if(el.hasAttribute('data-loan')){p.mode=el.value==='sim'?'sim':'offer';if(p.mode==='offer')p.offer=+el.value.slice(1);year=1;render();save()}
 if(el.dataset.flag){p[el.dataset.flag]=el.checked;refresh()}
 if(el.dataset.rule){const k=el.dataset.rule;if(k==='regime'){p[k]=el.value;v3Regime=el.value==='micro'?1:0;v3Remember()}else d[k]=el.value;render();save()}
 if(el.id==='fxYear')return pickFiscal(+el.value,'menu');
 if(el.hasAttribute('data-year')){year=Number(el.value);if(view==='dash')updateYear();else render()}
});
if(location.protocol!=='file:'&&'serviceWorker' in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
load();
})();
