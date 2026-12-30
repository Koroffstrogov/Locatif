// Origine des valeurs et ventilation de l'annonce. Ces formulaires travaillent
// sur une copie locale jusqu'à validation, sans toucher à la projection en cours.
const listingNames={...names,rentCC:'Loyer charges comprises',provision:'Provisions du locataire'};
function sourceLabel(key,state){
 return 'Origine · '+listingNames[key]+' · '+Listing.states[state];
}
function sourceTag(key){
 if(!listingNames[key]||key==='budget')return '';
 const {state}=Listing.provenance(d.listing,p,key);
 return btn('source:'+key,Listing.states[state],'','srcTag '+state,sourceLabel(key,state));
}
function sourceFormat(k,v){
 if(v==null)return 'Non renseigné';
 return v.toLocaleString('fr-FR',{maximumFractionDigits:k==='recovery'?2:4})+' '+(units[k]||(['rentCC','provision'].includes(k)?'€/mois':'€'));
}
function rentalPremium(){
 return v3Regime===2||v3Regime===3?d.furnished?.premium||0:0;
}
function furnishedRentInfo(base){
 const extra=rentalPremium();
 if(!extra)return '';
 const label=extra<0?' − ':' + ';
 return '<div class="rtPreview"><span>Base '+cash(base)+' HC'+label+cash(Math.abs(extra))+' en meublé</span>'+
  '<strong>Scénario meublé · '+cash(base+extra)+' HC/mois</strong></div>';
}
function sourceRule(k){
 const l=d.listing;
 if(k==='rent')return cash(Listing.value(l,p,'rentCC'))+' charges comprises − '+cash(l.provision)+' de provisions.';
 if(k==='rentCC')return cash(p.rent)+' hors charges + '+cash(l.provision)+' de provisions.';
 if(k==='recovery')return cash(l.provision)+' × 12 mois ÷ '+cash(p.condo)+' de copropriété annuelle. Cette estimation suppose les provisions entièrement récupérables.';
 if(k==='insurance')return 'Assurance calculée sur le capital initial au taux annuel de '+pct(p.rules.coverRate)+'.';
 if(k==='notary')return 'Frais calculés selon les paramètres d’acquisition du projet.';
 return '';
}
function sourceEdit(key){
 const l=d.listing;
 const {state,src,v,auto,changed}=Listing.provenance(l,p,key);
 const value=auto&&key==='insurance'?r.insurance:v;
 const baseline=src?.original;
 const modified=baseline!=null&&value!=null&&Math.abs(value-baseline)>.000001;
 const url=src?.url||'';
 show('Origine du montant',`<form id="sourceForm" class="srcForm">
  <div class="srcCurrent"><span>${safe(listingNames[key])}</span><b>${sourceFormat(key,value)}</b></div>
  ${key==='rent'||key==='rentCC'?furnishedRentInfo(p.rent):''}
  ${modified?'<p class="srcDelta">Valeur initiale · <b>'+sourceFormat(key,baseline)+'</b> '+(changed&&!auto?'Un montant modifié reste estimé jusqu’à vérification.':'')+'</p>':''}
  ${auto?'<p class="srcRule">'+sourceRule(key)+'</p>':''}
  <label>Fiabilité de la valeur utilisée${choice('Fiabilité',Listing.states,state,'','id="sourceState"'+(auto||v===null?' disabled':''))}</label>
  <p class="srcHelp" id="sourceHelp"></p>
  <label>${modified?'Source initiale ou nouvelle méthode':'Source ou méthode de calcul'}<textarea id="sourceDetail" maxlength="450" rows="3" placeholder="Ex. avis de taxe foncière, bail ou estimation au m²">${safe(src?.detail)}</textarea></label>
  <label>Lien de la source <input type="url" id="sourceUrl" maxlength="1500" placeholder="https://…" value="${safe(url)}"></label>
  <div class="srcLinks">${url?'<a href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">Consulter la source ↗</a>':''}
   ${l.url?'<button type="button" class="link" id="sourceFromListing">Utiliser l’annonce du bien</button>':''}</div>
  <label>Date du relevé<input type="date" id="sourceDate" value="${safe(src?.date)}" max="9999-12-31"></label>
  <div class="actions">${btn('close','Annuler')}<button type="submit" class="btn primary">Enregistrer</button></div>
 </form>`);
 const help={confirmed:'Montant relevé dans l’annonce, le bail ou un justificatif.',calculated:'Montant obtenu à partir d’autres données.',estimated:'Hypothèse de simulation à vérifier. Les anciens projets sans source sont classés ici.',missing:'Information à demander. Le montant affiché reste utilisé dans les calculs.'};
 const sync=()=>$('sourceHelp').textContent=help[$('sourceState').value];
 $('sourceState').onchange=sync;sync();
 const link=$('sourceUrl');
 link.oninput=()=>link.setCustomValidity('');
 if($('sourceFromListing'))$('sourceFromListing').onclick=()=>{link.value=l.url;link.setCustomValidity('');if(l.seen)$('sourceDate').value=l.seen};
 $('sourceForm').onsubmit=e=>{
  e.preventDefault();
  if(link.value&&!Listing.url(link.value)){link.setCustomValidity('Indique un lien http ou https valide.');link.reportValidity();return}
  if($('sourceState').value!==state)stopEstimate(d,key);
  l.sources[key]={state:$('sourceState').value,detail:$('sourceDetail').value.trim(),url:Listing.url(link.value),date:Listing.date($('sourceDate').value),original:baseline??value,at:value};
  $('dialog').close();save();refreshListing();
 };
}
function rentalSummary(){
 const l=d.listing,y=r.years[0];
 const premium=rentalPremium();
 const breakdown=l.provision===null?'':`<div class="rtEquation">
  <div><span>${premium?'Base CC':'Charges comprises'}</span><strong>${cash(Listing.value(l,p,'rentCC'))}</strong>${sourceTag('rentCC')}</div>
  <div><span>Provisions</span><strong>− ${cash(l.provision)}</strong>${sourceTag('provision')}</div>
  <div><span>${premium?'Base HC':'Hors charges'}</span><strong>${cash(p.rent)}</strong></div></div>`;
  const owner=y&&Number.isFinite(y.condo)?cash(y.condo/12):'—';
 const tied=l.recoveryMode==='provision';
 return `<div class="rtSummary">
  <div class="rtHead">${btn('rental','Loyer CC et provisions','edit','link')}</div>
  ${breakdown}
  ${furnishedRentInfo(p.rent)}
  <div class="rtNet"><span>Copropriété à ta charge</span><strong>${owner}/mois</strong></div>
  <small>An 1 · ${p.rules.vacantCondo?'Vacance incluse':'Sans correction de vacance'}${tied?' · Part liée aux provisions':''}</small>
 </div>`;
}
function refreshListing(){
 if($('estimateBar'))$('estimateBar').innerHTML=estimateBar();
 if($('listingSummary'))$('listingSummary').innerHTML=ficheSummary(d,true);
 if($('rentalSummary'))$('rentalSummary').innerHTML=rentalSummary();
 for(const el of all('#page [data-act^="source:"]')){
  const key=el.dataset.act.split(':')[1],state=Listing.provenance(d.listing,p,key).state;
  if(el.classList.contains(state))continue;
  el.className='srcTag '+state;el.textContent=Listing.states[state];
  el.title=sourceLabel(key,state);el.setAttribute('aria-label',el.title);
 }
 const recovery=document.querySelector('[data-key="recovery"]');
 if(recovery&&recovery!==document.activeElement)recovery.value=+p.recovery.toFixed(2);
 const condo=document.querySelector('[data-key="condo"]');
 if(condo)condo.min=d.listing.recoveryMode==='provision'?Math.max(.01,+(d.listing.provision*12).toFixed(2)):0;
}
function rentalForm(){
 chargePlayer?.pause();
 const l=d.listing;
 const cc=l.mode==='cc';
 const initial=k=>Listing.provenance(l,p,k);
 const amount=cc?Listing.value(l,p,'rentCC'):p.rent;
 const entry=(id,label,v,unit,step='0.01',max=1e8)=>`<label class="rtEntry"><span id="${id}Label">${label}</span>
  <span class="editor"><input type="number" id="${id}" min="0" max="${max}" step="${step}" inputmode="decimal" ${id==='rtProvision'?'':'required'} value="${v??''}" placeholder="Inconnu"><span class="unit">${unit}</span></span></label>`;
 const source=(id,k)=>choice('Origine · '+listingNames[k],Listing.states,initial(k).state,'rtSource','id="'+id+'"');
 show('Loyer et copropriété',`<form id="rentalForm">
  <h3>${rentalPremium()?'Le loyer de base avant ajustement meublé':'Le loyer dans l’annonce'}</h3>
  <div class="rtSwitch">${['hc','cc'].map((m,i)=>'<label><input type="radio" name="rentMode" value="'+m+'" '+(l.mode===m?'checked':'')+'><span>'+['Hors charges','Charges comprises'][i]+'</span></label>').join('')}</div>
  <div class="rtGrid">
   <div>${entry('rtAmount',cc?'Loyer CC':'Loyer HC',amount,'€/mois','any',2e8)}${source('rtAmountSource',cc?'rentCC':'rent')}</div>
   <div>${entry('rtProvision','Provisions',l.provision,'€/mois')}${source('rtProvisionSource','provision')}</div>
  </div>
  <div id="rtRentResult" class="rtPreview" aria-live="polite"></div>
  ${rentalPremium()?'<div id="rtFurnished"></div>':''}
  <h3>Le budget du syndic</h3>
  <div class="rtGrid">
   <div>${entry('rtCondo','Copropriété totale',p.condo,'€/an','any')}${source('rtCondoSource','condo')}</div>
   <div>${entry('rtRecovery','Part récupérable',+p.recovery.toFixed(2),'%','any',100)}${source('rtRecoverySource','recovery')}</div>
  </div>
  <label class="rtCheck"><input id="rtLinked" type="checkbox" ${l.recoveryMode==='provision'?'checked':''}><span>Estimer la part récupérable à partir des provisions</span></label>
  <p class="srcHelp">Coche uniquement si les provisions couvrent les charges récupérables de copropriété. Sinon, saisis la part indiquée par le syndic.</p>
  <div id="rtOwnerResult" class="rtPreview" aria-live="polite"></div>
  <p id="rtError" role="alert"></p>
  <div class="actions">${btn('close','Annuler')}<button id="rtApply" class="btn primary" type="submit">Appliquer</button></div>
 </form>`);
 const form=$('rentalForm'),linked=$('rtLinked');
 const read=id=>$(id).value===''?null:$(id).valueAsNumber;
 const mode=()=>form.elements.rentMode.value;
 // Le pourcentage affiché est arrondi. Le taux du moteur reste exact jusqu'à une saisie.
 let oldMode=mode(),manual=p.recovery;
 const values=()=>({mode:mode(),amount:read('rtAmount'),provision:read('rtProvision'),condo:read('rtCondo'),recoveryMode:linked.checked?'provision':'manual',recovery:manual});
 const priceKey=()=>mode()==='cc'?'rentCC':'rent';
 function syncSource(id,k,v){
  const origin=initial(k);
  $(id).value=v==null?'missing':origin.v===v?origin.state:'estimated';
 }
 function preview(e){
  const target=e?.target?.id;
  if(mode()!==oldMode){
   const amount=read('rtAmount'),prov=read('rtProvision');
   if(amount!==null&&prov!==null){
    const converted=mode()==='cc'?amount+prov:amount-prov;
    $('rtAmount').value=converted>=0?+converted.toFixed(2):'';
   }
   $('rtAmountLabel').textContent=mode()==='cc'?'Loyer CC':'Loyer HC';
   oldMode=mode();
   $('rtAmountSource').setAttribute('aria-label','Origine · '+listingNames[priceKey()]);
   syncSource('rtAmountSource',priceKey(),read('rtAmount'));
  }
  if(target==='rtRecovery')manual=read('rtRecovery');
  if(target==='rtLinked'&&!linked.checked){
   $('rtRecovery').value=manual===null?'':+manual.toFixed(2);
   syncSource('rtRecoverySource','recovery',manual);
   if(l.recoveryMode==='provision')$('rtRecoverySource').value='estimated';
  }
  for(const [id,key] of [['rtAmount',priceKey()],['rtProvision','provision'],['rtCondo','condo'],['rtRecovery','recovery']])
   if(target===id)syncSource(id+'Source',key,read(id));
  $('rtProvisionSource').disabled=read('rtProvision')===null;
  $('rtRecovery').disabled=$('rtRecoverySource').disabled=linked.checked;
  if(linked.checked){
   const estimated=['rtProvisionSource','rtCondoSource'].some(id=>['missing','estimated'].includes($(id).value));
   $('rtRecoverySource').value=estimated?'estimated':'calculated';$('rtRecovery').value='';
  }
  $('rtError').textContent='';$('rtRentResult').innerHTML='';$('rtOwnerResult').innerHTML='';
  if($('rtFurnished'))$('rtFurnished').innerHTML='';
  try{
   const v=values();
   const base=Listing.calculate({...v,condo:0,recovery:0,recoveryMode:'manual'});
   if($('rtFurnished'))$('rtFurnished').innerHTML=furnishedRentInfo(base.rent);
   $('rtRentResult').innerHTML=(base.cc==null?'Provisions inconnues':cash(base.cc)+' CC − '+cash(v.provision))+'<strong>'+(base.cc==null?'':'= ')+cash(base.rent)+' HC / mois</strong>';
   const result=Listing.calculate(v);
   if(linked.checked)$('rtRecovery').value=+result.recovery.toFixed(2);
   const occupancy=p.rules.vacantCondo&&p.vacancy?' Avec '+pct(p.vacancy)+' de vacance, il reste '+cash((result.owner+result.recoverable*p.vacancy/100)/12)+' par mois à ta charge.':'';
   $('rtOwnerResult').innerHTML='<span>'+cash(v.condo)+' − '+cash(result.recoverable)+' récupérables</span><strong>'+cash(result.owner)+' / an à ta charge</strong><small>À occupation complète, soit '+cash(result.owner/12)+' par mois.'+(p.fiscal21?.copro?' Les appels de fonds détaillés sont prioritaires.':occupancy)+'</small>';
   $('rtApply').disabled=false;
   return result;
  }catch(err){
   $('rtError').textContent=err.message;$('rtApply').disabled=true;return null;
  }
 }
 form.oninput=preview;
 form.onsubmit=e=>{
  e.preventDefault();
  const result=preview();if(!result)return;
  const v=values();
  const record=(k,id,value)=>{
   const src=l.sources[k],state=$(id).value;
   if(initial(k).state===state&&initial(k).v===value)return;
   l.sources[k]={state,original:src?.original??value,at:value,detail:src?.detail||'',date:src?.date||'',url:src?.url||''};
  };
  record(priceKey(),'rtAmountSource',v.amount);
  record('provision','rtProvisionSource',v.provision);
  if(p.condo!==v.condo||initial('condo').state!==$('rtCondoSource').value)stopEstimate(d,'condo');
  record('condo','rtCondoSource',v.condo);
  if(!linked.checked)record('recovery','rtRecoverySource',result.recovery);
  Object.assign(l,{mode:v.mode,provision:v.provision,recoveryMode:v.recoveryMode});
  Object.assign(p,{rent:result.rent,condo:v.condo,recovery:result.recovery});
  $('dialog').close();render();save();
 };
 preview();
}
