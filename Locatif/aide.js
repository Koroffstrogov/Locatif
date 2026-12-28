// Aide contextuelle de Locatif. Les montants affichés viennent du dossier en cours.
(() => {
  'use strict';
  const names={
    cash:'Solde de trésorerie',effort:'Effort d’épargne',peak:'Année la plus coûteuse',
    yield:'Rendement net',grossYield:'Rendement brut',budget:'Plafond mensuel',
    comparison:'Comparer deux prêts',cost:'Coût total du projet',price:'Prix net vendeur',
    agency:'Commission d’agence',notary:'Frais de notaire',works:'Travaux à l’achat',
    down:'Apport personnel',fees:'Garantie et dossier',term:'Durée du prêt',
    rate:'Taux nominal',insurance:'Assurance du prêt',payment:'Mensualité du prêt',
    interest:'Intérêts',principal:'Capital emprunté et remboursé',balance:'Capital restant dû',
    offer:'Offre bancaire',rent:'Loyer hors charges',vacancy:'Vacance et impayés',
    gli:'Garantie loyers impayés',management:'Gestion locative',rentGrowth:'Évolution des loyers',
    propertyTax:'Taxe foncière nette',pno:'Assurance du propriétaire',condo:'Copropriété',
    recovery:'Part récupérable',costGrowth:'Évolution des charges',maintenance:'Entretien courant',
    reserve:'Argent mis en réserve',extra:'Travaux ponctuels',extraYear:'Date des travaux',
    extraDeductible:'Déduction des travaux',tax:'Impôt sur les loyers',regime:'Choix du régime fiscal',
    tmi:'Tranche marginale',social:'Prélèvements sociaux',otherRent:'Autres loyers du foyer',
    micro:'Micro-foncier',real:'Régime réel',deficit:'Déficit foncier'
  };
  const sections=[
    ['Lire les résultats','dash','Voir la synthèse','effort cash peak yield grossYield'],
    ['Fixer mon budget','solve','Tester un objectif','budget'],
    ['Préparer mon achat','acq','Voir le financement','cost price agency notary works down fees'],
    ['Comprendre mon crédit','acq','Voir le financement','payment rate interest insurance principal balance term offer comparison'],
    ['Estimer les loyers','ope','Modifier la location','rent vacancy gli management rentGrowth'],
    ['Anticiper les dépenses','ope','Voir les charges','propertyTax pno condo recovery costGrowth maintenance reserve extra extraYear extraDeductible'],
    ['Comprendre les impôts','tax','Voir la fiscalité','tax regime tmi social real micro otherRent deficit']
  ].map(([label,page,action,ids])=>({label,page,action,ids:ids.split(' ')}));
  const aliases=new Map(Object.entries({
    netYield:'yield',maintenancePaid:'reserve',reel:'real',mean:'effort',first:'effort',
    after:'cash',before:'cash',taxable:'tax',ir:'tmi',principalPaid:'principal',
    monthly:'payment',credit:'payment',cashflow:'cash',charges:'costGrowth',solve:'budget',
    expenses:'costGrowth',totalTax:'tax',totalEffort:'effort',worstYear:'peak'
  }));
  const key=k=>aliases.get(k)||k;
  const has=k=>typeof k==='string' && Object.prototype.hasOwnProperty.call(names,key(k));
  const val=(v,n=2)=>Number.isFinite(v)?(Math.abs(v)<.5/(10**n)?0:v).toLocaleString('fr-FR',{maximumFractionDigits:n}):'—';
  const euro=v=>{
    if(!Number.isFinite(v))return '—';
    const cents=Math.round((Math.abs(v)+Number.EPSILON)*100);
    return (cents===0?0:v).toLocaleString('fr-FR',{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2})+' €';
  };
  const pct=v=>val(v)+' %';
  const yearName=n=>'Année '+val(n,0);
  const duration=n=>val(n,0)+(n===1?' an':' ans');
  const button=(act,txt,cls='btn')=>'<button type="button" class="'+cls+'" data-act="'+act+'">'+txt+'</button>';
  const topicLink=k=>button('help:'+k,names[k],'btn guide-item');
  const direction=v=>Math.abs(v)<.005?'à l’équilibre':v>0?euro(v)+' à verser':euro(-v)+' d’excédent';
  const issue=r=>!r?.years?.length||r.errors?.length>0;
  const chart=(parts)=>{
    const total=parts.reduce((s,n)=>s+n,0);
    if(!(total>0)||parts.some(n=>n<0||!Number.isFinite(n)))return '';
    const inks=['#087963','#df995b','#70a2c6','#a38cc3'];
    return '<div class="guide-bar" aria-hidden="true" style="display:flex;gap:0;overflow:hidden;height:11px;border-radius:4px;margin:10px 0">'+parts.map((n,i)=>'<span style="display:block;width:'+Math.max(0,100*n/total)+'%;background:'+inks[i]+'"></span>').join('')+'</div>';
  };
  function guide(p,r,year=1){
    const overview=issue(r)?'Vérifie d’abord le financement. Un écart entre les ressources et le prix peut fausser ton budget.':
      'Sur '+duration(r.budgetYears)+', ce projet donne en moyenne <b>'+direction(r.mean)+'</b> par mois, après impôts et hors apport.';
    return {title:'Comment lire mon étude ?',html:
      '<div class="text guide-home"><p>'+overview+'</p>'+
      '<div class="notice">Commence par le solde de chaque mois. Vérifie ensuite l’année la plus coûteuse et teste le prix qui respecte ton budget.</div>'+
      sections.map((s,i)=>'<details class="guide-group"'+(i===0?' open':'')+'><summary>'+s.label+'</summary><div class="guide-list">'+s.ids.map(topicLink).join('')+'</div></details>').join('')+
      '<div class="row">'+button('go:info','Hypothèses et sources','link')+'</div></div>'};
  }
  function detail(k,p,r,year=1,budget){
    if(!has(k))return guide(p,r,year);
    const id=key(k),group=sections.find(s=>s.ids.includes(id));
    const page=id==='comparison'?'compare':id==='peak'||id==='balance'?'schedule':group.page;
    const cta=page==='compare'?'Comparer les prêts':page==='schedule'?'Ouvrir l’échéancier':group.action;
    const frame=body=>({title:names[id],html:'<div class="text guide-detail">'+body+
      '<div class="row">'+button('go:'+page,cta,'btn primary')+button('guide','Toutes les définitions','link')+'</div></div>'});
    if(!p||issue(r))return frame('<div class="notice caution">Vérifie le prix, les frais, le montant du prêt et ton apport. Une fois les données cohérentes, cette fiche montrera ton exemple chiffré.</div>');
    const a=r.years[0],y=r.years.find(t=>t.year===Number(year))||a,last=r.years[r.years.length-1];
    const isOffer=p.mode==='offer',isMicro=y.regime==='micro';
    const netCondo=r.years[0].condo;
    const totalHousehold=y.rent+p.otherRent,nominal=12*p.rent;
    const ded=y.deductible+y.bank;
    const baseReal=y.rent-ded-y.interest-y.insurance-20;
    const financing=y.interest+y.insurance;
    const isProjected=p.extraYear<=r.horizon;
    const l=yearName(y.year),monthly=l+' · moyenne par mois';
    const offerHelp=isOffer?'La banque a donné une mensualité assurance comprise. La répartition entre capital et frais est estimée.':'';
    const netEffort=v=>direction(v)+' par mois';
    const form=(def,example,rows,action,parts=[])=>{
      const colors=['#087963','#df995b','#70a2c6','#a38cc3'];
      const ledger=rows.map(([t,v],i)=>{
        const dot=i<parts.length?'<i aria-hidden="true" style="display:inline-block;width:9px;height:9px;border-radius:2px;background:'+colors[i]+';margin-right:5px"></i>':'';
        return '<div class="line"><span>'+dot+t+'</span><b>'+v+'</b></div>';
      }).join('');
      return frame('<p>'+def+'</p><div class="notice"><b>'+example+'</b>'+chart(parts)+ledger+'</div><p>'+action+'</p>');
    };
    switch(id){
      case 'effort':
        return form('C’est la somme que tu ajoutes de ta poche quand les loyers ne suffisent pas à tout payer. Si les loyers couvrent tout, tu gardes un excédent.',
          'Moyennes mensuelles après crédit et impôts',
          [['Première année',direction(r.first)],['Sur '+duration(r.budgetYears),direction(r.mean)],['Dernière année',direction(last.effort)]],
          'Chaque montant est une moyenne mensuelle. L’apport de '+euro(r.down)+' est payé au départ, séparément.');
      case 'cash':
        return form('Le solde est ce qu’il reste du loyer après les dépenses du logement, le crédit et les impôts. Un solde négatif est une somme que tu dois apporter.',
          monthly,
          [['Loyer encaissé',euro(y.rent/12)],['Dépenses et réserve',euro(-y.expenses/12)],['Crédit assuré',euro(-y.payment/12)],['Impôts estimés',euro(-y.tax/12)],['Solde disponible',euro(y.after/12)]],
          (Math.abs(y.effort)<.005?'Cette année, ton budget est à l’équilibre.':'Cela représente '+netEffort(y.effort)+'.')+' Les frais ponctuels sont ici répartis sur douze mois.');
      case 'peak':{
        const worst=r.months.reduce((x,t)=>x.after<t.after?x:t);
        return form('Le pic est la moyenne des douze mois de l’année la plus coûteuse. Une grosse facture payée en une seule fois peut demander davantage de trésorerie.',
          'Deux échelles de temps',
          [[yearName(r.worstYear)+' · par mois',direction(r.peak)],['Mois '+val(worst.month)+' du prêt',direction(-worst.after)]],
          'Consulte les mois de cette année dans l’échéancier. Les travaux ponctuels sont débités en une fois, tandis que les impôts sont lissés.');
      }
      case 'yield':
      case 'grossYield':
        return form('Le rendement rapporte ce que le logement produit en un an à ce qu’il a coûté, frais compris. Le brut utilise douze loyers. Le net tient compte de la vacance, des charges et de la réserve éventuelle.',
          'Première année, avant crédit et impôts',
          [['Coût du projet',euro(r.cost)],['Douze loyers hors charges',euro(nominal)],['Résultat après charges',euro(a.net)],['Rendement brut',r.cost?pct(r.grossYield):'Non calculable'],['Rendement net',r.cost?pct(r.netYield):'Non calculable']],
          r.cost?'Pour 100 € investis dans le projet, le montant net de première année est de '+euro(r.netYield)+'. Vérifie ensuite si cela couvre le crédit et les impôts.':'Renseigne le coût d’achat pour connaître le rendement.');
      case 'budget':
        return form('Indique ce que tu acceptes de verser chaque mois après impôts. Saisis 0 pour viser l’équilibre ou −50 pour chercher un excédent mensuel de 50 €.',
          'Tes repères mensuels',
          [...Number.isFinite(budget)?[['Objectif saisi',direction(budget)]]:[],['Première année',direction(r.first)],['Moyenne sur '+duration(r.budgetYears),direction(r.mean)],['Année la plus coûteuse',direction(r.peak)]],
          'Pour éviter qu’une bonne année masque une année trop chère, choisis « Plafond respecté chaque année ». Le calcul recherche alors le seuil compatible avec chaque moyenne annuelle.');
      case 'comparison':
        return form('Un prêt plus long peut réduire la mensualité tout en augmentant la somme payée à la banque. Compare l’apport, les garanties et la durée en même temps.',
          'Financement sélectionné',
          [['Apport',euro(r.down)],['Nombre de mensualités',val(r.budgetYears*12)],['Total des échéances',euro(r.payment*12*r.budgetYears)],['Intérêts, assurance et frais initiaux',euro(r.totalInterest+r.totalInsurance+r.fees)]],
          'Dans le comparateur, les efforts mensuels sont calculés sur la durée de chaque prêt jusqu’à la vente. '+offerHelp);
      case 'cost':
      case 'price':
        return form('Le prix net vendeur est la part qui revient au vendeur. Pour connaître le budget total, ajoute les frais et les travaux que tu finances au départ.',
          'Budget à réunir',
          [['Prix net vendeur',euro(p.price)],['Agence et notaire',euro(p.agency+p.notary)],['Travaux initiaux',euro(p.works)],['Frais bancaires',euro(r.fees)],['Total',euro(r.cost)]],
          'Si l’annonce inclut déjà les honoraires d’agence, retire-les du prix affiché avant de saisir le prix net vendeur.',
          [p.price,p.agency+p.notary,p.works,r.fees]);
      case 'agency':
        return form('Il s’agit des honoraires liés à l’achat. Les honoraires de gestion mensuelle se renseignent dans les charges locatives.',
          'Montant avant les frais de notaire',
          [['Prix net vendeur',euro(p.price)],['Honoraires d’agence',euro(p.agency)],['Prix avec agence',euro(p.price+p.agency)]],
          'Vérifie si l’annonce précise « frais d’agence inclus ». Une commission déjà comprise dans le prix ne doit pas être ajoutée deux fois.');
      case 'notary':
        return form('Ces frais d’acquisition réunissent les sommes à régler au moment de la signature chez le notaire.',
          'Achat du logement',
          [['Prix avec agence',euro(p.price+p.agency)],['Frais d’acquisition',euro(p.notary)],['Total avant travaux et banque',euro(p.price+p.agency+p.notary)]],
          'Utilise le montant communiqué par le notaire. Il reste fixe lorsque tu déplaces le curseur du prix.');
      case 'works':
        return form('Ici, saisis les dépenses prévues dès l’achat, par exemple la cuisine ou la remise en état avant la première location.',
          'Travaux de ton projet',
          [['Au départ',euro(p.works)],['Plus tard, en année '+val(p.extraYear),euro(p.extra)]],
          'Les travaux initiaux sont intégrés au coût d’achat, sans économie d’impôt dans ce modèle. Évite de les ressaisir dans les dépenses ponctuelles.');
      case 'fees':
        return form('La banque peut demander des frais de dossier et une garantie lorsque tu empruntes. Ces montants entrent dans le budget de départ.',
          'Frais liés au financement',
          [['Garantie et dossier',euro(r.fees)],['Coût total avec ces frais',euro(r.cost)]],
          isOffer&&p.offer===0?'Pour cette offre, les frais correspondent à l’écart entre le financement d’origine et le prix d’acquisition de 156 900 €. Vérifie ce montant sur le devis bancaire.':'Renseigne les frais initiaux séparément de l’assurance mensuelle. La fraction déductible se règle dans Hypothèses.');
      case 'down':
        return form('L’apport est l’argent que tu avances le jour de l’achat. La banque finance le reste.',
          'Qui paie au départ ?',
          [['Ton apport',euro(r.down)],['Prêt de la banque',euro(r.principal)],['Coût total',euro(r.cost)]],
          isOffer?'Cette offre fixe l’apport. Crée une simulation dérivée pour tester un autre montant.':'Un apport plus important réduit le prêt, mais mobilise davantage d’épargne. Prévois aussi de quoi payer les dépenses imprévues.',
          [r.down,r.principal]);
      case 'term':
        return form('La durée indique pendant combien de temps tu rembourses la banque. C’est aussi l’horizon de calcul de cette étude.',
          duration(r.budgetYears)+' de remboursement',
          [['Mensualités prévues',val(r.budgetYears*12)],['Chaque mois',euro(r.payment)],['Intérêts et assurance cumulés',euro(r.totalInterest+r.totalInsurance)]],
          'Essaie une autre durée sur le prêt simulé. Observe à la fois la mensualité et le coût cumulé.');
      case 'rate':
        return form(isOffer?'Pour estimer la part de capital remboursée, le simulateur recherche le taux qui reproduit la mensualité de l’offre, assurance comprise.':'Le taux nominal fixe le prix de l’argent emprunté. Chaque mois, la banque calcule les intérêts sur le capital que tu dois encore.',
          isOffer?'Estimation à partir du devis':'Prêt simulé',
          [[isOffer?'Taux global implicite':'Taux nominal annuel',r.principal?pct(r.rate):'Sans emprunt'],['Capital emprunté',euro(r.principal)],['Mensualité assurée',euro(r.payment)]],
          isOffer?'Ce taux sert à estimer l’échéancier. Consulte le devis pour retrouver le taux nominal et le coût annuel global du crédit.':'Renseigne le taux nominal hors assurance du devis. L’assurance est ajoutée dans une case séparée.');
      case 'insurance':
        return form('L’assurance emprunteur intervient pour certains risques prévus au contrat. Elle s’ajoute à la somme consacrée au remboursement et aux intérêts.',
          'Ton financement',
          [['Assurance par mois',isOffer?'Déjà incluse':euro(r.insurance)],['Mensualité totale',euro(r.payment)]],
          isOffer?'L’offre communique un montant global. Ajouter de nouveau l’assurance ferait compter la dépense deux fois.':'Renseigne le montant mensuel total pour tous les emprunteurs. L’application le conserve fixe pendant toute la durée du prêt.');
      case 'payment':
      case 'principal':
      case 'interest':
        return form('Une partie de chaque mensualité réduit ta dette. Le reste paie les intérêts et l’assurance. Le capital remboursé ne réduit pas le revenu imposable.',
          monthly,
          [['Capital remboursé',euro(y.principal/12)],[isOffer?'Intérêts et assurance estimés':'Intérêts',euro(y.interest/12)],...isOffer?[]:[['Assurance',euro(y.insurance/12)]],['Mensualité totale',euro(r.payment)]],
          'En fin d’année '+val(y.year)+', il reste '+euro(y.balance)+' à rembourser. '+offerHelp,
          [y.principal,y.interest,...isOffer?[]:[y.insurance]]);
      case 'balance':
        return form('Le capital restant dû est la partie de l’emprunt que tu n’as pas encore remboursée. La valeur de revente du logement n’intervient pas dans ce calcul.',
          'Fin de l’année '+val(y.year),
          [['Capital déjà remboursé',euro(r.principal-y.balance)],['Ce que tu dois encore',euro(y.balance)],['Prêt de départ',euro(r.principal)]],
          'Ces sommes concernent uniquement le capital. Les intérêts futurs ne sont pas inclus. '+offerHelp,
          [Math.max(0,r.principal-y.balance),y.balance]);
      case 'offer':
        return form('Une offre conserve la mensualité de la banque. Avec un prêt simulé, la mensualité varie selon le montant emprunté, le taux et la durée.',
          isOffer?'Offre bancaire':'Prêt simulé',
          [['Capital retenu',euro(r.principal)],['Durée',duration(r.term)],['Mensualité assurée',euro(r.payment)]],
          isOffer?offerHelp+' Pour changer le prix, crée une simulation dérivée.':'Sélectionne une offre pour comparer ses mensualités avec le calcul théorique.');
      case 'rent':
      case 'vacancy':
        return form('Le loyer hors charges exclut les sommes que le locataire rembourse pour les charges. La vacance et les impayés diminuent la somme effectivement perçue.',
          'Première année',
          [['Loyer mensuel prévu',euro(p.rent)],['Perte annuelle à '+pct(p.vacancy),euro(nominal*p.vacancy/100)],['Encaissement mensuel moyen',euro(a.rent/12)]],
          'Une perte de '+pct(p.vacancy)+' équivaut à environ '+val(p.vacancy*3.65,1)+' jours sans loyer sur 365. Un mois entier par an représente environ 8,33 %.');
      case 'gli':
        return form('La garantie loyers impayés est une assurance facultative dans cette étude. Sa cotisation reste due dans le modèle même quand le locataire paie à temps.',
          'Chaque mois de la première année',
          [['Loyer de référence',euro(p.rent)],['Taux de cotisation',pct(p.gli)],['Cotisation',euro(r.years[0].gli/12)]],
          'Vérifie la base de calcul sur le contrat. Le simulateur applique le taux au loyer prévu hors charges et ne modélise pas les indemnités.');
      case 'management':
        return form('Une agence peut encaisser les loyers et suivre la location pour toi. Le simulateur prélève ses honoraires sur les loyers réellement encaissés.',
          monthly,
          [['Loyer encaissé',euro(y.rent/12)],['Taux de gestion',pct(p.management)],['Frais de gestion',euro(y.rent*p.management/1200)]],
          'Si tu gères le logement toi-même, laisse ce taux à zéro. Les honoraires d’achat sont déjà traités séparément.');
      case 'rentGrowth':
      case 'costGrowth':{
        const rent=id==='rentGrowth',start=rent?p.rent:p.propertyTax,series=rent?p.rentGrowth:p.costGrowth,unit=rent?'Loyer mensuel hors charges':'Exemple de la taxe foncière annuelle';
        return form(rent?'Ce taux fait évoluer le loyer prévu chaque année à partir de la deuxième. Il s’agit d’une hypothèse de projection.':'Ce taux fait évoluer la taxe foncière, la copropriété, l’assurance du logement et l’entretien. Les frais proportionnels suivent le loyer.',
          unit,
          [['Première année',euro(start)],['Évolution annuelle',pct(series)],[yearName(last.year),euro(start*(1+series/100)**(last.year-1))]],
          rent?'Essaie une hausse nulle pour voir si le projet reste compatible avec ton budget.':'Teste une hausse des dépenses plus rapide que celle des loyers et surveille l’effort mensuel maximal.');
      }
      case 'propertyTax':
        return form('Indique la taxe avant récupération de la TEOM saisie dans Hypothèses. Vérifie sur le dernier avis la part éventuellement récupérée auprès du locataire.',
          'Première année',
          [['Montant sur un an',euro(p.propertyTax)],['Somme à prévoir par mois',euro(p.propertyTax/12)]],
          'Le simulateur répartit la dépense sur douze mois. Garde sa date de paiement réelle en tête pour ta trésorerie.');
      case 'pno':
        return form('La PNO est l’assurance du propriétaire non occupant. Elle protège ton logement selon les garanties du contrat. L’assurance de la banque est comptée ailleurs.',
          'Première année',
          [['Cotisation par mois',euro(p.pno)],['Coût sur douze mois',euro(p.pno*12)]],
          'Si ton devis indique un prix annuel, divise-le par douze pour remplir ce champ.');
      case 'condo':
      case 'recovery':
        return form('Tu verses les charges au syndic. Le locataire te rembourse la part récupérable. Seule la différence pèse ici sur ton budget.',
          'Charges de copropriété de l’année 1',
          [['Part du locataire · '+pct(p.recovery),euro(p.condo-netCondo)],['Part du propriétaire',euro(netCondo)],['Total au syndic',euro(p.condo)]],
          'Il te reste '+euro(netCondo/12)+' à payer par mois en moyenne. Vérifie ce partage sur le décompte annuel du syndic.',
          [p.condo-netCondo,netCondo]);
      case 'maintenance':
      case 'reserve':
        return form('Mettre de l’argent de côté et payer un artisan ont deux effets différents. Dans les deux cas, la somme sort du budget disponible. La réserve reste à toi.',
          'Ton choix en première année',
          [['Budget mensuel',euro(p.maintenance)],['Entretien considéré comme payé',euro(p.maintenancePaid?p.maintenance*12:0)],['Somme mise de côté',euro(a.reserve)]],
          p.maintenancePaid?'L’entretien est ici considéré comme payé et déductible au réel. Décoche la case pour modéliser une réserve sans déduction.':'Le simulateur ne déduit pas cette réserve du revenu imposable. La réserve peut financer les travaux selon le réglage choisi.');
      case 'extra':
      case 'extraYear':
      case 'extraDeductible':
        return form('Cette ligne sert à prévoir une grosse dépense, par exemple un ravalement. Le simulateur la place en une seule fois au début de l’année choisie.',
          'Dépense programmée',
          [['Facture prévue',euro(p.extra)],['Échéance',isProjected?'Mois '+val((p.extraYear-1)*12+1):'Hors projection'],['En moyenne sur cette année',isProjected?euro(p.extra/12)+' / mois':'Hors projection']],
          !isProjected?'La date dépasse la durée de détention. La dépense ne figure donc pas dans les résultats.':'Vérifie la trésorerie du mois concerné. N’active la déduction au réel que si tu as confirmé la nature déductible de la dépense.');
      case 'tax':
      case 'tmi':
      case 'social':
        return form(id==='social'?'Les prélèvements sociaux s’ajoutent à l’impôt sur le revenu. Leur base peut différer de celle de l’IR.':id==='tmi'?'La tranche marginale d’imposition (TMI) indique le taux appliqué à la dernière partie de ton revenu. Elle peut différer du taux moyen affiché sur ton avis.':'Un solde bancaire négatif peut coexister avec un revenu imposable positif. Une partie du crédit rembourse le capital, qui ne se déduit pas des loyers.',
          l+' · '+(isMicro?'micro-foncier':'régime réel'),
          [['Revenu imposable du bien',euro(y.taxable)],['Impôt à '+pct(p.tmi),euro(y.ir)],['Prélèvements à '+pct(p.social),euro(y.social)],['Total estimé sur l’année',euro(y.tax)]],
          'Cela représente '+euro(y.tax/12)+' par mois en moyenne. L’estimation utilise les tranches saisies, sans recalcul complet de l’impôt du foyer.');
      case 'micro':
      case 'otherRent':
        return form('Le micro-foncier retient 70 % des loyers après un abattement forfaitaire de 30 %. Le seuil se vérifie sur les recettes du foyer.',
          l+' · vérification du seuil',
          [['Loyers encaissés pour ce bien',euro(y.rent)],['Autres loyers nus du foyer',euro(p.otherRent)],['Total pour le seuil',euro(totalHousehold)],['Seuil annuel',euro(15000)]],
          (Math.round(totalHousehold*100)>1500000?'Le seuil est dépassé. La projection utilise le réel cette année.':'Le seuil est respecté. Il reste à vérifier les autres conditions d’accès au micro-foncier.')+' Les autres loyers ne sont pas ajoutés aux revenus de ce logement.');
      case 'regime':
        return form('Le micro-foncier estime les charges à 30 % des loyers. Le régime réel utilise les dépenses déductibles du logement. La différence modifie le montant soumis à l’impôt.',
          l+' · calcul retenu',
          [['Régime appliqué',isMicro?'Micro-foncier':'Réel'],['Loyers encaissés',euro(y.rent)],['Revenu imposable',euro(y.taxable)]],
          'Compare les deux estimations sur plusieurs années. L’éligibilité au micro-foncier et la durée d’engagement au réel doivent être vérifiées séparément.');
      case 'real':
      case 'deficit':
        return form(id==='deficit'?'Un déficit foncier apparaît quand les dépenses déductibles dépassent les loyers. Il se distingue d’un manque d’argent en fin de mois.':'Au réel, le simulateur retire les charges déductibles des loyers encaissés. La partie de la mensualité qui rembourse le capital reste en dehors de cette déduction.',
          l+' · estimation au réel'+(isMicro?' pour comparaison':''),
          [['Loyers encaissés',euro(y.rent)],['Charges retenues',euro(-ded)],['Intérêts et assurance',euro(-financing)],['Forfait de gestion',euro(-20)],['Résultat foncier estimé',euro(baseReal)]],
          baseReal<-.005?'Consulte les imputations et reports dans Fiscalité.':'Le calcul donne une base de '+euro(Math.max(0,baseReal))+' au réel. La réserve n’est pas déductible. Les frais éligibles sont paramétrables.');
      default:return guide(p,r,year);
    }
  }
  globalThis.AideLoc=Object.freeze({has,detail,guide});
})();
