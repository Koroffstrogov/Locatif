// Une ligne par dossier. L’objectif commun reste local au comparatif.
(()=>{
 'use strict';
 const numeric=v=>Number.isFinite(v)?v:null;
 function row(item,override=null){
  const p=item?.p,goal=override??item;
  const strategy=item?.strategy??(p?.regime==='micro'?1:0);
  const id=Number.isInteger(strategy)&&strategy>=0&&strategy<6?strategy:null;
  const budget=numeric(goal?.budget);
  const metric=['first','mean','peak','month'].includes(goal?.metric)?goal.metric:null;
  const price=numeric(p?.price),agency=numeric(p?.agency);
  const asking=price===null||agency===null?null:price+agency;
  const result={id,budget,metric,price,agency,asking,effort:null,first:null,net:null,
   duration:null,ceiling:null,target:null,discount:null,ok:null,error:null,reason:null};
  const d={...item,budget,metric};
  let a;
  try{
   if(!price||agency===null)throw Error('Renseigne le prix net vendeur et les honoraires du projet.');
   if(budget===null||metric===null)throw Error('Objectif mensuel ou période invalide.');
   a=Accueil.project(p,d,id);
   result.effort=Accueil.effort(a,metric,budget);
   result.first=Accueil.effort(a,'first',budget);
   result.net=a.years[0].net/12;
   result.duration=a.proj.budgetYears;
   result.ok=result.effort<=budget+1e-7;
  }catch(e){
   result.error=e.message;
   return result;
  }
  // Une offre fixe ou un objectif hors de portée laisse les flux consultables.
  try{
   const risk=Accueil.limits(a,d,id);
   result.risk=risk;
   result.other=(metric==='month'?risk.mean:risk.month).total??null;
   const quote=risk.selected;
   if(quote.error)result.reason=quote.error;
   else{
    // Les honoraires peuvent être fixes ou indexés sur le prix net vendeur.
    result.ceiling=quote.price;
    result.target=quote.total;
    result.discount=Math.max(0,asking-result.target);
   }
  }catch(e){result.reason=e.message}
  return result;
 }
 // Scénario commun aux huit annonces originales. Les majorations des comptes
 // du syndic ne sont pas répercutées sur le locataire. La vacance n'est
 // appliquée qu'une fois par le moteur, aux loyers et aux récupérations.
 const downside=Object.freeze({rentLoss:10,vacantMonths:1,rate:4,management:7,costRise:20,saleFee:5});
 // À prix inchangé, seuls l'apport et le capital emprunté varient. Les frais
 // d'achat restent ceux de l'annonce. Rejouer chaque seuil sur les mois réels.
 function minimumDown(item,budget,shift,buffer,project){
  const {p,sale}=item;
  const atDown=down=>project({...p,down});
  const cost=Engine.run(p,sale.selected).cost;
  const paidInFull=atDown(cost);
  function solve(withoutReserve){
   const exceeds=a=>withoutReserve?a.cashOver:a.over;
   if(exceeds(paidInFull))return null;
   // Les loyers et charges du catalogue sont constants. Le pic de chaque
   // année tombe en janvier, y compris les travaux. Tester aussi le cas où
   // seul le paiement comptant au centime près est compatible.
   const raw=Engine.solve(p,'down','month',budget-(withoutReserve?shift:0),sale.selected);
   const down=raw.value??cost;
   const at=down===cost?paidInFull:atDown(down);
   const previous=down>0?atDown(Math.ceil(down)-1):null;
   if(exceeds(at)||(previous&&!exceeds(previous)))throw Error('Impossible de confirmer l’apport minimal.');
   return {down,at,previous};
  }
  const funding=solve(false),unbuffered=solve(true);
  if(!funding)return {paidInFull,down:null,withoutReserve:null};
  const {down,at,previous}=funding;
  const reserve=at.cashOver?buffer:0;
  return {down,at,paidInFull,previous,withoutReserve:unbuffered?.down??null,
   additional:Math.round((down-p.down)*100)/100,reserve,total:Math.round((down+reserve)*100)/100};
 }
 function pessimistic(source,budget=150){
  if(!Number.isFinite(budget)||budget<0||budget>100000)throw Error('Budget mensuel invalide.');
  const v=downside,p=source.p,cent=n=>Math.round(n*100)/100;
  const condo=cent(p.condo*(100+v.costRise)/100);
  const changed=Engine.sync({...p,rate:v.rate,rent:cent(p.rent*(100-v.rentLoss)/100),
   management:v.management,vacancy:v.vacantMonths*100/12,
   propertyTax:cent(p.propertyTax*(100+v.costRise)/100),condo,
   recovery:condo?p.condo*p.recovery/condo:0});
  // Les références des annonces restent accessibles sur les copies ouvertes.
  // Une simulation stressée ne doit pas revenir à l'estimation locale au prochain chargement.
  const item={...source,p:changed,catalogCopy:true,metric:'month',budget,
   sale:{...source.sale,percent:v.saleFee},listing:{...source.listing,mode:'hc'},
   estimation:{...source.estimation,management:true,managementRate:v.management,auto:[]}};
  const base=row(source,{metric:'month',budget}),quote=row(item);
  const result={...quote,item,source,baseTarget:base.target,atOffer:null,atMin:null,
   offer:null,drop:null,nextPeak:null};
  if(quote.error)return result;
  // Une vacance concentrée en janvier retire le loyer et la récupération,
  // mais épargne les honoraires de gestion ce mois-là. L'année reste identique.
  // Les huit dossiers ont des loyers et des charges constants, au réel nu.
  const occupied=changed.rent*(1-changed.management/100)+changed.condo*changed.recovery/1200;
  const shift=occupied*11/12;
  result.buffer=Math.ceil(shift*100-1e-8)/100;
  const project=config=>{
   const a=Accueil.project(config,item,quote.id);
   const outflows=a.proj.months.map((m,i)=>-m.after+(i%12===0?shift:-shift/11));
   const cashPeak=Math.max(0,...outflows);
   return {...Accueil.exposure(a,budget),price:config.price,total:config.price+config.agency,
    cost:a.proj.cost,principal:a.proj.principal,payment:a.proj.payment,cashPeak,
    cashOver:outflows.filter(n=>n>budget+1e-7).length};
  };
  const at=price=>project(Engine.atPrice(changed,price));
  result.funding=minimumDown(item,budget,shift,result.buffer,project);
  const minimum=at(Math.max(1,Engine.lowPrice(changed)));
  result.minCash=minimum.cashPeak;
  result.noReserve=null;
  if(minimum.cashOver===0){
   // Janvier est déjà le mois le plus coûteux de chaque année de ce
   // catalogue. Une cible négative requiert un excédent avant la vacance.
   const raw=Engine.solve(changed,'price','month',budget-shift,item.sale.selected);
   if(!raw.error){
    const limit=at(raw.value);
    if(limit.cashOver||!at(raw.value+1).cashOver)throw Error('Plafond sans réserve à contrôler.');
    result.noReserve=limit.total;
   }
  }
  if(quote.ceiling===null){
   // Distinguer une impossibilité de trésorerie d'une erreur de configuration.
   if(minimum.over)result.atMin=minimum;
   return result;
  }
  // Vérifier les 300 versements avec les frais et impôts au prix proposé.
  // Ne jamais proposer une hausse lorsque le prix demandé est déjà compatible.
  result.offer=quote.ok?quote.asking:quote.target;
  const limit=at(quote.ceiling);
  result.limitPeak=limit.peak.value;
  result.atOffer=quote.ok?at(quote.price):limit;
  result.drop=100*quote.discount/quote.asking;
  result.nextPeak=at(quote.ceiling+1).peak.value;
  if(limit.over||result.atOffer.over||result.nextPeak<=budget+1e-7)
   throw Error('Vérifie le plafond et le mois le plus coûteux avant de retenir cette offre.');
  return result;
 }
 globalThis.ProjectCompare=Object.freeze({row,downside,pessimistic});
})();
