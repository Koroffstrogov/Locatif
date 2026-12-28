// Même échéancier et même fiscalité locative que le dossier, à prix de vente indépendant.
(()=>{
'use strict';
const valid=x=>x&&Resale.validYear(x.year)&&Investment.valid(x.rate)&&Number.isFinite(x.growth)&&Math.abs(x.growth)<=100&&Number.isFinite(x.budget)&&x.budget>=-1e5&&x.budget<=1e9&&['mean','peak','month','first'].includes(x.metric)&&typeof x.manual==='boolean';
function defaults(d){
 return {year:d.sale.selected,rate:d.investRate,growth:d.sale.growth,budget:d.budget,metric:d.metric||'mean',manual:d.sale.prices[d.sale.selected]!=null};
}
const target=(p,s,z)=>z.manual&&s.prices[z.year]!=null?s.prices[z.year]:Resale.market(p)*(1+z.growth/100)**z.year;
function sample(p,s,z,price=p.price){
 const q=Engine.atPrice(p,price),r=Engine.run(q,z.year);
 if(r.errors.length)throw Error(r.errors[0]);
 const y=z.year,n=y*12, sale=z.manual&&s.prices[y]!=null?s.prices[y]:(p.rules?.linked?price:Resale.market(p))*(1+z.growth/100)**y;
 const year=r.years[y-1];
 const row={balance:year.balance,penalty:year.balance>.004999?s.penalty:0,tax:Resale.taxAt(q,s,y,sale),taxSet:s.taxes[y]!=null||!!q.rules?.autoTax,reserve:year.wallet,refund:r.returned};
 const months=r.months;
 const total=r.totalPositive,peak=r.peak,month=r.month,budgetMonths=(p.rules?r.budgetYears:y)*12;
 const monthlyCash=Resale.saveRate(p);
 let saved=0;
 const deposits=months.map(m=>{
  saved=saved*(1+monthlyCash)+Math.max(0,m.after);
  return Math.max(0,-m.after);
 });
 const mean=p.rules?r.mean:total/budgetMonths;
 const effort=p.rules||z.budget<0?Engine.budgetValue(r,z.metric,z.budget):({mean,peak,month,first:r.years[0].monthlyEffort})[z.metric];
 const loss=year.fiscal.exitAdjustment+row.balance+row.penalty+row.tax+s.fixed-saved-row.reserve-row.refund;
 const net=1-s.percent/100,stake=r.down+total;
 function fund(rate){
  let cap=r.down;
  const i=Investment.monthlyRate(rate);
  for(const v of deposits)cap+=cap*i+v;
  return rate===0?stake:cap;
 }
 const capital=fund(z.rate),property=sale*net-loss;
 const valueAt=v=>v*net-loss+row.tax-Resale.taxAt(q,s,y,v);
 const floor=price===p.price?Resale.floorAt(q,s,y,capital+loss-row.tax):null;
 return {price,payment:r.payment,principal:r.principal,stake,effort,peak,month,valueAt,budgetMonths,mean,sale,property,capital,delta:property-capital,floor,net,loss,fund,row};
}
function solve(p,s,z,base){
 if(p.mode!=='sim')return null;
 const low=Math.max(1,Engine.lowPrice(p)),high=Engine.highPrice(p);
 if(low>high)return {budget:null,yieldLimit:null,price:null,best:null,next:null};
 const cache=new Map([[p.price,base]]);
 const get=v=>{if(!cache.has(v))cache.set(v,sample(p,s,z,v));return cache.get(v)};
 function ceiling(ok){
  if(!ok(get(low)))return null;
  let a=low,b=high;
  if(ok(get(b)))return b;
  while(b-a>1){
   const m=Math.floor((a+b)/2);
   if(ok(get(m)))a=m;else b=m;
  }
  return a;
 }
 const budget=ceiling(x=>x.effort<=z.budget+1e-8);
 // La revente indexée peut croître plus vite que le coût de financement.
 // Rechercher la dernière plage admissible, puis contrôler l'euro suivant.
 function last(end){
   if(end==null)return null;
   const good=v=>get(v).delta>=-1e-8;
   if(good(end))return end;
   let b=end;
   while(b>low){
    const a=Math.max(low,Math.floor(b*.90));
    if(good(a)){
      let l=a,h=b;
      while(h-l>1){let m=Math.floor((l+h)/2);if(good(m))l=m;else h=m}
      return l;
    }
    b=a;
   }
   return null;
 }
 const moving=p.rules?.linked&&!z.manual;
 const yieldLimit=moving?last(high):ceiling(x=>x.delta>=-1e-8);
 const price=budget==null||yieldLimit==null?null:moving?last(budget):Math.min(budget,yieldLimit);
 return {budget,yieldLimit,price,best:price==null?null:get(price),next:price==null||price===high?null:get(price+1)};
}
function evaluate(p,s,z){
 if(!valid(z))throw Error('Hypothèses invalides');
 const x=sample(p,s,z),rates=[...new Set([2,3,4,5,z.rate])].sort((a,b)=>a-b);
 const growths=[...new Set([-1,0,1,2,3,z.growth])].sort((a,b)=>b-a);
 const funds=rates.map(x.fund);
 const rows=growths.map(g=>{
  const sale=(p.rules?.linked?p.price:Resale.market(p))*(1+g/100)**z.year;
  return {g,sale,deltas:funds.map(cap=>x.valueAt(sale)-cap)};
 });
 return {x,rates,rows,result:solve(p,s,z,x)};
}
globalThis.Deal=Object.freeze({evaluate,sample,valid,defaults,target});
})();
