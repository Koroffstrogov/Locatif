// Comparaison indépendante, détention directe, bail d'habitation à l'année.
(()=>{
'use strict';
const names=['Nu au réel','Micro-foncier','LMNP au réel','Micro-BIC'];
const microLimit=83600;
const defaults={premium:0,land:15,life:35,furniture:5000,years:7,renew:0,cfe:350,books:500,social:18.6,extraBasis:0,accountMicro:0,other:0,firstCfe:0};
const limits={premium:[-1e5,1e5],land:[0,100],life:[1,100],years:[1,50],renew:[0,50],social:[0,100]};
function clean(input={}){
 const x={...defaults};
 for(const k in defaults){
  const [min,max]=limits[k]||[0,1e8],v=input[k]===undefined?defaults[k]:input[k];
  if(!Number.isFinite(v)||v<min||v>max||(['life','years','renew'].includes(k)&&!Number.isInteger(v)))throw Error('Hypothèse meublée invalide · '+k);
  x[k]=v;
 }
 if(x.renew&&x.renew<x.years)throw Error('Le renouvellement doit intervenir après la durée d’amortissement du mobilier ou à son terme.');
 for(const key of ['priorReceipts','prior2Receipts']){
  const v=input[key]??null;
  if(v!==null&&(!Number.isFinite(v)||v<0||v>1e8))throw Error('Recettes meublées antérieures invalides.');
  x[key]=v;
 }
 return x;
}
function compare(p,input,settings,through=0){
 const x=clean(input),s=Resale.clean(settings);
 const u=Engine.rules(p.rules),sale={...s,taxes:{}},basis=p.price*(1-x.land/100)+x.extraBasis;
 const sets=names.map((name,id)=>{
  const furnished=id>=2,real=id===2;
  const q={...p,rent:p.rent+(furnished?x.premium:0),regime:id===1?'micro':'reel',rules:{...u,autoTax:furnished||u.autoTax}};
  const horizon=Math.max(25,s.selected,through);
  if(furnished&&q.rent<0){
   // Une ancienne décote du meublé peut devenir incompatible après une
   // baisse du loyer nu. Garder les deux scénarios nus calculables.
   const blocked='Le loyer meublé ne peut pas être négatif.';
   return {id,name,annual:Array.from({length:horizon},(_,i)=>({name,n:i+1,blocked}))};
  }
  const r=Engine.run(q,horizon);
  if(r.errors.length)throw Error(r.errors[0]);
  const ys=r.years,ms=r.months;
  let paid=0,liquid=0,prev=0,taxes=0,irSum=0,psSum=0,costs=0,imm=0,mob=0,stockI=0,stockM=0,scheduled=0,risk=false;
  let blocked=id===3&&u.indivision?'Le micro-BIC est exclu pour un bien loué meublé en indivision':'';
  const losses=[],monthlyRate=Resale.saveRate(q);
  let previous=x.priorReceipts,penultimate=x.prior2Receipts;
  const annual=ys.map((y,i)=>{
   const n=i+1,factor=(1+p.costGrowth/100)**i;
   const cfe=furnished?(i===0?x.firstCfe:x.cfe*factor):0,books=furnished?(real?x.books:x.accountMicro)*factor:0;
   const refresh=furnished&&x.renew&&i&&i%x.renew===0?x.furniture:0;
   // Les loyers sont déjà nets d'impayés. Reprendre les récupérations
   // effectivement retenues dans la trésorerie, sans appliquer un second taux.
   const charges=furnished?(y.funds-y.condo)+(p.propertyTax*factor-y.property):0;
   const receipts=y.rent+charges;
   if(id===1&&y.regime!=='micro'&&!blocked)blocked='Seuil micro-foncier dépassé en année '+n;
   if(furnished&&receipts+x.other>23000)risk=true;
   let microWarning='';
   if(id===3&&!blocked){
    // CGI art. 50-0. Un dépassement isolé ne suffit pas. Le classement
    // suppose le même régime pendant toute la période de détention.
    const current=receipts+x.other;
    if(previous>microLimit&&penultimate>microLimit)
     blocked='Micro-BIC écarté à partir de l’année '+n+' après deux années consécutives au-dessus de 83 600 €';
    else if(current>microLimit||previous>microLimit)
     microWarning='Dépassement du seuil de 83 600 €. Vérifie les deux années de référence du micro-BIC.';
    penultimate=previous;previous=current;
   }
   const margin=y.rent-y.cashDed-y.finance-cfe-books;
   const dotI=real&&i<x.life?basis/x.life:0,dotM=real&&(x.renew?i%x.renew:i)<x.years?x.furniture/x.years:0;
   let taxable=y.taxable,ir=y.ir,ps=y.social,base=y.baseIR,used=0,expired=0,cutI=0,cutM=0,loss=0;
   if(real){
    // Dotations courantes puis déficits antérieurs et stock non déduit.
    const add=dotI+dotM,ratio=add?Math.min(1,Math.max(0,margin)/add):0;
    cutI=dotI*ratio;cutM=dotM*ratio;scheduled+=add;
    let left=Math.max(0,margin-cutI-cutM);
    for(const entry of losses){
     if(entry.end<n){expired+=entry.rest;entry.rest=0;continue}
     const v=Math.min(left,entry.rest);entry.rest-=v;left-=v;used+=v;
    }
    loss=Math.max(0,-margin);if(loss)losses.push({end:n+10,rest:loss});
    const old=stockI+stockM,k=old?Math.min(1,left/old):0;
    cutI+=stockI*k;cutM+=stockM*k;
    stockI=stockI*(1-k)+dotI*(1-ratio);stockM=stockM*(1-k)+dotM*(1-ratio);
    taxable=Math.max(0,left-old*k);imm+=cutI;mob+=cutM;
   }
   if(id===3)taxable=Math.max(0,receipts-Math.max(305,receipts*.5));
   if(furnished){
    base=taxable-(u.csg?prev*Math.min(.068,x.social/100):0);prev=taxable;
    const tmi=Engine.manualRate(p,n,r.term);
    const high=tmi===p.tmi&&u.bracket>0?Math.max(0,base-u.bracket):0;
    ir=p.house?.active?Engine.incomeTax(Engine.profile(p.house,n).income+y.fiscal.otherIRBase+base,Engine.profile(p.house,n)).net-y.family.before.net:((base-high)*tmi+high*u.nextRate)/100;
    ps=taxable*x.social/100;
   }
   const tax=ir+ps;taxes+=tax;irSum+=ir;psSum+=ps;costs+=books+cfe+refresh;
   let deposit=0;const deposits=[];
   for(let j=0;j<12;j++){
    const cash=ms[i*12+j].before-(tax+books+cfe)/12-(j?0:refresh);
    liquid=liquid*(1+monthlyRate)+Math.max(0,cash);deposit+=Math.max(0,-cash);deposits.push(Math.max(0,-cash));
   }
   paid+=deposit;
   const price=s.prices[n]??Resale.market(q)*(1+s.growth/100)**n;
   const detail=Resale.taxAt(q,furnished?sale:s,n,price,true,imm);
   const adjustment=furnished?0:y.fiscal.exitAdjustment;
   const exit=adjustment+(typeof detail==='number'?detail:detail.total),fees=s.fixed+price*s.percent/100+(y.balance>.004999?s.penalty:0);
   const proceeds=price-fees-exit-y.balance+r.returned,down=r.down+(furnished?x.furniture:0);
   const gain=proceeds+liquid+y.wallet-down-paid;
   return {deposits,n,name,blocked,risk,microWarning,receipts,charges,cfe,books,refresh,margin,dotI,dotM,scheduled,cutI,cutM,stock:stockI+stockM,imm,mob,loss,used,expired,pool:losses.reduce((sum,e)=>sum+e.rest,0),taxable,base,ir,ps,tax,taxes,irSum,psSum,costs,paid,liquid,reserve:y.wallet,down,price,fees,balance:y.balance,refund:r.returned,exit,detail,proceeds,gain,effort:paid/(n*12),total:taxes+exit,extraExit:exit-Resale.taxAt(q,sale,n,price)};
  });
  return {id,name,annual};
 });
 return {sets,x,basis,s};
}
// Repère par dichotomie à l’euro sur un intervalle sans alerte de statut.
function target(p,x,s,n){
 const cmp=v=>compare(p,{...x,premium:v},s).sets.map(t=>t.annual[n-1]);
 const start=cmp(0),goal=start[0].gain;
 if(start[2].risk)return null;
 if(start[2].gain>=goal)return 0;
 let low=0,high=2000;
 while(low+1<high){
  const mid=Math.floor((low+high)/2),z=cmp(mid)[2];
  if(z.risk||z.gain>=goal)high=mid;else low=mid;
 }
 const y=cmp(high)[2];
 return y.risk||y.gain<goal?null:high;
}
globalThis.RegimeStudy=Object.freeze({target,compare,names,defaults,limits,clean});
})();
