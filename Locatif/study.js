const rgNames=RegimeStudy.names,rgColors=['#176e60','#7598b6','#c07932','#8867a2'];
let rgMode='gain';
function rgYears(){return d.sale.selected}
function rgConfig(){
 const x=RegimeStudy.clean(d.furnished);
 const fields=items=>items.map(([k,label])=>{
  const [min,max]=RegimeStudy.limits[k]||[0,1e8];
  const optional=k==='priorReceipts'||k==='prior2Receipts';
  return `<label>${label}<input type="number" step="${['years','renew','life'].includes(k)?1:'any'}" ${optional?'placeholder="Inconnu"':'required'} min="${min}" max="${max}" data-rg="${k}" value="${x[k]??''}"></label>`;
 }).join('');
 show('Hypothèses du meublé',`<form id="rgForm"><p>Ces réglages s’appliquent aux comparaisons et à l’accueil lorsque la stratégie active est une location meublée. Les montants proposés sont illustratifs.</p>
 <h3>Location et équipement</h3><div class="rgFields">${fields([['premium','Écart de loyer hors charges (€/mois)'],['furniture','Mobilier initial payé comptant (€)'],['years','Durée du mobilier (ans)'],['renew','Remplacement tous les … ans (0 = jamais)']])}</div>
 <h3>Coûts et fiscalité</h3><div class="rgFields">${fields([['firstCfe','CFE de la première année (€)'],['cfe','CFE annuelle à partir de l’an 2 (€)'],['books','Comptabilité au réel (€/an)'],['accountMicro','Suivi au micro-BIC (€/an)'],['social','Prélèvements sociaux du meublé (%)'],['other','Autres recettes meublées du foyer (€/an)']])}</div>
 <h3>Micro-BIC · années précédant le projet</h3>
 <div class="rgFields">${fields([['priorReceipts','Recettes meublées totales en N−1 (€)'],['prior2Receipts','Recettes meublées totales en N−2 (€)']])}</div>
 <p class="note">Indique les recettes de référence, charges comprises, sans ajouter deux fois les autres locations. Si un montant est inconnu, laisse la case vide. La simulation suppose alors cette année compatible avec le micro-BIC.</p>
 <h3>Amortissement du bâtiment</h3><div class="rgFields">${fields([['land','Terrain exclu du prix (%)'],['life','Durée moyenne du bâti (ans)'],['extraBasis','Frais immobilisés hors terrain (€)']])}</div>
 <p class="note">Les frais immobilisés doivent déjà figurer dans le financement. Ne reprends aucune dépense déduite ailleurs. Les autres recettes servent uniquement à signaler les seuils.</p><p id="rgError" role="alert"></p>
 <div class="tlband">${btn('rgSave','Appliquer au projet','check','btn primary')}${btn('rgReset','Valeurs illustratives','','link')}</div></form>`);
 $('rgForm').onsubmit=e=>{e.preventDefault();studyAction('rgSave')};
}
function studyPage(){
 if(r.errors.length)return notice('Corrige les paramètres de financement avant la comparaison.','caution');
 let c;try{c=RegimeStudy.compare(p,d.furnished,d.sale)}catch(e){return notice(safe(e.message),'caution')+btn('rgConfig','Modifier les hypothèses')}
 const n=rgYears(),x=c.x,rows=c.sets.map(o=>o.annual[n-1]),a=rows[2];
 if(a.blocked)return scPatrimoine(c)+notice(safe(a.blocked),'caution')+btn('rgConfig','Modifier les hypothèses du meublé');
 const diff=a.gain-rows[0].gain;
 const ids=[0,1,2,3].filter(i=>!rows[i].blocked).sort((i,j)=>rows[j].gain-rows[i].gain);
 const winner=ids[0],best=rows[winner],gap=best.gain-rows[ids[1]].gain;
 const detail=a.detail,ages=Resale.datesFor(n);
 const target=RegimeStudy.target(p,x,d.sale,n);
 const refresh=x.renew?0:x.years,alt=RegimeStudy.target(p,{...x,renew:refresh},d.sale,n);
 const vals=c.sets.flatMap(o=>ages.map(t=>o.annual[t-1]).filter(b=>!b.blocked).map(b=>b[rgMode]));
 const lo=Math.min(0,...vals),hi=Math.max(0,...vals),span=hi-lo||1,z=-100*lo/span;
 const plot=ages.map(t=>`<button class="rgGroup ${t===n?'chosen':''}" data-act="rgAge:${t}" aria-pressed="${t===n}"><b>${yearsLabel(t)}</b><div>${c.sets.map(({annual,id,name})=>{
  const b=annual[t-1],v=b[rgMode];return `<div class="rgBar" title="${name} · ${b.blocked||cash(v)}"><span class="rgTrack"><i style="left:${100*(Math.min(0,v)-lo)/span}%;width:${b.blocked?0:100*abs(v)/span}%;background:${rgColors[id]}"></i></span><strong>${b.blocked?'—':eur(v)}</strong></div>`
 }).join('')}</div></button>`).join('');
 const key=rgNames.map((name,i)=>`<span><i style="background:${rgColors[i]}"></i>${name}</span>`).join('');
 const table=[['Apport et mobilier initial','down'],['Versements personnels','paid'],['Excédents et réserve',b=>b.liquid+b.reserve],['Versement moyen sur la détention / mois','effort'],['CFE, suivi et renouvellements¹','costs'],['IR locatif cumulé','irSum'],['Prélèvements sociaux locatifs','psSum'],['Fiscalité locative¹','taxes'],['Impôt à la vente','exit'],['IR et prélèvements, vente incluse','total'],['Net vendeur après dette et impôts','proceeds'],['Gain après revente','gain']];
 const breakdown=tbl(['À '+n+' ans',...rgNames],table.map(([name,k])=>`<tr class="${['gain','total'].includes(k)?'rgSum':''}"><td>${name}</td>${rows.map((b,j)=>`<td class="${j===winner?'rgHi':''}">${b.blocked?'—':cash(typeof k==='function'?k(b):b[k])}</td>`).join('')}</tr>`).join(''));
 const annual=tbl(['An','Recettes CC','Avant amort.','Dotation','Bâti déduit','Mobilier déduit','Amort. en attente','Déficits restants','BIC imposable','IR + PS'],c.sets[2].annual.slice(0,n).map(b=>`<tr><td>${b.n}</td>${[b.receipts,b.margin,b.dotI+b.dotM,b.cutI,b.cutM,b.stock,b.pool,b.taxable,b.tax].map(v=>'<td>'+cash(v)+'</td>').join('')}</tr>`).join(''));
 const caution=[...new Set(rows.map(b=>b.blocked).filter(Boolean))];if(a.risk)caution.push('Recettes meublées du foyer supérieures à 23 000 €. Vérifie le statut LMNP selon les autres revenus professionnels. Si tu es LMP, le classement ne s’applique pas.');
 if(rows[3].microWarning)caution.push(rows[3].microWarning);
 if(!p.rules.autoTax&&c.s.taxes[n]==null)caution.push('Impôt à la vente non renseigné pour le nu. Le classement peut favoriser la location nue.');
 if(!p.rules.autoTax||Object.keys(c.s.taxes).length)caution.push('Les deux régimes nus conservent les montants de cession saisis dans Revente. Le meublé recalcule sa propre fiscalité. Vérifie la comparabilité des montants avant de conclure.');
 if(p.works>0||p.extra>0)caution.push('Les dépenses de travaux suivent les options du projet. Les travaux immobilisables ne sont pas amortis séparément. Vérifie leur traitement avant de conclure.');
 return `<div class="stack rgPage">${scPatrimoine(c)}<h2>Détention directe · nu ou meublé</h2>
 <div class="rgHero"><div><span>En direct · meilleur gain à ${yearsLabel(n)}</span><h2>${best.name}</h2><strong>${signed(best.gain)}</strong><p>${gap<.005?'Égalité en tête':eur(gap)+' d’avance sur '+rows[ids[1]].name} · vente à ${eur(a.price)}</p></div><div><span>LMNP réel comparé au nu réel</span><strong>${signed(diff)}</strong><p>Économie d’IR et de prélèvements sur les loyers · ${signed(rows[0].taxes-a.taxes)}<br>Surcoût fiscal à la vente · ${cash(a.extraExit)}</p></div></div>
 <div class="rgAges">${ages.map(t=>btn('rgAge:'+t,yearsLabel(t),'','tlchip '+(n===t?'rgActive':''))).join('')}${btn('rgCsv','Exporter les 4 régimes directs','download','link')}</div>
 ${caution.map(m=>notice(m,'caution')).join('')}
 <section class="box rgHyp"><div class="between"><h2>Hypothèses du meublé</h2>${btn('rgConfig','Personnaliser','settings','btn')}</div>
 <p>Loyer meublé <b>${cash(p.rent+x.premium)} hors charges</b> · nu ${cash(p.rent)} / mois</p>
 <div class="rgAges">${[0,25,50,100,150].map(v=>btn('rgPlus:'+v,v?'+'+v+' €/mois':'Loyer identique','','tlchip '+(x.premium===v?'rgActive':''))).join('')}</div>
 <div class="rgTarget"><div><b>Quel supplément de loyer pour égaler le nu au réel à ${yearsLabel(n)} ?</b><p>${target===null?'Aucun seuil confirmé dans la plage testée.':target===0?'Le LMNP réel atteint déjà le gain du nu à loyer égal.':'Environ <b>+'+target+' €/mois</b>, soit '+cash(p.rent+target)+' hors charges au LMNP réel.'} ${alt===null?'':(refresh?'Avec remplacement tous les '+refresh+' ans':'Sans renouvellement')+' · '+(alt?'+'+alt+' €/mois':'loyer identique')+'.'}</p></div><div class="rgAges">${target===null?'':btn('rgPlus:'+target,'Tester ce seuil','','tlchip')}${btn('rgRenew:'+refresh,refresh?'Renouveler tous les '+refresh+' ans':'Sans renouvellement','','tlchip')}</div></div>
 <p class="note">Mobilier ${eur(x.furniture)} · ${x.renew?'remplacement tous les '+x.renew+' ans':'aucun remplacement'} · CFE ${eur(x.firstCfe)} puis ${eur(x.cfe)}/an · suivi réel ${eur(x.books)}/an · micro ${eur(x.accountMicro)}/an. Montants illustratifs à confirmer. Taux sociaux sur les loyers · nu ${tlPct(p.social)}, meublé ${tlPct(x.social)}.</p></section>
 <section class="box"><div class="between"><h2>Quel régime selon la durée ?</h2>${tabs('rgMode',{gain:'Gain net',total:'Impôts',exit:'Revente'},rgMode)}</div>
 <p class="sub">${rgMode==='gain'?'Gain après apport, versements, dette et impôt de vente':rgMode==='total'?'Impôts sur les loyers et à la vente, hors CFE':'Impôt sur la plus-value uniquement'} · choisis un horizon</p>
 <div class="rgKey">${key}</div><div class="rgPlot" style="--zero:${z}%">${plot}</div></section>
 <section class="box"><h2>Du premier versement à la vente · ${yearsLabel(n)}</h2>${breakdown}<p class="note">¹ Les charges et impôts locatifs sont déjà compris dans les flux. Gain = net de vente + excédents et réserve − apport et mobilier initial − versements personnels. Les tirets signalent un régime écarté du classement.</p></section>
 <div class="rgPair"><section class="box"><h2>LMNP réel · amortissements</h2><p class="sub">Sur ${yearsLabel(n)} · terrain exclu à ${tlPct(x.land)}</p>
 ${line('Base du bâti sur '+x.life+' ans',cash(c.basis))+line('Mobilier sur '+x.years+' ans',cash(x.furniture))+line('Dotations cumulées',cash(a.scheduled),true)+line('Bâti déduit',cash(a.imm))+line('Mobilier déduit',cash(a.mob))+line('En attente de déduction',cash(a.stock),true)}
 <p class="note">L’amortissement réduit le bénéfice jusqu’à zéro. Le solde reste disponible pendant la poursuite de l’activité. Les déficits liés aux charges sont suivis séparément.</p></section>
 <section class="box"><h2>LMNP réel · plus-value</h2><p class="sub">Vente en fin d’année ${n}</p>
 ${detail&&typeof detail==='object'?line('Prix de vente',cash(a.price))+line('Prix et frais d’acquisition',cash(-detail.purchase))+line('Travaux retenus',cash(-detail.extra))+line('Frais de cession déductibles',cash(-Math.min(p.rules.exitDed,c.s.fixed+a.price*c.s.percent/100)))+line('Amortissement immobilier déduit',signed(a.imm))+line('Plus-value positive brute',cash(detail.gain),true)+line('IR après abattement',cash(detail.ir*.19))+line('Prélèvements après abattement',cash(detail.ps*.172))+line('Surtaxe',cash(detail.surtax))+line('Impôt à la vente',cash(a.exit),true):'Vente exonérée dans ce modèle.'}
 <p class="note">Le terrain, le mobilier et les amortissements non déduits ne majorent pas la plus-value immobilière. Même à prix stable, la déduction du bâti peut créer une plus-value taxable.</p></section></div>
 <details class="tlhelp"><summary>Tableau des amortissements · ${n} années</summary>${annual}</details>
 <details class="tlhelp rgMethod"><summary>Hypothèses fiscales, limites et sources</summary>
 <p>Le supplément mensuel est estimé par recherche du point d’équilibre entre les gains du LMNP réel et du nu réel. Test à l’euro supérieur entre 0 et 2 000 €, arrêté au seuil de vigilance de 23 000 € de recettes. L’estimation suppose une progression du gain avec le loyer et ne préjuge ni du marché ni des plafonds de loyer.</p>
 <p>Location longue durée, en direct, en France métropolitaine. Le projet fournit le financement, les loyers, les charges et les prix de revente. Une dérogation d’impôt saisie pour la location nue ne vaut pas pour le meublé. L’estimation conserve les règles 2026 et compare des régimes constants sur la durée choisie.</p>
 <p>Micro-foncier · abattement de 30 % si les conditions sont remplies. Le comparateur écarte ce régime dès que les recettes foncières dépassent 15 000 € sur une année.</p>
 <p>Micro-BIC classique · abattement de 50 % (minimum de 305 €) sur les recettes charges comprises. Les charges récupérées reprennent la copropriété et la taxe d’enlèvement des ordures du budget. Au réel, leur produit et leur coût se compensent.</p>
 <p>Le seuil de 83 600 € s’apprécie sur les deux années précédentes. Un dépassement isolé déclenche une alerte. Deux dépassements consécutifs excluent le scénario micro-BIC à partir de l’année suivante. Le meublé en indivision exclut également ce régime. La comparaison ne simule pas de changement de régime en cours de projet. <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006302446" target="_blank" rel="noopener">CGI · article 50-0</a></p>
 <p>Mobilier payé comptant, sans valeur résiduelle à la vente. CFE et honoraires suivent les charges. Amortissement linéaire simplifié, année pleine, ventilation indicative entre bâti et mobilier au prorata des dotations. Les dotations courantes sont plafonnées, puis les déficits LMNP sur dix ans et les amortissements différés sont imputés sur le bénéfice disponible. Pas d’imputation sur le revenu global en LMNP. Aucun stock antérieur de BIC. Le calcul professionnel par composants et les écritures de sortie du mobilier restent à vérifier.</p>
 <p>Revente d’un logement ordinaire hors résidences dérogatoires. Le prix d’acquisition est minoré des amortissements immobiliers déduits. Abattements pour durée de détention, IR de 19 %, prélèvements sociaux de 17,2 % et éventuelle surtaxe. Le forfait travaux de 15 % après cinq ans dépend des options de revente du projet. Hors LMP, cotisations professionnelles, TVA, courte durée et changement de régime.</p>
 <p><a href="https://www.impots.gouv.fr/particulier/les-regimes-dimposition" target="_blank" rel="noopener">Impôts · location meublée</a> · <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033815727/" target="_blank" rel="noopener">CGI · article 150 VB</a></p></details>
 <div class="rgAges">${btn('go:tax','Fiscalité du foyer','receipt','link')}${btn('go:sale','Prix et frais de vente','chart','link')}${btn('go:rules','Options fiscales','settings','link')}</div></div>`;
}
function studyAction(k,v){
 if(k==='rgConfig')return rgConfig();
 if(k==='rgSave'){
  if(!$('rgForm').reportValidity())return;
  try{
   const x=RegimeStudy.clean(Object.fromEntries(all('[data-rg]').map(e=>[e.dataset.rg,e.value===''?null:e.valueAsNumber])));
   const error=RegimeStudy.compare(p,x,d.sale).sets[2].annual[0].blocked;
   if(error)throw Error(error);
   d.furnished=x;
  }catch(e){$('rgError').textContent=e.message;return}
  $('dialog').close();
 }
 if(k==='rgReset'){delete d.furnished;$('dialog').close()}
 if(k==='rgRenew')d.furnished={...RegimeStudy.clean(d.furnished),renew:+v};
 if(k==='rgPlus')d.furnished={...RegimeStudy.clean(d.furnished),premium:+v};
 if(k==='rgAge')return changeHorizon(+v);
 if(k==='rgMode')rgMode=v;
 if(k==='rgCsv'){
  const c=RegimeStudy.compare(p,d.furnished,d.sale),head='Régime;An;Recettes;Base imposable;IR;PS;CFE;Comptabilité;Dotation bâti;Dotation mobilier;Déduit bâti annuel;Déduit mobilier annuel;Stock amortissements;Stock déficits LMNP;Bâti déduit cumulé;IR et PS cumulés;Prix;Dette;Impôt vente;Versements cumulés;Gain;Alerte';
  const lines=c.sets.flatMap(t=>t.annual.map(b=>[t.name,b.n,...['receipts','taxable','ir','ps','cfe','books','dotI','dotM','cutI','cutM','stock','pool','imm','taxes','price','balance','exit','paid','gain'].map(key=>b.blocked?'':b[key].toFixed(2).replace('.',',')),b.blocked||[b.risk?'Vérifier LMNP':'',b.microWarning].filter(Boolean).join(' ')].join(';')));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+[head,...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Locatif-4-regimes.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
 }
 render();save();
}
