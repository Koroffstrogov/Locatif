// Décomposition du gain depuis les flux économiques. Tous les calculs sont
// cumulés à la même date. L’amortissement affecte les taxes sans sortir de cash.
const V3Bridge=(()=>{
 const posts=[
  ['buy','Achat et frais initiaux','Apport hors mobilier et constitution, plus capital du prêt soldé au fil des échéances et à la vente. Un apport supérieur réduit la dette.'],
  ['setup','Création de la SCI','Frais de constitution payés en plus de l’apport. Le capital social et les comptes courants sont des financements et ne constituent pas une dépense supplémentaire.'],
  ['goods','Mobilier','Achats initial et renouvellements prévus. La déduction éventuelle des amortissements agit dans la ligne des impôts.'],
  ['rent','Loyers encaissés','Loyers hors charges après vacance et impayés. Les remboursements du locataire sont déjà déduits des charges.'],
  ['operating','Charges du logement','Entretien, copropriété nette, travaux, assurances, taxe foncière et gestion. La réserve non dépensée est restituée à la sortie.'],
  ['loan','Intérêts et assurance','Coût du financement pendant la durée choisie. Le capital emprunté figure déjà dans l’achat.'],
  ['office','Comptabilité et juridique','Honoraires cumulés, avec la hausse des charges du projet. Les économies fiscales éventuelles se lisent séparément dans les lignes d’impôt.'],
  ['bank','Compte bancaire','Frais de banque annuels propres à la SCI.'],
  ['cfe','Cotisation foncière (CFE)','CFE simulée pour le meublé, en tenant compte du montant de première année.'],
  ['tax','Impôts sur les loyers','En direct, variation d’impôt du foyer et prélèvements sociaux. En SCI, impôt sur les sociétés avant la vente.'],
  ['payout','Impôts sur les dividendes','Imposition des sommes versées en cours de détention. Le remboursement d’une avance en compte courant restitue le capital prêté.'],
  ['interest','Intérêts sur les excédents','Seuls les excédents conservés en direct produisent ici les intérêts paramétrés dans le projet.'],
  ['sale','Prix de vente','Prix de revente du bien à la date retenue.'],
  ['fees','Frais de vente et pénalités','Frais fixes, pourcentage du prix et indemnité éventuelle de remboursement anticipé, déduction faite de la garantie restituée.'],
  ['exit','Impôt lié à la vente','En direct, impôt de cession et reprise éventuelle des déficits. En SCI, variation d’IS après prise en compte de la valeur nette comptable et des déficits.'],
  ['exitTax','Impôt des associés à la sortie','Fiscalité du boni ou du dividende final une fois les avances et le capital pris en compte.'],
  ['closing','Liquidation et partage','Frais de clôture et droit de partage si la société est liquidée.'],
  ['held','Solde conservé en SCI','Cette somme reste dans la société lors d’une sortie partielle.']
 ];
 const cents=n=>Math.round(n*100);
 function ledger(q,c,sci,id,n){
  const company=id>=4,meuble=id===2||id===3,t=company?sci.sets[id-4]:c.sets[id],rows=t.annual.slice(0,n),z=rows[n-1];
  if(meuble&&q.rent+c.x.premium<0)throw Error('Le loyer meublé ne peut pas être négatif.');
  const proj=Engine.run({...q,rent:q.rent+(meuble?c.x.premium:0),regime:id===1?'micro':'reel'},n);
  const sum=(k,arr=rows)=>arr.reduce((v,y)=>v+y[k],0),base=k=>sum(k,proj.years);
  const charges=company?0:sum('books')+sum('cfe')+sum('refresh');
  const factor=company?rows.reduce((s,_,i)=>s+(1+q.costGrowth/100)**i,0):0;
  const items={
   buy:-proj.down-base('principal')-z.balance,
   setup:company?-sci.x.setup:0,goods:meuble?-c.x.furniture-sum('refresh'):0,
   rent:base('rent'),operating:z.reserve-base('expenses'),loan:-base('interest')-base('insurance'),
   office:company?-(sci.x.books+sci.x.legal)*factor:-sum('books'),bank:-sci.x.bank*factor,cfe:company?0:-sum('cfe'),
   tax:company?-sum('is'):-z.taxes,payout:company?-sum('divTax'):0,
   interest:company?0:z.liquid-(base('before')-z.taxes-charges+z.paid),
   sale:z.price,fees:z.refund-z.fees,exit:company?-z.exitIS:-z.exit,
   exitTax:company?-z.exitTax:0,closing:company?-z.rights-z.closing:0,held:company?-z.residual:0
  };
  const full=Object.values(items).reduce((s,v)=>s+v,0);
  if(!Number.isFinite(full)||Math.abs(z.gain-full)>.005)throw Error('Les flux ne permettent pas de reconstituer le gain de '+t.name+'.');
  const values=Object.fromEntries(posts.map(([key])=>[key,cents(items[key])]));
  return {id,z,gain:cents(z.gain),values,annual:t.annual,amort:company?sum('amort'):meuble?z.imm+z.mob:0,
   blocked:z.blocked||(company&&!sci.x.liquidate?'Sortie partielle en SCI. Active la liquidation pour comparer les gains nets.':'')};
 }
 function bridge(left,right){
  let value=left.gain;
  const list=posts.map(([key,name,note])=>{
   const from=value,a=left.values[key],b=right.values[key],delta=b-a;
   value+=delta;
   return {key,name,note,a,b,delta,from,to:value};
  });
  const rounding=right.gain-value;
  return {list,rounding,diff:right.gain-left.gain};
 }
 return {ledger,bridge};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V3Bridge;
let bridgeTry='';
function v3CompareReset(){bridgeTry=''}
function v3CompareAction(k,v){
 if(k==='bridgeYear')return changeHorizon(+v);
 if(k==='bridgeScene'){v3Regime=+v;v3N=d.sale.selected;v3Phase='sale';return go('learn')}
 if(k==='bridgeSwap'){[v3Regime,v3Other]=[v3Other,v3Regime];v3Remember()}
 if(k==='bridgeTry')bridgeTry=v===bridgeTry?'':v;
 render()
}
function v3CompareChange(el){
 const val=+el.value;if(!Number.isInteger(val)||val<0||val>5)return;
 if(el.dataset.bridge==='a'){if(v3Other===val)v3Other=v3Regime;v3Regime=val}
 else{if(v3Regime===val)v3Regime=v3Other;v3Other=val}
 v3Remember();render()
}
function v3Compare(){
 if(v3Regime===v3Other)v3Other=v3Regime===4?0:4;
 const n=d.sale.selected,mode=bridgeTry;
 const name=i=>safe(v3Names[i]);
 const money=v=>cash(v/100),plus=v=>signed(v/100);
 const dates=Resale.datesFor(n);
 const options=(id,k)=>choice('Stratégie '+k.toUpperCase(),Object.fromEntries(v3Names.map((title,i)=>[i,title])),id,'','data-bridge="'+k+'"');
 const controls=`<div class="brPick"><label><span>A</span>${options(v3Regime,'a')}</label>${btn('bridgeSwap','⇄','','brSwap','Inverser les stratégies')}<label><span>B</span>${options(v3Other,'b')}</label></div>`;
 const trialOpts=[['office','Sans honoraires'],['credit','Même prêt'],['rent','Même loyer'],['growth','Valeur +2 % par an'],['flat','Prix stable']];
 const buttons=`<div class="brTry"><b>Et si…</b>${trialOpts.map(([k,t])=>`<button class="tlchip ${mode===k?'rgActive':''}" data-act="bridgeTry:${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}${mode?btn('bridgeTry:','Annuler l’essai','','link'):''}</div>`;
 const links=`<div class="brLinks">${btn('go:study','Nu et meublé','home')+btn('go:sci','SCI à l’IS','bank')+btn('go:learn','Revoir la scène','chart')}</div>`;
 function compute(test){
  const f={...d.furnished},co={...d.sci},sale={...d.sale};
  if(test==='office'){f.books=f.accountMicro=co.books=co.legal=0}
  if(test==='rent')f.premium=0;
  if(test==='growth'||test==='flat'){sale.growth=test==='growth'?2:0;sale.prices={}}
  const qp=test==='credit'?p:sciProject(),direct=RegimeStudy.compare(p,f,sale),sci=Sci.compare(qp,co,sale);
  const get=id=>V3Bridge.ledger(id>=4?qp:p,direct,sci,id,n);
  const a=get(v3Regime),b=get(v3Other);
  return {a,b,direct,sci,...V3Bridge.bridge(a,b)};
 }
 try{
  const base=compute(''),q=mode?compute(mode):base,{a,b,diff,list,rounding}=q;
  const blocked=a.blocked||b.blocked;
  const card=(m,label)=>`<div><span>${label} · ${name(m.id)}</span><strong>${m.blocked?'Hors classement':money(m.gain)}</strong>
   <small>${m.blocked?safe(m.blocked):eur(m.z.down)+' au départ · '+cash(m.z.paid/(12*n))+'/mois en moyenne'}</small></div>`;
  const changed=list.filter(x=>x.delta);
  const explain=direction=>{
   const drivers=changed.filter(x=>x.delta*direction>0).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta));
   if(!drivers.length)return '';
   const big=drivers[0],value=drivers.reduce((s,x)=>s+Math.abs(x.delta),0)+(drivers.length>1&&direction===(diff>0?1:-1)?rounding*direction:0);
   const text=drivers.length===1?' sur le poste « '+big.name+' »':' au total, dont '+money(Math.abs(big.delta))+' sur le poste « '+big.name+' »';
   return '<div><b>'+(direction===1?'B':'A')+'</b> a un avantage de <strong>'+money(value)+'</strong>'+text+'.</div>';
  };
  const min=Math.min(0,a.gain,b.gain,...changed.map(t=>t.to)),max=Math.max(0,a.gain,b.gain,...changed.map(t=>t.to)),span=max-min||1;
  const pos=v=>100*(v-min)/span;
  const bar=(start,end,cls)=>`<span class="brTrack" style="--brTarget:${pos(end)}%"><i class="${cls}" style="left:${pos(Math.min(start,end))}%;width:${Math.abs(end-start)*100/span}%"></i></span>`;
  const total=(m,l)=>`<div class="brRow brTotal"><b>${l} · ${name(m.id)}</b>${bar(0,m.gain,'brTeal')}<b>${money(m.gain)}</b></div>`;
  const row=x=>`<details class="brLine"><summary class="brRow"><span>${x.name}</span>${bar(x.from,x.to,x.delta>0?'brUp':'brDn')}<b class="${x.delta>0?'brGood':'brLess'}">${plus(x.delta)}</b></summary>
   <p><b>A</b> ${plus(x.a)} &nbsp;·&nbsp; <b>B</b> ${plus(x.b)} &nbsp;·&nbsp; <b>Après cette étape</b> ${money(x.to)}<br>${x.note}</p></details>`;
  const main=diff===0?'Même gain à '+yearsLabel(n):name(diff>0?b.id:a.id)+' laisse '+money(Math.abs(diff))+' de plus au foyer';
  const why=changed.length?explain(diff>0?1:-1)+explain(diff>0?-1:1):
   (a.id>=4&&b.id>=4?(q.sci.sets[1].annual[n-1].received<.005?'Les loyers ne permettent aucun remboursement d’avance ni dividende avant la vente.':'Les dates de versement diffèrent mais les sommes conservées sans intérêts aboutissent ici au même gain.'):'Les postes retenus sont identiques à cette échéance.');
  const context=mode?`<div class="brTrial">Essai temporaire · ${trialOpts.find(([k])=>k===mode)[1]}. ${!blocked&&!base.a.blocked&&!base.b.blocked?'Effet sur le gain de A <b>'+plus(a.gain-base.a.gain)+'</b>, sur celui de B <b>'+plus(b.gain-base.b.gain)+'</b>. ':''}${mode==='flat'||mode==='growth'?'Les prix manuels sont écartés. ':''}Le projet reste inchangé.</div>`:'';
  const table=tbl(['Poste signé','A','B','Écart B − A'],list.map(x=>`<tr><td>${x.name}</td><td>${plus(x.a)}</td><td>${plus(x.b)}</td><td>${plus(x.delta)}</td></tr>`).join('')+`<tr><td>Gain net</td><td>${money(a.gain)}</td><td>${money(b.gain)}</td><td>${plus(diff)}</td></tr>`);
  const taxNote=m=>m.id>=4?'Les amortissements diminuent la valeur comptable de l’immeuble et peuvent augmenter le bénéfice à la vente.':m.id===2?'Le résultat locatif tient compte des amortissements déduits. Ceux du bâti agissent aussi sur la plus-value simulée.':m.id===0?'Les charges déductibles et intérêts réduisent le résultat foncier.':'Le forfait fiscal remplace la déduction des charges réelles. Les dépenses restent à payer.';
  const deep=m=>`<div><b>${name(m.id)}</b><p>${taxNote(m)}</p>${m.amort>.005?'<p>Amortissements cumulés pris en compte · '+cash(m.amort)+'</p>':''}${btn('bridgeScene:'+m.id,'Voir les flux du projet','chart','link')}</div>`;
  const ages=dates.map(k=>`<button type="button" class="tlchip ${k===n?'rgActive':''}" aria-pressed="${n===k}" data-act="bridgeYear:${k}">${yearsLabel(k)}</button>`).join('');
  return `<div class="stack rgPage brWrap"><section class="box brBox">
   <div class="between"><h2>Gain du foyer après revente</h2><div class="brAges">${ages}</div></div>
   ${controls}<div class="brPair">${card(a,'A')+card(b,'B')}</div>
   ${context}
   ${Engine.pendingIncome(p).length?'<p class="sub">Revenu imposable estimé à partir du revenu fiscal de référence. '+btn('go:tax','Vérifier mon foyer','','link')+'</p>':''}
   ${a.z.risk||b.z.risk?notice('Le statut LMNP doit être confirmé avant d’interpréter cette comparaison.','caution'):''}
   ${blocked?'':`<div class="brWhy"><h3>${main}</h3><div>${why}</div></div>
   ${changed.length?`<div class="brPlot" style="--brZero:${pos(0)}%"><p class="sub">De A vers B · Le vert augmente le gain, l’orange le réduit. Ouvre une ligne pour voir son calcul.</p>
    ${total(a,'A')}${changed.map(row).join('')}${rounding?`<div class="brRow"><span>Arrondis</span><span></span><b>${plus(rounding)}</b></div>`:''}${total(b,'B')}</div>`:''}`}
   ${blocked?'':v3YearDiff(a,b,n)}
   ${buttons}<p class="sub">Un essai modifie provisoirement les deux calculs et le tableau des six stratégies.</p>
   <div class="brDeep">${deep(a)+deep(b)}</div>
   ${blocked?'':`<details class="brSheet"><summary>Tous les montants, y compris les postes identiques</summary><p class="sub">Les recettes sont positives et les dépenses négatives. Les totaux utilisent les valeurs avant arrondi.</p>${table}</details>`}
   </section>
   ${links}
   ${patrimoinePanel(q.direct,q.sci)}
  </div>`;
 }catch(error){return `<div class="stack brWrap"><section class="box">${controls}${notice(safe(error.message),'caution')}${buttons}${links}</section></div>`}
}

