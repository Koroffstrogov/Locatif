// Placement alternatif. Hypothèse annuelle effective nette, exprimée en %.
// Aucun retrait sur le placement lors des mois excédentaires.
(()=>{
 'use strict';
 const defaultRate=3, min=-99, max=100;
 const valid=n=>Number.isFinite(n)&&n>=min&&n<=max;
 function cleanRate(rate=defaultRate){
  if(!valid(rate))throw new RangeError('Le taux annuel net doit être compris entre −99 % et 100 %.');
  return rate;
 }
 const monthlyRate=rate=>Math.expm1(Math.log1p(rate/100)/12);
 function parseRate(text){
  const val=text.trim().replace(',','.').replace('−','-').replace(/\s*%$/,'');
  return /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(val)&&valid(+val)?+val:null;
 }
 // Les versements sont tous positifs ou nuls. La valeur finale est donc
 // strictement croissante si une somme fructifie au moins un mois.
 function equivalent(down,months,target){
  const n=months.length,last=months[n-1].deposit;
  if(!(down>0||months.slice(0,-1).some(m=>m.deposit>0))||target<last-1e-8)return null;
  if(target<=last)return -100;
  const future=factor=>{
   let v=down;
   for(let i=0;i<n;i++)v=v*factor+months[i].deposit;
   return v;
  };
  if(Math.abs(future(1)-target)<1e-8)return 0;
  let low=0,high=1;
  while(future(high)<target&&high<1e30)high*=2;
  if(future(high)<target)return null;
  for(let i=0;i<64;i++){
   const middle=(low+high)/2;
   if(future(middle)<target)low=middle;else high=middle;
  }
  const rate=100*Math.expm1(12*Math.log((low+high)/2));
  return Number.isFinite(rate)?rate:null;
 }
 // Même calendrier pour l’accueil et la comparaison des six stratégies.
 // Les excédents restent dans le bilan immobilier. Le placement reçoit
 // exactement le versement initial et chaque complément à la fin du mois.
 function compareScenario(set,n,rate=defaultRate){
  const row=set.annual[n-1],months=[],i=monthlyRate(cleanRate(rate));
  let balance=row.down;
  for(let y=0;y<n;y++){
   for(const deposit of set.annual[y].deposits){
    balance=balance*(1+i)+deposit;
    months.push({deposit});
   }
  }
  const contributed=row.down+row.paid,propertyGain=row.gain;
  const propertyCapital=contributed+propertyGain;
  const fundCapital=rate===0?contributed:balance;
  const fundGain=fundCapital-contributed;
  return {contributed,propertyCapital,propertyGain,fundCapital,fundGain,delta:propertyGain-fundGain,
   tri:equivalent(row.down,months,propertyCapital)};
 }
 function project(p,r,sale,rate=defaultRate){
  if(!r||r.errors.length||!sale)return null;
  rate=cleanRate(rate);
  const monthly=monthlyRate(rate),down=r.down,months=[],rows=[];
  const lastYear=sale.rows.at(-1).year,schedule=(sale.flows||Engine.through(p,r,lastYear).months).slice(0,lastYear*12);
  let fundCapital=down,downCapital=down,deposits=0,saved=0;
  for(const entry of schedule){
   const {year,month,after}=entry;
   const deposit=Math.max(0,-after),surplus=Math.max(0,after);
   const interest=fundCapital*monthly;
   // Les intérêts sont calculés avant le versement du mois.
   fundCapital+=interest+deposit;
   downCapital+=downCapital*monthly;
   deposits+=deposit;saved=saved*(1+Resale.saveRate(p))+surplus;
   const contributed=down+deposits;
   if(rate===0)fundCapital=contributed;
   const fundGain=fundCapital-contributed;
   months.push({month,year,deposit,surplus,interest,fundCapital,contributed,fundGain});
   if(month%12!==0||year!==sale.rows[rows.length]?.year)continue;
   const saleRow=sale.rows[rows.length];
   if(saleRow.year!==year)throw new Error('Dates de revente non concordantes.');
   const {reserve,proceeds,taxSet,price,balance}=saleRow;
   const propertyCapital=proceeds+saved+reserve;
   const propertyGain=propertyCapital-contributed;
   rows.push({refund:saleRow.refund,year,down,deposits,contributed,surplus:saved,reserve,proceeds,propertyCapital,
    propertyGain,fundCapital,fundGain,delta:propertyCapital-fundCapital,
    equalRate:equivalent(down,months,propertyCapital),taxSet,price,balance,
    downGain:downCapital-down,depositsGain:fundGain-(downCapital-down)});
  }
  return {rate,monthlyRate:monthly,selected:sale.selected,rows,months};
 }
 globalThis.Investment=Object.freeze({project,compareScenario,equivalent,cleanRate,parseRate,defaultRate,min,max,valid,monthlyRate});
})();
