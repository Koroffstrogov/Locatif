// Les espaces donnent accès aux mêmes écrans de calcul détaillé.
let v3Regime=0,v3Other=4;
const v3Names=['Nu au réel','Micro-foncier','LMNP au réel','Micro-BIC','SCI · Capitalisation','SCI · Distribution'];
const v3Routes=['En direct · nu · charges réelles','En direct · nu · forfait','En direct · meublé · charges réelles','En direct · meublé · forfait','Société · nu · IS · conserver','Société · nu · IS · distribuer'];
function v3Session(item){
 chargeMode=false;chargeStep=0;
 homeReset();
 v3Regime=item.strategy??(item.p.regime==='micro'?1:0);v3Other=v3Regime>=4?0:4;v3Phase='year';v3N=1;v3Lens='cash';v3Monthly=false;v3Focus=null;v3CompareReset()
}
function v3Remember(){d.strategy=v3Regime;save()}
function v3Parent(k){
 if(['home','learn','duel','project','opt','projects','info'].includes(k))return k;
 return ['study','sci'].includes(k)?'duel':['deal','solve','audit','compare','invest'].includes(k)?'opt':'project';
}
function v3Error(msg){return notice(safe(msg||r.errors[0]||'Une hypothèse doit être vérifiée.')+' '+btn('go:acq','Vérifier le financement','bank','link')+' '+btn('go:project','Voir les réglages','','link'),'caution')}
function v3Duration(){
 return choice('Durée de détention',Object.fromEntries(Array.from({length:30},(_,i)=>[i+1,'Vente à '+yearsLabel(i+1)])),r.horizon,'','id="v3Hold"')
}
function v3Select(){
 return `<select id="v3Selector" class="select" aria-label="Stratégie de détention">${['Location nue en direct','Location meublée en direct','SCI à l’IS · location nue'].map((g,j)=>`<optgroup label="${g}">${v3Names.slice(j*2,j*2+2).map((t,i)=>`<option value="${2*j+i}" ${2*j+i===v3Regime?'selected':''}>${t}</option>`).join('')}</optgroup>`).join('')}</select>`
}
function v3Header(){
 const names={home:'Ma simulation',learn:'Où va mon argent ?',project:'Mon projet',duel:'Pourquoi cet écart ?',opt:'Optimiser mon projet'};
 const text={learn:'',project:'Un seul jeu de données pour les six stratégies.',duel:'Compare deux stratégies sur le même bien et à la même date.',opt:'Choisis la décision à préparer.'};
 $('heading').innerHTML=`<div class="vTitle"><div><h1>${names[view]}</h1>${text[view]?'<p class="sub">'+text[view]+'</p>':''}</div><div class="vPick">${['home','project','learn'].includes(view)?v3Select():''}${v3Duration()}</div></div>`
}
function v3Change(el){
 if(el.id==='v3Selector'){
  v3Regime=+el.value;if(v3Other===v3Regime)v3Other=v3Regime>=4?0:4;
  if(v3Regime<2)p.regime=v3Regime?'micro':'reel';
  v3Focus=null;v3Remember();render()
 }else if(el.id==='v3Hold'){
  v3N=Math.min(v3N,+el.value);if(v3Phase==='sale')v3N=+el.value;
  changeHorizon(+el.value)
 }else{v3Speed=+el.value;v3Scene?.speed(v3Speed);if(v3Play)v3Schedule()}
}
function v3Card(k,note,t=pages[k][0]){
 return `<button class="vLink" data-act="go:${k}"><span class="soft">${ic(pages[k][1])}</span><span><b>${t}</b><small>${note}</small></span>${ic('chev')}</button>`
}
function v3Summary(){
 if(r.errors.length)return v3Error();
 try{
  const a=Flux.model(p,d,v3Regime,'year',1),b=Flux.model(p,d,v3Regime,'sale',r.horizon);
  if(b.blocked)return notice(safe(b.blocked)+' '+btn('go:duel','Autres stratégies','','link'),'caution');
  const end=b.row,exit=b.metrics.cash[2].value;
  const surplus=d.budget<0?(a.sci?a.row.received:a.metrics.cash[2].value):0;
  const monthly=(a.effort-surplus)/12;
  const label=monthly<-.005?'Surplus moyen':d.budget<0&&monthly>.005?'Déficit moyen':'Effort moyen';
  const premium=[2,3].includes(v3Regime)&&d.furnished?.premium;
  return `<div class="vTotals"><span>${v3Names[v3Regime]} · ${yearsLabel(r.horizon)}</span><strong>${signed(b.net)}</strong><small>${v3Regime>=4&&!d.sci.liquidate?'Gain encaissé hors solde conservé en SCI':'Gain net estimé après la vente'}</small>
  <div>${line('Versement initial',cash(end.down))+(premium?line('Loyer meublé HC / mois',cash(p.rent+premium)):'')+line(label+' / mois · an 1',cash(abs(monthly)))+line('Prix de revente',cash(end.price))+(exit<-.005?line('Complément à la vente',cash(-exit)):'')}</div>
  ${btn('go:learn','Suivre mon argent','cube','btn')}${btn('go:duel','Comparer','compare','link')}</div>
  ${b.risk?notice(safe(b.risk),'caution'):''}`
 }catch(e){return v3Error(e.message)}
}
function v3Project(){
 return `<div class="stack"><div class="vRoute"><span>${v3Routes[v3Regime]}</span>${btn('v3Choose','Comment choisir ?','help','link')}</div><div class="vGrid"><div class="vCol">${v3Regime>=4&&d.sciLoan?notice('La SCI utilise un prêt distinct. Les curseurs d’apport et de taux du prêt direct ne changent pas le résultat SCI. '+btn('sc-edit','Prêt SCI','bank','link')):''}${quick().replace('Réglages rapides','Le bien et le prêt').replace('Loyer hors charges',[2,3].includes(v3Regime)?'Loyer de base HC':'Loyer hors charges').replace(/<button[^>]+data-act="resetQuick".*?<\/button>/,'')}</div><div class="vCol"><div id="vQuickSummary">${v3Summary()}</div>
 <div class="vList">${v3Card('ope','Vacance, taxe foncière, travaux et copropriété')+v3Card('sale','Prix futur, frais de vente et pénalités','Prix de revente')+v3Card('timeline','Enfants, revenus et événements','Ma frise familiale')}</div></div></div>
 ${p.preset&&p.preset.net==null?notice('Le RFR de '+eur(p.preset.rfr)+' sert encore d’estimation du revenu imposable. '+btn('localFamily','Préciser mon foyer','edit','link'),'caution'):''}
 <section class="box"><h2>Approfondir le calcul</h2><p class="sub">Les écrans de budget et de fiscalité en direct utilisent la location nue. Les autres stratégies partagent le bien et disposent de leurs propres réglages.</p>
 <div class="vLinks">${v3Card('dash','Budget et effort du foyer','Location nue en direct')+v3Card('tax','Barème, autres loyers et déficits','Foyer et fiscalité du nu')+v3Card('study','Mobilier, amortissement et CFE','Location meublée')+v3Card('sci','Associés, frais, amortissement et IS')+v3Card('schedule','Capital et intérêts · prêt de référence')+v3Card('rules','Charges, financement et règles de calcul')}</div></section></div>`
}
function v3Optim(){
 return `<div class="stack"><section class="box"><h2>Préparer une offre</h2><p class="sub">Les outils de négociation et de financement partent du budget en location nue. Vérifie ensuite le résultat des six stratégies dans Comparer.</p>
 <div class="vLinks">${v3Card('deal','Tester des couples prix et loyer dans la matrice','Jusqu’où négocier ?')+v3Card('solve','Trouver le prix, le loyer ou l’apport qui respecte mon budget','Quel budget viser ?')+v3Card('compare','Confronter les mensualités de plusieurs banques','Quel crédit choisir ?')+v3Card('invest','Tester un taux net avec les mêmes versements','Et si je plaçais mon argent ?')}</div></section>
 <section class="box"><h2>Tester une hypothèse</h2><div class="vLinks">${v3Card('duel','Isoler le poids des impôts, des frais et du financement','Comparer deux stratégies')+v3Card('audit','Comprendre l’impact des anciennes règles de calcul','Retrouver l’étude historique')}</div></section></div>`
}
function v3Guide(){
 show('Découvrir Locatif',`<div class="vManual"><p>Dans <b>Accueil</b>, saisis le prix, le loyer et le prêt. Choisis une année du graphique pour voir le détail. Le prix à négocier dépend du budget mensuel et de la période choisis. Pour comparer à versements égaux, modifie le taux net du placement ou le prix de revente dans le bilan de fin de crédit. Ouvre <b>Mon projet</b> pour régler les autres hypothèses. Tu peux conserver plusieurs études dans <b>Mes projets</b>.</p>
 <h3>Renseigner une annonce</h3><p>Dans Mes projets, le catalogue compare les huit annonces à partir des hypothèses de chaque bien. Modifie le budget et la période pour tester le même objectif sur toutes les lignes. Une moyenne de 150 € peut cacher des mois plus coûteux. Choisis « Mois le plus coûteux » pour vérifier un plafond de 150 € chaque mois. Clique sur le nom pour voir le calcul, sur la flèche pour ouvrir un dossier ou sur « Exemples » pour tous les ajouter. Sur l’accueil, ouvre la fiche pour conserver la source, les surfaces, le bail et les documents reçus. Clique sur la mention sous un montant pour préciser son origine. Un champ manquant garde sa valeur provisoire dans la simulation.</p>
 <p>Dans « Loyer CC et provisions », saisis le montant charges comprises et les provisions. Le simulateur retient uniquement le loyer hors charges. Le budget du syndic reste distinct. Lie les provisions à la part récupérable uniquement si elles correspondent aux mêmes dépenses. Saisir directement un pourcentage annule ce lien.</p>
 <h3>Estimer les frais</h3><p>Une fiche vierge avec une surface à Chavanoz ou à Pont-de-Chéruy reçoit une première estimation de taxe foncière et de copropriété. Dans un projet existant, coche les postes à actualiser sur l’accueil. Les références et les taux sont consultables dans « Estimer les frais ». Vérifie le payeur des honoraires et leur inclusion dans le prix avant d’appliquer le calcul.</p>
 <h3>Qui paie les charges ?</h3><p>Dans Comprendre, ouvre « Charges · Qui paie quoi ? ». Suis le loyer, le syndic, les ordures ménagères et les autres dépenses. Teste des provisions différentes sans modifier le projet. À l’étape Déductions, change de régime pour voir comment le revenu imposable évolue.</p>
 <h3>1 · Qui achète et qui encaisse ?</h3><p>En direct, le foyer est propriétaire. Dans la SCI à l’IS, la société possède le bien et reçoit les loyers. Les deux stratégies SCI changent ce qu’elle fait des excédents.</p>
 <h3>2 · Suivre les mouvements</h3><p>Dans Comprendre, les rubans les plus larges indiquent les montants les plus élevés. Choisis Année ou Mois moyen pour la location. Les barres répartissent les entrées et les sorties du propriétaire.</p>
 <p>Choisis une flèche ou Pas à pas pour suivre un montant jusqu’à son destinataire. Une ligne du détail explique chaque opération. Clique sur la légende de la pièce pour connaître l’échelle. Lecture parcourt les périodes jusqu’à la vente.</p>
 <h3>3 · Expliquer la différence</h3><p>Dans Comparer, le graphique indique ce que chaque poste ajoute ou retranche au gain de la seconde stratégie. Les essais servent à tester les hypothèses.</p>
 <p>Les montants sont des projections en euros courants à règles constantes. Les exports PDF et échéanciers historiques portent sur le nu en direct. Les fichiers CSV du comparateur et de la SCI reprennent les autres stratégies.</p>
 <div class="vList">${v3Card('info','Hypothèses fiscales et limites du modèle')+v3Card('project','Modifier les données de départ')}</div></div>`)
}
