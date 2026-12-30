// Fiche immobilière commune à l'accueil et aux projets.
const ficheOccupation={'':'À vérifier',vacant:'Libre',rented:'Loué',occupied:'Occupé'};
const ficheDocs={
 mandate:'Mandat et honoraires',dpe:'Diagnostic énergétique',tax:'Avis de taxe foncière',
 condo:'Décompte de copropriété',minutes:'Procès-verbaux d’AG',lease:'Bail et quittances',quotes:'Devis des travaux'
};
const ficheGrades={'':'—',A:'A',B:'B',C:'C',D:'D',E:'E',F:'F',G:'G'};
const ficheDate=s=>Listing.date(s).split('-').reverse().join('/');
const ficheArea=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' m²';

function ficheLink(url,label='Voir l’annonce'){
 const href=Listing.url(url);
 return href?`<a class="fiLink" href="${safe(href)}" target="_blank" rel="noopener noreferrer" title="Ouvrir l’annonce dans un nouvel onglet">${label}<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>`:'';
}
function fichePrice(q,area,carrez){
 const basis=area||carrez,total=q.price+(q.agency||0);
 const rate=q.price>0&&basis>0?eur(total/basis)+'/m²':'';
 const detail=rate?`${eur(total)} avec agence ÷ ${ficheArea(basis)}${area?'':' Carrez'} · Hors travaux et frais d’acte`:
  basis?'Renseigne le prix vendeur dans la simulation.':'Renseigne une surface pour calculer le prix au m².';
 return {rate,detail};
}
function ficheSummary(item,compact=false){
 const f=Listing.clean(item.listing);
 const facts=[safe(f.town),f.rooms&&f.rooms+(f.rooms===1?' pièce':' pièces'),f.area&&ficheArea(f.area),
  f.carrez&&(!compact||!f.area)&&ficheArea(f.carrez)+' Carrez'].filter(Boolean).join(' · ');
 const {rate,detail}=fichePrice(item.p,f.area,f.carrez);
 const grade=(label,v)=>v?`<span class="fiGrade" data-grade="${v}">${label} ${v}</span>`:'';
 const energy=grade('DPE',f.dpe)+grade('GES',f.ges);
 const occupation=[f.occupancy&&ficheOccupation[f.occupancy],f.lease&&'Échéance du bail le '+ficheDate(f.lease)].filter(Boolean).join(' · ');
 const link=ficheLink(f.url),date=ficheDate(f.seen);
 const empty=!(facts||energy||occupation||link||date||f.checks.length||f.annexes||f.workPlan);
 const editButton=btn('edit:'+safe(item.uid),empty?'Compléter la fiche':'Modifier la fiche','edit','link','Modifier la fiche de '+item.name);
 if(empty)return `<div class="fiEmpty">${editButton}</div>`;
 const extra=compact?'':[
  f.annexes&&'<div><b>Annexes</b> '+safe(f.annexes)+'</div>',
  f.workPlan&&'<div><b>Travaux</b> '+safe(f.workPlan)+'</div>',
  `<div>${f.checks.length} justificatif${f.checks.length>1?'s':''} reçu${f.checks.length>1?'s':''}${date?' · Annonce consultée le '+date:''}</div>`
 ].filter(Boolean).join('');
 return `<div class="fiSummary${compact?' fiCompact':''}">
  ${facts||rate?`<div class="fiFacts"><b>${facts}</b>${rate?`<strong title="${safe(detail)}">${rate}</strong>`:''}</div>`:''}
  ${energy||occupation?`<div class="fiFlags">${energy}<span>${occupation}</span></div>`:''}
  ${extra}
  <div class="fiActions">${link}${editButton}</div>
 </div>`;
}

