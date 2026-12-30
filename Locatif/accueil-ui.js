// Accueil de la simulation. Les champs du bien utilisent le circuit de saisie
// commun aux écrans détaillés. Seule la période consultée reste locale à la vue.
let homeYear=1,homeData=null,homeQuote=null,homeLimits=null,homeTimer,homeSurplus=false;
function homeCancel(){
 clearTimeout(homeTimer);
 homeQuote=null;
 homeLimits=null;
 homeData=null;
}
function homeReset(){
 homeCancel();
 homeYear=1;
 homeSurplus=false;
}
function homeField(k,title=names[k]){
 const [min,max]=limits[k]||[0,1e8];
 const value=k==='recovery'?Number(p[k].toFixed(2)):p[k];
 return `<div class="hmEntry"><label class="hmField">${title}<span><input aria-label="${title}" type="number" step="${k==='term'?1:'any'}" inputmode="${k==='term'?'numeric':'decimal'}" required min="${min}" max="${max}" data-key="${k}" value="${value}"><small>${units[k]||'€'}</small></span></label>${sourceTag(k)}</div>`;
}
function homeInputs(){
 const separate=v3Regime>=4&&d.sciLoan;
 const fixed=!separate&&p.mode==='offer';
 const custom=separate||fixed;
 const credit=custom?`<div class="hmFull hmCustom">${separate?btn('sc-edit','Prêt propre à la SCI','bank','link'):btn('go:acq','Offre bancaire fixe','bank','link')}<span id="homeLoan"></span></div>`:
  homeField('down','Apport')+homeField('term')+homeField('rate','Taux du prêt')+
  (p.rules.indexedCover?`<div class="hmAuto">Assurance indexée${btn('go:rules','<span id="homeInsurance"></span>','edit','link')}${sourceTag('insurance')}</div>`:homeField('insurance','Assurance'));
 return `<section class="hmCard hmInputs">
  <div class="hmHead"><h2>Mon bien</h2>${btn('go:project','Tous les réglages','settings','link')}</div>
  <div id="listingSummary"></div>
  <div id="estimateBar"></div>
  <div class="hmGrid">
   ${homeField('price')}${homeField('rent',v3Regime===2||v3Regime===3?'Loyer de base HC':'Loyer hors charges')}
   ${credit}
  </div>
  <div class="hmCosts">
   <div class="hmHead"><h2>Charges</h2><button id="homeCosts" data-act="homeCosts:1" aria-label="Détail des charges de la première année"></button></div>
   <div class="chHome"><p>Hors crédit et impôts · an 1</p>${btn('chargeLesson:1','Qui paie quoi ?','play','link')}</div>
   <div id="rentalSummary"></div>
   <div class="hmGrid">
    ${homeField('condo','Copropriété')}${homeField('recovery','Part récupérable')}
    ${homeField('maintenance','Entretien')}${homeField('pno','Assurance PNO')}
   </div>
   <label class="rkMaintenance">Entretien mensuel
    ${choice('Traitement de l’entretien',{paid:'Dépense payée',reserve:'Somme mise de côté',...(p.rules.expenseShare>0?{mixed:pct(p.rules.expenseShare)+' dépensés'}:{})},p.maintenancePaid?'paid':p.rules.expenseShare?'mixed':'reserve','','id="homeMaintenance"')}
   </label>
   <div id="homeReserve" class="rkSmall"></div>
  </div>
  <details id="homeDetails"><summary>Autres charges, impôts et frais${ic('chev')}</summary>
   <div class="hmGrid">
    ${homeField('propertyTax','Taxe foncière')}${homeField('vacancy','Vacance')}
    ${homeField('gli','Loyers impayés')}${homeField('management','Gestion locative')}
    ${homeField('agency','Agence')}${p.deed?.auto?`<div class="hmAuto">Notaire estimé${btn('go:acq','<span id="deedTotal">'+cash(p.notary)+'</span>','edit','link')}${sourceTag('notary')}</div>`:homeField('notary')}
    ${homeField('works')}${custom?'':homeField('fees','Frais de prêt')}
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
  <div id="homeCap" aria-live="polite"></div>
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
 const controls=$('homeRisk');
 try{
  homeLimits=Accueil.limits(a,d,v3Regime);
  controls.innerHTML=riskBoard(homeLimits);
 }catch(e){controls.textContent=el.textContent=e.message;return}
 if(a.p.mode==='offer'){
  el.innerHTML='<p>Le prix est lié à une offre bancaire fixe. Pour le faire varier, utilise un prêt simulé.</p>'+btn('simulate','Créer une copie au taux équivalent','copy','hmTry');
  return;
 }
 try{
  homeQuote=homeLimits.selected;
  const {price,current,error}=homeQuote;
  const cost=current<-.005?'d’excédent':d.budget<0?'de déficit':'à ajouter';
  const period={mean:'En moyenne',first:'La première année',peak:'L’année la plus coûteuse',month:'Le mois le plus coûteux'}[d.metric];
  const today=`<p>${period} au prix saisi, <b>${cash(abs(current))}${d.metric==='month'?'':'/mois'}</b> ${cost}.</p>`;
  if(error){
   el.innerHTML='<p>'+safe(error)+'</p>'+today;
   return;
  }
  const discount=homeLimits.asking-homeQuote.total;
  const reduction=discount>.004?`Baisse de <b>${eur(discount,Number.isInteger(discount)?0:2)}</b> (${pct(discount*100/homeLimits.asking,1)})`:'Le prix saisi respecte ton objectif.';
  $('homeCap').innerHTML=`<div class="hmQuote"><strong>${eur(price)}</strong><span>net vendeur<br>maximum</span></div>${homeQuote.fees||a.p.agency?'<div class="rkFees">'+riskPrice(homeQuote.total)+' avec '+riskPrice(homeQuote.fees)+' d’honoraires acquéreur</div>':''}`;
  el.innerHTML=`<div class="hmDiscount">${reduction}</div>${today}
   ${discount>.004?btn('homeTry','Tester ce prix sur une copie','copy','hmTry'):''}`;
 }catch(e){el.textContent=e.message}
}
function homeSchedule(immediate=false){
 $('homeCap').textContent='';
 clearTimeout(homeTimer);
 homeQuote=null;
 homeLimits=null;
 if(!homeData)return;
 $('homeRisk').textContent='Calcul des plafonds…';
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
  <p>Le prix à négocier est le plafond <b>net vendeur</b>. Les deux plafonds du budget et le pourcentage de baisse incluent les honoraires acquéreur. Le simulateur recalcule le prêt, les frais liés au prix et les impôts à chaque essai. Les autres paramètres restent fixés.</p>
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
const homeExpenses=[['loan','Crédit'],['costs','Charges'],['taxes','Impôts']];
function homeSplit(y,total=false){
 return `<div class="hmSplit ${total?'hmCumulative':''}">${homeExpenses.map(([key,label])=>{
  const cost=key==='costs';
  return `<div class="hmPart hm-${key}"><span>${cost?btn('homeCosts:'+(total?'all':y.n),label,'','hmCostLink'):label}</span><b title="${cash(y[key])}">${eur(y[key])}</b>${total?'':'<small>'+cash(y[key]/12)+' / mois</small>'}</div>`;
 }).join('')}</div>`;
}
function homeCostDetail(period){
 const {years,p,proj,scenario,sci}=homeData;
 const list=period==='all'?years:[years[+period-1]];
 const rows={};
 function add(label,value){rows[label]=(rows[label]||0)+value}
 for(const y of list){
  const i=y.n-1,b=scenario.annual[i],entry=proj.years[i],factor=(1+p.costGrowth/100)**i;
  add('Copropriété après récupération',entry.condo);
  add('Entretien payé',12*p.maintenance*factor-entry.contribution);
  add('Versement à la réserve',entry.contribution);
  add('Assurance propriétaire',12*p.pno*factor);
  add('Garantie loyers impayés',entry.gli);
  add('Gestion locative',entry.rent*p.management/100);
  add('Travaux hors réserve déjà constituée',entry.extra);
  if(sci)add('Frais propres à la SCI',b.expenses);
  else{
   add('Comptabilité',b.books);
   add('Renouvellement du mobilier',b.refresh);
  }
 }
 const total=list.reduce((s,y)=>s+y.costs,0);
 show('Charges · '+(period==='all'?yearsLabel(years.length):list[0].date),`<div class="hmReceipt">
  ${Object.entries(rows).filter(([,v])=>v>.004).map(([label,v])=>'<div><span>'+label+'</span><b>'+cash(v)+'</b></div>').join('')}
  <div class="hmSum"><span>Charges nettes</span><b>${cash(total)}</b></div>
  <div><span>Moyenne par mois</span><b>${cash(total/(12*list.length))}</b></div>
  <p>La taxe foncière figure dans les impôts. L’assurance du prêt est comprise dans le crédit.</p>
  ${btn('chargeLesson:'+list[0].n,'Voir qui paie quoi','play','btn primary')}
  ${btn('go:ope','Location et charges','settings','link')}
 </div>`);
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
    const desc=y.date+' · entrées '+cash(y.income)+' · sorties '+cash(y.out)+' · '+homeExpenses.map(([k,label])=>label+' '+cash(y[k])).join(' · ')+' · solde '+signed(y.net);
    return `<button type="button" class="hmBar" aria-label="${desc}" aria-pressed="${y.n===homeYear}" data-act="homeYear:${y.n}">
     <i style="height:${100*y.income/top}%"></i><i class="hmStack" style="height:${100*y.out/top}%">${homeExpenses.map(([k])=>`<span class="hm-${k}" style="height:${y.out?100*y[k]/y.out:0}%"></span>`).join('')}</i>
     ${label?'<small>'+y.date+'</small>':''}
     <span class="hmTip" aria-hidden="true" style="--hm-offset:${(y.n-.5)/n*100}%"><b>${y.date}</b>Entrées ${cash(y.income)}<br>Sorties ${cash(y.out)}${homeExpenses.map(([k,label])=>`<span class="hm-${k}">${label} ${cash(y[k])}</span>`).join('')}Solde ${signed(y.net)}</span>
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
 ${homeSplit(y)}
 ${abs(note)>.005?'<p class="hmFootnote">'+text+'</p>':''}`;
}
function homeFlows(a){
 return `<section class="hmCard" id="homeFlows">
  <div class="hmHead"><h2>Location sur ${yearsLabel(a.years.length)}</h2>${btn('homeTable','Tableau','grid','link','Voir toutes les années')}</div>
  ${homeNumbers(a.total,true)}
  ${homeSplit(a.total,true)}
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
 return `<section class="hmCard hmBalance">
  <div class="hmHead"><h2>${a.proj.principal>0?'Revente en fin de crédit':'Revente et placement'}</h2>
   <label class="hmRate">Placement <input type="text" inputmode="decimal" autocomplete="off" aria-label="Taux annuel net du placement" aria-describedby="homeRateError" id="homeRate" value="${invNumber(d.investRate)}"> % net/an</label>
  </div>
  <div id="homeRateError" role="status"></div>
  <div id="homeReturns" aria-live="polite">${homeReturns(a)}</div>
 </section>`;
}
function homeReturns(a){
 const {end,selected}=Accueil.compare(a,d.investRate);
 const same=end===selected;
 // Les deux dates partagent la même échelle de capital récupéré.
 const max=Math.max(1,...[end,selected].filter(b=>!b.blocked).flatMap(b=>[b.propertyCapital,b.fundCapital]));
 const detail=(b,atEnd)=>btn('homeCompare:'+b.n,'Calcul','receipt','link','Détail de la comparaison à '+yearsLabel(b.n))+
  (atEnd&&!same?Resale.validYear(b.n)?btn('homeTerm','Simuler sur '+yearsLabel(b.n),'calendar','link'):'':btn('homeSale','Animation','cube','link','Comprendre la revente à '+yearsLabel(b.n)));
 function sale(b,atEnd){
  const period=yearsLabel(b.n)+' · '+b.date;
  if(b.blocked)return '<p class="hmFootnote">'+period+' · '+safe(b.blocked)+'. Comparaison indisponible à cette date.</p>';
  const {row,propertyCapital,propertyGain,fundCapital,fundGain,delta,tri}=b;
  function result(label,capital,gain,cls){
   const width=100*Math.max(0,capital)/max;
   return `<span class="hmAsset ${cls}" style="--hm-share:${width}%">${label}</span>
    <div class="hmTrack ${cls}" aria-hidden="true" title="Capital récupéré · ${cash(capital)}"><i style="width:${width}%"></i></div>
    <strong title="${cash(capital)}">${eur(capital)}</strong>
    <strong class="${gain<-.005?'hmMinus':'hmPlus'}" title="${signed(gain)}">${signedSale(gain)}</strong>`;
  }
  const advantage=abs(delta)<.005?'Les deux options sont à égalité.':
   (delta>0?'Immobilier':'Placement')+' · '+eur(abs(delta),abs(delta)<1?2:0)+' de plus';
  const caveat=row.microWarning|| (b.incomplete?'La SCI reste ouverte. Le bilan du foyer exclut le capital conservé dans la société.':
   b.taxMissing?'Impôt à la revente non renseigné.':row.risk?'Statut LMNP à vérifier.':'');
  const message=caveat||advantage;
  return `<div class="hmExit ${atEnd?'hmTerm':'hmSelected'}">
   ${atEnd?'':'<h3>Revente à la date choisie</h3>'}
   <div class="hmExitInfo"><b>${period}</b>
    ${btn('homeResale:'+b.n,(b.manual?'Prix fixé à ':'Vente à ')+eur(row.price),'edit','link','Modifier le prix de revente en '+b.date)}
    <span>${eur(b.contributed)} versés au total</span>
   </div>
   <div class="hmDuel">
    <small></small><span></span><small>${propertyCapital<-.004?'Solde net':'Récupéré'}</small><small>Gain net</small>
    ${result('Immobilier',propertyCapital,propertyGain,'hmRealEstate')}
    ${result('Placement',fundCapital,fundGain,'hmFund')}
   </div>
   ${propertyCapital<-.004?'<p class="rkNote rkAlert"><b>'+cash(-propertyCapital)+' à payer pour solder.</b> Ce manque est déjà inclus dans le gain net.</p>':''}
   <div class="hmDecision"><b>${message}</b>
    ${!caveat&&Number.isFinite(tri)?'<span>Équilibre ≈ '+pct(tri)+' net/an</span>':''}
    <div>${detail(b,atEnd)}</div>
   </div>
  </div>`;
 }
 return sale(end,true)+(same?'':sale(selected,false));
}
function homeResale(n){
 const {p,s}=homeData,year=(p.plan?.start||2026)+n-1;
 const auto=Resale.market(p)*(1+s.growth/100)**n;
 const price=s.prices[n];
 show('Prix de revente en '+year,`<form id="homeResaleForm" class="stack">
  <p>Avec une évolution de ${invRate(s.growth)} par an, la simulation estime le prix à ${cash(auto)} au bout de ${yearsLabel(n)}.</p>
  <label class="hmField">Prix de vente avant frais et impôts
   <span><input id="homeResaleValue" inputmode="decimal" type="number" step="any" min="0" max="${Resale.bounds.prices[1]}" placeholder="${num(auto,2)}" value="${price??''}"><small>€</small></span>
  </label>
  <p class="note">Le montant saisi s’applique uniquement à cette date. Laisse le champ vide pour reprendre l’estimation automatique.</p>
  <div class="actions">${btn('close','Annuler')}<button class="btn primary" type="submit">Appliquer</button></div>
 </form>`);
 $('homeResaleForm').onsubmit=e=>{
  e.preventDefault();
  const input=$('homeResaleValue');
  if(input.value==='')delete d.sale.prices[n];
  else d.sale.prices[n]=input.valueAsNumber;
  $('dialog').close();
  homeUpdate(true);
  save();
  document.querySelector('[data-act="homeResale:'+n+'"]')?.focus({preventScroll:true});
 };
 $('homeResaleValue').focus();
}
function homeEditRate(input){
 const rate=Investment.parseRate(input.value);
 const invalid=rate===null;
 $('homeRateError').textContent=invalid?'Entre −99 et 100 %. Les résultats restent calculés à '+invRate(d.investRate)+'.':'';
 input.setAttribute('aria-invalid',String(invalid));
 if(invalid||rate===d.investRate)return;
 d.investRate=rate;
 $('homeReturns').innerHTML=homeReturns(homeData);
 save();
}
function homeCompare(n){
 const a=homeData,{end,selected}=Accueil.compare(a,d.investRate);
 const b=n===end.n?end:selected;
 if(b.blocked)return;
 const {row,propertyCapital,propertyGain,fundCapital,fundGain,contributed,delta,tri}=b;
 function entry(label,value,total=false){
  return `<div class="${total?'hmSum':''}"><span>${label}</span><b>${cash(value)}</b></div>`;
 }
 const item=(label,value)=>abs(value)>.004?entry(label,value):'';
 const fees=entry('Prix de vente'+(b.manual?' saisi':''),row.price)+entry('Capital restant dû',-row.balance)+
  item('Frais de vente et indemnités',-row.fees)+item('Garantie restituée',row.refund);
 const sold=a.sci?item('Variation d’impôt sur les sociétés',-row.exitIS)+item('Trésorerie et réserve de la SCI',row.cash+row.reserve)+
  item('Clôture et droits de partage',-row.closing-row.rights)+item('Fiscalité des associés à la sortie',-row.exitTax)+
  item('Capital conservé dans la SCI',-row.residual)+item('Déjà reçu par le foyer',row.received):
  item('Impôts à la vente',-row.exit)+item('Réserve et excédents accumulés',row.reserve+row.liquid);
 const note=row.microWarning?row.microWarning:b.incomplete?'La SCI reste ouverte. Le solde conservé par la société est exclu des sommes récupérées.':
  b.taxMissing?'Renseigne l’impôt à la revente pour comparer les gains après fiscalité.':
  row.risk?'Le statut LMNP doit être vérifié avant de comparer les gains.':
  (abs(delta)<.005?'Les deux options sont à égalité.':(delta>0?'L’immobilier':'Le placement')+' rapporte '+cash(abs(delta))+' de plus.')+
  (Number.isFinite(tri)?' Le placement rejoint l’immobilier à environ '+pct(tri,4)+' net par an.':'');
 show('Revente en '+b.date+' · '+yearsLabel(n),`<div class="hmReceipt">
  <h3>Les mêmes versements dans les deux cas</h3>
  <p>Le placement reçoit le montant initial puis chaque complément à la fin du mois où tu le verses. Les excédents du bien restent du côté immobilier.</p>
  ${entry('Versement initial',row.down)}${entry('Compléments pendant la location',row.paid)}${entry('Total versé',contributed,true)}
  <h3>Immobilier · ${v3Names[v3Regime]}</h3>
  ${fees+sold}${propertyCapital<-.004?entry('Reste à payer pour solder',-propertyCapital,true):entry('Total récupéré par le foyer',propertyCapital,true)}${entry('Gain après déduction des versements',propertyGain)}
  <h3>Placement à ${invRate(d.investRate)} net par an</h3>
  ${entry('Total versé',contributed)}${entry('Gain du placement',fundGain)}${entry('Capital final',fundCapital,true)}
  <p>${note} Les écarts sont calculés avant arrondi.</p>
  ${n===a.s.selected?btn('homeSale','Suivre la revente','cube','link'):Resale.validYear(n)?btn('homeTerm','Simuler sur '+yearsLabel(n),'calendar','link'):''}
 </div>`);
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
 $('homeCosts').textContent=$('homeCap').textContent='';
 const paid=p.maintenance*(p.maintenancePaid?1:p.rules.expenseShare/100);
 $('homeReserve').textContent=p.maintenancePaid?cash(paid)+' dépensés par mois. Au réel, vérifie la déductibilité des factures.':cash(paid)+' payés et '+cash(p.maintenance-paid)+' mis de côté par mois. La réserve reste disponible, sans déduction immédiate.';
 document.querySelector('.hmLeft .hmConfig')?.remove();
 if(first){
  $('homeMaintenance').onchange=e=>{
   p.maintenancePaid=e.target.value==='paid';
   if(e.target.value==='reserve')p.rules.expenseShare=0;
   if(e.target.value==='mixed')p.rules.expenseShare=+e.target.dataset.share;
   refresh();
  };
  $('homeMaintenance').dataset.share=p.rules.expenseShare;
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
  $('homeCosts').innerHTML=cash(a.years[0].costs/12)+' / mois'+ic('chev');
  homeYear=Math.min(homeYear,a.years.length);
  const warnings=[];
  if(a.sci&&a.last.shortfall>.005)warnings.push('La vente laisse un manque de '+eur(a.last.shortfall)+' dans la SCI.');
  panel.innerHTML='<section id="homeRisk" class="hmCard rkBudget" aria-label="Budget et risque mensuel" aria-live="polite"></section>'+homeFlows(a)+homeBalance(a)+homeConfig(a)+warnings.map(w=>notice(w,'caution')).join('');
  if(panel.querySelector('.hmSelected'))document.querySelector('.hmLeft').append(panel.querySelector('.hmConfig'));
  $('homeRate').oninput=e=>homeEditRate(e.target);
  $('homeRate').onblur=e=>{
   e.target.value=invNumber(d.investRate);
   e.target.removeAttribute('aria-invalid');
   $('homeRateError').textContent='';
  };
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
 if(k==='homePeriod'){
  $('homeMetric').value=v;
  homeGoalChange($('homeMetric'));
  document.querySelector('[data-act="homePeriod:'+v+'"]')?.focus({preventScroll:true});
  return;
 }
 if(k==='homeStress'&&homeLimits)return homeStress();
 if(k==='homeBudgetFocus'){$('homeLimit').focus();$('homeLimit').select();return}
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
 if(k==='homeCosts')return homeCostDetail(v);
 if(k==='homeResale')return homeResale(+v);
 if(k==='homeCompare')return homeCompare(+v);
 if(k==='homeTerm'){
  if($('dialog').open)$('dialog').close();
  return changeHorizon(homeData.proj.term);
 }
 if(k==='homeLearn'||k==='homeSale'){
  v3N=k==='homeSale'?homeData.years.length:homeYear;
  v3Phase=k==='homeSale'?'sale':'year';
  v3Lens=k==='homeSale'?'wealth':'cash';
  v3Focus=null;v3Monthly=false;
  return go('learn');
 }
 if(k==='homeTry'&&homeQuote?.price){
  const copy=duplicate(d,'Offre '+eur(homeQuote.price));
  stopEstimate(copy,'price');
  copy.p=E.atPrice(copy.p,homeQuote.price);
  add(copy,'home');
  toast('Copie créée au prix négocié. Le projet initial est conservé.');
 }
}
