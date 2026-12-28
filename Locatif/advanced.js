function advancedPanel(){
 const f=E.fiscalConfig(p.fiscal21),active=f.jobs.filter(a=>a.year<=r.horizon);
 return `<section id="adv21" class="box"><div class="between"><div><h2>Foncier du foyer</h2><p class="sub">Location nue · ${yearsLabel(r.horizon)}</p></div>${btn('advanced','Régler les hypothèses','settings','btn primary')}</div>
 <div class="tiles21"><div>Autres biens<b>${f.other?eur(p.otherRent)+' / an dès l’an '+f.otherFrom:'Non intégrés'}</b></div><div>Copropriété<b>${f.copro?'Provisions et reprise':'Coût moyen'}</b></div><div>Travaux programmés<b>${eur(active.reduce((s,j)=>s+j.amount,0))}</b></div><div>Déficits antérieurs<b>${eur(p.rules.priorLoss+f.prior.reduce((s,j)=>s+j.left,0))}</b></div></div>
 ${f.other?'<p class="note">Le revenu du foyer doit exclure les revenus fonciers saisis ici. Les loyers des autres biens influencent l’impôt, sans entrer dans la trésorerie du projet.</p>':''}
 ${f.jobs.length>active.length?notice('Certains travaux sont prévus après la vente et sont écartés.','caution'):''}
 ${f.jobs.length?'<div class="tlband">'+f.jobs.slice().sort((a,b)=>a.year-b.year).map(j=>'<span class="tlchip">An '+j.year+' · '+safe(j.name)+' · '+cash(j.amount)+'</span>').join('')+'</div>':''}
 ${!r.errors.length&&r.years.at(-1).fiscal.risk?notice('Vente à '+yearsLabel(r.horizon)+' · '+(f.except?'exception supposée, sans reprise.':'régularisation estimée du déficit de '+signed(r.years.at(-1).fiscal.exitAdjustment)+', intégrée au solde de vente.'),'caution'):''}</section>`;
}
function fiscalDetails(y){
 const f=y.fiscal,c=y.copro,end=r.years.at(-1).fiscal;
 const rows=r.years.map(a=>`<tr><td>${btn('fy21:'+a.year,'An '+a.year,'','cellbtn')}</td>${[a.fiscal.combined,a.globalLoss,a.used,a.pool,a.fiscal.baseWith,a.fiscal.baseWithout,a.tax].map(v=>'<td>'+cash(v)+'</td>').join('')}</tr>`).join('');
 return `<section class="box"><div class="between"><h2>Du résultat du bien à l’impôt du foyer</h2>${yrMenu()}</div>
 <div class="grid21"><div>${line('Résultat du bien',signed(y.regime==='micro'?y.rent*.7:y.real))+line('Autres biens nus',signed(f.other))+line('Résultat commun',signed(f.combined),true)+line('Déficit lié aux intérêts',cash(f.interestLoss))+line('Imputé sur le revenu global',cash(y.globalLoss))+line('Reports consommés',cash(y.used))+line('Reports expirés',cash(y.expired))+line('Stock à reporter',cash(y.pool),true)}</div>
 <div>${line('Base foncière avec le bien',cash(f.baseWith))+line('Base sans le bien',cash(f.baseWithout))+line('Variation de CSG déductible',signed(y.csg))+line('Variation de base IR',signed(y.baseIR),true)+line('Variation d’IR',signed(y.ir))+line('Variation des prélèvements',signed(y.social))+line('Coût fiscal du projet',signed(y.tax),true)}
 <p class="note">Un montant négatif représente une économie. Les reports les plus anciens sont utilisés en premier.</p></div></div>
 ${c?notice('Provisions de '+cash(c.paid)+' moins régularisation des appels précédents de '+cash(c.adjustment)+' donnent '+cash(c.deduction)+' déductibles. Montant à réintégrer en année suivante estimé à '+cash(c.reverse)+'. Coût net de trésorerie cette année · '+cash(y.condo)+'.'):''}
 ${y.billed?notice('Travaux payés · '+cash(y.billed)+' dont '+cash(y.drawn)+' sur réserve. Déduction au régime retenu · '+cash(y.regime==='micro'?0:y.workDed)+'.'):''}
 ${f.stock.length?'<p class="note">Reports avant vente · '+f.stock.map(a=>cash(a.left)+' utilisables jusqu’en '+((p.plan?.start||2026)+a.end-1)).join(' · ')+'</p>':''}
 ${end.risk?notice('À la vente en année '+r.horizon+', '+cash(end.risk)+' d’imputations récentes restent à vérifier. '+(p.fiscal21?.except?'Exception activée.':'Correction estimée de l’impôt · '+signed(end.exitAdjustment)+'. Stock recalculé · '+cash(end.exitPool)+'. Cette correction figure dans Revente et ne modifie pas les impôts déjà versés.'),'caution'):''}
 <details class="fold"><summary>Suivre les déficits année par année</summary>${tbl(['Année','Résultat commun','Imputé','Utilisé','Stock','Avec bien','Sans bien','Impôt du projet'],rows)}</details></section>`
}
function editFiscal(){
 const f=E.fiscalConfig(p.fiscal21),start=p.plan?.start||2026;
 const field=(k,label,v,max=1e8,min=0)=>`<label>${label}<input data-f21="${k}" required type="number" step="${min===1?1:.01}" min="${min}" max="${max}" value="${v}"></label>`;
 const toggle=(k,label,on)=>`<label class="ag19"><input id="f21-${k}" type="checkbox" ${on?'checked':''}>${label}</label>`;
 const row=(k,x)=>`<div class="row21" data-entry="${k}"><div class="hhInputs">${k==='prior'?field('left','Montant (€)',x.left)+field('end','Années restantes',x.end,10,1):field('year','N° année',x.year,50,1)+(k==='jobs'?`<label>Chantier<input maxlength="55" data-job value="${safe(x.name)}"></label>`+field('amount','Payé (€)',x.amount)+field('ded','Déductible (€)',x.ded):field('paid','Provisions (€)',x.paid)+field('reverse','Reprise en N+1 (€)',x.reverse))}</div><button type="button" class="link" data-remove>Retirer</button></div>`;
 const list=(k,title)=>`<div id="list-${k}">${f[k].map(a=>row(k,a)).join('')}</div><button type="button" class="btn" data-plus="${k}">+ ${title}</button>`;
 show('Foncier du foyer',`<form id="form21"><p>Année 1 · ${start}. Vente en fin de ${start+r.horizon-1}. Les montants sont en euros, pour une année entière.</p>
 <h3>Autres locations nues</h3>${toggle('other','Inclure ces biens dans les deux calculs du foyer',f.other)}
 <div class="hhInputs">${field('otherFrom','À partir de l’année n°',f.otherFrom,50,1)+field('gross','Loyers bruts annuels',p.otherRent)+field('charges','Charges déductibles hors intérêts',f.charges)+field('interest','Intérêts et frais assimilés',f.interest)}</div>
 <p class="note">Les autres loyers et charges sont constants à partir de cette année. Seule leur incidence fiscale sur le projet est calculée. Une fois activé, indique dans le profil le revenu imposable hors de toutes les locations intégrées ici. Sinon seuls les loyers bruts servent au seuil micro. Le même régime est supposé pour ces biens.</p>
 <h3>Copropriété au réel</h3>${toggle('copro','Déduire les provisions et régulariser en N+1',f.copro)}
 <div class="hhInputs">${field('opening','Reprise en an 1 sur appels antérieurs',f.opening)}</div>
 <p class="note">Par défaut, appels de ${cash(p.condo)} en année 1 puis indexation. La reprise estimée correspond à la part récupérée. Pour un décompte précis, indique l’année du paiement, les provisions et la part récupérable ou non déductible à reprendre l’année suivante. La trésorerie suit le taux de récupération et la vacance. Le solde après la vente reste hors projection.</p>
 ${list('calls','Décompte annuel')}
 <h3>Programme de travaux</h3><p class="note">Paiement en janvier sur la réserve disponible puis sur tes fonds. Ces montants s’ajoutent aux travaux initiaux et à la dépense ponctuelle existante (${cash(p.extra)}). Ne saisis chaque facture qu’une fois. Écarte construction et agrandissement de la part déductible. Vérifie chaque facture avant de la retenir aussi pour la plus-value.</p>
 ${list('jobs','Chantier')}
 <h3>Déficits et revente</h3><div class="hhInputs">${field('priorLoss','Premier report (€)',p.rules.priorLoss)+field('yearsLeft','Années restantes',p.rules.yearsLeft,10,1)+field('lossLimit','Plafond ordinaire (€)',p.rules.lossLimit,10700)}</div>
 ${list('prior','Autre report antérieur')}
 <p class="note">Un an restant signifie que le report expire après l’année 1. Les intérêts excédentaires restent reportables sur les revenus fonciers. Le modèle suppose un revenu global suffisant, hors régime spécial et plafond énergétique majoré.</p>
 ${toggle('except','Exception justifiée au maintien en location · désactiver la reprise',f.except)}
 <p class="note">Par défaut, vente après le 31 décembre du dernier exercice. Le moteur reconstitue les trois derniers exercices en reportant la part d’imputation supplémentaire attribuée au projet. Hors intérêts de retard, pénalités et ventilation exacte entre immeubles. À vérifier en cas de cession.</p>
 <p class="note"><a target="_blank" rel="noopener" href="https://bofip.impots.gouv.fr/bofip/4142-PGP.html/identifiant=BOI-RFPI-BASE-30-20-20250916">Déficits et revente</a> · <a target="_blank" rel="noopener" href="https://www.impots.gouv.fr/particulier/questions/comment-puis-je-deduire-les-provisions-pour-charges-de-mes-revenus-fonciers">Copropriété</a> · <a target="_blank" rel="noopener" href="https://www.impots.gouv.fr/particulier/questions/quels-travaux-puis-je-deduire-de-mes-revenus-fonciers">Travaux</a></p>
 <div class="sticky21"><div id="err21" role="status"></div><button class="btn primary" type="submit">Appliquer au projet</button> ${btn('close','Annuler')}</div></form>`);
 const form=$('form21');
 form.onclick=e=>{
  const k=e.target.dataset.plus;
  if(e.target.hasAttribute('data-remove'))e.target.closest('.row21').remove();
  if(k){const list=$('list-'+k);list.insertAdjacentHTML('beforeend',row(k,{year:Math.min(50,year+list.children.length),amount:0,ded:0,name:'',paid:p.condo,reverse:Math.round(p.condo*p.recovery)/100,left:0,end:10}));list.lastElementChild.querySelector('input').focus()}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const values=el=>Object.fromEntries([...el.querySelectorAll('[data-f21]')].map(a=>[a.dataset.f21,a.valueAsNumber]));
  const input=values(form);
  for(const k of ['other','copro','except'])input[k]=$('f21-'+k).checked;
  for(const k of ['jobs','calls','prior'])input[k]=[...form.querySelectorAll('[data-entry="'+k+'"]')].map(el=>({...values(el),name:el.querySelector('[data-job]')?.value}));
  try{
   if(input.jobs.some(j=>j.ded>j.amount))throw Error('La déduction dépasse le montant payé sur un chantier.');
   if(input.calls.some(a=>a.reverse>a.paid))throw Error('La reprise dépasse les provisions.');
   p.fiscal21=E.fiscalConfig(input);p.otherRent=input.gross;
   for(const k of ['priorLoss','yearsLeft','lossLimit'])p.rules[k]=input[k];
   $('dialog').close();render();save();toast('Fiscalité du foyer actualisée');
  }catch(err){$('err21').textContent=err.message}
 };
}
