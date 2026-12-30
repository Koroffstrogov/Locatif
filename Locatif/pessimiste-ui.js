// Cette vue utilise exclusivement le catalogue livré, même après l'import d'une variante.
const stressColumns={code:'Bien',asking:'Prix affiché',effort:'Pic actuel',down:'Apport minimal',upfront:'Total au départ',offer:'Prix à négocier',drop:'Baisse requise',maxOffer:'Pic à ce prix'};
const stressCaptions={effort:'avec 17 000 €',down:'au prix affiché',offer:'avec 17 000 €'};
const stressPeriod=peak=>peak.works>.004?riskWhen(peak):'Année '+peak.date;
const stressPrecise=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:6,maximumFractionDigits:6})+' €';
function pcHead(columns){
 const sort=(k,label)=>`<button data-pc-sort="${k}">${label}<span aria-hidden="true"></span></button>`;
 return Object.entries(columns).map(([k,label])=>{
  const sub=columns===stressColumns?(k==='upfront'?sort('reserve','dont réserve'):stressCaptions[k]):null;
  return `<th scope="col">${sort(k,label)}${sub?'<small>'+sub+'</small>':''}</th>`;
 }).join('')+'<th scope="col" aria-label="Détail"></th>';
}
function stressInfo(){
 const v=ProjectCompare.downside;
 return `<details id="pcStressInfo">
  <summary>Risques cumulés <span> Loyer −${v.rentLoss} % · ${v.vacantMonths} mois vacant/an · Prêt ${v.rate} % · Gestion ${v.management} % · Taxe et copro +${v.costRise} %</span></summary>
  <div><p>Les huit annonces d’origine sont simulées en location nue au réel avec un emprunt sur 25 ans. Tu peux conserver le prix affiché et ajuster l’apport, ou garder 17 000 € d’apport et négocier le prix. Tes dossiers enregistrés restent inchangés.</p>
  <p>Le loyer hors charges baisse de ${v.rentLoss} %. La vacance passe à un mois par an au total. La gestion coûte ${v.management} % des loyers encaissés. La taxe foncière et la copropriété augmentent de ${v.costRise} %, sans majorer la somme récupérée par mois occupé.</p>
  <p>L’entretien de 80 € par mois reste payé. La garantie des loyers impayés, les assurances et les travaux prévus sont conservés. Les frais de revente de ${v.saleFee} % influencent le bilan final et restent hors budget mensuel.</p></div>
 </details>`;
}
function stressEntry(entry,index,budget){
 const source=entry.item,code=source.name.slice(0,2);
 try{
  const x=ProjectCompare.pessimistic(source,budget);
  return {...x,index,code,down:x.funding?.down??null,upfront:x.funding?.total??null,
   reserve:x.funding?.reserve??null,maxOffer:x.atOffer?.peak.value??null};
 }catch(e){return {source,item:source,index,code,asking:source.p.price+source.p.agency,error:e.message,budget}}
}
function stressRow(r){
 const {index,asking,agency,offer,effort,discount,drop,atOffer,atMin,risk,funding:f}=r;
 const peak=risk?.now.peak,after=atOffer?.peak;
 const missing=atMin?'Impossible':'À vérifier';
 const fundingTitle=f?.at?pcMoney(f.down):f?'Impossible':'À vérifier';
 const delta=f?.at?(f.additional>0?'+ '+pcMoney(f.additional):f.additional<0?pcMoney(-f.additional)+' de moins':'Apport actuel'):'';
 const detail=text=>'<button type="button" data-pc-details="'+index+'" aria-label="Détail de '+r.code+' · '+text+'">'+text+'</button>';
 return `<tr data-pc-code="${r.code}" data-pc-id="${index}" data-impossible="${!!atMin}">
  <th scope="row">${pcName(r)}</th>
  <td class="pcPrice" data-label="Prix affiché">${pcMoney(asking)}${agency?'<small>Agence incluse</small>':''}</td>
  <td class="psCurrent" data-label="Pic avec 17 000 €">${peak?cash(effort):'—'}${peak&&peak.value>0?'<small>'+stressPeriod(peak)+'</small>':''}</td>
  <td class="psDown" data-label="Apport minimal">
   <button type="button" data-pc-funding="${index}" aria-label="Apport minimal au prix affiché de ${r.code} · ${fundingTitle}">${fundingTitle}</button>
   ${f?'<small>'+(f.at?delta:'Même comptant')+'</small>':''}</td>
  <td class="psBase" data-label="Total au départ">${f?.at?'<b>'+cash(f.total)+'</b><small>'+(f.reserve?'dont '+cash(f.reserve)+' de réserve':'Sans réserve')+'</small>':'—'}</td>
  <td class="pcOffer psOffer" data-label="Prix avec 17 000 € d’apport">${detail(offer!=null?pcMoney(offer):missing)}
   ${offer!=null?(agency?'<small>'+pcMoney(offer-agency)+' net vendeur</small>':r.ok?'<small>Prix actuel</small>':''):atMin?'<small>'+(atMin.peak.works>.004?'Travaux en '+atMin.peak.date:'Apport et budget')+'</small>':''}</td>
  <td class="pcCut" data-label="Baisse requise">${offer==null?'—':r.ok?'Aucune':'<b>'+pcMoney(discount)+'</b><small>'+pct(drop,1)+'</small>'}</td>
  <td class="psMax" data-label="Pic à ce prix">${after?'<b>'+cash(after.value)+'</b><small>Sans réserve '+cash(atOffer.cashPeak)+'</small>':atMin?'<span>Hors budget</span>':'—'}</td>
  <td class="pcOpen"><button type="button" data-pc-details="${index}" aria-label="Voir le calcul de ${r.code}">${ic('chev')}</button></td>
 </tr>`;
}
function stressDetail(r){
 const {item,source,budget,asking,baseTarget,risk,atOffer,offer,atMin,discount}=r;
 if(r.error||!risk)return show(source.name,notice(safe(r.error||'Dossier à vérifier'),'caution'));
 const {p}=item,peak=risk.now.peak,fee=p.agency;
 const precise=stressPrecise;
 const intro=atOffer?`<div class="psResult"><span>Prix à négocier avec ${pcMoney(p.down)} d’apport, honoraires compris</span><strong>${pcMoney(offer)}</strong>
  ${fee?'<span>'+pcMoney(offer-fee)+' net vendeur + '+pcMoney(fee)+' d’honoraires acquéreur</span>':''}
  <span>${r.ok?'Le prix affiché respecte déjà ton budget.':'Baisse de '+pcMoney(discount)+' sur '+pcMoney(asking)+' ('+pct(r.drop,1)+').'}</span></div>
  ${line('Versement moyen après négociation',cash(atOffer.mean)+'/mois')}
  ${line('Pic avec réserve'+(atOffer.peak.value>.004?' · '+stressPeriod(atOffer.peak):''),cash(atOffer.peak.value),true)}
  ${line('Mois au-dessus de '+pcMoney(budget),atOffer.over+' sur '+atOffer.months)}
  ${r.ok?line('Plafond strict avec honoraires',pcMoney(r.target)):''}
  <h3>Et si le logement est vide en janvier ?</h3>
  ${line('Pic sans réserve à ce prix',cash(atOffer.cashPeak))}
  ${line('Mois au-dessus du budget sans réserve',atOffer.cashOver+' sur '+atOffer.months)}
  ${line('Prix plafond sans réserve',r.noReserve==null?'Impossible':pcMoney(r.noReserve))}
  ${atOffer.cashOver?line('Réserve pour lisser la vacance',cash(r.buffer),true):''}
  ${atOffer.cashOver?'<p>Prévois cette avance en plus des '+pcMoney(p.down)+' d’apport. En janvier, tu ne touches ni loyer ni provisions et tu ne paies pas de gestion. Les recettes des onze mois loués reconstituent la réserve. Cette avance ne s’ajoute pas aux charges.</p>':'<p>Ce prix permet de tenir le budget même en concentrant la vacance en janvier.</p>'}
  ${r.noReserve==null?'<p>Au prix minimal compatible avec l’apport, le mois sans loyer demanderait encore '+cash(r.minCash)+'.</p>':''}
  <details class="psProof"><summary>Comment le plafond est-il vérifié ?</summary>
   <p>Le calcul teste chaque mois avant arrondi. Le prêt, l’assurance, les frais d’acte et la fiscalité sont recalculés à chaque prix.</p>
   ${line('Pic à '+pcMoney(r.target),precise(r.limitPeak))}
   ${line('Pic à '+pcMoney(r.target+1),precise(r.nextPeak))}
   <p>Un euro de plus sur le prix d’achat ferait dépasser ${pcMoney(budget)} sur au moins un mois.</p>
  </details>`:
  atMin?notice('Aucun prix ne permet de tenir '+pcMoney(budget)+' par mois avec cet apport. Même au prix minimal compatible de '+pcMoney(atMin.total)+', il resterait '+cash(atMin.peak.value)+' à verser en '+riskWhen(atMin.peak)+(riskCause(atMin.peak)?', avec '+riskCause(atMin.peak):'')+'.','caution'):
  notice(safe(r.reason||'Vérifie les données du projet.'),'caution');
 show(r.code+' · '+source.listing.town+' · Pessimiste',`<div class="pcDetail psDetail">${intro}
  ${atMin?'<p>Ce calcul tient déjà compte de la réserve de vacance. Sans cette réserve, le pic atteindrait '+cash(r.minCash)+' au même prix.</p>':''}
  <div class="actions"><button type="button" id="psCopy" class="btn primary">${atOffer&&!r.ok?'Tester ce prix sur une copie':'Créer une copie au prix affiché'}</button>${btn('close','Fermer')}</div>
  <button type="button" class="psSwitch" id="psShowDown">Voir l’apport au prix affiché de ${pcMoney(asking)} ${ic('chev')}</button>
  <h3>Avant négociation</h3>
  ${line('Prix de l’annonce',pcMoney(asking))}
  ${line('Pic au prix affiché · '+stressPeriod(peak),cash(peak.value))}
  ${line('Plafond strict sans risques cumulés',baseTarget!=null?pcMoney(baseTarget):'Impossible')}
  ${line('Plafond strict pessimiste',atOffer?pcMoney(r.target):'Impossible',true)}
  <h3>Les risques cumulés</h3>
  ${line('Loyer HC / mois',cash(source.p.rent)+' → '+cash(p.rent))}
  ${line('Vacance totale','1 mois par an')}
  ${line('Gestion des loyers encaissés',pct(p.management))}
  ${line('Emprunt sur '+p.term+' ans',pct(p.rate))}
  ${line('Taxe foncière / an',cash(source.p.propertyTax)+' → '+cash(p.propertyTax))}
  ${line('Copropriété / an',cash(source.p.condo)+' → '+cash(p.condo))}
  ${line('Récupérable par mois occupé',cash(p.condo*p.recovery/1200))}
  ${line('Entretien payé par mois',cash(p.maintenance))}
  ${p.works?line('Travaux à l’achat',cash(p.works)):''}
  ${p.extra?line('Travaux en janvier '+(p.plan.start+p.extraYear-1),cash(p.extra)):''}
  ${line('Frais de revente',pct(item.sale.percent))}
  <p>Le plafond porte sur les 300 mois simulés, hors apport et revente. Les charges et impôts récurrents sont répartis sur douze mois. La réserve de vacance ne couvre pas les factures payées en une seule fois.</p>
  <p>Le plafond traduit ton budget. Il ne prédit ni le prix de marché ni l’accord du vendeur.</p>
 </div>`);
 $('psShowDown').onclick=()=>stressFunding(r);
 $('psCopy').onclick=()=>stressCopy(r,false);
}
function stressFunding(r){
 const {item,asking,budget,funding:f}=r;
 if(!f)return stressDetail(r);
 const {p}=item,{at,paidInFull:full,previous}=f;
 const diff=at?f.total-p.down:0;
 const body=at?`
  <div class="psResult psFunds">
   <span>Apport minimal pour acheter à ${pcMoney(asking)}</span>
   <strong>${pcMoney(f.down)}</strong>
   <span>${f.additional===0?'Ton apport suffit exactement.':pcMoney(Math.abs(f.additional))+(f.additional>0?' de plus':' de moins')+' que les '+pcMoney(p.down)+' prévus.'}</span>
  </div>
  ${line('Apport versé à l’achat',pcMoney(f.down))}
  ${line('Réserve de vacance à garder disponible',cash(f.reserve))}
  ${line('Total à prévoir au départ',cash(f.total),true)}
  ${diff>0?line('À ajouter aux '+pcMoney(p.down)+', réserve incluse',cash(diff)):''}
  <div class="actions"><button type="button" class="btn primary" id="psCopyDown">Tester cet apport sur une copie</button>${btn('close','Fermer')}</div>
  <h3>Sur les ${at.months} mois simulés</h3>
  ${line('Versement moyen',cash(at.mean)+'/mois')}
  ${line('Pic mensuel'+(at.peak.value>.004?' · '+stressPeriod(at.peak):''),cash(at.peak.value),true)}
  ${line('Mois au-dessus de '+pcMoney(budget),at.over+' sur '+at.months)}
  ${line('Pic sans réserve avec cet apport',cash(at.cashPeak))}
  ${line('Apport minimal sans réserve',f.withoutReserve==null?'Impossible':pcMoney(f.withoutReserve))}
  ${f.withoutReserve==null?'<p>Sans réserve, même en achetant comptant, un janvier sans locataire demanderait '+cash(full.cashPeak)+'.</p>':''}
  <details class="psProof"><summary>Comment l’apport minimal est-il vérifié ?</summary>
   <p>Le prix affiché et les frais d’achat restent fixes. Chaque essai recalcule le prêt, son assurance et les impôts. Le seuil est vérifié avant arrondi.</p>
   ${line('Pic avec '+pcMoney(f.down)+' d’apport',stressPrecise(at.peak.value))}
   ${previous?line('Pic avec '+pcMoney(Math.ceil(f.down)-1)+' d’apport',stressPrecise(previous.peak.value)):'<p>Aucun apport à l’achat n’est nécessaire pour ce budget.</p>'}
  </details>`:
  notice('Aucun apport ne suffit pour tenir '+pcMoney(budget)+' par mois au prix affiché de '+pcMoney(asking)+'. Même sans emprunt et avec une réserve de vacance, il resterait '+cash(full.peak.value)+' à verser en '+riskWhen(full.peak)+'.','caution')+
  (full.peak.works?line('Travaux prévus en '+riskWhen(full.peak),cash(full.peak.works)):'')+
  line('Pic sans emprunt ni réserve',cash(full.cashPeak));
 show(r.code+' · '+item.listing.town+' · Prix affiché',`<div class="pcDetail psDetail">${body}
  <button type="button" class="psSwitch" id="psShowOffer">Voir la négociation avec ${pcMoney(p.down)} d’apport ${ic('chev')}</button>
  <h3>Coût de l’achat</h3>
  ${line('Prix affiché',pcMoney(asking))}
  ${p.agency?line('Dont honoraires acquéreur inclus',pcMoney(p.agency)):''}
  ${line('Frais d’acte',cash(p.notary))}
  ${p.works?line('Travaux à l’achat',cash(p.works)):''}
  ${line('Frais de financement conservés',cash(p.fees))}
  ${line('Coût total hors réserve',cash(full.cost),true)}
  ${at?line('Capital emprunté',cash(at.principal))+line('Mensualité du prêt avec assurance',cash(at.payment)):''}
  <p>La réserve de vacance compense un janvier sans locataire chaque année. Les onze mois loués la reconstituent. Elle reste disponible sur ton compte et ne réduit pas le prêt.</p>
  <p>Charges et impôts récurrents sont lissés sur douze mois. L’apport et la revente sont exclus du plafond mensuel. Des factures ponctuelles ou une vacance plus longue peuvent entraîner un dépassement.</p>
 </div>`);
 if(at)$('psCopyDown').onclick=()=>stressCopy(r,true);
 $('psShowOffer').onclick=()=>stressDetail(r);
}
function stressCopy(r,useDown){
  const {item,asking,budget,atOffer,offer,ceiling,funding:f}=r;
  const copy=duplicate(clean(item),useDown?'Apport '+pcMoney(f.down):'Pessimiste · '+pcMoney(offer??asking));
  if(useDown){
   copy.p.down=f.down;
   copy.variable='down';
  }else if(atOffer&&!r.ok){
   stopEstimate(copy,'price');
   copy.p=E.atPrice(copy.p,ceiling);
  }
  const reserve=useDown?f.reserve:atOffer?.cashOver?r.buffer:0;
  copy.notes=('PESSIMISTE · '+pcMoney(budget)+' maximum par mois. Prix honoraires inclus de '+pcMoney(copy.p.price+copy.p.agency)+', apport de '+pcMoney(copy.p.down)+'. '+(reserve?'Réserve de vacance de '+cash(reserve)+' en plus de l’apport. ':'')+'Loyer HC −10 %, un mois vacant par an, prêt 4 %, gestion 7 %, taxe et copropriété +20 %, frais de revente 5 %. Les notes suivantes décrivent l’annonce d’origine.\n\n'+copy.notes).slice(0,3000);
  add(copy,'home');
  toast('Copie pessimiste enregistrée. L’annonce d’origine reste inchangée.');
}
