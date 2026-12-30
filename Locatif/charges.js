// Lecture seule de la projection de l’accueil. Les montants sont en euros
// par mois, lissés sur l’année, sauf les deux soldes suffixés Annual.
(()=>{
 'use strict';

 function fiscality(id,y,b){
  const sci=id>=4;
  const taxNote=[
   'Locatif retire des loyers les charges retenues, les frais de financement et le forfait de gestion. Il compare ensuite l’impôt et les prélèvements sociaux du foyer avec et sans ce bien.',
   'Locatif applique un abattement de 30 % aux loyers hors charges, puis tient compte des éventuels déficits antérieurs.',
   'Locatif calcule la marge du meublé après les frais. Il limite les amortissements déduits au bénéfice disponible et tient compte des reports.',
   'Locatif applique un abattement forfaitaire aux recettes du meublé, charges encaissées comprises. La CFE éventuelle reste une sortie distincte.',
   'La SCI paie l’IS sur son bénéfice imposable. Dans cette simulation, elle garde ses excédents jusqu’à la vente.',
   'La SCI paie l’IS. Elle rembourse les avances des associés puis peut verser des dividendes. Locatif ajoute l’impôt des associés sur ces dividendes.'
  ][id];
  const deductionNote=[
   'Seules les dépenses admissibles et justifiées sont à retenir. Vérifie les travaux et le décompte du syndic. Le capital remboursé et la réserve d’entretien ne réduisent pas le résultat.',
   'L’abattement couvre les charges. Les dépenses et les intérêts restent à payer, sans déduction supplémentaire.',
   'Vérifie les justificatifs et les amortissements comptabilisés. Le remboursement du capital et la mise en réserve ne sont pas déduits.',
   'L’abattement couvre les charges. Locatif ne déduit en plus ni les dépenses réelles ni les amortissements.'
  ][id]||'Locatif distingue les charges de la SCI et les dépenses amorties sur plusieurs années. Le capital remboursé et les sommes mises en réserve ne réduisent pas le bénéfice.';
  // Les bases IR et prélèvements sociaux du foyer peuvent différer.
  // Pour le nu réel, conserver aussi le calcul du bien avant reports.
  return {taxNote,deductionNote,microWarning:b.microWarning||'',ir:sci?0:b.ir/12,social:sci?0:b.ps/12,
   is:sci?b.is/12:0,divTax:sci?b.divTax/12:0,cfe:sci?0:b.cfe/12,
   taxable:(sci?b.base:b.taxable)/12,baseIR:sci?0:b.base/12,
   amort:(sci?b.amort:b.cutI+b.cutM)/12,
   real:id===0?{deductible:y.deductible/12,finance:y.finance/12,
    allowance:(y.rent-y.deductible-y.finance-y.real)/12,result:y.real/12,
    condoAdjustment:(y.copro?.adjustment??0)/12,condoDeduction:(y.copro?.deduction??y.condo)/12,
    works:(y.workDed+y.initial)/12,bank:y.bank/12}:null};
 }

 function model(params,d,id,n){
  // Demander exactement l’année visualisée sans changer la date de revente.
  const a=Accueil.project(params,{...d,sale:{...d.sale,selected:n}},id);
  const {p,x,sci,meuble,scenario}=a;
  const h=a.years[n-1],y=a.proj.years[n-1],b=scenario.annual[n-1];
  const growth=(1+p.costGrowth/100)**(n-1);
  const rentFactor=(1+p.rentGrowth/100)**(n-1),baseHC=p.rent*rentFactor;
  const hc=(p.rent+(meuble?x.premium:0))*rentFactor;
  const received=h.rent/12,vacancyLoss=hc*p.vacancy/100;
  const badDebtLoss=(hc-vacancyLoss)*p.rules.badDebt/100;
  const raw=d.listing?.provision;
  const provision=Number.isFinite(raw)&&raw>=0?raw:null;
  const cc=provision===null?null:hc+provision;

  // Les appels de fonds réels peuvent remplacer le budget indexé du syndic.
  // Reprendre les récupérations du moteur, y compris son option de vacance.
  const grossCondo=y.funds/12,ownerCondo=y.condo/12;
  const recoverable=grossCondo*p.recovery/100,recovered=(y.funds-y.condo)/12;
  const tax=p.propertyTax*growth/12,ownerTax=y.property/12;
  const teomFull=Math.min(p.propertyTax,p.rules.teom)*growth/12;
  const teom=(p.propertyTax*growth-y.property)/12;
  // Estimation pour douze mois occupés à provision constante. Dans la fiche,
  // la provision sert à estimer la copropriété seule. La TEOM peut être à part.
  // Un solde positif serait à compléter, un solde négatif à restituer.
  const regularization=provision===null?null:recoverable-provision;
  const regularizationAnnual=provision===null?null:12*regularization;
  const regularizationWithTeomAnnual=provision===null?null:12*(regularization+teomFull);

  const extra=y.extra/12,books=sci?x.books*growth/12:b.books/12;
  const company=sci?(x.legal+x.bank)*growth/12:0,refresh=sci?0:b.refresh/12;
  // La réserve figure déjà dans l’entretien. Seul le complément à financer
  // pour les travaux sort à nouveau de la trésorerie.
  const other=extra+books+company+refresh;
  return {id,n,year:h.date,name:scenario.name,sci,meuble,receipts:sci?received:b.receipts/12,
   hc,baseHC,provision,cc,received,vacancyLoss,badDebtLoss,bookResult:(sci?b.result:b.margin)/12,
   grossCondo,recoverable,recovered,ownerCondo,tax,teomFull,teom,ownerTax,
   regularization,regularizationAnnual,regularizationWithTeomAnnual,
   pno:p.pno*growth,gli:y.gli/12,maintenance:p.maintenance*growth,
   reserve:y.contribution/12,management:received*p.management/100,
   extra,books,company,refresh,other,costs:h.costs/12,
   loan:h.loan/12,loanInterest:y.interest/12,loanInsurance:y.insurance/12,
   capital:y.principal/12,bundledInsurance:p.mode==='offer',
   fiscal:(h.taxes-y.property)/12,relief:h.relief/12,net:h.net/12,
   ...fiscality(id,y,b)};
 }
 globalThis.Charges=Object.freeze({model});
})();
