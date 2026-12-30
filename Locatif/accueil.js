// Une vue consolidée du bien et un bilan distinct des versements personnels.
(()=>{
 'use strict';
 const sum=list=>list.reduce((a,b)=>a+b,0);
 const eps=1e-7;
 function project(params,d,id){
  const n=d.sale.selected;
  const {sci,meuble,p,s,x,scenario,proj}=Flux.projection(params,d,id,n);
  const last=scenario.annual[n-1];
  if(last.blocked)throw Error(last.blocked+'. Modifie le loyer ou le régime de location.');
  const start=p.plan?.start||2026;
  const years=proj.years.map((y,i)=>{
   const b=scenario.annual[i];
   // Les loyers sont nets de vacance et les charges nettes des récupérations.
   // Le prêt est payé assurance comprise. Une réserve déjà débitée ne ressort
   // pas une deuxième fois quand elle finance des travaux.
   const extras=sci?b.expenses:b.books+b.refresh;
   const tax=sci?b.is+b.divTax:b.tax;
   const relief=Math.max(0,-tax);
   const costs=y.expenses-y.property+extras;
   const taxes=y.property+Math.max(0,tax)+(sci?0:b.cfe);
   const income=y.rent+relief, out=y.payment+costs+taxes;
   const paid=sum(b.deposits);
   // Les avances et distributions ne modifient pas le solde d’exploitation.
   // Elles interviennent uniquement dans le budget personnel des associés.
   const returned=sci?b.repay+b.div-b.divTax:0;
   const netMonths=b.deposits.map((v,j)=>sci?v-(j===11?returned:0):
    -proj.months[i*12+j].before+(tax+b.books+b.cfe)/12+(j===0?b.refresh:0));
   return {n:i+1,date:start+i,rent:y.rent,relief,income,loan:y.payment,costs,taxes,out,
    net:income-out,paid,returned,netBudget:sci?paid-returned:out-income,
    worst:Math.max(...b.deposits),netWorst:Math.max(...netMonths)};
  });
  const total={};
  for(const key of ['rent','relief','income','loan','costs','taxes','out','net','paid','returned'])
   total[key]=sum(years.map(y=>y[key]));
  const invested=last.down+last.paid;
  const recovered=sci?last.net+last.received:last.proceeds+last.reserve+last.liquid;
  return {p,s,x,proj,sci,meuble,scenario,years,total,last,invested,recovered,gain:last.gain};
 }
 // Une date de vente saisie reste indépendante de la dernière échéance.
 // La projection peut aller jusqu'à 50 ans pour le crédit, sans modifier
 // la plage du sélecteur ni appliquer à une autre date un prix forcé.
 function compare(a,rate){
  const {p,s,x,proj,sci,meuble}=a,term=proj.principal>0?proj.term:s.selected;
  let set=a.scenario;
  if(term>set.annual.length){
   const study=sci?Sci.compare(p,x,s,term):RegimeStudy.compare(p,x,s,term);
   set=study.sets.find(item=>item.id===set.id);
  }
  function at(n){
   const row=set.annual[n-1],date=(p.plan?.start||2026)+n-1;
   if(row.blocked)return {n,date,blocked:row.blocked};
   const taxMissing=!sci&&!meuble&&!p.rules.autoTax&&s.taxes[n]==null;
   const incomplete=sci&&!x.liquidate;
   return {n,date,row,taxMissing,incomplete,manual:s.prices[n]!=null,
    ...Investment.compareScenario(set,n,rate)};
  }
  const end=at(term);
  return {end,selected:term===s.selected?end:at(s.selected)};
 }
 // L'objectif porte sur les versements requis, ou sur le solde net pour
 // un excédent demandé. La moyenne du prêt s'arrête à la vente si elle précède son terme.
 function effort(a,metric,budget){
  const {years,proj}=a;
  const net=budget<0;
  if(metric==='month')return Math.max(...years.map(y=>net?y.netWorst:y.worst));
  const monthly=years.map(y=>(net?y.netBudget:y.paid)/12);
  if(metric==='peak')return Math.max(...monthly);
  if(metric==='first')return monthly[0];
  return sum(monthly.slice(0,proj.budgetYears))/proj.budgetYears;
 }
 function ceiling(a,d,id){
  const {p}=a,{metric,budget}=d;
  if(p.mode!=='sim')return {error:'Le calcul du prix nécessite un prêt simulé.'};
  const current=effort(a,metric,budget);
  if(id===4&&budget<0)return {current,error:'En capitalisation, la SCI conserve ses excédents. Choisis la distribution pour viser un revenu personnel.'};
  if(id===5&&metric==='month'&&budget<0)return {current,error:'La SCI ne verse les sommes disponibles qu’en fin d’année. Choisis un objectif en moyenne annuelle.'};
  if(id<2){
   const answer=Engine.solve({...p,regime:id===1?'micro':'reel'},'price',metric,budget,d.sale.selected);
   if(answer.error||answer.value<1)return {current,error:answer.error||'Aucun prix positif compatible.'};
   return {current,price:answer.value,at:Engine.budgetValue(answer.result,metric,budget)};
  }
  // Rejouer le même scénario à chaque essai, y compris les amortissements,
  // les frais propres au meublé et la trésorerie disponible en SCI.
  const score=value=>effort(project(Engine.atPrice(p,value),d,id),metric,budget);
  let lo=Math.max(1,Engine.lowPrice(p)),hi=Engine.highPrice(p);
  if(lo>hi||score(lo)>budget+eps)return {current,error:'Objectif hors d’atteinte avec cet apport et ce loyer.'};
  if(score(hi)<=budget+eps)return {current,error:'Prix plafond hors de la plage de calcul.'};
  while(hi-lo>1){
   const mid=Math.floor((lo+hi)/2);
   if(score(mid)<=budget+eps)lo=mid;
   else hi=mid;
  }
  return {current,price:lo,at:score(lo)};
 }
 // Le pic vient des versements mensuels effectifs. Les moyennes annuelles
 // masquent notamment les travaux de janvier et le renouvellement du mobilier.
 function exposure(a,budget){
  const n=a.years.length;
  let peak=null,over=0;
  for(let i=0;i<n;i++){
   const row=a.scenario.annual[i],y=a.proj.years[i];
   row.deposits.forEach((value,j)=>{
    if(budget>=0&&value>budget+eps)over++;
    if(!peak||value>peak.value+eps){
     peak={value,year:i+1,date:a.years[i].date,month:j+1,
      works:j===0?y.extra:0,furniture:j===0?(row.refresh||0):0};
    }
   });
  }
  return {mean:effort(a,'mean',0),peak,over:budget>=0?over:null,months:n*12,meanMonths:a.proj.budgetYears*12};
 }
 // Comparer les plafonds sur le même dossier en conservant le financement
 // actif. En SCI, le prêt dédié est réappliqué lors de chaque projection.
 function limits(a,d,id){
  const request=m=>{
   const args={...d,metric:m};
   try{
    const q=ceiling(a,args,id);
    if(q.error)return q;
    const offer=Engine.atPrice(a.p,q.price);
    return {...q,total:offer.price+offer.agency,fees:offer.agency};
   }catch(e){return {error:e.message,current:effort(a,m,d.budget)}}
  };
  const now=exposure(a,d.budget);
  const mean=request('mean'),month=request('month');
  const selected=d.metric==='mean'?mean:d.metric==='month'?month:request(d.metric);
  const asking=a.p.price+a.p.agency;
  const difference=mean.total!=null&&month.total!=null?mean.total-month.total:null;
  // Le prix d'essai est le plafond exact, même si le bien est déjà moins cher.
  let atMean=null;
  if(mean.price!=null){
   const b=project(Engine.atPrice(a.p,mean.price),d,id);
   atMean=exposure(b,d.budget);
  }
  return {asking,now,mean,month,selected,atMean,difference};
 }
 // Variantes de lecture seule. La date de revente et le régime restent ceux
 // du dossier. Les charges, amortissements et impôts sont recalculés.
 function sensitivity(params,d,id){
  const a=project(params,d,id),income=d.budget<0;
  const calc=b=>({effort:effort(b,'mean',d.budget),peak:exposure(b).peak.value,gain:b.gain});
  const base=calc(a),rows=[];
  function variant(key,edit={},options={}){
   try{
    const b=project({...params,...edit},{...d,...options},id);
    const v=calc(b);
    rows.push({key,...v,change:v.effort-base.effort,changeGain:v.gain-base.gain});
   }catch(e){rows.push({key,error:e.message})}
  }
  const rent=params.rent+(a.meuble?a.x.premium:0);
  // Un supplément meublé positif peut dépasser le loyer de base.
  const drop=Math.min(params.rent,rent*.1);
  variant('rent',{rent:params.rent-drop},a.meuble?{furnished:{...a.x,premium:a.x.premium-rent*.1+drop}}:{});
  variant('vacancy',{vacancy:Math.min(100,params.vacancy+100/12)});
  variant('costs',{condo:params.condo*1.2,propertyTax:params.propertyTax*1.2,recovery:params.recovery/1.2});
  variant('management',{management:params.management===0?7:0});
  variant('maintenance',{maintenancePaid:!params.maintenancePaid,rules:{...params.rules,expenseShare:0}});
  variant('sale',{}, {sale:{...d.sale,percent:d.sale.percent>=5?0:5}});
  return {base,rows,income};
 }
 globalThis.Accueil=Object.freeze({project,compare,effort,ceiling,exposure,limits,sensitivity});
})();
