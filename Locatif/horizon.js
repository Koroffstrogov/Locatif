// Une seule date de sortie, indépendante de la dernière échéance de prêt.
const yearsLabel=n=>n+(n===1?' an':' ans');
function studyProjection(params=p){return E.run(params,d.sale.selected)}
function changeHorizon(n){
 if(!Resale.validYear(n))return;
 d.sale.selected=n;demoTax=false;render();save();
}
function holdBar(){
 if(['projects','info'].includes(view))return '';
 const n=r.horizon,start=p.plan?.start||2026,end=start+n-1,projection=view==='sci'&&d.sciLoan?E.run(sciProject(),n):r,loan=projection.term,last=projection.years.at(-1);
 let taxText=view==='study'?'Direct · impôts locatifs':'Impôts locatifs',taxAmount=r.totalTax;
 if(view==='sci'){
  taxText='IS hors vente';
  try{taxAmount=Sci.compare(sciProject(),d.sci,d.sale).sets[scMode].annual.slice(0,n).reduce((s,y)=>s+y.is,0)}catch{taxAmount=NaN}
 }
 const length=Array.from({length:30},(_,i)=>i+1);
 const options=length.map(j=>'<option value="'+j+'" '+(n===j?'selected':'')+'>'+yearsLabel(j)+' · '+(start+j-1)+'</option>').join('');
 const before=n<loan,after=n>loan,valid=!projection.errors.length;
 const status=before?'Vente avant le terme':after?yearsLabel(n-loan)+' sans crédit':'Vente à la fin du prêt';
 return `<div class="hold20">
 <label><span>Durée de détention</span><select id="holdYears" aria-label="Durée de détention" class="select">${options}</select></label>
 <div><span>${view==='sci'?'Crédit SCI':'Crédit'} · ${yearsLabel(loan)}</span><b>${projection.principal?status:'Achat sans emprunt'}</b></div>
 <div><span>Capital dû à la vente</span><b id="holdBalance">${valid?cash(last.balance):'—'}</b></div>
 <div><span>${taxText} · ${yearsLabel(n)}</span><b id="holdTaxes">${valid&&Number.isFinite(taxAmount)?cash(taxAmount):'—'}</b></div>
 </div>`;
}
function marketBox(){
 const fixed=!p.rules.linked;
 const data=Resale.market(p);
 return `<div class="market20">
 <div class="between"><b>Valeur de marché</b><span id="marketLabel">${cash(data)}</span></div>
 <div class="marketModes">${btn('marketMode:fixed','Négocier ce bien','','btn '+(fixed?'active':''))}${btn('marketMode:linked','Suivre le prix d’achat','','btn '+(fixed?'':'active'))}</div>
 ${fixed?`<label class="marketField">Valeur actuelle (€)<input type="number" step="any" min="0.01" max="100000000" required id="marketValue" value="${data||''}"></label>`:''}
 <p class="note">${fixed?'Une baisse du prix d’achat conserve la valeur de marché.':'La valeur de revente part du prix d’achat.'}</p>
 </div>`;
}
function growthSlide(){
 const g=d.sale.growth;
 return `<label class="slide growth20"><span class="between">Évolution du prix par an<output id="growthText" class="money">${invRate(g)}</output></span><input type="range" min="${Math.min(g,-5)}" max="${Math.max(g,5)}" step="any" value="${g}" id="growthQuick" aria-label="Évolution annuelle du prix"></label>
 <div class="growthFoot"><span>−5 %</span>${btn('go:sale','Détail de la revente','','link')}<span>+5 %</span></div>`;
}
function setProjectInput(k,v){
 if(p[k]!==v)stopEstimate(d,k);
 if(k==='price'){
  const q=E.atPrice(p,v);
  if(!q.prorata)delete p.prorata;
  Object.assign(p,q);
  for(const name of ['fees','agency','notary']){
   const el=document.querySelector('[data-key="'+name+'"]');
   if(el&&el.valueAsNumber!==p[name])el.value=p[name];
  }
 }else{
  if(p.prorata)delete p.prorata[k];
  p[k]=v;
  if(k==='rent')d.listing.mode='hc';
  if(k==='recovery')d.listing.recoveryMode='manual';
  if(k==='condo'&&d.listing.recoveryMode==='provision'){
   p.recovery=Math.min(100,d.listing.provision*1200/v);
  }
 }
}
function priceExtras(){
 if($('marketLabel'))$('marketLabel').textContent=cash(Resale.market(p));
 const s=$('growthQuick');
 if(s){
  s.value=d.sale.growth;
  $('growthText').textContent=invRate(d.sale.growth);
  s.setAttribute('aria-valuetext',invRate(d.sale.growth));
  s.style.setProperty('--progress',100*(d.sale.growth-Number(s.min))/(Number(s.max)-Number(s.min))+'%');
  const limits=s.parentElement.nextElementSibling;
  limits.firstElementChild.textContent=invRate(+s.min);
  limits.lastElementChild.textContent=invRate(+s.max);
 }
}
function priceMode(mode){
 if(mode==='fixed'){
  if(p.price<=0&&!p.rules.market)return toast('Saisis d’abord le prix du bien.');
  p.rules.market=Resale.market(p);p.rules.linked=false;
 }else{p.rules.linked=true;p.rules.market=0}
 render();save();
}
function backupRules(item){
 // Les essais de V1.9 restent récupérables, sans écraser les paramètres communs.
 const prev=item.deal;
 if(Deal.valid(prev)){
  const normal=Deal.defaults(item);
  if(!item.independent&&Object.keys(normal).some(k=>prev[k]!==normal[k]))item.savedTrial={...prev};
  if(!item.independent)item.deal=normal;
 }
}
function newListing(){
 const x=personalItem(),q=x.p;
 x.listing=Listing.empty();
 Object.assign(q,{price:0,agency:0,notary:0,fees:0,down:0,insurance:0,rent:0,vacancy:0,gli:0,pno:0,propertyTax:0,condo:0,recovery:0,maintenance:0});
 // Copie du foyer sans référence mutable, sans notes privées ni prix ou impôts de revente.
 for(const k of ['preset','house','priorProfile']){
  if(p[k])q[k]=clone(p[k]);else delete q[k];
 }
 if(p.fiscal21){
  const f=E.fiscalConfig(p.fiscal21);q.fiscal21={...f,copro:false,opening:0,calls:[],jobs:[],except:false};q.otherRent=p.otherRent;
  for(const k of ['priorLoss','yearsLeft','lossLimit'])q.rules[k]=p.rules[k];
 }
 q.plan={...E.plan(p.plan),events:{}};q.tmi=p.tmi;q.social=p.social;q.rate=p.rate;q.term=p.term;
 q.deed=E.deed({area:p.deed?.area||'38'});
 q.rules.linked=true;
 x.sale.selected=d.sale.selected;x.investRate=d.investRate;x.budget=d.budget;x.metric=d.metric;
 E.sync(q);return x;
}
function adjustQuote(){
 const offer=E.balancedQuote(p);if(!offer)return;
 const x=duplicate(d,'Apport ajusté');
 x.p.quotes=[...(x.p.quotes||[]),offer];
 x.p.offer=E.offers.length+x.p.quotes.length-1;x.p.mode='offer';
 add(x,'acq');toast('Copie équilibrée avec un apport de '+cash(offer.down)+'. Offre initiale conservée.');
}
function reconciliation(){
 const proposal=E.balancedQuote(p);
 if(!proposal)return '';
 return `<div class="fit20"><b>Écart de financement de ${signed(r.gap)}</b><p>Le montant emprunté et les échéances restent identiques. Une copie portera l’apport de ${cash(r.down)} à ${cash(proposal.down)}.</p>${btn('balanceQuote','Créer une copie équilibrée','copy','btn primary')}</div>`;
}
function alertIncome(){
 const stages=E.pendingIncome(p);if(!stages.length)return '';
 const src=p.preset||p.priorProfile;
 const partial=!p.preset;
 const label=partial?'Revenu à confirmer pour les périodes commençant en '+stages.map(i=>(p.plan?.start||2026)+i-1).join(', ')+'.':'RFR de '+eur(src.rfr)+' utilisé comme revenu imposable.';
 return '<div class="hint19">Estimation provisoire · '+label+' '+btn(partial?'hhEdit:'+stages[0]:'localFamily','Préciser le revenu','','link')+'</div>';
}
document.addEventListener('change',e=>{
 if(e.target.id==='holdYears')changeHorizon(+e.target.value);
});
document.addEventListener('input',e=>{
 const a=e.target;
 if(a.id==='marketValue'&&a.validity.valid){p.rules.market=a.valueAsNumber;refresh()}
 if(a.id==='growthQuick'){d.sale.growth=Math.round(a.valueAsNumber*10)/10;refresh()}
});
document.addEventListener('focusout',e=>{
 const a=e.target;
 if(a.id==='marketValue'&&!a.validity.valid){a.value=Resale.market(p)||'';toast('Valeur précédente conservée.')}
});
document.addEventListener('keydown',e=>{
 const el=e.target,k=el.dataset?.slide;
 if(!k&&!['growthQuick','fundSlider'].includes(el.id))return;
 const inc=({ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1})[e.key];if(!inc)return;
 e.preventDefault();
 const next=el.valueAsNumber+inc*Number(el.dataset.jump||.1);
 el.value=Math.min(+el.max,Math.max(+el.min,Number(next.toFixed(8))));
 el.dispatchEvent(new Event('input',{bubbles:true}));
});
