// Les références fournissent des propositions. Seuls les postes activés suivent
// la surface. Une valeur saisie ou justifiée reprend la main sur ce lien.
function estimateConfig(raw){
 const options=Estimates.clean(raw||{});
 options.auto=['propertyTax','condo'].filter(k=>Array.isArray(raw?.auto)&&raw.auto.includes(k));
 return options;
}
function stopEstimate(item,key){
 if(!item.estimation)return;
 if(key==='agency'&&item.estimation.agencyMode!=='unknown'){
  item.p.rules.indexedAgency=false;
  if(item.p.prorata)delete item.p.prorata.agency;
  item.estimation.agencyMode='unknown';
 }
 item.estimation.auto=item.estimation.auto.filter(k=>k!==key);
 if(key==='price'||key==='agency')delete item.estimation.asking;
}
function estimateLocked(item,key){
 const source=Listing.provenance(item.listing,item.p,key);
 return ['confirmed','calculated'].includes(source.state);
}
function estimateWrite(item,k,value,detail,refs=[]){
 const l=item.listing,s=l.sources[k];
 const url=Listing.url(refs[0]?.url);
 l.sources[k]={state:'estimated',original:s?.original??item.p[k],at:value,
  detail:detail.slice(0,450),url,date:url?'2026-12-29':''};
 item.p[k]=value;
}
function estimateIssue(item,k,b){
 if(estimateLocked(item,k))return 'Montant déjà justifié. Modifie son origine pour le remplacer.';
 if(k==='condo'&&item.p.fiscal21?.copro)return 'Les appels de fonds détaillés sont prioritaires.';
 if(k==='condo'&&item.listing.recoveryMode==='provision'&&(!b.value||b.value+1e-7<12*item.listing.provision))return 'Le budget doit couvrir les provisions liées. Vérifie le décompte du syndic.';
 if(k==='propertyTax'&&b.value!=null&&item.p.rules.teom>b.value)return 'La taxe estimée serait inférieure aux ordures ménagères renseignées.';
 return '';
}
function estimateFollow(item){
 const opt=item.estimation;
 if(!opt?.auto.length)return;
 const q=Estimates.quote(item.p,item.listing,opt);
 for(const k of [...opt.auto]){
  const b=q[k];
  if(b.value==null&&Listing.provenance(item.listing,item.p,k).state==='missing')continue;
  if(b.value==null||estimateIssue(item,k,b)){
   stopEstimate(item,k);
   const src=item.listing.sources[k];
   if(src?.state==='estimated'&&src.at===item.p[k])src.detail=('Estimation précédente conservée. Vérifie les nouveaux paramètres. '+src.detail).slice(0,450);
   continue;
  }
  estimateWrite(item,k,b.value,b.detail,b.refs);
  if(k==='condo'&&item.listing.recoveryMode==='provision')item.p.recovery=Math.min(100,item.listing.provision*1200/b.value);
 }
}
function estimateFiche(item,blank){
 if(blank)item.estimation=estimateConfig({auto:['propertyTax','condo']});
 if(blank&&item.listing.area==null&&item.listing.carrez==null)return;
 estimateFollow(item);
}
function estimateBar(){
 const l=d.listing,q=Estimates.quote(p,l,d.estimation||{});
 const auto=d.estimation?.auto||[];
 const amount=k=>q[k].value==null?'À préciser':eur(q[k].value);
 const label=k=>estimateLocked(d,k)?'Justifié':q[k].value==null?'À préciser':auto.includes(k)?'Auto':'Proposition';
 const mode=d.estimation?.agencyMode||'unknown',payer=({included:'Inclus',extra:'En plus',seller:'Vendeur'})[mode];
 const agency=estimateLocked(d,'agency')?eur(p.agency):mode==='unknown'?(p.agency?eur(p.agency):'Payeur ?'):p.price>0&&q.agency.value!=null?'≈ '+amount('agency'):'À préciser';
 const chip=(name,m,h)=>'<span>'+name+'<b>'+m+'</b><small>'+h+'</small></span>';
 return `<button class="esBar" type="button" data-act="estimates">
 <span class="esBarTitle">${ic('settings')} Estimer les frais ${ic('chev')}</span>
 ${!l.area&&!l.carrez?'<span class="esHint">Commune, surface et prix de l’annonce</span>':
 '<span class="esMini">'+chip('Taxe / an',estimateLocked(d,'propertyTax')?eur(p.propertyTax):amount('propertyTax'),label('propertyTax'))+
 chip('Copro / an',estimateLocked(d,'condo')?eur(p.condo):amount('condo'),label('condo'))+
  chip('Agence',agency,payer||(estimateLocked(d,'agency')?'Justifié':'À vérifier'))+'</span>'}
 </button>`;
}
function estimatePreview(l,options){
 const q=Estimates.quote({...p,rent:p.rent+rentalPremium()},l,options);
 if(options.management&&rentalPremium())q.management.detail='Loyer du scénario meublé, ajustement inclus. '+q.management.detail;
 const confirmAgency=estimateLocked(d,'agency')||options.agencyMode==='unknown'||!q.agency.total||q.agency.value==null||
  (estimateLocked(d,'price')&&Math.abs(q.agency.price-p.price)>.001);
 const issue=confirmAgency?(estimateLocked(d,'agency')?'Honoraires déjà justifiés.':options.agencyMode==='unknown'?'Choisis qui paie les honoraires avant de les inclure.':!q.agency.total?'Renseigne le prix de l’annonce.':'Le prix vendeur est justifié ou le montant dépasse les limites. Vérifie sa source.'):'';
 return {q,issues:{propertyTax:estimateIssue(d,'propertyTax',q.propertyTax),condo:estimateIssue(d,'condo',q.condo),agency:issue,management:estimateLocked(d,'management')?'Taux déjà justifié.':''}};
}
function estimatesDialog(){
 const l=d.listing,opts=estimateConfig(d.estimation||{}),knownTown=l.town;
 const number=(id,label,v,unit,max=1e8,required=false)=>`<label class="esField">${label}<span><input id="es-${id}" type="number" step="any" min="0" max="${max}" inputmode="decimal" value="${v??''}" placeholder="Auto" ${required?'required':''}><small>${unit}</small></span></label>`;
 const defaults={propertyTax:'Taxe foncière',condo:'Copropriété totale',agency:'Honoraires à l’achat',management:'Gestion locative'};
 const tile=k=>`<div class="esTile" data-estimate="${k}"><label><input id="use-${k}" type="checkbox" ${opts.auto.includes(k)||(['propertyTax','condo'].includes(k)&&Listing.provenance(l,p,k).state==='missing')?'checked':''}><span>${defaults[k]}<small>Actuel · ${sourceFormat(k,p[k])}</small></span><strong id="es-new-${k}"></strong></label><div id="es-info-${k}"></div></div>`;
 const total=p.price+p.agency;
 const asking=opts.asking??(opts.agencyMode==='extra'?p.price:total);
 show('Estimer les frais',`<form id="esForm">
 <p class="esText">Coche les montants à utiliser. Les données justifiées restent protégées. Les estimations locales reposent sur quelques annonces, à vérifier sur pièces.${l.example?' Les montants cochés du catalogue suivent la surface et les repères locaux.':''}</p>
 <div class="esGrid">
  <label class="esField">Commune<input type="text" id="es-town" maxlength="100" list="esTowns" value="${safe(l.town)}" placeholder="Commune du bien"><datalist id="esTowns"><option>Chavanoz</option><option>Pont-de-Chéruy</option></datalist></label>
  ${number('area',!l.area&&l.carrez?'Surface Carrez':'Surface annoncée',l.area||l.carrez,'m²',100000)}
 </div>
 <div class="esGrid esTiles">${tile('propertyTax')}${tile('condo')}</div>
 <details id="esRates"><summary>Utiliser mes propres montants au m²</summary>
  <div class="esGrid">${number('taxRate','Taxe foncière',opts.taxRate,'€/m²/an',1000)}${number('condoRate','Copropriété',opts.condoRate,'€/m²/an',1000)}</div>
  <p>Pour une autre commune, renseigne les montants de biens comparables. Laisse vide pour retrouver les repères locaux.</p>
 </details>
 <p class="esText">Une estimation cochée suit la surface. La saisir à la main coupe ce lien. La taxe est estimée en totalité, sans supposer de montant d’ordures ménagères.</p>
 <h3>Prix de l’annonce et agence</h3>
 <div class="esGrid">
  ${number('asking','Prix affiché',asking,'€',1e8,true)}
  ${number('agencyRate','Taux sur le prix vendeur',opts.agencyRate,'% TTC',100,true)}
 </div>
 ${choice('Qui paie les honoraires ?', {unknown:'Honoraires à vérifier',seller:'À la charge du vendeur',included:'Acquéreur · inclus dans le prix affiché',extra:'Acquéreur · en plus du prix affiché'},opts.agencyMode,'','id="es-mode"')}
 ${tile('agency')}
 <h3>Gestion et dépenses courantes</h3>
 <div class="esGrid">
  <label class="esField">Gestion du bien${choice('Gestion du bien',{self:'Je gère moi-même',agent:'Agence mandatée'},p.management>0?'agent':'self','','id="es-agent"')}</label>
  ${number('managementRate','Taux de gestion',p.management||opts.managementRate,'% HC',100,true)}
 </div>
 ${tile('management')}
 <details><summary>Autres hypothèses de charges</summary>
  <p>Exemples modifiables sur l’accueil. Vérifie les contrats, les devis et les montants réellement dépensés.</p>
  ${[['pno',12,'Assurance propriétaire'],['maintenance',80,'Entretien payé'],['gli',4,'Garantie loyers impayés'],['recovery',50,'Part récupérable du syndic']].map(([k,v,t])=>{
   const disabled=estimateLocked(d,k)||(k==='recovery'&&l.recoveryMode==='provision');
   return '<label class="esExtra"><input type="checkbox" data-extra="'+k+'" value="'+v+'" '+(disabled?'disabled':'')+'>'+t+' · '+sourceFormat(k,v)+(disabled?' (protégé)':'')+'</label>';
  }).join('')}
 </details>
 <div class="actions"><span id="esCount"></span>${btn('close','Annuler')}<button type="submit" class="btn primary" id="esApply">Appliquer</button></div>
 </form>`);
 const form=$('esForm'),read=k=>$('es-'+k).value,amount=k=>read(k)===''?null:+read(k);
 const carrez=!l.area&&!!l.carrez;
 const areaKey=carrez?'carrez':'area';
 $('es-area').min='0.01';
 function compute(){
  const given=Listing.clean({...l,town:read('town'),[areaKey]:amount('area')});
  const options=estimateConfig({asking:amount('asking'),taxRate:amount('taxRate'),condoRate:amount('condoRate'),
   agencyMode:read('mode'),agencyRate:amount('agencyRate'),management:read('agent')==='agent',managementRate:amount('managementRate')});
  const {q,issues}=estimatePreview(given,options);
  return {given,options,q,issues};
 }
 const escRef=ref=>Listing.url(ref.url)?'<a href="'+safe(ref.url)+'" target="_blank" rel="noopener noreferrer">'+safe(ref.label)+' ↗</a>':'';
 function redraw(e){
  const {q,options,issues}=compute();
  const id=e?.target?.id;
  $('es-managementRate').disabled=!options.management;
  const lockedAgency=estimateLocked(d,'agency');
  $('es-mode').disabled=$('es-asking').disabled=lockedAgency;
  $('es-agencyRate').disabled=lockedAgency||options.agencyMode==='seller';
  // Le tarif payé par le vendeur n'est pas renseigné dans ces annonces.
  $('es-agencyRate').closest('label').hidden=options.agencyMode==='seller';
  for(const k of Object.keys(defaults)){
   const b=q[k],annual=k==='propertyTax'||k==='condo',cb=$('use-'+k);
   const disabled=b.value==null||!!issues[k];
   cb.disabled=disabled;
   if(k==='agency'&&['es-mode','es-asking','es-agencyRate'].includes(id))cb.checked=!disabled;
   if(k==='management'&&['es-agent','es-managementRate'].includes(id))cb.checked=!disabled;
   if(annual&&id==='es-'+(k==='condo'?'condoRate':'taxRate')&&!disabled)cb.checked=true;
   const proposal=estimateLocked(d,k)?sourceFormat(k,p[k])+' · justifié':b.value==null?'Indisponible':k==='management'?pct(b.value)+' · '+cash(b.monthly)+'/mois':eur(b.value,annual||Number.isInteger(b.value)?0:2)+(annual?'/an':'');
   $('es-new-'+k).textContent=proposal;
   let summary=annual&&b.low!=null&&b.high!=null&&b.high>b.low?'Repères de '+eur(b.low)+' à '+eur(b.high)+' par an. ':'';
   if(k==='agency'&&!disabled)summary='Vendeur '+cash(b.price)+' · Achat avec agence '+cash(b.total)+'. ';
   if(k==='condo'&&!disabled)summary+='À ta charge, hors vacance · '+cash(l.recoveryMode==='provision'?b.value/12-l.provision:b.value*(1-p.recovery/100)/12)+'/mois.';
   const info=$('es-info-'+k);
   if(estimateLocked(d,k)){
    const src=l.sources[k];
    info.innerHTML='<p>'+safe(src?.detail||issues[k])+'</p>'+
     (src?.url?'<div class="esRefs">'+escRef({url:src.url,label:'Voir la source'})+'</div>':'');
    continue;
   }
   const before=info.querySelector('details')?.open;
   info.innerHTML=(summary?'<p>'+summary+'</p>':'')+(issues[k]?'<p class="esAlert">'+safe(issues[k])+'</p>':'')+
    (b.value==null?'<p>'+safe(b.detail)+'</p>':'<details '+(before?'open':'')+'><summary>Calcul et sources</summary><p>'+safe(b.detail)+'</p><div class="esRefs">'+(b.refs||[]).map(escRef).join('')+'</div></details>');
  }
  const count=form.querySelectorAll('input[type=checkbox]:checked:enabled').length;
  $('esCount').textContent=count?count+' poste'+(count>1?'s':'')+' sélectionné'+(count>1?'s':''):'Montants conservés';
 }
 form.oninput=redraw;
 form.onsubmit=e=>{
  e.preventDefault();
  const {given,options,q,issues}=compute();
  const on=k=>$('use-'+k).checked&&q[k].value!=null&&!issues[k];
  for(const k of ['town',areaKey])if(given[k]!==l[k]){
   l[k]=given[k];
   if(l[k])l.quality[k]='estimated';else delete l.quality[k];
  }
  options.auto=['propertyTax','condo'].filter(k=>on(k)||(q[k].value==null&&opts.auto.includes(k)&&Listing.provenance(l,p,k).state==='missing'));
  if(!on('agency')){
   const initial=estimateConfig(d.estimation);
   options.agencyMode=initial.agencyMode;options.agencyRate=initial.agencyRate;
   if(initial.asking==null)delete options.asking;else options.asking=initial.asking;
  }
  d.estimation=options;
  estimateFollow(d);
  if(on('agency')){
   const b=q.agency,old=p.price,previousFee=p.agency;
   if(b.price!==old){
    const changed=E.atPrice(p,b.price);
    if(!changed.prorata)delete p.prorata;
    Object.assign(p,changed);
    if(!p.rules.linked&&p.rules.market===old)p.rules.market=b.price;
    // Conserver l'ancien montant pour l'explication de la ventilation.
    p.price=old;p.agency=previousFee;
    estimateWrite(d,'price',b.price,b.detail,b.refs);
   }
   if(p.prorata)delete p.prorata.agency;
   estimateWrite(d,'agency',b.value,b.detail,b.refs);
   p.rules.indexedAgency=options.agencyMode!=='seller';
   E.sync(p);
  }
  if(on('management'))estimateWrite(d,'management',q.management.value,q.management.detail,q.management.refs);
  for(const cb of form.querySelectorAll('[data-extra]:checked:enabled')){
   const k=cb.dataset.extra;
   estimateWrite(d,k,+cb.value,'Hypothèse commune aux simulations du catalogue. Vérifie le montant réel.');
   if(k==='maintenance')p.maintenancePaid=true;
  }
  $('dialog').close();render();save();toast('Fiche et estimations enregistrées.');
 };
 redraw();
 if(knownTown&&!compute().q.propertyTax.value)$('esRates').open=true;
}