function v3YearDiff(a,b,n){
 const months=(m,k)=>m.annual[k].deposits.reduce((s,v)=>s+v,0)/12;
 const tax=(m,k)=>m.id>=4?m.annual[k].is+m.annual[k].divTax:m.annual[k].tax;
 const hist=a.annual.slice(0,n).map((u,i)=>b.annual[i].gain-u.gain);
 const max=Math.max(1,...hist.map(Math.abs));
 const labels=(m,i)=>[months(m,i),tax(m,i),m.id>=4?m.annual[i].amort:m.annual[i].dotI+m.annual[i].dotM,m.annual[i].gain];
 const ia=labels(a,n-1),ib=labels(b,n-1);
 const first=hist.findIndex(v=>Math.abs(v)>.005),flip=first<0?-1:hist.findIndex((v,i)=>i>first&&v*hist[first]<0&&Math.abs(v)>.005);
 const text=flip>=0?'Le classement s’inverse pour la première fois en année '+(flip+1)+'.':first<0?'Les gains sont identiques à chaque horizon.':'Le classement ne s’inverse pas au cours de cette période.';
 return `<details class="vAnnual"><summary>Comparer année par année · ${text}</summary>
 <p class="sub">Pour chaque date, la barre montre l’écart de gain si l’on revend cette année-là. Au-dessus du trait, B gagne plus. En dessous, A gagne plus. Choisis une barre pour changer la date de vente.</p>
 <div class="vBars">${hist.map((v,i)=>`<button data-act="bridgeYear:${i+1}" aria-label="An ${i+1} · ${signed(v)}" title="An ${i+1} · ${signed(v)}"><i style="${v<0?'top:50%;background:#c37741':'bottom:50%;background:#168268'};height:${Math.max(.5,Math.abs(v)/max*46)}%"></i><span>${i===0||i===n-1||(i+1)%5===0&&i!==n-2?i+1:''}</span></button>`).join('')}</div>
 ${tbl(['Année '+n,'A','B','Écart B − A'],['Effort mensuel cette année','Impôts de l’année hors vente','Dotation annuelle','Gain cumulé si vente'].map((l,i)=>'<tr><td>'+l+'</td><td>'+cash(ia[i])+'</td><td>'+cash(ib[i])+'</td><td>'+signed(ib[i]-ia[i])+'</td></tr>').join(''))}
 <p class="sub">Les impôts regroupent l’imposition des loyers et des distributions. La taxe foncière et la CFE sont classées dans les frais. Le TRI et les montants placés à budget égal figurent dans le comparateur des six stratégies.</p></details>`
}
