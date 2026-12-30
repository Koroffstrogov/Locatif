
const policyGroups=[
 ['Entretien et travaux','La réserve se constitue chaque fin de mois. Les travaux ponctuels sont payés en janvier avec la réserve des années précédentes. Seul le complément sort de ta poche.',[
 ['p.maintenance','Budget d’entretien par mois','€'],['p.maintenancePaid','Entretien intégralement dépensé','Si désactivé, règle la part réellement payée ci-dessous.'],['expenseShare','Part dépensée en mode réserve','%'],['draw','Puiser dans la réserve pour les travaux','Une dépense financée par la réserve est prise en compte une seule fois.'],['p.extra','Travaux ponctuels','€'],['p.extraYear','Année des travaux','an'],['p.extraDeductible','Travaux ponctuels déductibles','Uniquement si les conditions fiscales sont réunies.']]],
 ['Prêt et frais de financement','Le contrat prime. Le montant indiqué dans Excel est mensuel. Les offres du courtier restent figées sur leur capital de référence, à confirmer.',[
 ['p.insurance','Assurance mensuelle fixe','€'],['indexedCover','Assurance sur le capital initial','Le taux annuel ci-dessous remplace le montant mensuel pour le prêt simulé.'],['coverRate','Assurance annuelle sur capital initial','%'],['feeDed','Frais de prêt déductibles en an 1','€'],['refund','Garantie récupérée au solde du prêt','€'],['broker20','Capital du courtier à 20 ans','€'],['broker25','Capital du courtier à 25 ans','€']]],
 ['Loyers et charges','Les 2 % du classeur sont affectés à la vacance. Pour simuler des impayés, ventile cette hypothèse et ne saisis que les sommes non indemnisées sur les périodes occupées.',[
 ['p.vacancy','Vacance locative','%'],['badDebt','Pertes après indemnisation','%'],['p.gli','Taux de la garantie loyers impayés','%'],['gliCollected','GLI sur loyers encaissés','Sinon sur le loyer théorique.'],['vacantCondo','Copropriété à charge pendant la vacance','Applique la vacance à la part normalement récupérée.'],['p.recovery','Copropriété récupérable','%'],['teom','TEOM récupérable incluse dans la taxe / an','€']]],
 ['Fiscalité des loyers','Estimation marginale sur ce bien. Les pertes liées aux intérêts et frais assimilés sont reportées sur les revenus fonciers. Le solde est imputé au revenu global dans la limite indiquée, sous condition de location et de revenu suffisant. Les reports fonciers expirent après dix ans.',[
 ['p.tmi','TMI de référence · comparaison en mode foyer','%'],['p.social','Prélèvements sociaux','%'],['bracket','Mode manuel · marge dans la tranche actuelle · 0 = taux unique','€'],['nextRate','Taux de la tranche suivante','%'],['csg','Déduire 6,8 % de la base de l’an passé','Économie d’IR estimée en N+1, hors année suivant la vente.'],['worksDed','Travaux initiaux déductibles en an 1','€'],['lossLimit','Plafond annuel imputable au revenu global','€'],['priorLoss','Déficit foncier antérieur à utiliser','€'],['yearsLeft','Durée de report encore disponible','ans']]],
 ['Prix d’achat et négociation','Dans les recherches de prix, les frais cochés évoluent au prorata du prix saisi, sauf les frais de notaire automatiques recalculés au barème. Il s’agit d’une approximation, à remplacer par le devis réel. Le prix de marché peut être distinct du prix d’achat.',[
 ['indexedNotary','Indexer les frais de notaire','Barème automatique prioritaire. Sinon, prorata du devis.'],['indexedAgency','Indexer la commission d’agence','Sinon, le montant reste fixe.'],['indexedFees','Indexer les frais de prêt','Sinon, le montant reste fixe.'],['market','Valeur de marché conservée · 0 = prix actuel','€'],['linked','Revente indexée au prix négocié','Sinon, la valeur de marché est conservée pendant la recherche. Un prix manuel prime.']]],
 ['Plus-value à la vente','Détention directe, résident français, années révolues. La surtaxe éventuelle est calculée par cédant à parts égales. Une saisie manuelle dans Revente remplace le calcul du nu pour la date concernée, même à zéro. Le meublé conserve sa propre estimation. <a href="https://bofip.impots.gouv.fr/bofip/4290-PGP.html/identifiant%3DBOI-RFPI-PVI-10-40-70-20140414" target="_blank" rel="noopener">Seuil d’exonération par cédant</a>.',[
 ['autoTax','Estimer automatiquement la fiscalité du nu','Si désactivé, seules les dates renseignées sont imposées.'],['acqActual','Frais réels d’acquisition','Notaire et agence si éligibles et payés par toi. Sinon forfait de 7,5 %.'],['pvFlat','Forfait travaux de 15 % après cinq ans','Au-delà de cinq ans, remplace les travaux réels ci-dessous.'],['pvWork','Travaux éligibles non déjà déduits','€'],['exitDed','Frais de vente fiscalement admis','€'],['shares','Nombre de cédants à parts égales','pers.'],
 ['indivision','Indivision à parts égales','Renseigne au moins deux cédants. En pleine propriété, le seuil de 15 000 € porte alors sur chaque part au lieu du prix total. Le meublé en indivision exclut le micro-BIC.']]],
 ['Excédents et pouvoir d’achat','Tous les gains sont affichés en euros courants. La comparaison donne aussi le pouvoir d’achat du capital final, séparément des gains.',[
 ['cashRate','Placement net des excédents de loyers / an','%'],['inflation','Inflation annuelle indicative','%']]]
];
function policyPage(){
 const groups=policyGroups.map(([name,desc,fields],i)=>`<details class="box rrGroup" ${i===0?'open':''}><summary>${name}</summary><p class="note">${desc}</p><div class="fields">${fields.map(([key,label,unit])=>{
 const [o,k]=key.startsWith('p.')?[p,key.slice(2)]:[p.rules,key],v=o[k];
 const max=o===p?limits[k]?.[1]??1e8:E.limits[k]??1e8;
 const whole=['extraYear','shares','yearsLeft'].includes(k);
 return typeof v==='boolean'?`<label class="rrCheck"><input data-opt="${key}" type="checkbox" ${v?'checked':''}><span>${label}<small>${unit}</small></span></label>`:`<label class="field">${label}<span class="editor"><input type="number" inputmode="decimal" required min="${whole?1:0}" max="${max}" step="${whole?1:'any'}" data-opt="${key}" value="${v}"><span class="unit">${unit}</span></span></label>`
 }).join('')}</div></details>`).join('');
 return `<div class="rrLayout"><div class="stack">${groups}</div><div class="box rrSticky" id="rrLive">${policyLive()}</div></div>`
}
function policyLive(){
 if(r.errors.length)return notice('Vérifie les montants et le financement.','caution')+btn('go:acq','Modifier le financement');
 const a=pickInvestment(compareInvestment()),y=r.years[0],end=r.years.at(-1);
 return `<h2>Impact sur le projet</h2><p class="note">Prêt de ${r.term} ans · Vente à ${a.year} ans</p><div class="rrLead"><span>Versements moyens sur ${yearsLabel(r.budgetYears)} de prêt</span><strong>${cash(r.mean)} / mois</strong><small>Pic mensuel de ${cash(r.month)}</small></div>
 ${line('Assurance / mois',p.mode==='offer'?'Incluse':cash(r.insurance))+line('Réserve à la revente',cash(end.wallet))+line('Travaux payés par la réserve',cash(r.years.reduce((v,t)=>v+t.drawn,0)))+line('Base imposable en an 1',cash(y.taxable))+line('Impôts locatifs cumulés',cash(r.totalTax))+line('Gain immobilier',signedSale(a.propertyGain,2))+line('Placement à '+invRate(d.investRate),signedSale(a.fundGain,2))+line('Écart immobilier − placement',signedSale(a.delta,2),true)}
 <p class="note">${p.maintenancePaid?'Entretien payé et supposé déductible.':'Part mise en réserve chaque mois en an 1 · '+cash(y.contribution/12)+'.'} Les frais déductibles et remboursables doivent être justifiés.</p>
 <div class="row">${btn('go:audit','Comparer avant / après','compare','btn primary')}${btn('go:tax','Détail fiscal','receipt','link')}</div>`;
}
function syncOptions(){
 const indivision=document.querySelector('[data-opt="indivision"]');
 if(indivision)indivision.checked=p.rules.indivision;
 const pairs={bracket:p.house?.active,indexedNotary:p.deed?.auto,'expenseShare':p.maintenancePaid,'draw':p.maintenancePaid,'p.insurance':p.rules.indexedCover||p.mode==='offer','coverRate':!p.rules.indexedCover,'nextRate':p.house?.active||!p.rules.bracket,'yearsLeft':!p.rules.priorLoss,'market':p.rules.linked};
 pairs.indivision=p.rules.shares<2;
 all('[data-opt]').forEach(el=>{el.disabled=!!pairs[el.dataset.opt];if(el.dataset.opt==='market'&&document.activeElement!==el)el.value=p.rules.market||p.price;el.closest('label').style.opacity=el.disabled?'.56':''});
}
function policyEdit(el){
 if(!el.validity.valid)return;
 const key=el.dataset.opt,[o,k]=key.startsWith('p.')?[p,key.slice(2)]:[p.rules,key];
 o[k]=el.type==='checkbox'?el.checked:el.valueAsNumber;
 if(key==='shares'&&p.rules.shares===1)p.rules.indivision=false;
 if(o===p&&k==='recovery')d.listing.recoveryMode='manual';
 if(['indexedNotary','indexedAgency','indexedFees'].includes(key)&&p.prorata){const name=key.slice(7);delete p.prorata[name[0].toLowerCase()+name.slice(1)]}
 if(key==='linked')p.rules.market=p.rules.linked?0:p.price;
 if(key==='market'&&!p.rules.market&&!p.rules.linked)p.rules.market=p.price;
 syncOptions();r=studyProjection();header();alerts();$('rrLive').innerHTML=policyLive();save();
}
function auditPage(){
 if(r.errors.length)return notice('Sélectionne un prêt compatible pour comparer les versions.','caution')+btn('go:acq','Achat et crédit');
 const old={...p};delete old.rules;delete old.plan;delete old.house;delete old.preset;
 const before=studyProjection(old);
 if(before.errors.length)return notice('Le financement ne permet pas de reproduire la V1.4. Utilise le prêt simulé.');
 const prev=Resale.project(old,before,d.sale),now=sales(),left=Investment.project(old,before,prev,d.investRate),right=compareInvestment(now);
 const a=pickInvestment(left),b=pickInvestment(right),y=b.year;
 const z={year:y,budget:d.budget,rate:d.investRate,metric:d.metric,growth:d.sale.growth,manual:d.sale.prices[y]!=null};
 const oldLimit=Deal.evaluate(old,d.sale,z).result,newLimit=Deal.evaluate(p,d.sale,z).result;
 const show=(v,n)=>v==null?'—':eur(v,n);
 const row=(t,v,w,n=2)=>`<tr><td>${t}</td><td>${show(v,n)}</td><td><b>${show(w,n)}</b></td><td>${v==null||w==null?'—':signedSale(w-v,n)}</td></tr>`;
 const cap=Math.max(...left.rows.concat(right.rows).map(k=>abs(k.delta)),1);
 const graph=right.rows.map((v,i)=>`<div class="rrLine"><b>${yearsLabel(v.year)}</b><div>${[left.rows[i],v].map((k,j)=>`<div class="rrBar"><i style="left:${50+Math.min(0,k.delta)*49/cap}%;width:${abs(k.delta)*49/cap}%;background:${j?'#047d69':'#91a7c8'}"></i></div>`).join('')}</div><span>${signedSale(left.rows[i].delta)}<br><b>${signedSale(v.delta)}</b></span></div>`).join('');
 const variant=(paid,u)=>{
 const q={...p,maintenancePaid:paid,rules:{...p.rules,...u}},rr=studyProjection(q);
 return pickInvestment(Investment.project(q,rr,Resale.project(q,rr,d.sale),d.investRate)).delta;
 };
 const indexed=p.deed?.auto?'au barème':p.rules.indexedNotary?'proportionnels':'fixes';
 return `<div class="stack rrReport">
 <div class="between rrActions"><h2>${safe(d.name)} · ${yearsLabel(y)}</h2><div class="row">${btn('go:rules','Modifier les hypothèses','settings','link')}${btn('rrPrint','Imprimer en PDF','download','btn primary')}</div></div>
 <div class="rrIntro"><div><small>V4.0 · ${invRate(d.investRate)} net par an · Vente à ${cash(b.price)}</small><h2>${abs(b.delta)<.005?'Équilibre':b.delta>0?'L’immobilier gagne '+cash(abs(b.delta))+' de plus':'Le placement gagne '+cash(abs(b.delta))+' de plus'}</h2><p>${eur(p.price)} net vendeur · Apport ${eur(r.down)} · Prêt sur ${r.term} ans · Mensualité ${cash(r.payment)}</p></div><div>Évolution de l’écart<strong>${signedSale(b.delta-a.delta,2)}</strong><small>en faveur ${b.delta>=a.delta?'de l’immobilier':'du placement'}</small></div></div>
 <div class="rrCompare"><section class="box"><h2>Les deux calculs</h2><p class="note">Même dossier, règles de chaque version. Montants en euros courants.</p>
 ${tbl(['Indicateur','V1.4','V4.0','Variation'],
 row('Effort mensuel en an 1',before.first,r.first)+row('Effort avant la vente, prêt en cours',before.mean,r.mean)+row('Mois le plus coûteux',before.month,r.month)+row('Impôts locatifs jusqu’à la vente',before.totalTax,r.totalTax)+row('Apport et versements à '+y+' ans',a.contributed,b.contributed)+row('Impôt à la vente',getSaleRow(prev).tax,getSaleRow(now).tax)+row('Gain immobilier',a.propertyGain,b.propertyGain)+row('Gain financier',a.fundGain,b.fundGain)+row('Écart immo − placement',a.delta,b.delta)+(newLimit?row('Plafond selon le budget',oldLimit.budget,newLimit.budget,0)+row('Seuil du placement',oldLimit.yieldLimit,newLimit.yieldLimit,0)+row('Prix maximal combiné',oldLimit.price,newLimit.price,0):''))}
 <p class="note">${newLimit?'Objectif de '+cash(z.budget)+' par mois · '+metrics[z.metric].toLowerCase()+'. Frais de notaire '+indexed+' en V4.0. '+(z.manual?'Prix de vente manuel.':p.rules.linked?'Revente liée au prix négocié.':'Valeur de revente conservée pendant la négociation.'):'Offre bancaire fixe, prix plafond indisponible.'} La V1.4 utilisait le solde net et pouvait étaler le budget après la fin du prêt. ${d.budget<0?'Le budget négatif demande un excédent.':'La moyenne V4.0 porte sur les versements positifs pendant le crédit avant la vente.'}</p></section>
 <div class="stack"><section class="box"><h2>Immobilier moins placement</h2><p class="note">À gauche du zéro, le placement l’emporte.</p><div class="rrLegend"><span>■ V1.4</span><b>■ V4.0</b></div>${graph}</section>
 <section class="box"><h2>Et si l’entretien changeait ?</h2><p class="note">Écart entre les deux gains à ${yearsLabel(y)} pour ${cash(p.maintenance)} par mois en an 1.</p>${line('Tout dépensé',signedSale(variant(true,{}),2))+line('Moitié mise en réserve',signedSale(variant(false,{expenseShare:50}),2))+line('Tout mis en réserve',signedSale(variant(false,{expenseShare:0}),2))}
 <p class="note">Réserve nette des retraits pour travaux. Les trois lignes sont des scénarios distincts.</p></section></div></div>
 <section class="box rrDesc"><h2>Hypothèses à vérifier</h2>
 <p>${p.maintenancePaid?'Entretien entièrement dépensé et supposé déductible.':'Entretien payé à '+pct(p.rules.expenseShare)+', solde en réserve.'} Vacance de ${pct(p.vacancy)} · impayés nets de ${pct(p.rules.badDebt)}. ${p.rules.vacantCondo?'Charges non récupérées pendant la vacance en an 1 · '+cash(r.years[0].unlet)+'.':'Copropriété récupérée sans réduction pour vacance.'} ${p.rules.csg?'CSG déductible estimée avec un an de décalage.':'CSG différée exclue.'} Frais bancaires retenus en déduction · ${cash(r.years[0].bank)}. ${getSaleRow(now).manualTax?'Impôt de vente saisi manuellement.':p.rules.autoTax?'Plus-value estimée selon la durée de détention.':'Impôt de cession exclu.'}</p>
 <p>Avec une inflation de ${pct(p.rules.inflation)} par an, les capitaux finaux en euros d’aujourd’hui atteignent ${cash(b.propertyCapital/(1+p.rules.inflation/100)**y)} pour le logement et ${cash(b.fundCapital/(1+p.rules.inflation/100)**y)} pour le placement. Estimation à législation constante, à rapprocher des justificatifs et de la situation fiscale du foyer.</p></section></div>`;
}
