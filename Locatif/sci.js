// SCI à l'IS, location nue, deux associés personnes physiques du même foyer.
// Comptes sur 12 mois. Tous les flux sont en euros, les taux en points de %.
// L'exercice de vente est recalculé sans contaminer les horizons suivants.
(()=>{
'use strict';
const defaults=Object.freeze({
 capital:1000,share:50,ccaShare:50,setup:500,books:900,legal:200,bank:120,closing:1000,
 land:15,weights:Object.freeze([50,20,15,15]),lives:Object.freeze([50,25,20,15]),
 reduced:true,low:15,limit:42500,high:25,pfu:31.4,social:18.6,bar:false,
 split:2.5,liquidate:true,workLife:15,closeDed:0
});
function clean(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Configuration SCI invalide.');
 const x={};
 for(const [k,d] of Object.entries(defaults)){
  const v=input[k]===undefined?d:input[k];
  const fail=()=>{throw Error('Hypothèse SCI invalide · '+k)};
  if(Array.isArray(d)){
   if(!Array.isArray(v)||v.length!==4)fail();
   for(const a of v)if(!Number.isFinite(a)||a<0||a>100||k==='lives'&&(!Number.isInteger(a)||a<1))fail();
   x[k]=v.slice();
   continue;
  }
  if(typeof d==='boolean'){
   if(typeof v!=='boolean')fail();
  }else{
   const max=['capital','setup','books','legal','bank','closing','limit'].includes(k)?1e8:100;
   if(!Number.isFinite(v)||v<0||v>max||k==='workLife'&&(!Number.isInteger(v)||v<1))fail();
  }
  x[k]=v;
 }
 if(Math.abs(x.weights.reduce((a,b)=>a+b,0)-100)>1e-7)throw Error('La ventilation du bâti doit totaliser 100 %.');
 if(x.low>x.high)throw Error('Le taux réduit ne peut dépasser le taux normal de l’IS.');
 return x;
}
// Le report en avant ne porte que sur les pertes IS. Limite de droit commun
// de 1 M€ + la moitié de la fraction excédentaire, sans report en arrière.
function corporate(result,opening,reduced,x){
 const profit=Math.max(0,result);
 const used=Math.min(opening,profit,1e6+Math.max(0,profit-1e6)/2);
 const pool=opening-used+Math.max(0,-result);
 const base=profit-used;
 const tranche=reduced?Math.min(base,x.limit):0;
 const is=(tranche*x.low+(base-tranche)*x.high)/100;
 return {used,pool,base,is};
}
// Barème sur dividendes éligibles, CSG payée à la source la même année.
// L'option est globale, mais les autres revenus mobiliers ne sont pas projetés.
// Le dividende courant et la distribution de sortie partagent le même barème.
function personal(gross,y,p,x,r){
 if(!x.bar)return gross*x.pfu/100;
 const increase=gross*(.60-Math.min(.068,x.social/100));
 let ir;
 if(p.house?.active){
  const profile=Engine.profile(p.house,y.year);
  const original=profile.income+y.fiscal.otherIRBase;
  ir=Engine.incomeTax(original+increase,profile).net-Engine.incomeTax(original,profile).net;
 }else{
  const rate=Engine.manualRate(p,y.year,r.term),u=p.rules;
  const high=rate===p.tmi&&u.bracket>0?Math.max(0,increase-u.bracket):0;
  ir=((increase-high)*rate+high*u.nextRate)/100;
 }
 return gross*x.social/100+ir;
}
function compare(params,input,settings,through=0){
 const x=clean(input),s=Resale.clean(settings);
 const p=Engine.sync({...Engine.base,...params,regime:'reel',rules:Engine.rules(params.rules)});
 const r=Engine.run(p,Math.max(25,s.selected,through));
 if(r.errors.length)throw Error(r.errors[0]);
 const basis=p.price+p.agency+p.notary,down=r.down+x.setup;
 const capital=Math.min(down,x.capital);
 const land=basis*x.land/100;
 const amounts=x.weights.map(w=>(basis-land)*w/100);
 // La part non passée en charges des travaux programmés est immobilisée.
 // Les travaux initiaux sont tous immobilisés. Mise en service en janvier.
 const works=[{start:1,amount:p.works}];
 const sets=['SCI IS · Capitalisation','SCI IS · Distribution'].map((name,index)=>{
  const schedule=works.slice();
  let paid=0,cca=down-capital,cash=0,received=0;
  let vnc=basis+p.works,losses=0,retained=0,yearlyTaxes=0;
  const annual=r.years.map((y,i)=>{
   const n=i+1,escalation=(1+p.costGrowth/100)**i;
   const expenses=(x.books+x.legal+x.bank)*escalation;
   // Constitution et commissions non récupérables payées lors du financement.
   // Le remboursement de garantie est une créance jusqu'à la vente.
   const upfront=i===0?x.setup+r.fees-r.returned:0;
   const components=amounts.map((amount,k)=>n<=x.lives[k]?amount/x.lives[k]:0);
   const additions=Math.max(0,y.billed-y.workDed);
   if(additions)schedule.push({start:n,amount:additions});
   const workAmort=schedule.reduce((sum,w)=>sum+(n-w.start<x.workLife?w.amount/x.workLife:0),0);
   const amort=components.reduce((sum,a)=>sum+a,workAmort);
   vnc=Math.max(land,vnc+additions-amort);
   // Réserve d'entretien : une épargne, sans incidence fiscale. Les travaux
   // financés par la réserve restent comptabilisés pour le prix de la facture.
   const operating=y.expenses-y.extra-y.contribution+y.workDed;
   const result=y.rent-operating-y.interest-y.insurance-amort-upfront-expenses;
   const reduced=x.reduced&&capital>0&&y.rent<=1e7;
   const {used,pool,base,is}=corporate(result,losses,reduced,x);
   // Trésorerie et CCA non rémunérés. Avances mensuelles au strict besoin.
   // Frais récurrents et IS lissés sur 12 mois comme pour la détention directe.
   const deposits=[];
   let deposit=0;
   for(let j=0;j<12;j++){
    cash+=r.months[i*12+j].before-(expenses+is)/12;
    const advance=Math.max(0,-cash);
    cash+=advance;
    deposit+=advance;
    deposits.push(advance);
   }
   cca+=deposit;
   paid+=deposit;
   const repay=index?Math.min(cca,cash):0;
   cash-=repay;
   cca-=repay;
   // Seuls les résultats déjà arrêtés des exercices précédents sont distribués.
   const div=index?Math.min(cash,Math.max(0,retained)):0;
   cash-=div;
   retained+=result-is-div;
   const divTax=personal(div,y,p,x,r);
   received+=repay+div-divTax;
   yearlyTaxes+=is+divTax;
   const price=s.prices[n]??Resale.market(p)*(1+s.growth/100)**n;
   const fees=s.fixed+price*s.percent/100+(y.balance>.004999?s.penalty:0);
   const pv=price-vnc;
   // Même exercice, même stock de déficits initial, une seule tranche réduite.
   // Une moins-value peut annuler une partie de l'IS courant.
   const deductClosing=x.liquidate?x.closing*x.closeDed/100:0;
   const sale=corporate(result+pv-fees-deductClosing,losses,reduced,x);
   const exitIS=sale.is-is;
   const treasury=cash+y.wallet+price-fees-y.balance+r.returned-exitIS;
   const closing=x.liquidate?x.closing:0;
   const available=treasury-closing;
   // Coût de liquidation payé une seule fois. Part déduite dans l’exercice de vente réglable.
   // Si l'actif ne suffit pas, la perte sur CCA reste à charge des associés.
   const ccaOut=Math.min(cca,Math.max(0,available));
   const capitalOut=x.liquidate?Math.min(capital,Math.max(0,available-ccaOut)):0;
   const bonus=Math.max(0,available-ccaOut-capital);
   const rights=x.liquidate?bonus*x.split/100:0;
   const exitTax=personal(div+bonus,y,p,x,r)-divTax;
   const residual=x.liquidate?0:Math.min(capital,Math.max(0,available-ccaOut));
   const net=available-residual-rights-exitTax;
   const gain=net+received-down-paid;
   const total=yearlyTaxes+exitIS+rights+exitTax;
   losses=pool;
   const ccaA=cca*x.ccaShare/100,capitalA=capital*x.share/100;
   // Les avances suivent la part de financement. Le solde net et les pertes
   // hors CCA suivent les parts sociales, fiscalité du foyer ventilée au prorata.
   const moneyA=ccaOut*x.ccaShare/100+(net-ccaOut)*x.share/100;
   const gainA=(gain+cca-ccaOut)*x.share/100-(cca-ccaOut)*x.ccaShare/100;
   return {n,price,balance:y.balance,fees,down,paid,gain,deposit,deposits,amort,components,workAmort,vnc,
    result,used,pool,base,is,cca,repay,cash,div,divTax,pv,exitIS,treasury,ccaOut,bonus,exitTax,rights,net,total,
    capitalOut,closing,retained,received,expenses,exitBase:sale.base,exitUsed:sale.used,
    deductClosing,moneyA,moneyB:net-moneyA,gainA,gainB:gain-gainA,ccaA,ccaB:cca-ccaA,capitalA,capitalB:capital-capitalA,residual,reduced,operating,upfront,
    additions,rent:y.rent,interest:y.interest,insurance:y.insurance,reserve:y.wallet,refund:r.returned,
    exitPool:sale.pool,shortfall:Math.max(0,-available),yearlyTaxes};
  });
  return {id:4+index,name,annual};
 });
 return {sets,x,capital,down,basis,land,amounts};
}
globalThis.Sci=Object.freeze({clean,compare,defaults});
})();

