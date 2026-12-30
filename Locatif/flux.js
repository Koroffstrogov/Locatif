// Lecture des mêmes flux que les comparateurs. Les valeurs sont conservées
// sans arrondi jusqu’à l’affichage. Toute somme négative inverse le trajet.
(()=>{
'use strict';
const money=v=>v.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const number=v=>v.toLocaleString('fr-FR',{maximumFractionDigits:2});
const m=(label,value,detail)=>({label,value,detail});
// L’accueil et la visite animée lisent le même financement et le même scénario.
function projection(params,d,id,n){
 if(!Number.isInteger(id)||id<0||id>5)throw Error('Scénario inconnu.');
 if(!Resale.validYear(n))throw Error('Choisis une année de 1 à 30.');
 const sci=id>=4,meuble=id===2||id===3,s=Resale.clean({...d.sale,selected:n});
 const raw=sci&&d.sciLoan?{...params,...d.sciLoan,mode:'sim',rules:{...params.rules,indexedCover:false,indexedFees:false}}:params;
 const p=Engine.sync({...Engine.base,...raw,rules:Engine.rules(raw.rules)});
 const comp=sci?Sci.compare(p,d.sci,s):RegimeStudy.compare(p,d.furnished,s),x=comp.x;
 if(meuble&&p.rent+x.premium<0)throw Error('Le loyer meublé ne peut pas être négatif.');
 const scenario=comp.sets.find(t=>t.id===id);
 const proj=Engine.run({...p,rent:p.rent+(meuble?x.premium:0),regime:id===1?'micro':'reel'},n);
 if(proj.errors.length)throw Error(proj.errors[0]);
 return {sci,meuble,s,p,comp,x,scenario,proj};
}
function model(params,d,id,phase,n){
 if(!['buy','year','sale'].includes(phase))throw Error('Étape ou scénario inconnu.');
 if(phase==='buy')n=1;
 const {sci,meuble,s,p,comp,x,scenario,proj}=projection(params,d,id,n);
 const buy=phase==='buy',sale=phase==='sale',micro=id===1||id===3,owner=sci?'sci':'home';
 const b=scenario.annual[n-1],prev=scenario.annual[n-2];
 const y=proj.years[n-1],yearBefore=proj.years[n-2],factor=(1+p.costGrowth/100)**(n-1);
 const flows=[],events=[],metrics={},calendar=(p.plan?.start||2026)+n-1;
 const household=y.family?.before,kids=y.family?.s.kids??0,parts=household?.parts??null;
 const adults=y.family?.s.joint===false?1:2,tmi=household?.rate??y.tmi,hasProfile=!!household;
 const periodTax=sci?b.is+b.divTax:b.tax;
 const efforts=b.deposits.reduce((a,v)=>a+v,0),amort=sci?b.amort:b.dotI+b.dotM;
 const available=sci?b.cash:b.liquid,capital=sci?comp.capital:0,initial=sci?b.down-capital:0;
 const currentSurplus=sci?0:Math.max(0,y.before-b.tax-b.books-b.cfe-b.refresh+efforts);
 const held=sci?b.received:0,liquidity=available+b.reserve;
 const exit=sci?b.net:b.proceeds+liquidity;
 const noteKids=hasProfile?kids+' enfant'+(kids>1?'s':'')+' à charge, '+number(parts)+' part'+(parts>1?'s':'')+' et une tranche marginale de '+number(tmi)+' % avant le projet.':'Tranche marginale saisie de '+number(tmi)+' %. Le profil familial automatique est désactivé.';
 const manual=!sci&&!meuble&&s.taxes[n]!=null;
 const risk=[b.microWarning,b.risk?'Recettes meublées du foyer supérieures à 23 000 €. Vérifie le statut LMNP avant de retenir ce calcul.':sale&&!sci&&!meuble&&!manual&&!p.rules.autoTax?'La fiscalité de la vente en direct est désactivée et aucun montant n’est saisi pour cette date.':sci&&capital!==x.capital?'Capital limité au versement de départ. Vérifie les réglages de la SCI.':''].filter(Boolean).join(' ');
 function add(from,to,amount,label,detail){
  if(!Number.isFinite(amount))throw Error('Montant indisponible pour '+label);
  if(Math.abs(amount)<1e-8)return;
  if(amount<0)[from,to]=[to,from];
  flows.push({from,to,amount:Math.abs(amount),label,detail});
 }
 const actors={
  home:noteKids+' '+(sci?'Vous détenez les parts de la société. Seules les sommes effectivement versées au foyer alimentent votre compte personnel.':'Vous détenez le logement en direct. Les recettes et les dépenses passent par votre budget.'),
  property:buy?'Le vendeur reçoit le prix du bien. Les frais d’acquisition et les travaux s’ajoutent au prix.':sale?'Le nouvel acquéreur verse '+money(b.price)+'. Le prix de vente ne représente pas le gain.':'Le logement appartient '+(sci?'à la SCI':'au foyer')+'. Sa valeur de marché estimée est de '+money(b.price)+' à la fin de cette année.',
  bank:buy?'La banque finance '+money(proj.principal)+' sur '+proj.term+' ans. La dette reste à rembourser.':y.balance>.005?'Il reste '+money(y.balance)+' à rembourser après l’échéance de décembre.':'Le prêt est soldé à cette date.',
  tenant:'Le loyer retenu tient compte des périodes sans locataire et des impayés. Les charges récupérées réduisent les dépenses du bailleur.',
  state:sci?'La société paie l’impôt sur les sociétés. Le foyer peut aussi être imposé sur les distributions.':'Le calcul mesure le supplément d’impôt du foyer attribuable au bien, avec les prélèvements sociaux. La taxe foncière est comptée dans les charges.',
  notary:'L’acte officialise le changement de propriétaire. Les frais d’acquisition incluent notamment des droits et taxes reversés aux collectivités et à l’État.',
  works:'Ici sont regroupés les artisans, les fournisseurs, le syndic, l’agence et les assurances du bien. Les travaux et les versements en réserve sont distincts.',
  pro:'Une mission peut couvrir la comptabilité, la déclaration fiscale ou le suivi juridique. Le coût retenu dépend des hypothèses de ce projet.',
  saving:buy?'C’est la somme que tu apportes au projet le jour de l’achat.':
   !sci&&!sale&&efforts>.005?'Tu complètes le loyer avec ton argent, par exemple sur tes revenus du mois. La tirelire représente ton budget. Les mouvements de réserve éventuels sont détaillés ici.':
   'Cette somme a été mise de côté dans le projet pour des travaux ou provient des excédents de location.'
 };
 if(sci)actors.sci=(id===4?'La SCI conserve sa trésorerie jusqu’à la vente.':'La SCI rembourse les comptes courants, puis distribue les bénéfices antérieurs dans la limite de sa trésorerie.')+' Les avances en compte courant sont des prêts des associés à la société.';
 let note='';
 if(buy){
  if(sci){
   add('home','sci',capital,'Capital social','Les associés versent le capital de la société en échange de leurs parts.');
   add('home','sci',initial,'Avance des associés','Ce compte courant d’associé est une dette de la SCI envers le foyer, distincte du capital.');
   add('sci','pro',x.setup,'Constitution','Statuts et formalités de création. Le montant est financé au départ et passé en charge la première année.');
  }else add('saving','home',b.down,'Apport personnel',meuble?'L’apport de '+money(proj.down)+' est complété par '+money(x.furniture)+' pour le mobilier.':'Montant versé au départ par le foyer pour compléter le financement bancaire.');
  add('bank',owner,proj.principal,'Déblocage du prêt','La banque verse les fonds pour l’achat. L’emprunt augmente à la fois les liquidités et la dette.');
  add(owner,'property',p.price,'Prix au vendeur','Le prix net vendeur exclut les frais, le mobilier et les travaux.');
  add(owner,'notary',p.notary,'Frais d’acquisition',actors.notary);
  add(owner,'works',p.agency,'Honoraires d’agence','Rémunération de l’intermédiaire qui a permis la vente.');
  add(owner,'bank',proj.fees,'Dossier et garantie','Frais de financement payés dès l’acquisition. Restitution prévue à la sortie de '+money(proj.returned)+'.');
  add(owner,'works',p.works,'Travaux initiaux',sci?'Les travaux initiaux sont immobilisés puis amortis sur '+x.workLife+' ans.':'Ce montant est déjà financé au départ. Il ne sera pas versé une seconde fois pendant la location.');
  if(meuble)add('home','works',x.furniture,'Mobilier','Le foyer paie les meubles au comptant pour pouvoir louer le logement équipé.');
  const cost=b.down+proj.principal;
  const amortBase=sci?comp.basis-comp.land+p.works:id===2?comp.basis+x.furniture:0;
  metrics.cash=[m('Coût de départ',cost,'Prix, frais, travaux et, selon le choix, création ou mobilier.'),m('Emprunt',proj.principal,'Capital versé par le prêteur.'),m('À verser',b.down,'Coût initial moins crédit, à financer par le foyer.')];
  metrics.book=[m('Prix du logement',p.price,'Valeur d’achat hors frais.'),m('Base amortissable',amortBase,sci?'Bâti avec frais, hors terrain, plus travaux initiaux.':id===2?'Bâti hors terrain, frais immobilisés déclarés et mobilier.':'Aucun amortissement du bien n’est simulé dans ce régime.'),m('Dotation prévue',amort,'Montant comptable de la première année, sans nouveau paiement.')];
  metrics.tax=[m('Dotation de l’an 1',amort,'L’amortissement est une écriture qui répartit le coût dans le temps.'),m('Base prévue en an 1',sci?b.base:b.taxable,sci?'Bénéfice soumis à l’IS.':micro?'Base après abattement et éventuels reports.':'Base des prélèvements sociaux attribuable au projet.'),m('Impôts prévus en an 1',periodTax,'Projection sur la première année de loyers, hors taxe foncière. Aucun nouveau paiement au jour de l’achat.')];
  metrics.wealth=[m('Valeur de marché',Resale.market(p),'Valeur utilisée avant la première année de hausse ou de baisse.'),m('Dette initiale',proj.principal,'Capital dû à la banque.'),m('Valeur moins dette',Resale.market(p)-proj.principal,'Valeur immobilière seule, hors frais et fiscalité de cession.')];
  note=sci?'Le foyer verse '+money(capital)+' en capital et '+money(initial)+' en compte courant. C’est la SCI qui achète le logement.':'Le foyer mobilise '+money(b.down)+' et emprunte '+money(proj.principal)+' pour financer cette acquisition.';
 }else if(!sale){
  const taxDetail=sci?'L’IS est calculé sur le bénéfice après déduction des déficits disponibles.':micro?(id===1?'Le micro-foncier retient 70 % des loyers avant reports éventuels.':'Le micro-BIC retient les recettes charges comprises, après abattement de 50 % avec minimum de 305 €.'):id===2?'Le résultat est réduit des amortissements effectivement déduits et des éventuels déficits antérieurs.':'Les charges déductibles et intérêts diminuent le résultat. Les revenus fonciers du foyer et les reports peuvent modifier la base.';
  add('tenant',owner,y.rent,'Loyers encaissés',actors.tenant+(meuble?' Le calcul fiscal du meublé inclut aussi '+money(b.charges)+' de charges récupérées.':''));
  add(sci?'home':'saving',owner,efforts,sci?'Avances en compte courant':'Complément personnel',sci?'Les associés prêtent cette somme à la SCI pour couvrir les besoins des mois déficitaires.':'Tu ajoutes en moyenne '+money(efforts/12)+' par mois pour couvrir les dépenses. Tu peux puiser dans tes revenus courants ou ton épargne.');
  add(owner,'bank',y.principal,'Capital remboursé','Cette partie des mensualités réduit la dette. Elle ne diminue pas le résultat imposable.');
  add(owner,'bank',y.interest+y.insurance,'Intérêts et assurance',p.mode==='offer'?'Le coût est estimé à partir de la mensualité globale de l’offre, assurance incluse.':money(y.interest)+' d’intérêts et '+money(y.insurance)+' d’assurance. Ces montants ne remboursent aucune part du prêt.');
  add(owner,'works',y.condo,'Copropriété nette','Sur '+money(y.funds)+' de provisions, le coût indiqué reste supporté par le bailleur après récupération estimée.'+(id===0&&y.copro?' La déduction après régularisation vaut '+money(y.copro.deduction)+'.':''));
  const services=y.expenses-y.extra-y.contribution-y.condo-y.property;
  add(owner,'works',services,'Entretien et gestion','Assurances du logement, garantie des loyers, gestion et entretien réellement dépensé.');
  add('saving',owner,y.drawn,'Réserve utilisée','La provision constituée les années précédentes finance une partie des travaux.');
  add(owner,'works',y.billed,'Travaux de l’année','Factures réglées cette année, dont '+money(y.drawn)+' prélevés sur la réserve déjà constituée.');
  add(owner,'saving',y.contribution,'Réserve pour travaux','Somme mise de côté pour des dépenses futures. Elle reste disponible à la revente si elle n’est pas utilisée.');
  add(owner,'state',y.property,'Taxe foncière','Coût pour le propriétaire après prise en compte de la part récupérable estimée des ordures ménagères.');
  if(sci){
   add('sci','pro',(x.books+x.legal)*factor,'Comptes et juridique',money(x.books*factor)+' de comptabilité et '+money(x.legal*factor)+' de suivi juridique.');
   add('sci','bank',x.bank*factor,'Frais bancaires','Tenue du compte de la société, distincte des échéances du prêt.');
   add('sci','state',b.is,'Impôt sur les sociétés',taxDetail);
   add('sci','home',b.repay,'Remboursement du CCA','Le foyer récupère une partie des sommes prêtées à la SCI. Ce remboursement réduit sa créance.');
   add('sci','home',b.div,'Dividendes bruts','Bénéfices antérieurs distribués après remboursement des avances et dans la limite du disponible.');
   add('home','state',b.divTax,'Impôt sur dividendes',x.bar?'Barème du foyer et prélèvements sociaux estimés.':'Prélèvement forfaitaire unique de '+number(x.pfu)+' % dans cette simulation.');
  }else{
   add('home','pro',b.books,'Suivi comptable','Honoraires prévus pour la location meublée.');
   add('home','works',b.refresh,'Renouvellement du mobilier','Équipement remplacé selon la périodicité choisie.');
   add('home','state',b.cfe,'CFE','Cotisation foncière des entreprises estimée pour le meublé.');
   add('home','state',b.ir,b.ir<0?'Économie d’impôt':'Impôt sur le revenu',taxDetail+' Le flux représente la différence d’impôt avec et sans ce projet.'+(b.ir<0?' Il s’agit d’un impôt évité.':''));
   add('home','state',b.ps,b.ps<0?'Économie de prélèvements':'Prélèvements sociaux',b.ps<0?'Le déficit réduit les prélèvements sur les autres revenus fonciers. Il s’agit d’une économie estimée.':'Prélèvements supplémentaires attribués au projet.');
   add('home','saving',currentSurplus,'Excédents mis de côté','Total des mois excédentaires. Le montant est conservé jusqu’à la vente au taux de trésorerie du projet.');
  }
  const before=sci?b.result+amort:id===2?b.margin:y.net-y.interest-y.insurance;
  const charge=sci?b.amort:b.cutI+b.cutM;
  metrics.cash=[m('Loyers nets de vacance',y.rent,'Loyers effectivement encaissés, hors charges.'),m('Effort sur l’année',efforts,'Somme des versements nécessaires pendant les mois déficitaires.'),sci?m('Trésorerie de la SCI',b.cash,'Solde cumulé en fin d’année après versements et distributions, hors réserve.'):m('Excédents de l’année',currentSurplus,'Sommes mises de côté pendant les mois excédentaires.')];
  metrics.book=[m(sci||id===2?'Avant amortissement':'Marge indicative',before,sci?'Loyers moins charges, coûts financiers et frais.':id===2?'Marge retenue pour le calcul simplifié du meublé.':'Loyers moins dépenses et frais financiers. Ce repère ne constitue pas un résultat comptable.'),m('Amortissement annuel',amort,amort?'L’écriture répartit le coût du bien dans le temps sans aucun mouvement d’argent.':'Aucune dotation constatée cette année.'),sci||id===2?m('Résultat avant impôt',before-amort,'Marge moins dotation annuelle. La fraction fiscalement déduite peut différer.'):m('Capital remboursé',y.principal,'Le capital remboursé réduit la dette et ne diminue pas le résultat.')];
  metrics.tax=[m(sci||id===2?'Amortissement déduit':micro?'Abattement':'Résultat foncier',sci||id===2?charge:micro?id===3?b.receipts-b.taxable:y.rent*.3:y.real,taxDetail),m(sci?'Base de l’IS':'Base IR du projet',sci?b.base:b.base,sci?'Résultat positif après utilisation des déficits. Déficits restants de '+money(b.pool)+'.':'Variation du revenu imposable du foyer, y compris les déductions et reports simulés.'),m('Impôts sur revenus',periodTax,sci?'IS de '+money(b.is)+' et impôt sur dividendes de '+money(b.divTax)+'.':'Écart d’IR de '+money(b.ir)+' et de prélèvements sociaux de '+money(b.ps)+' par rapport au foyer sans projet.')];
  metrics.wealth=[m('Dette restante',b.balance,'Après remboursement de '+money(y.principal)+' de capital cette année.'),sci?m('Compte courant dû',b.cca,'La SCI doit encore cette somme au foyer. Elle est comprise dans le patrimoine consolidé.'):m('Épargne accumulée',liquidity,'Réserve de travaux, excédents et intérêts éventuels inclus.'),m('Gain si vente',b.gain,'Gain estimé après versements, dette et fiscalité de sortie.'+(sci&&!x.liquidate?' Le capital maintenu dans la SCI est exclu.':''))];
  note=efforts>.005?(sci?'Le foyer avance ':'Le foyer ajoute ')+money(efforts/12)+' par mois en moyenne. '+(sci?'La SCI lui doit désormais '+money(b.cca)+'.':'La dette baisse de '+money(y.principal)+' cette année.'):sci?'La SCI termine l’année avec '+money(b.cash)+' disponibles. Le foyer récupère '+money(b.div-b.divTax+b.repay)+' nets sur l’année.':'Les loyers couvrent les besoins mensuels. Le foyer met '+money(currentSurplus)+' de côté sur l’année.';
  if(n>1&&hasProfile&&kids!==yearBefore.family?.s.kids){
   // Même exercice, revenus et charges inchangés. Seul le nombre d’enfants varie.
   const actual=y.family.s,alt={...actual,kids:yearBefore.family.s.kids};
   const start=Engine.profile(p.house,n).income+y.fiscal.otherIRBase;
   const change=sci?x.bar?b.div*(.6-Math.min(.068,x.social/100)):0:b.base;
   const delta=profile=>Engine.incomeTax(start+change,profile).net-Engine.incomeTax(start,profile).net;
   const effect=delta(actual)-delta(alt);
   const text=Math.abs(effect)<.005?'ne change pas':(effect<0?'baisse de ':'augmente de ')+money(Math.abs(effect));
   events.push('Le foyer passe de '+number(yearBefore.family.before.parts)+' à '+number(parts)+' parts. '+(sci&&(!x.bar||!b.div)?'La composition du foyer ne modifie pas l’IS.':'À revenus et charges identiques, l’IR '+(sci?'sur les dividendes':'lié au projet')+' '+text+' cette année.'));
  }
  if(p.fiscal21?.other&&p.fiscal21.otherFrom===n&&n>1)events.push('Les autres locations nues entrent dans le calcul du foyer avec '+money(p.otherRent)+' de loyers bruts par an. Les loyers de ces biens restent hors du compte de ce projet.');
  if(p.plan?.events?.[n])events.push(String(p.plan.events[n]));
  if(n===proj.term&&proj.principal>0)events.push('Dernières échéances du prêt cette année.');
  if(n===proj.term+1&&proj.principal>0)events.push('Première année sans échéance de prêt.');
  if(y.billed)events.push('Travaux programmés de '+money(y.billed)+'.');
  if(b.refresh)events.push('Remplacement du mobilier pour '+money(b.refresh)+'.');
  if(prev&&amort+.005<(sci?prev.amort:prev.dotI+prev.dotM))events.push('Une période d’amortissement se termine. La dotation annuelle baisse.');
  if(sci&&b.div&&!(prev?.div))events.push('Distribution de dividendes pour '+money(b.div)+' bruts.');
 }else{
  add('property',owner,b.price,'Vente du logement',actors.property);
  add(owner,'works',b.fees,'Frais de cession','Frais de vente et, le cas échéant, indemnité de remboursement anticipé.');
  add(owner,'bank',b.balance,'Solde du prêt','Capital restant dû après les mensualités de cette année. Il est remboursé une seule fois.');
  add('bank',owner,b.refund,'Garantie restituée','Récupération de la fraction remboursable des frais bancaires initiaux.');
  add('saving',owner,b.reserve,'Réserve libérée','L’argent mis de côté pour les travaux et non dépensé redevient disponible.');
  if(sci){
   add('sci','state',b.exitIS,b.exitIS<0?'Baisse de l’IS':'IS supplémentaire','Différence entre l’IS de l’exercice avec et sans cession. Les déficits imputables et le plafond du taux réduit sont utilisés une seule fois.');
   add('sci','pro',b.closing,'Liquidation','Frais de clôture si la société est liquidée. Le droit de partage est traité séparément.');
   add('home','sci',b.shortfall,'Complément à verser','La trésorerie est insuffisante pour régler toutes les dettes et les frais de sortie.');
   add('sci','home',b.ccaOut,'Compte courant restitué','Remboursement des sommes avancées à la SCI, dans la limite de ses liquidités.');
   add('sci','home',b.capitalOut,'Capital restitué','Récupération du capital disponible après règlement des dettes.');
   add('sci','home',b.bonus,x.liquidate?'Boni brut':'Dividende final brut','Solde distribué au-delà des comptes courants et du capital.');
   add('home','state',b.rights,'Droit de partage','Calcul sur le boni de liquidation selon le taux paramétré.');
   add('home','state',b.exitTax,'Fiscalité des associés','Impôt et prélèvements sur la distribution finale, après prise en compte des dividendes de l’année.');
   if(b.cca-b.ccaOut>.005)events.push('Avances non récupérées de '+money(b.cca-b.ccaOut)+'.');
   if(!x.liquidate)events.push('La SCI reste ouverte avec '+money(b.residual)+' de solde, exclu du gain encaissé.');
  }else{
   add('saving','home',b.liquid,'Excédents accumulés','Les excédents des mois précédents sont récupérés avec leur rémunération éventuelle.');
   add('home','state',b.exit,b.exit<0?'Correction fiscale':'Fiscalité de cession',manual?'Montant manuel saisi pour cette échéance, avec régularisation éventuelle du déficit.':'Impôt estimé sur la plus-value et éventuelle régularisation des déficits fonciers.');
  }
  const baseSale=typeof b.detail==='object'?b.detail:null;
  const missing=exit<-.005;
  const settlement=missing?'Le foyer doit ajouter '+money(-exit)+' pour régler les dettes et les frais de sortie.':sci?'Somme revenant au foyer après cession et prélèvements, hors versements déjà reçus.':'Produit net de vente augmenté de la réserve et des excédents accumulés.';
  metrics.cash=[m('Prix de vente',b.price,'Somme versée par l’acquéreur.'),m('Dette soldée',b.balance,'Capital restant à régler à la banque.'),m(missing?'Solde à financer':'Net à la sortie',exit,settlement)];
  metrics.book=sci?[m('Valeur nette comptable',b.vnc,'Coût immobilisé diminué des amortissements cumulés.'),m('Plus-value brute',b.pv,'Prix de cession moins valeur nette comptable avant frais.'),m('Base IS avec vente',b.exitBase,'Résultat courant avec cession après frais déductibles et reports.')]:[m('Écart de prix',b.price-p.price,'Prix de vente moins prix d’achat avant frais, distinct de la plus-value fiscale.'),m('Amortissements du bâti',b.imm,'Cumul déduit en LMNP au réel et réintégré dans la simulation de cession.'),m('Frais de vente',b.fees,'Frais et indemnités prévus à cette échéance.')];
  metrics.tax=sci?[m('Variation d’IS',b.exitIS,'IS avec vente moins IS hors vente.'),m('Partage et associés',b.rights+b.exitTax,'Droit de partage et fiscalité personnelle de sortie.'),m('Impôts cumulés',b.total,'IS, fiscalité des associés et partage, hors taxe foncière.')]:[...(baseSale?[m('Plus-value calculée',baseSale.gain,'Base avant abattements pour durée de détention.')]:[]),m('Impôt à la vente',b.exit,'Inclut une éventuelle régularisation du déficit.'),m('Impôts cumulés',b.total,'Fiscalité des revenus et de la vente, hors taxe foncière et CFE.')];
  metrics.wealth=[m(missing?'Versé avant la vente':'Total versé',b.down+b.paid,'Apport initial et compléments versés pendant la détention.'),m(missing?'Solde net du foyer':'Total récupéré',exit+held,missing?'Sommes déjà reçues moins le complément dû à la vente.':'Sortie nette et sommes déjà reçues par le foyer.'),m('Gain du foyer',b.gain,missing?'Solde net moins les versements antérieurs à la vente.':'Total récupéré moins total versé.')];
  note=missing?settlement+(held?' Il a déjà reçu '+money(held)+' de la SCI.':'')+' Avant la vente, il avait versé '+money(b.down+b.paid)+'.':
   'Le foyer récupère '+money(exit+held)+' au total. Il a versé '+money(b.down+b.paid)+' depuis l’achat.';
 }
 return {flows,kids,sci,phase,actors,metrics,note,events,blocked:b.blocked||'',risk,parts,adults,tmi,hasProfile,calendar,net:b.gain,effort:efforts,periodTax,clock:buy?proj.principal:b.balance,capitalPaid:y.principal,amort,row:b};
}
globalThis.Flux=Object.freeze({model,projection});
})();
