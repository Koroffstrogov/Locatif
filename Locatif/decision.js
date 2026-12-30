
const dealMetrics={first:'Première année',mean:'Moyenne du prêt avant la vente',peak:'Année la plus chère',month:'Mois le plus cher'};
const dealTone=x=>abs(x)<.005?'even':x>0?'houseWin':'fundWin';
const dealShort=v=>abs(v)<1e6?(abs(v)>.00499&&abs(v)<.5?signedSale(v,2):signedSale(v)):((v>0?'+':'')+num(v/1e6,1)+' M€');
function dealPage(){
 if(r.errors.length)return notice('Vérifie le financement dans Achat et crédit avant de négocier.','caution')+btn('go:acq','Vérifier le prêt');
 if(!d.independent||!d.deal)d.deal=Deal.defaults(d);
 const z=d.deal;
 if(d.sale.prices[z.year]==null)z.manual=false;
 const field=(k,label,unit,min,max)=>`<label>${label}<span class="editor"><input id="dc-${k}" data-deal="${k}" inputmode="decimal" type="text" value="${invNumber(z[k])}" aria-describedby="dcError" data-min="${min}" data-max="${max}"><span class="unit">${unit}</span></span></label>`;
 return `<div class="stack dc">
 <section class="box dcInputs">
 <div class="between"><b>Mes hypothèses</b><div class="dcAges">${Resale.datesFor(z.year).map(y=>`<button data-act="dcYear:${y}" aria-pressed="${y===z.year}">${yearsLabel(y)}</button>`).join('')}</div></div>
 <div class="dcFields">${field('rate','Placement net / an','%',-99,100)}${field('growth','Évolution du bien / an','%',-100,100)}${field('budget','Budget mensuel','€',-100000,100000)}
 <label>Effort à respecter${choice('Effort à respecter',dealMetrics,z.metric,'','id="dcMetric"')}</label></div>
 <div class="between dcTip">
 ${d.independent?`<div class="dcTrial">Essai indépendant · projet de référence à ${yearsLabel(d.sale.selected)}, bien ${invRate(d.sale.growth)}/an, placement ${invRate(d.investRate)}. Le bandeau du haut reste celui du projet. ${btn('dcReset','Reprendre les réglages du projet','reset','link')}</div>`:`<span class="dcSync">Réglages partagés avec le projet · les changements de taux et de durée s’appliquent aux autres onglets.</span>${btn('dcTrial','Tester sans modifier le projet','copy','link')}`}
 ${d.savedTrial&&!d.independent?btn('dcRestore','Rouvrir mon essai précédent','','link'):''}
 </div>
 <div id="dcError" role="status"></div>
 </section><div id="dcOutput" class="stack">${dealOutput()}</div></div>`;
}
function dealOutput(){
 const z=d.deal,a=Deal.evaluate(p,d.sale,z),{x,rates,rows,result:t}=a;
 const tax=x.row.taxSet?'impôt de cession du scénario initial de '+cash(x.row.tax):'impôt de cession non renseigné et exclu';
 const manual=d.sale.prices[z.year]!=null;
 const diff=x.delta,who=abs(diff)<.005?'Égalité':diff>0?'Avantage immobilier':'Avantage placement';
 const mv=p.rules.linked?p.price:Resale.market(p);const grow=mv>0&&x.floor!=null?100*((x.floor/mv)**(1/z.year)-1):null;
 const max=Math.max(1,...rows.flatMap(y=>y.deltas.map(abs)));
 const cells=rows.map(({g,deltas})=>`<div class="dcY">${g>0?'+':''}${invRate(g)}</div>${deltas.map((v,j)=>{
 const b=!z.manual&&z.growth===g&&z.rate===rates[j],title=invRate(g)+' sur le bien, placement à '+invRate(rates[j])+' · '+signedSale(v,2);
 return `<button type="button" class="dcCell ${dealTone(v)}" style="--inklevel:${10+Math.round(22*abs(v)/max)}%" data-act="dcPick:${g},${rates[j]}" aria-label="${title}" title="${title}" aria-pressed="${b}">${dealShort(v)}</button>`
 }).join('')}`).join('');
 const ceiling=v=>v==null?'Impossible':(v===E.highPrice(p)?'≥ ':'')+eur(v);
 const best=t?.best,off=best?p.price-best.price:0;
 const saving=off>0?'Baisse à négocier de '+eur(off)+(p.price?' ('+pct(100*off/p.price,1)+')':''):off<0?'Marge sur le prix demandé de '+eur(-off)+'.':'Le prix actuel est au plafond.';
 const why=t?.budget===t?.yieldLimit?'Les deux objectifs fixent la limite.':t?.budget<t?.yieldLimit?'Ton budget fixe la limite.':'Le rendement du placement fixe la limite.';
 const canCopy=best&&best.sale<=1e9;
 const deltaHelp=z.budget<0?'Un budget négatif demande un excédent minimal. Le calcul porte sur les soldes nets.':z.metric==='first'?'Le plafond porte sur les douze premiers mois.':z.metric==='month'?'Le plafond doit tenir chaque mois, travaux compris.':z.metric==='peak'?'La moyenne des versements de chaque année doit rester sous le plafond.':'Les versements pendant le crédit sont divisés par '+x.budgetMonths+' mois de prêt avant la revente. Des mois plus coûteux restent possibles.';
 return `<div class="dcPrint"><strong>Locatif · Étude de négociation à ${yearsLabel(z.year)}</strong><br>${safe(d.name)} · ${eur(p.price)} net vendeur · Apport ${eur(r.down)} · Crédit ${r.term} ans à ${pct(r.rate)} · Budget ${cash(z.budget)}/mois · ${dealMetrics[z.metric]}</div>
 <div class="dcGrid">
 <section class="box dcMap">
 <div class="between"><h2>À ${eur(p.price)}, qui gagne à ${yearsLabel(z.year)} ?</h2>${btn('dcCsv','CSV','download','link')}</div>
 <p class="note"><span class="dcScreen">Choisis une case pour recalculer ton prix plafond.${manual?' Un essai indépendant protège le prix de vente saisi.':''}</span><span class="dcPaper">Chaque case indique le gain immobilier moins le gain financier, arrondi à l’euro.</span></p>
 <div class="dcScroll"><div class="dcMatrix" style="--cols:${rates.length}">
 <div class="dcAxis">Bien / an</div><div class="dcAxis dcTop">Taux annuel net du placement</div>
 <span></span>${rates.map(k=>`<div class="dcX">${invRate(k)}</div>`).join('')}${cells}</div></div>
 <div class="dcKey"><span class="houseWin">+ Immobilier</span><span class="fundWin">− Placement</span><span>Écart en euros</span></div>
 ${manual?`<div class="dcManual">Prix saisi dans Revente à ${yearsLabel(z.year)} · ${eur(d.sale.prices[z.year])} ${z.manual?'utilisé à la place de la grille':btn('dcManual','Utiliser ce prix','','link')}</div>`:''}
 <div class="dcVerdict ${dealTone(diff)}" aria-live="polite">
 <div class="between"><b>${who}</b><strong>${cash(abs(diff))}</strong></div>
 <div>${z.manual?'Prix saisi':invRate(z.growth)+' par an sur le bien'} · Placement à ${invRate(z.rate)} net</div>
 <div class="dcGains"><div>Gain immobilier<b>${signedSale(x.property-x.stake,2)}</b></div><div>Gain financier<b>${signedSale(x.capital-x.stake,2)}</b></div></div>
 </div>
 </section>
 <section class="box dcNegotiation">
 <h2>Quel prix proposer ?</h2>
 ${!t?`<p>La mensualité de cette offre est fixe. Pour ajuster l’emprunt, crée une copie au taux global estimé, assurance incluse.</p>${btn('simulate','Simuler cette offre','copy','btn primary')}`:
 `<div class="dcHero"><span>Prix maximal net vendeur</span><strong id="dcPrice">${ceiling(t.price)}</strong><div>${best?saving:'Aucun prix positif compatible avec l’apport et ces objectifs.'}</div></div>
 ${line('Plafond selon le budget',ceiling(t.budget))+line('Plafond pour égaler ou battre le placement',ceiling(t.yieldLimit))}
 ${best?`<p class="dcWhy">${why}</p>
 <div class="dcMini"><div>Effort retenu<b>${cash(best.effort)}/mois</b></div><div>Avance au prix plafond<b>${signedSale(best.delta,2)}</b></div></div>
 <div class="dcPeak">Mois le plus coûteux au prix plafond <b>${cash(best.month)}</b></div><div class="dcAction">${canCopy?btn('dcCopy','Créer une copie à '+eur(best.price),'copy','btn primary'):'Revente supérieure à la limite de sauvegarde.'}</div>`:''}
 <p class="note">${deltaHelp}</p>`}
 </section></div>
 <section class="box dcProof"><div class="between"><h2>Comment lire ces résultats ?</h2><div class="row">${btn('go:sale','Modifier la revente','settings','link')}${btn('dcPrint','Imprimer en PDF','download','link')}</div></div>
 <div class="dcFacts"><div>Revente estimée à ${yearsLabel(z.year)}<b>${cash(x.sale)}</b></div><div>Revente pour égaler le placement<b>${cash(x.floor)}</b></div><div>Évolution annuelle minimale<b>${grow==null?'—':pct(grow,4)}</b></div></div>
 <p>La matrice compare les gains au prix d’achat actuel de ${eur(p.price)}. L’apport et les versements de fin de mois sont identiques des deux côtés. Les excédents de loyers et la réserve suivent les réglages du projet.</p>
 <p>Revente au prix plafond · ${cash(best?.sale??x.sale)}. ${p.rules.linked&&!z.manual?'Valeur liée au prix négocié.':'Valeur conservée.'} Notaire ${p.deed?.auto?'au barème':p.rules.indexedNotary?'au prorata':'fixe'}. À chaque prix testé, le crédit, les impôts locatifs et les versements du placement sont recalculés. Frais de vente de ${pct(d.sale.percent)} + ${cash(d.sale.fixed)}, indemnité de ${cash(d.sale.penalty)} si le prêt est en cours, ${tax}.</p>
 ${best?`<div class="dcBreak">${line('Au prix plafond · Capital emprunté',cash(best.principal))+line('Crédit par mois, assurance comprise',cash(best.payment))+line('Mois le plus coûteux',cash(best.month))+line('Gain immobilier',signedSale(best.property-best.stake,2))+line('Gain financier',signedSale(best.capital-best.stake,2))}</div>`:''}
 <p class="note">Montants en euros courants. Les plafonds sont calculés à l’euro entier avant arrondi des résultats. Un impôt manuel reste fixe. L’estimation automatique suit chaque scénario. <span class="dcScreen">La copie conserve la revente estimée à l’échéance choisie.</span></p></section>`;
}
function dcAction(k,v){
 const z=d.deal;
 if(k==='dcTrial'){d.independent=true;render();save();return}
 if(k==='dcRestore'&&d.savedTrial){d.deal=clone(d.savedTrial);delete d.savedTrial;d.independent=true;render();save();return}
 if(k==='dcReset'){if(d.independent)d.savedTrial=clone(z);delete d.independent;d.deal=Deal.defaults(d);render();save();return}
 if(k==='dcPrint'){window.print();return}
 if(k==='dcCsv'){
  const a=Deal.evaluate(p,d.sale,z),fr=(x,n=2)=>x.toFixed(n).replace('.',',');
  const data=['Durée (ans);Prix achat;Évolution annuelle (%);Revente;Placement net (%);Écart immobilier moins placement'];
  for(const row of a.rows)row.deltas.forEach((v,j)=>data.push([z.year,fr(p.price),fr(row.g,8),fr(row.sale),fr(a.rates[j],8),fr(v)].join(';')));
  return invBlob(new Blob(['\uFEFF'+data.join('\r\n')],{type:'text/csv;charset=utf-8'}),'Locatif-matrice-'+z.year+'-ans.csv');
 }
 if(k==='dcCopy'){
  const a=Deal.evaluate(p,d.sale,z),b=a.result?.best;if(!b||b.sale>1e9)return;
  const item=duplicate(d,'Offre '+eur(b.price));item.name='Offre · '+eur(b.price)+' · '+d.name.slice(0,55);stopEstimate(item,'price');item.p=E.atPrice(item.p,b.price);if(!item.p.rules.linked&&!item.p.rules.market)item.p.rules.market=p.price;item.metric=z.metric;
  item.sale.selected=z.year;item.sale.growth=z.growth;item.investRate=z.rate;
  if(!z.manual)delete item.sale.prices[z.year];
  delete item.independent;delete item.savedTrial;delete item.deal;
  item.status='Offre envisagée';if(z.budget<=100000)item.budget=z.budget;
  add(item,'invest');toast('Copie créée. La revente à '+z.year+' ans est conservée.');return
 }
 if(k==='dcYear'){z.year=+v;z.manual=d.sale.prices[z.year]!=null}
 if(k==='dcPick'){if(d.sale.prices[z.year]!=null)d.independent=true;[z.growth,z.rate]=v.split(',').map(Number);z.manual=false}
 if(k==='dcManual')z.manual=true;
 shareDeal(z);
 render();save();
 if(k==='dcPick')document.querySelector('.dcCell[aria-pressed=true]')?.focus({preventScroll:true});
}
function shareDeal(z){
 if(d.independent)return;
 d.sale.selected=z.year;d.investRate=z.rate;d.sale.growth=z.growth;
 d.budget=z.budget;
 d.metric=z.metric;
}
function dcEdit(){
 const z={...d.deal,metric:$('dcMetric').value};let error='';
 for(const el of all('[data-deal]')){
  const raw=el.value.trim().replace(',','.').replace('−','-'),val=Number(raw);
  const ok=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)&&val>=+el.dataset.min&&val<=+el.dataset.max;
  el.setAttribute('aria-invalid',!ok);
  if(!ok)error='Valeur attendue entre '+el.dataset.min+' et '+el.dataset.max+'.';else z[el.dataset.deal]=val;
 }
 $('dcError').textContent=error;
 if(error){$('dcOutput').innerHTML='';return}
 if(z.growth!==d.deal.growth&&d.independent)z.manual=false;
 d.deal=z;shareDeal(z);$('dcOutput').innerHTML=dealOutput();save();
}
