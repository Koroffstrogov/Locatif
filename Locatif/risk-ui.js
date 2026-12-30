// Lecture des mêmes plafonds sur l’accueil et dans Mes projets.
const riskMonths=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const riskWhen=q=>riskMonths[q.month-1]+' '+q.date;
const riskPrice=n=>eur(n,Number.isInteger(n)?0:2);
const riskMissing=q=>/hors d’atteinte|insuffisant|Aucun prix positif/.test(q.error)?'Impossible':'Indisponible';
function riskCause(q){
 const bill=[q.works>.004?cash(q.works)+' de travaux hors réserve':'',q.furniture>.004?cash(q.furniture)+' de mobilier':''].filter(Boolean);
 return bill.join(' et ');
}
function riskSummary(r,budget){
 const q=r.atMean?.peak;
 if(budget<0)return 'L’objectif de revenu tient compte des excédents. Le pic indique ce que tu dois avancer, avant toute distribution de fin d’année.';
 if(!q)return r.mean.error||'';
 if(q.value<=budget+1e-7)return 'Au plafond moyen, chacun des '+r.now.months+' mois simulés respecte le budget.';
 const when=riskWhen(q),cause=riskCause(q);
 return 'À '+riskPrice(r.mean.total)+', tu dépasses ton budget '+r.atMean.over+' mois sur '+r.atMean.months+'. Pic de <b>'+cash(q.value)+'</b> en '+when+(cause?', dont '+cause:'')+'. '+
  (r.difference>.004?'Le plafond strict est inférieur de <b>'+riskPrice(r.difference)+'</b>.':
    riskMissing(r.month)==='Impossible'?'Aucun prix compatible avec l’apport ne suffit. '+(q.works>.004?'Vérifie le devis et le financement des travaux.':'Revois le budget ou les dépenses prévues.'):safe(r.month.error||''));
}
function riskBoard(r){
 const {now,mean,month,asking}=r;
 const income=d.budget<0,quote=(q,k,label,value)=>{
  const active=k===d.metric;
  return '<button type="button" class="rkOption" data-act="homePeriod:'+k+'" aria-pressed="'+active+'" title="'+safe(q.error||'Choisir cet objectif')+'">'+
   '<span>'+label+'</span><strong>'+(q.total==null?riskMissing(q):riskPrice(q.total))+'</strong>'+
   '<small>'+value+'</small></button>';
 };
 const q=now.peak,alert=r.atMean&&r.atMean.peak.value>d.budget+1e-7&&!income;
 const summary=riskSummary(r,d.budget);
 return '<div class="hmHead"><h2>'+(income?'Revenu visé':'Budget')+' · '+riskPrice(abs(d.budget))+'/mois</h2>'+
  btn('homeStress','Tester les risques','chart','link')+'</div>'+
  (homeData.p.mode==='offer'?'<p class="rkNote">Offre bancaire fixe · moyenne de '+cash(now.mean)+'/mois, pic de '+cash(q.value)+(q.value>.005?' en '+riskWhen(q):'')+'.</p>':
   '<div class="rkPair">'+quote(mean,'mean','Prix plafond · en moyenne','Au prix actuel · '+cash(mean.current==null?now.mean:abs(mean.current))+(income&&mean.current<0?' reçus':' / mois'))+
   quote(month,'month',income?'Plafond pour le revenu mensuel':'Prix plafond · chaque mois','Pic actuel · '+cash(q.value))+'</div>'+
   (summary?'<div class="rkNote'+(alert?' rkAlert':'')+'">'+(r.atMean?summary:safe(summary))+'</div>':''))+
  '<div class="rkMeta"><span>Prix actuel '+riskPrice(asking)+(homeData.p.agency?' · agence incluse':'')+'</span>'+
   btn('homeBudgetFocus','Modifier l’objectif','edit','link')+'</div>'+
  '<p class="rkCaveat">Hors apport et revente. Charges et impôts récurrents lissés sur 12 mois.</p>';
}
function riskEvidence(item){
 const {p,listing}=item;
 const keys=[['rent','Loyer HC'],['condo','Copropriété'],['propertyTax','Taxe foncière'],['agency','Agence']];
 if(!listing)return '';
 const pending=keys.filter(([key])=>['missing','estimated'].includes(Listing.provenance(listing,p,key).state));
 return pending.length?'<p class="rkNote"><b>À confirmer</b> · '+pending.map(([,label])=>label).join(' · ')+'.</p>':'';
}
function riskDetails(r,budget){
 if(!r)return '';
 const {peak,mean,meanMonths,months}=r.now;
 const income=budget<0;
 return '<h3>Risque mensuel au prix actuel</h3>'+
  line('Versement moyen sur '+meanMonths+' mois',cash(mean))+
  line('Pic sur '+months+' mois'+(peak.value>.004?' · '+riskWhen(peak):''),cash(peak.value),true)+
  (r.now.over!=null?line('Mois au-dessus du budget',r.now.over+' sur '+months):'')+
  (riskCause(peak)?'<p>Ce mois comprend '+riskCause(peak)+'.</p>':'')+
  '<h3>Deux plafonds avec honoraires</h3>'+
  line('Pour '+riskPrice(abs(budget))+(income?' de revenu':'')+' en moyenne',r.mean.total!=null?riskPrice(r.mean.total):riskMissing(r.mean))+
  line('Pour tenir chaque mois',r.month.total!=null?riskPrice(r.month.total):riskMissing(r.month),true)+
  '<p>'+(r.atMean?riskSummary(r,budget):safe(r.mean.error||''))+'</p>'+
  (r.month.error&&(!r.atMean||income)&&r.month.error!==r.mean.error?'<p>'+safe(r.month.error)+'</p>':'')+
  '<p>La moyenne s’arrête au terme du crédit ou à la vente si elle intervient avant. Le maximum couvre tous les mois jusqu’à la vente. Les versements excluent l’apport et la revente. Charges et impôts récurrents sont lissés, une facture réelle peut créer un pic plus élevé.</p>';
}
function homeStress(){
 const a=homeData;
 const {base,rows}=Accueil.sensitivity(p,d,v3Regime);
 const labels={rent:'Loyer HC −10 %',vacancy:'Un mois vacant de plus par an',costs:'Taxe et copropriété +20 %',management:p.management?'Gestion directe':'Gestion déléguée à 7 %',maintenance:p.maintenancePaid?'Entretien mis en réserve':'Entretien payé en totalité',sale:d.sale.percent>=5?'Vente sans frais proportionnels':'Frais de vente à 5 %'};
 const field=v=>v<-.005?cash(-v)+' de surplus':cash(v);
 const current=homeData.last;
 show('Tester les risques',`<div class="rkDialog">
  <p>${safe(v3Names[v3Regime])} · ${riskPrice(homeLimits.asking)} à l’achat. Chaque ligne change une seule hypothèse du dossier. Les résultats restent temporaires.</p>
  ${riskEvidence(d)}
  ${riskDetails(homeLimits,d.budget)}
  <h3>Si les hypothèses changent</h3>
  <div class="rkScenario"><b>Simulation actuelle</b><strong>${field(base.effort)} / mois</strong><small>Pic ${cash(base.peak)} · gain à la vente ${signed(base.gain)}</small></div>
  ${rows.map(v=>'<div class="rkScenario"><b>'+labels[v.key]+'</b>'+(v.error?'<small>'+safe(v.error)+'</small>':
   '<strong>'+field(v.effort)+' / mois</strong><small class="'+(v.change>.005?'hmMinus':'hmPlus')+'">'+(abs(v.change)<.005?'Effort inchangé':signed(v.change)+' / mois')+' · pic '+cash(v.peak)+'</small><small>Gain à la vente '+signed(v.gain)+' ('+signed(v.changeGain)+' d’écart)</small>')+'</div>').join('')}
  <p>Gain estimé en ${a.years.at(-1).date} après les versements. La réserve inutilisée reste dans le patrimoine. Les frais proportionnels de vente remplacent le taux saisi et les frais fixes sont conservés.</p>
  <p>Pour la hausse des charges, la provision récupérable de référence reste fixe. Les appels de fonds saisis année par année gardent la priorité. La vacance est plafonnée à 100 %.</p>
  ${a.sci&&!a.x.liquidate?notice('La SCI reste ouverte. Le gain exclut le capital conservé.','caution'):!a.sci&&!a.meuble&&!a.p.rules.autoTax&&a.s.taxes[a.s.selected]==null?notice('La fiscalité de revente reste à compléter.','caution'):''}
  ${current.microWarning?notice(safe(current.microWarning),'caution'):''}
  <div class="actions">${btn('go:ope','Charges et travaux','settings','link')}${btn('go:sale','Frais de vente','edit','link')}${btn('close','Fermer')}</div>
 </div>`);
}
