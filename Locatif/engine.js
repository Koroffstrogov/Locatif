// Moteur autonome. Les montants sont en euros, les taux en points de pourcentage.
// Les montants projetés restent non tronqués jusqu'à l'affichage ou à l'export.
(() => {
  'use strict';
  const base = Object.freeze({
    price:140000, agency:5000, notary:11900, works:0, fees:3500,
    down:17000, term:25, rate:3.5, insurance:126.46,
    rent:950, vacancy:2, gli:4, pno:12, propertyTax:1200,
    condo:1500, recovery:80, maintenance:80, management:0,
    rentGrowth:0, costGrowth:0, tmi:11, social:17.2, regime:'reel',
    maintenancePaid:true, extraYear:7, extra:0, extraDeductible:false,
    mode:'sim', offer:0, otherRent:0
  });
  const offers = Object.freeze([
    {name:'Offre initiale · 22 ans', term:22, down:20000, payment:736.51, principal:138509, fees:1609},
    {name:'Courtier 2 · 20 ans', term:20, down:21000, payment:845, principal:null, fees:3500},
    {name:'Courtier 2 · 25 ans', term:25, down:21000, payment:750, principal:null, fees:3500}
  ].map(Object.freeze));
  const threshold=15000, allowance=20, ceiling=1e9, eps=1e-8;
  const cents = x => Math.round(x*100)/100;
  const isNum = n => typeof n==='number' && Number.isFinite(n);
  const fmt = n => n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' €';
  const percent = new Set(['rate','tmi','social','vacancy','gli','recovery','management']);
  const quoteFields = new Set(['rate','down','term','insurance','fees']);
  const numeric = Object.keys(base).filter(key=>isNum(base[key]));
  const errInput='Un paramètre numérique est manquant ou hors limites.';

  // IR 2026 sur les revenus 2025. Calcul continu avant arrondis de liquidation.
  function household(input){
    if(!input||typeof input.active!=='boolean'||!input.stages?.[1]||Array.isArray(input.stages))throw Error('Profil fiscal incomplet.');
    const stages={};
    for(const [k,s] of Object.entries(input.stages)){
      if(!/^[1-9]\d?$/.test(k)||+k>50||!s||typeof s.joint!=='boolean'||!Number.isInteger(s.kids)||s.kids<0||s.kids>15||!Number.isFinite(s.income)||s.income<0||s.income>1e8||!Number.isFinite(s.growth)||s.growth< -100||s.growth>25)throw Error('Période fiscale invalide.');
      stages[k]={joint:s.joint,kids:s.kids,income:s.income,growth:s.growth,...(s.provisional===true?{provisional:true}:{})};
    }
    return {active:input.active,stages};
  }
  function profile(h,year){
    let k=year;while(k>1&&!h.stages[k])k--;
    const s=h.stages[k];return {...s,start:k,income:s.income*Math.pow(1+s.growth/100,year-k)};
  }
  function progressive(income,count){
    const x=Math.max(0,income)/count;
    const raw=count*(.11*Math.max(0,x-11600)+.19*Math.max(0,x-29579)+.11*Math.max(0,x-84577)+.04*Math.max(0,x-181917));
    return {raw,rate:x>181917?45:x>84577?41:x>29579?30:x>11600?11:0};
  }
  function incomeTax(income,s){
    const base=s.joint?2:1,extra=Math.min(2,s.kids)*.5+Math.max(0,s.kids-2),parts=base+extra;
    const full=progressive(income,parts),alone=progressive(income,base);
    const floor=alone.raw-extra*2*1807,cap=Math.max(0,floor-full.raw),gross=full.raw+cap;
    const rebate=Math.min(gross,Math.max(0,(s.joint?1483:897)-gross*.4525));
    return {income:Math.max(0,income),parts,raw:full.raw,cap,gross,rebate,net:gross-rebate,rate:cap>.000001?alone.rate:full.rate};
  }
  function differential(h,year,variation){
    const s=profile(h,year),before=incomeTax(s.income,s),after=incomeTax(s.income+variation,s);
    return {s,before,after,delta:after.net-before.net};
  }

  function plan(input){
    const t={start:2026,rates:{},events:{}};
    if(input===undefined)return t;
    if(!input||!Number.isInteger(input.start)||input.start<1900||input.start>2200)throw Error('Année de départ incorrecte.');
    t.start=input.start;
    for(const key of ['rates','events']){
      const a=input[key];
      if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Frise invalide.');
      for(const [k,v] of Object.entries(a)){
        if(!/^[1-9]\d?$/.test(k)||+k>50||(key==='rates'?(!Number.isFinite(v)||v<0||v>100):(typeof v!=='string'||v.length>90)))throw Error('Année ou donnée incorrecte dans la frise.');
        t[key][k]=v;
      }
    }
    return t;
  }
  function normalize(params,errors){
    const p={...base,...params};
    if(p.mode!=='sim' && p.mode!=='offer') errors.push('Mode de financement inconnu.');
    if(p.regime!=='reel' && p.regime!=='micro') errors.push('Régime fiscal inconnu.');
    for (const k of ['maintenancePaid','extraDeductible']){
      if(typeof p[k]!=='boolean'){ errors.push('Vérifier le traitement fiscal des dépenses.'); p[k]=base[k]; }
    }
    for (const k of numeric){
      if(k==='offer' && p.mode!=='offer' || p.mode==='offer' && quoteFields.has(k)) continue;
      const growth=k==='rentGrowth'||k==='costGrowth';
      const yearly=k==='term'||k==='extraYear';
      const low=growth?-100:yearly?1:0;
      const high=percent.has(k)||growth?100:k==='term'?50:k==='offer'?offers.length+(Array.isArray(p.quotes)?p.quotes.length:0)-1:ceiling;
      if(!isNum(p[k]) || p[k]<low || p[k]>high || (yearly||k==='offer')&&!Number.isInteger(p[k])){
        if(!errors.includes(errInput))errors.push(errInput);
        p[k]=base[k];
      }
    }
    if(!p.house?.active&&p.tmi+p.social>100+eps)errors.push('TMI et prélèvements sociaux dépassent 100 %.');
    return sync(p);
  }

  // Annuité à terme échu, stable à taux nul ou proche de zéro.
  function annuity(amount,r,n){
    return r===0 ? amount/n : amount*r/(-Math.expm1(-n*Math.log1p(r)));
  }
  // Le montant de l'offre comprend déjà l'assurance. Ce taux équivalent
  // sert uniquement à approcher la ventilation capital / charges financières.
  function implied(amount,payment,n){
    if(amount<=0 || payment<=amount/n+1e-12)return 0;
    let a=0,b=payment/amount;
    for(let i=0;i<64;i++){
      const m=(a+b)/2;
      if(annuity(amount,m,n)>payment)b=m;else a=m;
    }
    return (a+b)/2;
  }

  // Sans rules, reproduire le modèle historique pour la comparaison.
  const ruleDefaults=Object.freeze({
    csg:true,lossLimit:10700,priorLoss:0,yearsLeft:10,feeDed:0,refund:0,worksDed:0,
    vacantCondo:true,teom:0,badDebt:0,gliCollected:false,draw:true,expenseShare:0,
    indexedNotary:true,indexedFees:false,indexedAgency:false,indexedCover:false,coverRate:0,
    market:0,linked:false,autoTax:true,acqActual:false,pvWork:0,pvFlat:true,exitDed:0,
    cashRate:0,inflation:0,shares:1,indivision:false,bracket:0,nextRate:30,
    broker20:139400,broker25:139400
  });
  const limits={lossLimit:10700,yearsLeft:10,badDebt:100,expenseShare:100,coverRate:100,cashRate:100,inflation:100,shares:20,nextRate:100};
  function rules(input={}){
    const c={...ruleDefaults};
    for(const k of Object.keys(c)){
      const v=input[k];if(v===undefined)continue;
      if(typeof c[k]==='boolean'?typeof v!=='boolean':!isNum(v)||v<0||v>(limits[k]??1e8)||(['shares','yearsLeft'].includes(k)&&(!Number.isInteger(v)||v<1)))throw Error('Hypothèse invalide · '+k);
      c[k]=v;
    }
    return c;
  }
  const areas=Object.freeze({'38':'Isère (38)','69':'Rhône (69)','01':'Ain (01)'});
  function deed(x={}){
    const c={area:'38',auto:true,rate:5,formalities:1200,agency:false,...x};
    if(!Object.hasOwn(areas,c.area)||typeof c.area!=='string'||typeof c.auto!=='boolean'||typeof c.agency!=='boolean'||!isNum(c.rate)||c.rate<0||c.rate>10||!isNum(c.formalities)||c.formalities<0||c.formalities>1e7)throw Error('Paramètres des frais d’acquisition incorrects.');
    return {area:c.area,auto:c.auto,rate:c.rate,formalities:c.formalities,agency:c.agency};
  }
  function charges(p){
    const c=p.deed||deed(),amount=p.price+(c.agency?p.agency:0);
    // Arrondir chaque ligne de l'acte. Pour les prélèvements sur les droits
    // départementaux, partir de centimes entiers évite de perdre un demi-centime.
    const dept=cents(amount*c.rate/100),town=cents(amount*.012),state=Math.round(Math.round(dept*100)*237/10000)/100,csi=amount?Math.max(15,cents(amount*.001)):0;
    const ht=Math.min(amount,6500)*.03870+Math.max(0,Math.min(amount,17000)-6500)*.01596+Math.max(0,Math.min(amount,60000)-17000)*.01064+Math.max(0,amount-60000)*.00799;
    const fees=cents(ht*1.2),formalities=amount?c.formalities:0;
    return {amount,dept,town,state,csi,fees,formalities,total:cents(dept+town+state+csi+fees+formalities)};
  }
  function preset(x={}){
    const c={rfr:80000,net:null,growth:0,ages:[14,11,9],exit:23,...x};
    if(!isNum(c.rfr)||c.rfr<0||c.rfr>1e8||(c.net!==null&&(!isNum(c.net)||c.net<0||c.net>1e8))||!isNum(c.growth)||c.growth< -100||c.growth>25||!Array.isArray(c.ages)||c.ages.length!==3||c.ages.some(a=>!Number.isInteger(a)||a<0||a>40)||!Number.isInteger(c.exit)||c.exit<1||c.exit>40)throw Error('Profil familial incorrect.');
    return {rfr:c.rfr,net:c.net,growth:c.growth,ages:[...c.ages],exit:c.exit};
  }
  function familyPlan(c,start=2026,active=true){
    const dates=c.ages.map(a=>2026+c.exit-a),stages={};
    for(let i=0;i<50;i++){
      const y=start+i;if(i&&!dates.includes(y))continue;
      stages[i+1]={joint:true,kids:dates.filter(v=>v>y).length,income:Math.min(1e8,(c.net??c.rfr)*(1+c.growth/100)**i),growth:c.growth,...(c.net===null?{provisional:true}:{})};
    }
    return {active,stages};
  }
  function sync(p){
    if(p.deed?.auto)p.notary=charges(p).total;
    if(p.preset)p.house=familyPlan(p.preset,p.plan?.start||2026,p.house?.active!==false);
    return p;
  }
  function personal(p){
    return sync({...p,deed:deed(),preset:preset(),house:{active:true}});
  }

  // Une négociation conserve la valeur du bien, y compris au premier changement.
  // Les proratas partent toujours du montant de référence, jamais d'un arrondi intermédiaire.
  function anchors(input={}){
    const out={};
    for(const k of ['notary','fees','agency']){
      const a=input[k];if(!a)continue;
      if(!isNum(a.price)||a.price<=0||a.price>ceiling||!isNum(a.amount)||a.amount<0||a.amount>ceiling)throw Error('Référence de frais invalide.');
      out[k]={price:a.price,amount:a.amount};
    }
    return out;
  }
  function atPrice(p,price){
    const q={...p,price},u=p.rules;
    if(u){
      q.rules={...u};
      if(!u.linked&&!u.market&&p.price>0)q.rules.market=p.price;
      const refs=anchors(p.prorata);
      for(const k of ['notary','fees','agency']){
        if(k==='notary'&&p.deed?.auto||!u['indexed'+k[0].toUpperCase()+k.slice(1)]){delete refs[k];continue}
        if(!refs[k]&&p.price>0)refs[k]={price:p.price,amount:p[k]};
        if(refs[k])q[k]=cents(price*refs[k].amount/refs[k].price);
      }
      if(Object.keys(refs).length)q.prorata=refs;else delete q.prorata;
    }
    return sync(q);
  }
  function manualRate(p,year,term){
    const rates=p.plan?.rates;
    return rates?.[year]??(year>term?rates?.[term]:undefined)??p.tmi;
  }
  function pendingIncome(p){
    return p.house?.active?Object.entries(p.house.stages).filter(([,v])=>v.provisional).map(([k])=>+k):[];
  }
  function balancedQuote(p){
    const r=run(p);
    if(p.mode!=='offer'||!r.gap||!r.principal||r.down+r.gap<0||r.down+r.gap>1e8)return null;
    const candidate={name:'Apport ajusté · '+r.term+' ans',term:r.term,payment:r.payment,principal:r.principal,fees:r.fees,down:cents(r.down+r.gap)};
    const quotes=[...(p.quotes||[]),candidate];
    if(quotes.length>100||run({...p,quotes,offer:offers.length+quotes.length-1}).errors.length)return null;
    return candidate;
  }
  function highPrice(p){
    // Garde les proratas dans le domaine des montants exportables, même pour les petits prix.
    let max=1e8;
    for(const k of ['notary','fees','agency']){
      if(k==='notary'&&p.deed?.auto||!p.rules?.['indexed'+k[0].toUpperCase()+k.slice(1)])continue;
      const a=p.prorata?.[k]||{amount:p[k],price:p.price};
      if(a.amount>0&&a.price>0)max=Math.min(max,Math.floor(1e8*a.price/a.amount));
    }
    return max;
  }
  function lowPrice(p){
    let a=0,b=1e8;
    while(a<b){const m=Math.floor((a+b)/2),q=atPrice(p,m);if(cents(q.price+q.agency+q.notary+q.works+q.fees)>=q.down)b=m;else a=m+1}
    return a;
  }
  const budgetValue=(r,metric,amount)=>amount<0?({mean:r.netMean,first:r.netFirst,peak:r.netPeak,month:r.netMonth})[metric]:r[metric];
  // Revenus fonciers du foyer. Deux historiques autonomes, avec et sans ce bien.
function fiscalConfig(x={}){
 const money=(v=0,max=1e8)=>{if(!Number.isFinite(v)||v<0||v>max)throw Error('Montant fiscal hors limites.');return v};
 const date=(v,max=50)=>{if(!Number.isInteger(v)||v<1||v>max)throw Error('Année fiscale invalide.');return v};
 const list=(k,cb)=>{const a=x[k]??[];if(!Array.isArray(a)||a.length>80)throw Error('Liste fiscale invalide.');return a.map(cb)};
 const jobs=list('jobs',v=>{
  const amount=money(v.amount),ded=money(v.ded,amount);
  return {year:date(v.year),name:String(v.name||'Travaux').slice(0,55),amount,ded}
 });
 const calls=list('calls',v=>({year:date(v.year),paid:money(v.paid),reverse:money(v.reverse,v.paid)}));
 if(new Set(calls.map(v=>v.year)).size!==calls.length)throw Error('Un seul décompte de copropriété par année.');
 return {jobs,calls,prior:list('prior',v=>({left:money(v.left),end:date(v.end,10)})),other:x.other===true,otherFrom:date(x.otherFrom??1),charges:money(x.charges),interest:money(x.interest),copro:x.copro===true,opening:money(x.opening),except:x.except===true};
}
function ledger(p,u){
 const cfg=fiscalConfig(u?p.fiscal21:undefined);
 const start=[...cfg.prior,...(u?.priorLoss?[{left:u.priorLoss,end:u.yearsLeft}]:[])].sort((a,b)=>a.end-b.end);
 const init=()=>({stock:start,csg:0});
 let withHome=init(),without=init(),prev=cfg.opening;
 const history=[];
 function step(state,n,net,finance,gross,cap){
  const loss=Math.max(0,-net),interestLoss=Math.min(loss,Math.max(0,finance-gross));
  const global=Math.min(cap,loss-interestLoss),stock=[];
  let used=0,expired=0,base=Math.max(0,net);
  for(const a of state.stock){
   if(a.end<n){expired+=a.left;continue}
   const cut=Math.min(base,a.left);used+=cut;base-=cut;
   if(a.left>cut)stock.push({left:a.left-cut,end:a.end})
  }
  if(u&&loss>global)stock.push({left:loss-global,end:n+10});
  const csg=u?.csg?base*Math.min(.068,p.social/100):0;
  return {base,used,expired,global,interestLoss,loss,stock,csg,irBase:base-global-state.csg,pool:stock.reduce((s,v)=>s+v.left,0)};
 }
 function tax(n,a,b,rate){
  const baseIR=a.irBase-b.irBase,taxable=a.base-b.base;
  let family=null;
  if(p.house?.active){
   const s=profile(p.house,n),before=incomeTax(s.income+b.irBase,s),after=incomeTax(s.income+a.irBase,s);
   family={s:{...s,income:before.income},before,after,delta:after.net-before.net};
  }
  const tmi=family?.after.rate??rate;
  const high=tmi===p.tmi&&u?.bracket>0?Math.max(0,baseIR-u.bracket):0;
  const ir=family?family.delta:((baseIR-high)*tmi+high*(u?.nextRate||0))/100,social=taxable*p.social/100;
  return {baseIR,taxable,family,tmi,ir,social,tax:ir+social}
 }
 function year(n,real,rent,finance,micro,rate){
  const includeOther=cfg.other&&n>=cfg.otherFrom;
  const gross=includeOther?p.otherRent:0,fin=includeOther?cfg.interest:0;
  const other=includeOther?(micro?.7*gross:gross-cfg.charges-fin):0;
  const combined=other+(micro?.7*rent:real),cap=micro?0:(u?.lossLimit||0);
  const csg=withHome.csg-without.csg;
  const b=step(without,n,other,fin,gross,cap);
  const args=[n,combined,finance+fin,rent+gross];
  const a=step(withHome,...args,cap);
  const metrics=tax(n,a,b,rate);
  history.push({before:withHome,args,cap:Math.min(cap,b.global),b,rate,tax:metrics.tax,atRisk:Math.max(0,a.global-b.global)});
  if(history.length>3)history.shift();
  withHome=a;without=b;
  // Vente supposée en fin d'année, après 12 mois. N+3 révolue est acquise.
  let exitAdjustment=0,exitPool=a.pool;
  const risk=history.reduce((s,v)=>s+v.atRisk,0);
  if(!cfg.except&&risk>.001){
   let state=history[0].before;
   for(const z of history){
    state=step(state,...z.args,z.cap);
    exitAdjustment+=tax(z.args[0],state,z.b,z.rate).tax-z.tax;
   }
   exitPool=state.pool;
  }
  return {...metrics,csg,loss:u?a.loss:0,globalLoss:a.global,pool:u?a.pool:0,used:a.used,expired:a.expired,
    other,combined,interestLoss:a.interestLoss,baseWith:a.base,baseWithout:b.base,otherIRBase:b.irBase,
    stock:a.stock,risk,exitAdjustment,exitPool};
 }
 function condo(n,standard,factor,micro){
  const call=cfg.calls.find(v=>v.year===n);
  const paid=call?.paid??p.condo*factor;
  const reverse=call?.reverse??Math.max(0,paid-standard);
  const adjustment=prev;prev=micro?0:reverse;
  return cfg.copro&&!micro?{paid,reverse,adjustment,deduction:paid-adjustment}:null;
 }
 return {cfg,year,condo};
}

  function project(params,compact=false,horizon=0){
    const errors=[],warnings=[],p=normalize(params,errors);
    let o=p.mode==='offer'?offers[p.offer]||p.quotes?.[p.offer-offers.length]:null;
    if(p.mode==='offer' && (!o || !Number.isInteger(o.term) || o.term<1 || o.term>50 ||
      ![o.fees,o.down,o.payment,o.principal??0].every(v=>isNum(v)&&v>=0&&v<=ceiling) || o.payment<=0)){
      errors.push('Offre bancaire invalide.');o=null;
    }
    const u=p.rules?rules(p.rules):null;
    if(u&&o&&p.offer<3&&o.principal===null)o={...o,principal:p.offer===1?u.broker20:u.broker25};
    const term=o?o.term:p.term, N=term*12;
    // Les 12 × term mensualités déterminent la dette. L'horizon détermine
    // jusqu'à quel mois les loyers, charges, travaux et impôts sont comptés.
    const end=horizon||term,budgetYears=Math.min(term,end);
    if(!Number.isInteger(end)||end<1||end>50)throw Error('Durée de détention hors limites.');
    const rates=p.plan?.rates||{};
    if(!p.house?.active&&Object.keys(rates).some(k=>+k<=end&&rates[k]+p.social>100+eps))errors.push('Vérifie les TMI de la frise et les prélèvements sociaux.');
    const fees=o?o.fees:p.fees, down=o?o.down:p.down;
    const cost=cents(p.price+p.agency+p.notary+p.works+fees);
    const principal=o?.principal??Math.max(0,cents(cost-down));
    const gap=cents(cost-down-principal);
    if(gap>0)errors.push('Financement incomplet. Il manque '+fmt(gap)+'.');
    if(gap<0)errors.push('Les ressources dépassent le coût de '+fmt(-gap)+'.');
    const notAmortized=!!o && o.payment*N<principal-eps;
    if(o&&principal===0)errors.push('Offre incompatible avec un emprunt nul.');
    if(notAmortized)errors.push('Les mensualités de cette offre ne couvrent pas le capital à financer.');
    const r=o?implied(principal,o.payment,N):p.rate/1200;
    const insurance=(o || principal===0)?0:u?.indexedCover?principal*u.coverRate/1200:p.insurance;
    const pi=o?o.payment:annuity(principal,r,N);
    const payment=pi+insurance;
    if(u){
      if(!p.house?.active&&u.bracket>0&&u.nextRate+p.social>100)errors.push('Cumul du taux de tranche suivant et des prélèvements supérieur à 100 %.');
      if(u.teom>p.propertyTax)warnings.push('TEOM limitée à la taxe foncière.');
      if(u.feeDed+u.refund>fees+.005)warnings.push('La déduction des frais est plafonnée au montant non restitué.');
      if(u.worksDed>p.works)warnings.push('Travaux déduits limités aux travaux initiaux.');
    }
    if(o){
      if(u&&p.offer>0&&p.offer<3)warnings.push('Capital du courtier figé à '+fmt(principal)+'. Vérifier le contrat. Pour changer le prix, utiliser une copie au taux équivalent.');
      else if(p.offer>=offers.length){
        if(o.principal===null)warnings.push('Montant emprunté estimé selon le coût du projet. Mensualité inchangée.');
      }else if(o.principal===null){
        warnings.push('Capital estimé selon le coût du projet. Frais supposés de 3 500 €. Mensualité du courtier inchangée.');
        if(!notAmortized && principal>0 && r*1200<(p.offer===1?3.2:3.4)-eps)
          warnings.push('Le taux implicite est inférieur au taux annoncé. Vérifier le capital financé.');
      }else warnings.push('Frais implicites de 1 609 € déduits du plan initial, à confirmer.');
      warnings.push('Assurance comprise dans les intérêts estimés. Échéancier reconstitué au taux global implicite.');
    }
    if(p.extra>0 && p.extraYear>end)warnings.push('Les travaux ponctuels sont programmés après la fin de la projection.');
    const years=[],months=[];
    let balance=principal,totalTax=0,totalInterest=0,totalInsurance=0,totalEffort=0;
    let peak=-Infinity,worstYear=1,first=0,netYield=0;
    let worstNetYear=1,wallet=0,netPeak=-Infinity,netMonth=-Infinity,netFirst=0,totalPositive=0,worstMonth=0;
    const book=ledger(p,u);
    const returned=Math.min(u?.refund||0,fees);
    let deficit=false,firstOver=0,lastOver=0;
    // La revente et la comparaison peuvent prolonger la location au-delà de la dernière échéance.
    let loanTax=0,loanPaid=0,loanEffort=0,irSum=0,psSum=0,houseBefore=0,houseAfter=0,landTax=0;
    for(let year=1;year<=end;year++){
      const monthlyDue=year<=term?payment:0, cover=year<=term?insurance:0;
      const scheduled=12*p.rent*(1+p.rentGrowth/100)**(year-1);
      const occupied=scheduled*(1-p.vacancy/100),rent=occupied*(1-(u?.badDebt||0)/100);
      const escalation=(1+p.costGrowth/100)**(year-1);
      const maintenance=12*p.maintenance*escalation;
      const contribution=p.maintenancePaid?0:maintenance*(1-(u?.expenseShare||0)/100);
      const property=(p.propertyTax-Math.min(p.propertyTax,u?.teom||0)*(1-p.vacancy/100))*escalation;
      const calls=book.cfg.copro?book.cfg.calls.find(v=>v.year===year):null;
      const funds=calls?.paid??p.condo*escalation;
      const unlet=u?.vacantCondo?funds*p.recovery/100*p.vacancy/100:0;
      const condo=funds*(1-p.recovery/100)+unlet;
      const gli=(u?.gliCollected?rent:scheduled)*p.gli/100;
      const recurring=property+condo+12*p.pno*escalation+maintenance+gli+rent*p.management/100;
      const jobs=book.cfg.jobs.filter(v=>v.year===year);
      const oldBill=year===p.extraYear?p.extra:0;
      const billed=jobs.reduce((s,v)=>s+v.amount,oldBill);
      const workDed=jobs.reduce((s,v)=>s+v.ded,p.extraDeductible?oldBill:0);
      const drawn=u?.draw?Math.min(wallet,billed):0;
      const extra=billed-drawn,reserve=contribution-drawn;
      wallet+=reserve;
      const expenses=recurring+extra, net=rent-expenses;
      let interest=0,principalPaid=0;
      for(let m=1;m<=12;m++){
        const month=(year-1)*12+m;
        // Part de capital analytique, pour éviter l'accumulation des erreurs
        // d'arrondi de mensualité et solder le prêt valide au dernier mois.
        const paid=year>term?0:notAmortized?Math.min(balance,pi):month===N?balance:
          Math.min(balance,pi*Math.exp(-(N-month+1)*Math.log1p(r)));
        const charge=year>term?0:Math.max(0,pi-paid);
        balance=Math.max(0,balance-paid);
        principalPaid+=paid;
        interest+=charge;
        if(!compact){
          const before=(rent-recurring)/12-monthlyDue-(m===1?extra:0);
          months.push({month,year,interest:charge,insurance:cover,principal:paid,payment:monthlyDue,balance,before,after:before});
        }
      }
      const annualInsurance=cover*12;
      const micro=p.regime==='micro'&&cents(rent+(year>=book.cfg.otherFrom?p.otherRent:0))<=threshold;
      if(p.regime==='micro'&&!micro){if(!firstOver)firstOver=year;lastOver=year}
      // Revenu de ce bien uniquement. Les autres loyers du foyer servent au seuil.
      const bank=year===1&&u?Math.min(u.feeDed,fees-returned):0;
      const initial=year===1&&u?Math.min(u.worksDed,p.works):0;
      const copro=book.condo(year,condo,escalation,micro);
      const cashDed=recurring-contribution+workDed+initial;
      const deductible=cashDed+(copro?copro.deduction-condo:0);
      const finance=interest+annualInsurance+bank;
      const real=rent-deductible-finance-allowance;
      if(!micro&&real<-.005)deficit=true;
      const fiscal=book.year(year,real,rent,finance,micro,manualRate(p,year,term));
      const {taxable,used,expired,loss,globalLoss,pool,csg,baseIR,family,tmi,ir,social,tax}=fiscal;
      const before=net-monthlyDue*12,after=before-tax,effort=-after/12;
      const normal=(recurring-rent)/12+monthlyDue+tax/12;
      const paidIn=11*Math.max(0,normal)+Math.max(0,normal+extra);
      const monthlyEffort=u?paidIn/12:effort;
      if(year<=term){loanTax+=tax;loanPaid+=paidIn;loanEffort-=after}
      irSum+=ir;psSum+=social;landTax+=property;
      if(family){houseBefore+=family.before.net;houseAfter+=family.after.net}
      totalPositive+=paidIn;if(effort>netPeak)worstNetYear=year;netPeak=Math.max(netPeak,effort);netMonth=Math.max(netMonth,normal+extra);
      worstMonth=Math.max(worstMonth,normal+extra);
      totalEffort-=after;totalTax+=tax;totalInterest+=interest;totalInsurance+=annualInsurance;
      if(year===1){netFirst=effort;first=monthlyEffort;netYield=cost>0?100*net/cost:0}
      if(monthlyEffort>peak+eps){peak=monthlyEffort;worstYear=year}
      if(!compact){
        for(let i=months.length-12;i<months.length;i++)months[i].after-=tax/12;
        years.push({year,tmi,family,rent,expenses,net,interest,insurance:annualInsurance,principal:principalPaid,
          payment:monthlyDue*12,balance,taxable,ir,social,tax,before,after,effort,reserve,
          fiscal,copro,workDed,cashDed,funds,deductible,bank,initial,finance,real,loss,globalLoss,pool,used,expired,csg,baseIR,property,condo,unlet,gli,contribution,drawn,billed,wallet,paidIn,monthlyEffort,netMonthlyMax:normal+extra,monthlyMax:Math.max(0,normal+extra),
          cumulative:totalEffort,regime:micro?'micro':'reel',extra});
      }
    }
    if(firstOver){
      const period=firstOver===lastOver?'année '+firstOver:'années '+firstOver+' à '+lastOver;
      warnings.push('Seuil micro-foncier de 15 000 € dépassé. Calcul au réel pour la période concernée ('+period+').');
    }
    if(p.otherRent&&!book.cfg.other&&u)warnings.push("Autres loyers utilisés uniquement pour le seuil micro. Active le calcul du foyer dans Fiscalité pour les intégrer.");
    if(deficit&&u)warnings.push('Déficit simulé. Vérifie les conditions de déduction et la durée de location dans Fiscalité.');
    if(deficit&&!u)warnings.push('Déficit foncier ramené à zéro pour le calcul de l’impôt, sans imputation ni report.');
    if(!p.maintenancePaid&&p.maintenance>0)warnings.push('Réserve d’entretien retirée de la trésorerie disponible, sans déduction fiscale.');
    if(cost<=0)warnings.push('Coût d’acquisition nul. Les rendements ne sont pas interprétables.');
    warnings.push(u?'Fiscalité estimée du bien seul.':'Estimation hors CSG déductible différée.');
    return {cost,principal,gap,down,fees,term,payment,rate:r*1200,insurance,years,horizon:end,budgetYears,
      mean:(u?loanPaid:loanEffort)/(budgetYears*12),netMean:loanEffort/(budgetYears*12),
      heldMean:totalPositive/(end*12),loanTax,afterLoanTax:totalTax-loanTax,irSum,psSum,landTax,
      houseBefore:p.house?.active?houseBefore:null,houseAfter:p.house?.active?houseAfter:null,netFirst,netPeak,netMonth,month:worstMonth,totalPositive,returned,
      peak,worstYear,worstNetYear,first,totalEffort,totalTax,totalInterest,totalInsurance,
      grossYield:cost>0?p.rent*1200/cost:0,netYield,errors,warnings,months};
  }
  function run(p,horizon=0){return project(p,false,horizon)}
  function through(p,r,horizon){
    return r&&r.years.length>=horizon?r:run(p,horizon);
  }

  // Inversion de la projection, sans régression linéaire ni conversion à partir
  // de la mensualité d'une offre. Résolution au dernier euro compatible.
  function solve(params,variable,metric,limit,horizon=0){
    const failure=error=>({value:null,result:null,error});
    const p={...base,...params};
    if(p.mode!=='sim')return failure('Sélectionner un prêt simulé pour ajuster les hypothèses.');
    if(!['price','down','rent'].includes(variable)||!['first','mean','peak','month'].includes(metric)||!isNum(limit))
      return failure('Objectif de calcul invalide.');
    const args=v=>variable==='price'?atPrice(p,v):({...p,[variable]:v});
    const lower=variable==='price'?lowPrice(p):0;
    const start=project(args(lower),true,horizon);
    if(start.errors.length)return failure(start.errors[0]);
    const upper=variable==='down'?Math.min(p.rules?1e8:ceiling,Math.floor(start.cost)):variable==='price'&&p.rules?highPrice(p):p.rules?1e8:ceiling;
    const score=v=>budgetValue(project(args(v),true,horizon),metric,limit);
    const ok=v=>score(v)<=limit+eps;
    let value=null;
    if(variable==='price'){
      if(!ok(lower))return failure('Budget insuffisant même au prix minimal compatible avec l’apport.');
      if(ok(upper))return failure('Prix plafond hors de la plage de calcul.');
      let a=lower,b=upper;
      while(b-a>1){
        const m=Math.floor((a+b)/2);
        if(ok(m))a=m;else b=m;
      }
      value=a;
    }else{
      // L'impôt peut sauter au franchissement du plafond micro. Rechercher
      // le premier loyer compatible sur chaque intervalle fiscal homogène.
      const cuts=new Set([lower,upper+1]);
      if(variable==='rent' && p.regime==='micro'){
        for(let y=0;y<(horizon||p.term);y++){
          const factor=12*(1-p.vacancy/100)*(1-(p.rules?.badDebt||0)/100)*(1+p.rentGrowth/100)**y;
          if(factor<=0)continue;
          const edge=Math.ceil((threshold+.005-(y+1>=(p.fiscal21?.otherFrom??1)?p.otherRent:0))/factor);
          if(!Number.isSafeInteger(edge)||edge<lower-1||edge>upper+1)continue;
          for(let k=edge-1;k<=edge+1;k++)if(k>lower&&k<=upper)cuts.add(k);
        }
      }
      const boundaries=Array.from(cuts).sort((a,b)=>a-b);
      for(let idx=1;idx<boundaries.length;idx++){
        let a=boundaries[idx-1],b=boundaries[idx]-1;
        if(ok(a)){value=a;break}
        if(b<=a)continue;
        if(!ok(b)){
          if(variable!=='rent')continue;
          // Une charge proportionnelle très élevée peut inverser la pente
          // de l'effort au micro. Sur chaque intervalle, l'effort est convexe.
          let s=a,t=b;
          while(s<t){
            const m=Math.floor((s+t)/2);
            if(score(m)<=score(m+1))t=m;else s=m+1;
          }
          if(!ok(s))continue;
          b=s;
        }
        while(b-a>1){
          const m=Math.floor((a+b)/2);
          if(ok(m))b=m;else a=m;
        }
        value=b;break;
      }
    }
    if(value===null)return failure(variable==='down'?'Objectif inaccessible même avec l’apport maximal en euros entiers.':'Aucun loyer compatible dans la plage de calcul.');
    const result=run(args(value),horizon);
    const neighbor=variable==='price'?value+1:value-1;
    if(result.errors.length || budgetValue(result,metric,limit)>limit+eps || (neighbor>=lower&&neighbor<=upper&&ok(neighbor)))
      return failure('Impossible de confirmer le seuil de cet objectif.');
    return {value,result,error:null};
  }
  const yearsTo25=p=>project(p,false,25).years.slice(0,25);
  const monthsTo25=p=>project(p,false,25).months.slice(0,300);
  globalThis.Engine=Object.freeze({fiscalConfig,through,manualRate,pendingIncome,balancedQuote,anchors,areas,deed,charges,preset,familyPlan,personal,sync,household,profile,incomeTax,differential,plan,base,run,solve,offers,yearsTo25,monthsTo25,rules,limits,atPrice,lowPrice,highPrice,budgetValue});
})();
