// Accueil de la simulation. Les champs du bien utilisent le circuit de saisie
// commun aux écrans détaillés. Seule la période consultée reste locale à la vue.
let homeYear=1,homeData=null,homeQuote=null,homeTimer,homeSurplus=false;
function homeCancel(){
 clearTimeout(homeTimer);
 homeQuote=null;
 homeData=null;
}
function homeReset(){
 homeCancel();
 homeYear=1;
 homeSurplus=false;
}
function homeField(k,title=names[k]){
 const [min,max]=limits[k]||[0,1e8];
 const value=p[k];
 return `<label class="hmField">${title}<span><input aria-label="${title}" type="number" step="${k==='term'?1:'any'}" inputmode="${k==='term'?'numeric':'decimal'}" required min="${min}" max="${max}" data-key="${k}" value="${value}"><small>${units[k]||'€'}</small></span></label>`;
}
function homeInputs(){
 const separate=v3Regime>=4&&d.sciLoan;
 const fixed=!separate&&p.mode==='offer';
 const custom=separate||fixed;
 const credit=custom?`<div class="hmFull hmCustom">${separate?btn('sc-edit','Prêt propre à la SCI','bank','link'):btn('go:acq','Offre bancaire fixe','bank','link')}<span id="homeLoan"></span></div>`:
  homeField('down','Apport')+homeField('term')+homeField('rate','Taux du prêt')+
  (p.rules.indexedCover?`<div class="hmAuto">Assurance indexée${btn('go:rules','<span id="homeInsurance"></span>','edit','link')}</div>`:homeField('insurance','Assurance'));
 return `<section class="hmCard hmInputs">
  <div class="hmHead"><h2>Mon bien</h2>${btn('go:project','Tous les réglages','settings','link')}</div>
  <div class="hmGrid">
   ${homeField('price')}${homeField('rent',v3Regime===2||v3Regime===3?'Loyer de base HC':'Loyer hors charges')}
   ${credit}
  </div>
  <details id="homeDetails"><summary>Frais, travaux et charges${ic('chev')}</summary>
   <div class="hmGrid">
    ${homeField('agency','Agence')}${p.deed?.auto?`<div class="hmAuto">Notaire estimé${btn('go:acq','<span id="deedTotal">'+cash(p.notary)+'</span>','edit','link')}</div>`:homeField('notary')}
    ${homeField('works')}${custom?'':homeField('fees','Frais de prêt')}
    ${homeField('propertyTax','Taxe foncière')}${homeField('vacancy','Vacance')}
    ${homeField('condo','Copropriété')}${homeField('recovery','Part récupérable')}
    ${homeField('maintenance','Entretien')}${homeField('pno','Assurance PNO')}
    ${homeField('gli','Loyers impayés')}${homeField('management','Gestion locative')}
    ${homeField('rentGrowth','Hausse du loyer')}${homeField('costGrowth','Hausse des charges')}
   </div>
   <div class="hmHead">${btn('go:acq','Achat et crédit','bank','link')}${btn('go:ope','Location','home','link')}</div>
  </details>
 </section>`;
}
function homeBudget(){
 if(d.budget!==0)homeSurplus=d.budget<0;
 const options={mean:'En moyenne sur le prêt',first:'Moyenne de la première année',peak:'Moyenne de l’année la plus coûteuse',month:'Chaque mois, travaux compris'};
 return `<section class="hmCard hmGoal">
  <div class="hmHead"><h2>Prix à négocier</h2>${btn('homeHelp','','help','hmHelp','Comment est calculé ce prix ?')}</div>
  <div class="hmBudget">
   ${choice('Objectif mensuel',{max:'Je peux ajouter',min:'Je veux dégager'},homeSurplus?'min':'max','','id="homeDirection"')}
   <label class="hmField"><span><input type="number" required aria-label="Objectif en euros par mois" inputmode="decimal" min="0" max="100000" step="any" id="homeLimit" value="${abs(d.budget)}"><small>€/mois</small></span></label>
  </div>
  ${choice('Période de mon objectif',options,d.metric,'','id="homeMetric"')}
  <div id="homeOffer" aria-live="polite"></div>
 </section>`;
}
function homePage(){
 return `<div class="hmLayout">
   <div class="hmLeft">${homeInputs()}${homeBudget()}</div>
   <div class="hmRight" id="homeResults"></div>
 </div>`;
}
function homePrice(){
 if(!homeData)return;
 const a=homeData;
 const el=$('homeOffer');
 if(a.p.mode==='offer'){
  el.innerHTML='<p>Le prix est lié à une offre bancaire fixe. Pour le faire varier, utilise un prêt simulé.</p>'+btn('simulate','Créer une copie au taux équivalent','copy','hmTry');
  return;
 }
 try{
  homeQuote=Accueil.ceiling(a,d,v3Regime);
  const {price,current,error}=homeQuote;
  const cost=current<-.005?'d’excédent':d.budget<0?'de déficit':'à ajouter';
  const period={mean:'En moyenne',first:'La première année',peak:'L’année la plus coûteuse',month:'Le mois le plus coûteux'}[d.metric];
  const today=`<p>${period} au prix saisi, <b>${cash(abs(current))}${d.metric==='month'?'':'/mois'}</b> ${cost}.</p>`;
  if(error){
   el.innerHTML='<p>'+safe(error)+'</p>'+today;
   return;
  }
  const discount=p.price-price;
  const reduction=discount>.004?`Baisse de <b>${eur(discount,Number.isInteger(discount)?0:2)}</b> (${pct(discount*100/p.price,1)})`:'Le prix saisi respecte ton objectif.';
  el.innerHTML=`<div class="hmQuote"><strong>${eur(price)}</strong><span>net vendeur<br>maximum</span></div>
   <div class="hmDiscount">${reduction}</div>${today}
   ${discount>.004?btn('homeTry','Tester ce prix sur une copie','copy','hmTry'):''}`;
 }catch(e){el.textContent=e.message}
}
function homeSchedule(immediate=false){
 clearTimeout(homeTimer);
 homeQuote=null;
 if(!homeData)return;
 if(immediate)homePrice();
 else{
  $('homeOffer').innerHTML='<p>Calcul du prix…</p>';
  homeTimer=setTimeout(homePrice,125);
 }
}
function homeGoalChange(el){
 if(el.id==='homeLimit'&&!el.validity.valid)return;
 if(el.id==='homeDirection')homeSurplus=el.value==='min';
 if(el.id==='homeMetric')d.metric=el.value;
 d.budget=(homeSurplus?-1:1)*abs(el.id==='homeLimit'?el.valueAsNumber:d.budget);
 save();
 homeSchedule(el.id!=='homeLimit');
}
function homeHelp(){
 const a=homeData;
 const length=a?yearsLabel(a.proj.budgetYears):'du prêt';
 show('Quel prix correspond à mon objectif ?',`<div class="vManual">
  <p>Le prix affiché est le plafond <b>net vendeur</b> pour ton objectif mensuel. Le simulateur recalcule le prêt, les frais liés au prix et les impôts à chaque essai. Les autres paramètres restent fixés.</p>
  <h3>Je peux ajouter</h3><p>Le calcul additionne les versements nécessaires quand les loyers ne suffisent pas. Avec une limite de 0 €, le projet doit se financer sans complément mensuel. L’apport de départ reste à part.</p>
  <h3>Je veux dégager</h3><p>Indique un montant positif. Les excédents compensent ici les mois déficitaires sur la période choisie.${a?.sci?' En SCI, seuls les remboursements et distributions nets reçus par les associés en fin d’année comptent face aux avances. L’argent conservé dans la société reste dans la société.':''}</p>
  <h3>Période de calcul</h3><p>La moyenne porte sur la durée du prêt avant la vente${a?' ('+length+')':''}. Tu peux aussi exiger que le montant soit respecté en moyenne la première année, en moyenne chaque année ou chaque mois séparément. La revente est exclue de cet objectif.</p>
  <p>Le plafond dépend des hypothèses saisies. Il ne donne ni la valeur de marché du bien ni une garantie de financement.${a&&E.pendingIncome(a.p).length?' Le revenu imposable du foyer reste à confirmer.':''}</p>
  ${btn('go:opt','Autres objectifs','target','link')}
 </div>`);
}

