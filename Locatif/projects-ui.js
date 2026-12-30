// Le tableau n’écrit jamais l’objectif d’essai dans les simulations.
let pcScope='stress',pcSort='drop',pcDirection=1,pcBudget=150;
const pcPeriods={mean:'Moyenne sur le prêt',first:'Première année',peak:'Année la plus coûteuse',month:'Mois le plus coûteux'};
const pcColumns={code:'Bien',asking:'Prix actuel',first:'An 1 / mois',effort:'Effort / mois',target:'Prix à négocier',other:'Autre plafond',discount:'Baisse requise'};
function pcPanel(){
 return `<section class="pcPanel" id="pcPanel" aria-label="Comparatif des projets">
  <div class="pcTop"><div class="pcTabs" aria-label="Projets à comparer">
   <button type="button" data-pc-scope="stress">Pessimiste <span>${exampleProjects.length}</span></button>
   <button type="button" data-pc-scope="catalog">Catalogue <span>${exampleProjects.length}</span></button>
   <button type="button" data-pc-scope="saved">Enregistrés <span>${projects.length}</span></button>
  </div>
  <div class="pcGoal">
   <label for="pcAmount">${ic('target')} <b id="pcLimitLabel">Budget mensuel</b></label>
   <span><input id="pcAmount" type="number" step="any" min="0" max="100000" required inputmode="decimal" placeholder="Variable"> €</span>
   ${choice('Période de comparaison',{'':'Selon le projet',...pcPeriods},'mean','','id="pcMetric"')}
   <button type="button" id="pcClear" hidden>Annuler l’essai</button>
  </div></div>
  ${stressInfo()}
  <div class="pcLead"><p id="pcLead" aria-live="polite"></p>
   <div class="pcTinySort">${choice('Trier les biens',pcColumns,pcSort,'','id="pcSort"')}<button id="pcDir" type="button" aria-label="Inverser le tri"></button></div>
  </div>
  <table id="pcTable" aria-label="Effort mensuel et prix à négocier par bien">
   <thead><tr id="pcHead"></tr></thead>
   <tbody id="pcRows"></tbody>
  </table>
  <div class="pcFoot"><p id="pcNote"></p><button id="pcHelp" type="button">${ic('help')} Lire le tableau</button></div>
 </section>`;
}
function pcItems(){
 const saved=item=>({item,preview:false,serial:projects.indexOf(item)+1,homonym:projects.some(p=>p!==item&&p.name===item.name)});
 if(pcScope==='stress')return exampleProjects.map(item=>({item,preview:true}));
 if(pcScope==='saved')return projects.map(saved);
 return exampleProjects.map(s=>{
  const matches=projects.filter(i=>isExample(i,s));
  const item=matches[0];
  return item?{...saved(item),variants:matches.length}:{item:s,preview:true};
 });
}
const pcMoney=n=>n==null?'—':eur(n,Number.isInteger(n)?0:2);
function pcName(entry){
 const {item,code}=entry,l=item.listing;
 const base=exampleProjects.find(s=>s.uid===l.example);
 const standard=base&&item.name===base.name;
 const title=standard?l.town:item.name;
 const area=l.area||l.carrez;
 const sub=[!standard&&l.town,l.rooms&&('T'+l.rooms),area&&ficheArea(area),!standard&&v3Names[entry.id],entry.homonym&&'Dossier n° '+entry.serial,entry.variants>1&&entry.variants+' versions'].filter(Boolean).join(' · ');
 return `<button class="pcName" data-pc-details="${entry.index}" aria-label="Détail de ${safe(item.name)}">
  ${code?'<span class="pcCode">'+code+'</span>':''}<span><b>${safe(title)}</b><small>${safe(sub)}</small></span></button>`;
}
function pcRow(entry,max,mixed){
 const {index,code,asking,effort,first,target,discount,ok,budget,metric,agency,ceiling,error,reason}=entry;
 const goal=mixed?'<small>'+pcMoney(abs(budget))+(budget<0?' de revenu':'')+' · '+pcPeriods[metric]+'</small>':'';
 const monthly=v=>v==null?'—':v<-.005?cash(-v)+' de surplus':cash(v);
 const bar=effort===null?'':`<span aria-hidden="true" class="pcScale"><i style="width:${100*Math.max(0,effort)/max}%"></i>${budget>0?'<em style="left:'+100*budget/max+'%"></em>':''}</span>`;
 const issue=error||reason;
 const alt=metric==='month'?'mean':'month',r=entry.risk,q=r?.[alt];
 const otherName=alt==='month'?'Plafond strict':'Plafond moyen';
 const label=alt==='month'?'Maximum mensuel':'Moyenne';
 const warning=budget>=0&&r?.atMean?.peak.value>budget+1e-7;
 const peak=r?.atMean?.peak;
 const alert=warning&&peak?'<small class="pcAlert" title="Mois le plus coûteux au plafond moyen · '+riskWhen(peak)+'">Pic à ce prix <b>'+cash(peak.value)+'</b></small>':'';
 const offer=target===null?'<span class="pcIssue">'+(reason?riskMissing({error:reason}):'À vérifier')+'</span>':pcMoney(target);
 return `<tr data-pc-code="${code}" data-pc-id="${index}" class="${ok?'pcWithin':''}">
  <th scope="row">${pcName(entry)}</th>
  <td class="pcPrice" data-label="Prix actuel">${pcMoney(asking)}${agency?'<small>Agence comprise</small>':''}</td>
  <td class="pcFirst" data-label="An 1 / mois">${monthly(first)}</td>
  <td class="pcCost" data-label="Effort / mois"><div><strong>${monthly(effort)}</strong>${bar}</div>${goal}</td>
  <td class="pcOffer" data-label="${metric==='mean'?'Prix en moyenne':metric==='month'?'Prix chaque mois':'Prix à négocier'}"><button data-pc-details="${index}" title="${safe(issue||'Voir le calcul du prix')}">${offer}</button>
    ${target!==null&&agency&&!ok?'<small>'+pcMoney(ceiling)+' net vendeur</small>':''}${metric==='mean'?alert:''}</td>
  <td class="pcOther" data-label="${otherName}">
   <button type="button" class="${entry.other==null?'pcIssue':''}" data-pc-details="${index}" title="${safe(q?.error||label+' · plafond avec honoraires')}">${entry.other==null?q?riskMissing(q):'—':pcMoney(entry.other)}</button>
   ${mixed?'<small>'+otherName+'</small>':''}
   ${alt==='mean'?alert:''}
  </td>
  <td class="pcCut" data-label="Baisse requise">${discount===null?'—':ok?'<span class="pcOk">Aucune</span><small>Prix actuel</small>':'<b>'+pcMoney(discount)+'</b><small>'+pct(discount*100/asking,1)+'</small>'}</td>
  <td class="pcOpen"><button data-pc-open="${index}" type="button" title="Ouvrir la simulation" aria-label="Ouvrir ${safe(entry.item.name)}">${ic('chev')}</button></td>
 </tr>`;
}
function pcDetail(row,trial,open){
 const {item,asking,agency,effort,first,target,discount,ceiling,error,reason,ok,budget,metric,id,duration}=row;
 const annual=(k,label)=>{
  const src=Listing.provenance(item.listing,item.p,k);
  return line(label+' · '+Listing.states[src.state],pcMoney(item.p[k])+'/an');
 };
 const period=metric==='mean'&&duration?'Moyenne sur '+yearsLabel(duration):pcPeriods[metric];
 show(item.name+(row.homonym?' · Dossier n° '+row.serial:''),`<div class="pcDetail">
 ${row.variants>1?'<p>'+row.variants+' versions enregistrées. Ouvre « Enregistrés » pour comparer tes variantes.</p>':''}
 <p>${safe(v3Names[id])} · ${period}. Objectif de ${pcMoney(abs(budget))}/mois ${budget<0?'à dégager':metric==='month'?'maximum à verser':'à verser en moyenne'}.${trial?' Essai temporaire limité au tableau.':''}</p>
 ${error?notice(safe(error),'caution'):`
 ${line(first<0?'Surplus par mois en année 1':'Effort mensuel la première année',cash(abs(first)))}
 ${line(effort<0?'Surplus mensuel retenu':'Effort mensuel retenu',cash(abs(effort)),true)}
 <h3>Prix et négociation</h3>
 ${line('Prix actuel avec honoraires',pcMoney(asking))}
 ${agency?line('Dont honoraires acquéreur',pcMoney(agency)):''}
 ${reason?notice(safe(reason),'caution'):`
 ${line('Plafond net vendeur',pcMoney(ceiling))}
 ${line('Honoraires au prix plafond',pcMoney(target-ceiling))}
 ${line('Plafond avec honoraires',pcMoney(target),true)}
 <p>${ok?'Le prix actuel respecte déjà cet objectif.':'Pour tenir cet objectif, il faudrait négocier une baisse de <b>'+pcMoney(discount)+'</b>, soit '+pct(discount*100/asking,1)+'.'}</p>`}`}
 ${riskDetails(row.risk,budget)}
 <h3>Hypothèses du dossier</h3>
 ${riskEvidence(item)}
 ${annual('propertyTax','Taxe foncière')}${annual('condo','Copropriété totale')}
 ${line('Part récupérable à pleine occupation',pct(item.p.recovery,2))}
 ${line('Gestion locative',item.p.management?pct(item.p.management):'Gestion directe')}
 ${line('Entretien par mois',cash(item.p.maintenance)+(item.p.maintenancePaid?' payés':item.p.rules?.expenseShare?' dont '+pct(item.p.rules.expenseShare)+' payés':' en réserve'))}
 ${item.estimation?.agencyMode==='seller'&&!agency?'<p>Honoraires vendeur indiqués. Aucun supplément acquéreur dans le prix.</p>':''}
 ${!agency&&item.estimation?.agencyMode==='unknown'?'<p>Honoraires à vérifier sur le mandat. Aucun supplément d’agence retenu.</p>':''}
 <div class="actions">${btn('close','Fermer')}<button type="button" id="pcGo" class="btn primary">${row.preview?'Ajouter et ouvrir':'Ouvrir la simulation'}</button></div></div>`);
 $('pcGo').onclick=open;
}
function pcMount(){
 const panel=$('pcPanel'),amount=$('pcAmount'),metric=$('pcMetric'),clear=$('pcClear');
 let items,entries,override=null,scheduled=0;
 const uniform=k=>items.length&&items.every(x=>x.item[k]===items[0].item[k])?items[0].item[k]:null;
 function reset(){
  clearTimeout(scheduled);
  const stress=pcScope==='stress',columns=stress?stressColumns:pcColumns;
  panel.dataset.scope=pcScope;
  $('pcHead').innerHTML=pcHead(columns);
  $('pcSort').replaceChildren(...Object.entries(columns).map(([v,t])=>new Option(t,v)));
  if(stress)$('pcSort').add(new Option('Réserve vacance','reserve'));
  $('pcLimitLabel').textContent=stress?'Maximum par mois':'Budget mensuel';
  clear.textContent=stress?'Revenir à 150 €':'Annuler l’essai';
  items=pcItems();override=null;
  for(const tab of panel.querySelectorAll('[data-pc-scope]'))tab.setAttribute('aria-pressed',String(tab.dataset.pcScope===pcScope));
  const b=uniform('budget'),m=uniform('metric');
  amount.value=stress?pcBudget:b!=null&&b>=0?b:'';
  metric.value=stress?'month':m||'';clear.hidden=!stress||pcBudget===150;
  calculate();
 }
 function calculate(){
  entries=pcScope==='stress'?items.map((entry,index)=>stressEntry(entry,index,pcBudget)):items.map((entry,index)=>({...entry,index,code:entry.item.listing.example?.split('-')[1]||'',...ProjectCompare.row(entry.item,override)}));
  draw();
 }
 function draw(){
  const valid=entries.filter(a=>a.effort!=null);
  const max=Math.max(1,...valid.map(a=>Math.max(a.effort,a.budget)));
  const stress=pcScope==='stress';
  const mixed=!override&&(uniform('budget')===null||uniform('metric')===null||uniform('budget')<0);
  if(stress){
   const feasible=entries.filter(x=>x.funding?.at).length,unavailable=entries.filter(x=>x.funding&&!x.funding.at);
   const noReserve=entries.filter(x=>x.funding?.withoutReserve!=null).length;
   $('pcLead').innerHTML='Pour tenir '+pcMoney(pcBudget)+' par mois au prix affiché, <b>'+feasible+' sur '+entries.length+'</b> avec réserve de vacance et <b>'+noReserve+' sur '+entries.length+' sans réserve</b>.'+
    (unavailable.length?' Aucun apport suffisant pour '+unavailable.map(x=>safe(x.code)).join(', ')+'.':'')+
    (valid.length<entries.length?' '+(entries.length-valid.length)+' à vérifier.':'');
   $('pcNote').textContent='L’écart sous l’apport se mesure par rapport à 17 000 €. Le total inclut la réserve pour un janvier vacant par an. Charges et impôts lissés sur 12 mois, revente exclue.';
  }else{
  const within=valid.filter(x=>x.ok).length;
  const duration=valid.length&&valid.every(x=>x.metric==='mean'&&x.duration===valid[0].duration)?' sur '+yearsLabel(valid[0].duration):'';
  const period=mixed||!entries.length?'Objectifs propres à chaque dossier':({'mean':duration?'Moyenne'+duration:'Moyenne sur la durée de chaque prêt','first':'Moyenne de l’année 1','peak':'Moyenne de l’année la plus coûteuse','month':'Mois le plus coûteux'})[entries[0].metric];
  $('pcLead').innerHTML=(override?'<b>Essai temporaire</b> · ':'')+period+' · '+(valid.length?'<b>'+within+' sur '+valid.length+'</b> dans le budget':'Aucun calcul disponible')+
   (entries.length>valid.length?' · '+(entries.length-valid.length)+' à vérifier':'')+'.'+(!mixed&&entries[0]?.budget>=0?' <span class="pcStrict">Le plafond strict limite chaque versement à '+pcMoney(entries[0].budget)+'.</span>':'');
  const other=mixed?'Autre plafond':entries[0]?.metric==='month'?'Plafond moyen':'Plafond strict';
  const label=key=>panel.querySelector('[data-pc-sort="'+key+'"]').firstChild;
  label('other').textContent=other;
  label('target').textContent=mixed?'Prix à négocier':entries[0]?.metric==='mean'?'Plafond moyen':entries[0]?.metric==='month'?'Plafond strict':'Prix à négocier';
  $('pcSort').querySelector('[value=other]').textContent=other;
  $('pcSort').querySelector('[value=target]').textContent=label('target').textContent;
  $('pcNote').textContent='Prix plafonds avec honoraires. La baisse requise suit l’objectif choisi. Le pic correspond au mois le plus coûteux au plafond moyen. Charges et impôts récurrents lissés, hors apport et revente.'+(items.some(x=>x.variants>1)?' Les variantes sont dans « Enregistrés ».':'')+(items.some(x=>x.preview)?' Ouvrir une annonce l’ajoute à tes dossiers.':'');
  }
  $('pcSort').value=pcSort;$('pcDir').textContent=pcDirection>0?'↑':'↓';
  for(const b of panel.querySelectorAll('[data-pc-sort]')){
   const active=b.dataset.pcSort===pcSort;
   const th=b.closest('th');
   if(active||!th.querySelector('[data-pc-sort="'+pcSort+'"]'))th.setAttribute('aria-sort',active?pcDirection>0?'ascending':'descending':'none');
   b.querySelector('span').textContent=active?pcDirection>0?'↑':'↓':'';
  }
  const sorted=[...entries].sort((a,b)=>{
   if(pcSort==='code')return pcDirection*(a.code||a.item.name).localeCompare(b.code||b.item.name,'fr',{numeric:true});
   const x=a[pcSort],y=b[pcSort];
   return x==null||y==null?Number(x==null)-Number(y==null):(x-y)*pcDirection;
  });
  $('pcRows').innerHTML=sorted.map(e=>stress?stressRow(e):pcRow(e,max,mixed)).join('');
 }
 function changeGoal(){
  clearTimeout(scheduled);
  if(pcScope==='stress'){
   if(!amount.validity.valid){
    $('pcLead').textContent='Saisis un montant entre 0 et 100 000 €. Le dernier tableau valide reste affiché.';
    return;
   }
   pcBudget=amount.valueAsNumber;
   clear.hidden=pcBudget===150;
   calculate();
   return;
  }
  if(!amount.validity.valid){
   if(!amount.value&&!amount.validity.badInput){override=null;clear.hidden=false;calculate()}
   else $('pcLead').textContent='Saisis un budget de 0 à 100 000 € par mois. Le tableau conserve les derniers montants valides.';
   return;
  }
  if(!metric.value)metric.value='mean';
  override={budget:amount.valueAsNumber,metric:metric.value};
  clear.hidden=false;
  scheduled=setTimeout(()=>{if(panel.isConnected)calculate()},130);
 }
 function open(entry){
  if(entry.preview)add({...clean(entry.item),uid:id()},'home');
  else current(entry.item,'home');
 }
 amount.oninput=changeGoal;
 amount.onblur=()=>{if(!amount.validity.valid)reset()};
 metric.onchange=()=>{if(!metric.value)return reset();if(!amount.value)amount.value=150;changeGoal()};
 clear.onclick=()=>{if(pcScope==='stress')pcBudget=150;reset()};
 $('pcSort').onchange=e=>{pcSort=e.target.value;pcDirection=1;draw()};
 $('pcDir').onclick=()=>{pcDirection*=-1;draw()};
 panel.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {pcScope:scope,pcSort:key,pcOpen:go,pcDetails:details,pcFunding:funding}=b.dataset;
  if(scope){pcScope=scope;pcSort=scope==='stress'?'drop':'effort';pcDirection=1;reset()}
  if(key){pcDirection=key===pcSort?-pcDirection:1;pcSort=key;draw()}
  if(go!=null)open(entries[+go]);
  if(funding!=null)stressFunding(entries[+funding]);
  if(details!=null){
   if(pcScope==='stress')stressDetail(entries[+details]);
   else pcDetail(entries[+details],!!override,()=>open(entries[+details]));
  }
 };
 $('pcHelp').onclick=()=>show('Comment lire le comparatif ?',`<div class="vManual">
  <h3>Pessimiste</h3><p>Cette vue prend les huit annonces d’origine et leur applique tous les risques indiqués. Le détail compare les plafonds mensuels avant et après ces changements. Le prix à négocier comprend les honoraires acquéreur et la baisse se calcule sur le prix affiché. Le tri initial classe les baisses en pourcentage, de la plus petite à la plus grande.</p>
  <h3>Garder le prix affiché</h3><p>Le pic actuel correspond à 17 000 € d’apport. Le montant en bleu donne l’apport minimal à l’achat pour respecter le budget chaque mois. L’écart en dessous indique combien ajouter aux 17 000 € déjà prévus. Le total inclut aussi la réserve de vacance. Clique sur l’apport pour voir le financement et tester une copie.</p>
  <h3>Garder les 17 000 € d’apport</h3><p>Le prix en vert suppose que tu négocies en gardant ton apport. La dernière colonne compare le pic après négociation avec et sans réserve. Les prix et apports sont testés à l’euro entier avant arrondi des versements.</p>
  <p>Un janvier sans locataire est simulé chaque année. En plus de ton apport, mets de côté 11/12 des recettes d’un mois occupé, gestion déduite et charges récupérées comprises. Les onze mois loués reconstituent cette avance. Les impôts et charges annuels restent répartis sur douze mois. Les dates réelles de paiement et une vacance plus longue peuvent faire dépasser la limite.</p>
  <h3>Catalogue et dossiers enregistrés</h3>
  <p>Les annonces du catalogue reprennent tes dossiers quand ils existent. Les autres s’ouvrent avec les hypothèses du catalogue. « Enregistrés » inclut aussi tes propres projets et tes variantes.</p>
  <h3>Effort par mois</h3><p>Le calcul reprend les versements à fournir après loyers, crédit, charges et impôts. Une moyenne s’arrête au terme du prêt ou à la vente si elle intervient avant. La première année est également exprimée par mois. La barre représente le montant à ajouter et le trait indique ton budget.</p>
  <h3>Deux prix pour ton budget</h3><p>« En moyenne » additionne les versements pendant le crédit, puis les divise par le nombre de mois. « Chaque mois » contrôle séparément chaque versement jusqu’à la vente, y compris les travaux. Le pic en orange indique combien tu devrais avancer le mois le plus cher au plafond moyen. Clique sur le bien pour voir la date et la cause.</p>
  <h3>Prix à négocier</h3><p>Le plafond reprend l’objectif de l’accueil et inclut les honoraires acquéreur renseignés. Le détail du bien indique le net vendeur. Un prix compatible avec ton budget peut être très éloigné d’une offre acceptable par le vendeur.</p>
  <p>Modifie le budget pour tester la même limite sur toutes les lignes. Les objectifs enregistrés restent inchangés. Clique sur un bien pour voir les montants retenus et sur la flèche pour ouvrir sa simulation.</p></div>`);
 reset();
}
