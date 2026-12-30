// Projections à la fin de chaque année, après paiement de la dernière échéance du mois 12.
(()=>{
 'use strict';
 const dates=Object.freeze([5,10,15,20,25]);
 const validYear=n=>Number.isInteger(n)&&n>=1&&n<=30;
 const datesFor=n=>validYear(n)&&!dates.includes(n)?[...dates,n].sort((a,b)=>a-b):dates;
 const defaults=()=>({growth:0,percent:0,fixed:0,penalty:0,prices:{},taxes:{},selected:15});
 const bounds={growth:[-100,100],percent:[0,99.99],fixed:[0,1e9],penalty:[0,1e9],prices:[0,1e9],taxes:[0,1e9]};
 function clean(s){
  const valid=defaults();
  if(s==null)return valid;
  function check(k,x){
   if(!Number.isFinite(x)||x<bounds[k][0]||x>bounds[k][1])throw Error('Hypothèse de revente invalide.');
   return x;
  }
  if(typeof s!=='object'||Array.isArray(s))throw Error('Revente invalide.');
  for(const k of ['growth','percent','fixed','penalty'])if(s[k]!==undefined)valid[k]=check(k,s[k]);
  for(const k of ['prices','taxes']){
   if(s[k]==null)continue;
   if(typeof s[k]!=='object'||Array.isArray(s[k]))throw Error('Détail de revente invalide.');
   // Le sélecteur reste limité à 30 ans. Un crédit plus long peut aussi
   // avoir un prix de revente saisi à sa dernière échéance sur l’accueil.
   const last=k==='prices'?50:30;
   for(let y=1;y<=last;y++)if(s[k][y]!=null)valid[k][y]=check(k,s[k][y]);
  }
  if(validYear(s.selected))valid.selected=s.selected;
  return valid;
 }
 // Estimation pour un bien bâti, détention directe, années révolues.
 function levy(v){
  if(v<=50000)return 0;
  const n=Math.min(5,Math.floor((Math.ceil(v)-1)/50000));
  return (n+1)*v/100-Math.max(0,n*50000+10000-v)*n/20;
 }
 function taxBasis(p,year){
  const u=p.rules;
  const purchase=p.price+(u.acqActual?p.notary+p.agency:p.price*.075);
  const extra=u.pvFlat&&year>5?p.price*.15:u.pvWork;
  const full=Math.min(16,Math.max(0,year-5));
  const irFactor=year>=22?0:1-.06*full;
  const psFactor=year>=30?0:1-.0165*full-(year>=22?.016:0)-Math.max(0,year-22)*.09;
  return {purchase,extra,irFactor,psFactor,exemption:15000*(u.indivision?u.shares:1)};
 }
 function taxAt(p,s,year,price,details=false,recapture=0){
  if(s.taxes[year]!=null)return s.taxes[year];
  const u=p.rules;if(!u?.autoTax)return 0;
  const {purchase,extra,irFactor,psFactor,exemption}=taxBasis(p,year);
  if(price<=exemption)return 0;
  const gain=Math.max(0,price-Math.min(u.exitDed,s.fixed+price*s.percent/100)-purchase-extra+recapture);
  const ir=gain*irFactor,ps=gain*psFactor;
  const surtax=u.shares*levy(ir/u.shares),total=ir*.19+ps*.172+surtax;
  return details?{purchase,extra,gain,ir,ps,surtax,total}:total;
 }
 function thresholds(p,s,year,need){
  const keep=1-s.percent/100;
  if(!p.rules?.autoTax||s.taxes[year]!=null||year>=30)
   return {breakeven:Math.max(0,(need+(s.taxes[year]||0))/keep),breakGap:null};
  // Le produit net est affine par morceaux. À l'entrée dans la surtaxe
  // ou à la fin de l'exonération, il peut redevenir inférieur au besoin.
  const {purchase,extra,irFactor,exemption}=taxBasis(p,year);
  const {exitDed,shares}=p.rules;
  const priceForGain=g=>Math.min(purchase+extra+g+exitDed,(purchase+extra+g+s.fixed)/keep);
  const cuts=[0,exemption,exemption+.001,priceForGain(0)];
  if(s.percent&&exitDed>s.fixed)cuts.push((exitDed-s.fixed)*100/s.percent);
  if(irFactor){
   for(let band=1;band<=5;band++){
    const start=priceForGain(band*50000*shares/irFactor);
    cuts.push(start,priceForGain((band*50000+10000)*shares/irFactor));
    if(band===1)cuts.push(start-.001,start+.001);
   }
  }
  const ok=v=>v*keep-taxAt(p,s,year,v)>=need;
  let end=Math.max(...cuts,need/keep,1);
  while(!ok(end)&&end<1e14)end*=2;
  cuts.push(end);
  let low=0,covered=ok(0),breakeven=covered?0:null,breakGap=null;
  for(const high of cuts.sort((a,b)=>a-b)){
   if(high<=low)continue;
   const next=ok(high);
   if(next!==covered){
    let a=low,b=high;
    for(let i=0;i<64;i++){
     const mid=(a+b)/2;
     if(ok(mid)===covered)a=mid;else b=mid;
    }
    if(covered)breakGap={after:a,next:null};
    else if(breakeven===null)breakeven=b;
    else{breakGap.next=b;break}
   }
   low=high;covered=next;
  }
  return {breakeven,breakGap};
 }
 function floorAt(p,s,year,need){return thresholds(p,s,year,need).breakeven}
 function market(p){return p.rules?.linked?p.price:(p.rules?.market||p.price)}
 function saveRate(p){return Math.expm1(Math.log1p((p.rules?.cashRate||0)/100)/12)}
 function project(p,r,input){
  if(r.errors.length)return null;
  const settings=clean(input),{growth,percent,fixed,penalty:early,prices,taxes,selected}=settings;
  const points=datesFor(selected),end=points.at(-1),projection=Engine.through(p,r,end);
  if(projection.errors.length)return null;
  const years=projection.years.slice(0,end);
  let savings=0,liquid=0,paid=0;
  const flows=projection.months,i=saveRate(p);
  const annual=years.map(y=>{
   savings+=y.reserve;
   for(let j=12*(y.year-1);j<12*y.year;j++){
    const m=flows[j];liquid=liquid*(1+i)+Math.max(0,m.after);paid+=Math.max(0,-m.after);
   }
   const year=y.year,manualPrice=prices[year]!=null,taxSet=taxes[year]!=null||!!p.rules?.autoTax;
   const proposed=market(p)*(1+growth/100)**year;
   const price=manualPrice?prices[year]:proposed,fees=fixed+price*percent/100;
   const balance=y.balance,penalty=balance>.004999?early:0,tax=taxAt(p,settings,year,price);
   const down=r.down,effort=paid-liquid,reserve=savings,refund=r.returned||0;
   // Les excédents diminuent l'effort cumulé. La réserve est déjà retirée
   // des flux locatifs. On la récupère ici une seule fois.
   const adjustment=y.fiscal.exitAdjustment,proceeds=price-fees-penalty-tax-balance+refund-adjustment, invested=down+effort-reserve;
   const gain=proceeds-invested;
   const {breakeven,breakGap}=thresholds(p,settings,year,balance+penalty+fixed+invested-refund+adjustment);
   return {year,adjustment,refund,liquid,paid,manualTax:taxes[year]!=null,price,fees,balance,penalty,tax,down,effort,reserve,proceeds,invested,gain,breakeven,breakGap,manualPrice,taxSet,proposed};
  });
  const rows=points.map(n=>annual[n-1]);
  // Pas d'interpolation entre des prix ou impôts de cession saisis ponctuellement.
  const uniform=annual.every(x=>!x.manualPrice&&!x.manualTax);
  const first=(uniform?annual:rows).find(x=>x.gain>=.005);
  return {settings,selected,rows,uniform,flows,first:first?.year??null};
 }
 globalThis.Resale=Object.freeze({validYear,datesFor,dates,defaults,clean,bounds,project,taxAt,floorAt,market,saveRate});
})();