function homeNumbers(y,total=false){
 const amounts=[['Entrées',y.income,'in'],['Sorties',y.out,'out'],['Solde',y.net,'net']];
 return `<div class="hmNumbers ${total?'hmTotals':''}">${amounts.map(([label,value,key])=>
  `<div class="hmNumber hm-${key}"><span>${label}</span><strong class="${key==='net'?(value<-.005?'hmMinus':'hmPlus'):''}" title="${cash(value)}">${key==='net'&&value>=.5?'+':''}${eur(value)}</strong>${total?'':'<small>'+(key==='net'&&value>=.06?'+':'')+eur(value/12,2)+' / mois</small>'}</div>`
 ).join('')}</div>`;
}
function homeGraph(a){
 const {years}=a, n=years.length;
 const max=Math.max(1,...years.map(y=>Math.max(y.income,y.out)));
 const base=10**Math.floor(Math.log10(max/3));
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*base*3>=max)*base,top=step*3;
 const tick=x=>x>=1e6?num(x/1e6,Number.isInteger(x/1e6)?0:1)+' M€':x>=1000?num(x/1000,Number.isInteger(x/1000)?0:1)+' k€':eur(x);
 const gap=n>16?5:n>9?3:n>6?2:1;
 return `<div class="hmChart" role="group" aria-label="Entrées et sorties par an. Sélectionne une année pour le détail.">
  <div class="hmAxis" aria-hidden="true">${[3,2,1,0].map(i=>'<span>'+tick(step*i)+'</span>').join('')}</div>
  <div class="hmPlot" style="--hm-n:${n}">
   ${years.map(y=>{
    const label=(y.n-1)%gap===0&&n-y.n>=gap*.67||y.n===n;
    const desc=y.date+' · entrées '+cash(y.income)+' · sorties '+cash(y.out)+' · solde '+signed(y.net);
    return `<button type="button" class="hmBar" aria-label="${desc}" aria-pressed="${y.n===homeYear}" data-act="homeYear:${y.n}">
     <i style="height:${100*y.income/top}%"></i><i style="height:${100*y.out/top}%"></i>
     ${label?'<small>'+y.date+'</small>':''}
     <span class="hmTip" aria-hidden="true" style="--hm-offset:${(y.n-.5)/n*100}%"><b>${y.date}</b>Entrées ${eur(y.income)}<br>Sorties ${eur(y.out)}<br>Solde ${eur(y.net)}</span>
    </button>`;
   }).join('')}
  </div>
 </div>`;
}
function homeYearDetail(a){
 const y=a.years[homeYear-1];
 const text=a.sci?'Les associés avancent '+cash(y.paid)+' sur l’année. La SCI utilise aussi sa propre trésorerie.':
  'Tu ajoutes '+cash(y.paid)+' pour les mois déficitaires. Le solde annuel tient aussi compte des mois excédentaires.';
 const note=y.paid-Math.max(0,-y.net);
 return `<div class="hmHead">
  ${choice('Année à examiner',Object.fromEntries(a.years.map(t=>[t.n,t.date+' · Année '+t.n])),y.n,'','id="homeYear"')}
  ${btn('homeLearn','Comprendre','cube','link','Suivre les flux de '+y.date)}
 </div>
 ${homeNumbers(y)}
 ${abs(note)>.005?'<p class="hmFootnote">'+text+'</p>':''}`;
}
function homeFlows(a){
 return `<section class="hmCard" id="homeFlows">
  <div class="hmHead"><h2>Location sur ${yearsLabel(a.years.length)}</h2>${btn('homeTable','Tableau','grid','link','Voir toutes les années')}</div>
  ${homeNumbers(a.total,true)}
  ${homeGraph(a)}
  <div class="hmYear" id="homeYearDetail">${homeYearDetail(a)}</div>
  ${a.total.relief>.005||a.sci?'<p class="hmFootnote">'+(a.sci?'SCI et foyer réunis, hors transferts entre les deux. ':'')+(a.total.relief>.005?'Les entrées incluent '+cash(a.total.relief)+' d’économies d’impôt.':'')+'</p>':''}
 </section>`;
}
function homeTable(){
 const a=homeData;
 function row(y,name){
  return `<tr><th scope="row">${name}</th>${['income','loan','costs','taxes','out','net','paid'].map(k=>'<td>'+cash(y[k])+'</td>').join('')}</tr>`;
 }
 show('Entrées et sorties de la location',`<div class="hmTable">
  <p>Les entrées comprennent les loyers après vacance et impayés${a.total.relief>.005?' et les économies d’impôt':''}. Les sorties regroupent le prêt avec assurance, les charges nettes, les travaux et les impôts. Achat et revente figurent dans le bilan final.</p>
  <div class="hmScroll" tabindex="0"><table><thead><tr><th>Année</th><th>Entrées</th><th>Prêt</th><th>Charges</th><th>Impôts</th><th>Sorties</th><th>Solde</th><th>Ajouté</th></tr></thead>
  <tbody>${a.years.map(y=>row(y,btn('homeYear:'+y.n,y.date,'','link'))).join('')}</tbody><tfoot>${row(a.total,'Total')}</tfoot></table></div>
  <p>La colonne « Ajouté » indique ce que ${a.sci?'les associés avancent lorsque la SCI manque de trésorerie':'tu verses les mois où il manque de l’argent'}. Ces versements sont exclus des entrées. Les montants sont arrondis après calcul.</p>
 </div>`);
}
function homeBalance(a){
 const {last,invested,recovered,gain,sci}=a;
 return `<section class="hmCard hmBalance">
  <div class="hmHead"><h2>Bilan après revente</h2>${btn('homeSale','Détail','chev','link')}</div>
  <div class="hmNumbers">
   <div class="hmNumber"><span>Total versé</span><strong title="${cash(invested)}">${eur(invested)}</strong></div>
   <div class="hmNumber"><span>${recovered<0?'Reste dû':'Récupéré'}</span><strong title="${cash(recovered)}">${eur(abs(recovered))}</strong></div>
   <div class="hmNumber"><span>${gain>=0?'Gain net':'Perte nette'}</span><strong class="${gain<0?'hmMinus':'hmPlus'}" title="${signed(gain)}">${gain>=.5?'+':''}${eur(gain)}</strong></div>
  </div>
  <p class="hmFootnote">Tu verses ${eur(last.down)} au départ et ${eur(last.paid)} pendant la location.${sci&&last.residual>.005?' Il reste '+eur(last.residual)+' dans la SCI.':''}</p>
 </section>`;
}
function homeConfig(a){
 const {p,proj,last,x,meuble,sci,s}=a;
 const y=proj.years[0],pending=E.pendingIncome(p).some(n=>n<=s.selected);
 const profile=y.family?.before,year=a.years.at(-1).date;
 const fmt=v=>num(v,Number.isInteger(v)?0:2)+' %';
 function entry(key,icon,title,note,act){
  return `<button type="button" data-act="${act}">${ic(icon)}<span><small>${key}</small><b>${title}</b><small>${note}</small></span></button>`;
 }
 const tax=profile?num(profile.parts,Number.isInteger(profile.parts)?0:1)+' parts · TMI '+fmt(profile.rate):'TMI '+fmt(y.tmi);
 const market=s.prices[s.selected]!=null?'Montant fixé':(p.rules.linked?'Achat':'Marché')+' · '+(s.growth>0?'+':'')+fmt(s.growth)+' / an';
 const fixed=!p.rules.linked&&s.prices[s.selected]==null&&abs(Resale.market(p)-p.price)>.005;
 return `<section class="hmCard hmConfig">
  <div class="hmHead"><h2>Ma configuration</h2>${btn('go:project','Modifier','edit','link')}</div>
  <div>
   ${entry('Crédit', 'bank',eur(proj.principal)+' empruntés',cash(proj.payment)+' / mois',sci&&d.sciLoan?'sc-edit':'go:acq')}
   ${entry('Location', 'home',eur(p.rent+(meuble?x.premium:0))+' HC / mois',fmt(p.vacancy)+' de vacance',meuble?'go:study':'go:ope')}
   ${entry(v3Names[v3Regime], 'receipt',tax,pending?'Revenu à confirmer':profile?'Profil du foyer':'Taux manuel',pending&&p.preset?'localFamily':'go:tax')}
   ${entry('Revente en '+year, 'chart',eur(last.price),market,'go:sale')}
  </div>
  ${fixed?'<p class="hmFootnote">La revente part de la valeur de marché de '+eur(Resale.market(p))+', indépendante du prix saisi. '+btn('marketMode:linked','Suivre le prix d’achat','','link')+'</p>':''}
 </section>`;
}