function edit(item){
 const creating=!item;
 function property(key,title,html,cls=''){
  const status=Listing.facts.includes(key)?choice('Fiabilité · '+title,Listing.states,'missing','fiQuality','id="fi-state-'+key+'"'):'';
  return `<div class="field ${cls}"><label for="fi-${key}">${title}</label>${html}${status}</div>`;
 }
 const input=(key,title,attrs='',cls='')=>property(key,title,`<span class="editor"><input id="fi-${key}" name="${key}" ${attrs}></span>`,cls);
 const select=(key,title,options,cls='')=>property(key,title,choice(title,options,'','',`id="fi-${key}" name="${key}"`),cls);
 const textarea=(key,title,max,placeholder)=>property(key,title,`<span class="editor"><textarea id="fi-${key}" name="${key}" rows="2" maxlength="${max}" placeholder="${placeholder}"></textarea></span>`);
 const areaAttrs='type="number" step="any" min="0.01" max="100000" inputmode="decimal"';
 show(creating?'Nouveau projet':'Fiche du projet',`<form id="fileform" class="stack">
  <div class="fiGrid">
   <label class="field fiLarge">Nom du projet<span class="editor"><input id="title" maxlength="90" value="${safe(item?.name||'')}" placeholder="Ex. T3 centre-ville" required></span></label>
   <label class="field">Statut${choice('Statut',Object.fromEntries(statusList.map(s=>[s,s])),item?.status||statusList[0],'','id="status"')}</label>
   ${creating?'<label class="field wide">Point de départ'+choice('Modèle',{blank:'Nouveau bien · même foyer et même horizon',model:'Données du classeur à 140 000 €',active:'Copie du projet actif'},'blank','','id="model"')+'</label>':''}
  </div>
  <section class="fiBlock">
   <div class="between"><h3>Annonce</h3><span id="fiLink"></span></div>
   <div class="fiGrid">
    ${input('url','Lien de l’annonce','type="url" maxlength="1500" placeholder="https://…"','fiLarge')}
    ${input('seen','Consultée le','type="date"')}
    ${input('town','Commune','maxlength="100"','fiLarge')}
    ${input('rooms','Pièces','type="number" min="1" max="1000" step="1" inputmode="numeric"')}
   </div>
   <div class="fiGrid fiPairs">
    ${input('area','Surface annoncée (m²)',areaAttrs)}
    ${input('carrez','Surface Carrez (m²)',areaAttrs)}
   </div>
   <output id="fiPrice" for="fi-area fi-carrez"></output>
  </section>
  <section class="fiBlock">
   <h3>Le logement</h3>
   <div class="fiGrid fiPairs">
    <div class="fiGrid fiPairs">${select('dpe','DPE',ficheGrades)}${select('ges','GES',ficheGrades)}</div>
    ${select('occupancy','Occupation',ficheOccupation)}
    ${input('lease','Échéance du bail','type="date"')}
    ${input('annexes','Stationnement et annexes','maxlength="600" placeholder="Garage, cave, parking…"')}
   </div>
   ${textarea('workPlan','Travaux prévus',1200,'Nature des travaux, calendrier, devis à obtenir…')}
   <small id="fiWorks"></small>
  </section>
  <section class="fiBlock">
   <div class="between"><h3>Justificatifs reçus</h3><output id="fiCount"></output></div>
   <small>Coche les documents déjà obtenus pour ce bien. Laisse les autres à vérifier selon le projet.</small>
   <div class="fiChecks">${Object.entries(ficheDocs).map(([key,title])=>`<label><input type="checkbox" name="checks" value="${key}">${title}</label>`).join('')}</div>
   <label class="field">Adresse et notes<span class="editor"><textarea id="notes" rows="3" maxlength="3000" placeholder="Adresse, points à confirmer avec l’agence…"></textarea></span></label>
  </section>
  <div class="actions">${btn('close','Annuler')}<button class="btn primary" type="submit">${creating?'Créer le projet':'Enregistrer'}</button></div>
 </form>`);
 const form=$('fileform'),url=$('fi-url');
 const fields=[...form.querySelectorAll('[name]:not([type=checkbox])')];
 const checks=[...form.querySelectorAll('input[name=checks]')];
 const qualityInputs=Listing.facts.map(key=>[key,$('fi-'+key),$('fi-state-'+key)]);
 function setQuality(el,select,state){
  select.disabled=!el.value.trim();
  select.value=select.disabled?'missing':state||'estimated';
 }
 for(const [key,el,select] of qualityInputs){
  el.oninput=()=>setQuality(el,select,el.value===String(source.listing[key]??'')?source.listing.quality[key]:null);
 }
 // Les brouillons restent locaux au dialogue jusqu'à validation, y compris pour la copie du projet actif.
 const drafts={};
 let model='blank',source=item||newListing();
 function read(){
  const listing=Object.fromEntries(fields.map(el=>[el.name,el.type==='number'?(el.value?el.valueAsNumber:null):el.value]));
  listing.checks=checks.filter(el=>el.checked).map(el=>el.value);
  listing.quality=Object.fromEntries(qualityInputs.filter(([,,select])=>!select.disabled).map(([key,,select])=>[key,select.value]));
  return {listing,notes:$('notes').value};
 }
 function refresh(){
  const href=Listing.url(url.value);
  url.setCustomValidity(url.value&&!href?'Indique un lien valide commençant par http:// ou https://.':'');
  $('fiLink').innerHTML=ficheLink(href,'Ouvrir');
  const {rate,detail}=fichePrice(source.p,$('fi-area').valueAsNumber,$('fi-carrez').valueAsNumber);
  $('fiPrice').innerHTML=`<strong>${rate||'Prix au m²'}</strong><span>${safe(detail)}</span>`;
  $('fiCount').textContent=checks.filter(el=>el.checked).length+' sur '+checks.length;
 }
 function fill(){
  const draft=drafts[model]||source,f=Listing.clean(draft.listing);
  for(const el of fields)el.value=f[el.name]??'';
  for(const [key,el,select] of qualityInputs)setQuality(el,select,f.quality[key]);
  for(const el of checks)el.checked=f.checks.includes(el.value);
  $('notes').value=draft.notes||'';
  $('fiWorks').textContent=source.p.works>0?'Budget saisi dans la simulation · '+eur(source.p.works):'Saisis le montant des travaux dans la simulation pour le financer.';
  refresh();
 }
 if(creating)$('model').onchange=e=>{
  drafts[model]=read();
  model=e.target.value;
  source=model==='active'?duplicate(d,'Copie'):model==='blank'?newListing():personalItem();
  fill();
 };
 fill();
 form.oninput=e=>{
  if([url,$('fi-area'),$('fi-carrez')].includes(e.target)||e.target.name==='checks')refresh();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const title=$('title').value.trim();
  if(!title){$('title').focus();return}
  refresh();
  if(!form.reportValidity())return;
  const values=read();
  source.listing=Listing.clean({...source.listing,...values.listing});
  estimateFiche(source,creating&&model==='blank');
  source.name=title;source.notes=values.notes;source.status=$('status').value;
  $('dialog').close();
  if(creating)add(source,'home');else{save();render()}
 };
}