function homeUpdate(first=false){
 homeCancel();
 const panel=$('homeResults');
 if(first){
  $('homeLimit').oninput=e=>homeGoalChange(e.target);
  $('homeLimit').onblur=e=>{
   if(!e.target.validity.valid){
    e.target.value=abs(d.budget);
    toast('Montant précédent rétabli. Saisis un montant entre 0 et 100 000 €.');
   }
  };
  $('homeDirection').onchange=$('homeMetric').onchange=e=>homeGoalChange(e.target);
  panel.onchange=e=>{if(e.target.id==='homeYear')homeAction('homeYear',e.target.value)};
 }
 const q=v3Regime>=4?sciProject():p;
 const loan=q===p?r:studyProjection(q);
 $('homeMetric').options[0].textContent='Moyenne sur '+yearsLabel(loan.budgetYears)+' de crédit';
 if($('homeInsurance'))$('homeInsurance').textContent=cash(loan.insurance)+' / mois';
 if($('homeLoan'))$('homeLoan').textContent=cash(loan.payment)+' / mois sur '+yearsLabel(loan.term);
 try{
  if(!p.price)throw Error('Saisis le prix net vendeur et le loyer mensuel pour démarrer ta simulation.');
  const a=Accueil.project(p,d,v3Regime);
  homeData=a;
  homeYear=Math.min(homeYear,a.years.length);
  const warnings=[];
  if(a.last.risk)warnings.push('Statut LMNP à vérifier au vu des recettes meublées.');
  if(a.sci&&a.last.shortfall>.005)warnings.push('La vente laisse un manque de '+eur(a.last.shortfall)+' dans la SCI.');
  if(!a.sci&&!a.meuble&&!a.p.rules.autoTax&&a.s.taxes[a.s.selected]==null)warnings.push('Impôt à la revente non renseigné.');
  panel.innerHTML=homeFlows(a)+homeBalance(a)+homeConfig(a)+warnings.map(w=>notice(w,'caution')).join('');
  homeSchedule(first);
 }catch(e){
  homeData=null;
  panel.innerHTML=`<section class="hmCard hmEmpty">${ic('home')}<h2>${p.price?'Vérifie les données du projet':'Ton nouveau projet'}</h2><p>${safe(e.message)}</p>${btn('go:project','Voir les réglages','settings','link')}</section>`;
  $('homeOffer').textContent='Le prix sera calculé dès que la simulation sera complète.';
 }
}
function homeAction(k,v){
 if(k==='homeHelp')return homeHelp();
 if(!homeData)return;
 if(k==='homeYear'){
  const table=$('dialog').open;
  const fromMenu=document.activeElement?.id==='homeYear';
  if(table)$('dialog').close();
  homeYear=+v;
  for(const bar of all('.hmBar'))bar.setAttribute('aria-pressed',String(bar.dataset.act===k+':'+v));
  $('homeYearDetail').innerHTML=homeYearDetail(homeData);
  if(fromMenu||table)$('homeYear').focus({preventScroll:true});
  if(table)$('homeYear').scrollIntoView({block:'nearest'});
  return;
 }
 if(k==='homeTable')return homeTable();
 if(k==='homeLearn'||k==='homeSale'){
  v3N=k==='homeSale'?homeData.years.length:homeYear;
  v3Phase=k==='homeSale'?'sale':'year';
  v3Lens=k==='homeSale'?'wealth':'cash';
  v3Focus=null;v3Monthly=false;
  return go('learn');
 }
 if(k==='homeTry'&&homeQuote?.price){
  const copy=duplicate(d,'Offre '+eur(homeQuote.price));
  copy.p=E.atPrice(copy.p,homeQuote.price);
  add(copy,'home');
  toast('Copie créée au prix négocié. Le projet initial est conservé.');
 }
}
