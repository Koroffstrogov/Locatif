// Hypothèses propres à chaque projet, deux associés du même foyer.
let scMode=0,scAt=1;
const scComponents=['Gros œuvre','Façade et toiture','Installations techniques','Agencements'];
function sciLoanClean(input){
 const x={};
 for(const k of ['term','rate','down','insurance','fees']){
  const val=input[k],limit=limits[k]||[0,1e8];
  if(!Number.isFinite(val)||val<limit[0]||val>limit[1]||k==='term'&&!Number.isInteger(val))throw Error('Financement SCI invalide · '+names[k]);
  x[k]=val
 }
 return x
}
function sciProject(loan=d.sciLoan){
 return loan?{...p,...loan,mode:'sim',rules:{...p.rules,indexedCover:false,indexedFees:false}}:p
}
function scPatrimoine(c){return patrimoinePanel(c)}
function scForm(){
 const x=Sci.clean(d.sci),b=d.sciLoan||{term:r.term,down:r.down,fees:r.fees,rate:+r.rate.toFixed(5),insurance:r.insurance};
 const input=(key,title,max=1e8,min=0,step='any')=>{
  const [k,j]=key.split('-'),val=k==='loan'?b[j]:j===undefined?x[k]:x[k][+j];
  return `<label>${title}<input type="number" step="${step}" required min="${min}" max="${max}" data-sc="${key}" value="${val}"></label>`;
 };
 const flag=(k,txt,val=x[k])=>`<label class="check"><input type="checkbox" id="sc-${k}" ${val?'checked':''}>${txt}</label>`;
 show('Réglages de la SCI',`<form id="scForm">
 <p class="sub">Les deux stratégies partagent ces réglages. Les montants proposés sont des exemples à remplacer par tes devis TTC.</p>
 <h3>Prestations et frais</h3>
 <div class="rgFields">${input('books','Comptabilité et liasse (€/an)')+input('legal','Suivi juridique (€/an)')+input('bank','Banque (€/an)')+input('setup','Constitution (€)')+input('closing','Liquidation (€)')+input('split','Droit sur le boni (%)',100)+input('closeDed','Liquidation · part déductible du résultat (%)',100)}</div>
 <p class="note" id="scBudget"></p>
 <h3>Deux associés dans le même foyer</h3>
 <div class="rgFields">${input('capital','Capital social versé (€)',1e8,.01)+input('share','Parts de A (%)',99.99,.01)+input('ccaShare','Avances financées par A (%)',100)}</div>
 <p class="note">B détient le solde. Les versements au-delà du capital sont des avances sans intérêts en compte courant d’associé (CCA). Les frais de constitution s’ajoutent à l’apport.</p>
 ${flag('custom','Utiliser un autre prêt pour la SCI',!!d.sciLoan)}
 <fieldset id="scLoan"><div class="rgFields">${input('loan-down','Apport hors constitution (€)')+input('loan-rate','Taux nominal (%)',100)+input('loan-term','Durée (ans)',50,1,1)+input('loan-insurance','Assurance (€/mois)')+input('loan-fees','Garantie et dossier (€)')}</div><p class="note">Le montant emprunté s’ajuste au coût du bien. Pour une offre bancaire à échéance imposée, saisis ici les conditions réelles du prêt SCI.</p></fieldset>
 <h3>Terrain et composants</h3>
 <div class="rgFields">${input('land','Terrain non amorti (%)',100)+input('workLife','Travaux immobilisés (ans)',100,1,1)}</div>
 <p>Répartis les 100 % du bâti hors terrain. Les durées sont indicatives.</p>
 ${scComponents.map((title,i)=>`<div class="scPart"><b>${title}</b>${input('weights-'+i,'Part (%)',100)+input('lives-'+i,'Durée (ans)',100,1,1)}</div>`).join('')}
 <p id="scSum" class="note"></p>
 <h3>Impôt sur les sociétés</h3>
 ${flag('reduced','Appliquer le taux réduit si les conditions sont remplies')}
 <p class="note">Hypothèse de capital entièrement libéré et détenu à au moins 75 % par des personnes physiques. Le moteur vérifie le plafond de chiffre d’affaires de 10 M€ sur les loyers.</p>
 <div class="rgFields">${input('low','Taux réduit (%)',100)+input('limit','Plafond annuel (€)')+input('high','Taux normal (%)',100)}</div>
 <h3>Fiscalité des associés</h3>
 ${flag('bar','Simuler l’option globale pour le barème de l’IR')}
 <div class="rgFields">${input('pfu','PFU tout compris (%)',100)+input('social','Prélèvements au barème (%)',100)}</div>
 <p class="note">Au barème, le calcul suppose des distributions éligibles à l’abattement de 40 % et la CSG déductible dans la limite de 6,8 points. L’effet sur les autres revenus mobiliers du foyer reste à calculer séparément.</p>
 ${flag('liquidate','Liquider la SCI après la vente')}
 <p class="note">Si la SCI reste ouverte, les comptes courants sont remboursés et le bénéfice disponible est distribué. Le capital résiduel reste dans la société.</p>
 <div class="scSave"><div role="alert" id="scError"></div><div class="between">${btn('sc-reset','Réinitialiser la saisie','','link')}<button class="btn primary" type="submit">Appliquer</button></div></div></form>`);
 const allFields=all('[data-sc]'),el=k=>allFields.find(i=>i.dataset.sc===k),get=k=>el(k).valueAsNumber,check=k=>$('sc-'+k).checked;
 function summary(){
  $('scBudget').textContent=cash(get('books')+get('legal')+get('bank'))+' en année 1, indexés comme les charges. Saisis 0 en juridique si le forfait comptable l’inclut.';
  $('scSum').textContent='Total du bâti · '+pct(scComponents.reduce((s,_,i)=>s+get('weights-'+i),0));
  $('scLoan').hidden=$('scLoan').disabled=!check('custom');
  el('low').disabled=el('limit').disabled=!check('reduced');el('pfu').disabled=check('bar');el('social').disabled=!check('bar');
  el('closeDed').disabled=el('closing').disabled=el('split').disabled=!check('liquidate');
 }
 $('scForm').oninput=summary;summary();
 $('scForm').onsubmit=e=>{
  e.preventDefault();
  try{
   const next={};
   for(const [k,v] of Object.entries(x))next[k]=Array.isArray(v)?v.map((_,i)=>get(k+'-'+i)):typeof v==='boolean'?check(k):get(k);
   const loan=check('custom')?sciLoanClean(Object.fromEntries(Object.keys(b).map(k=>[k,get('loan-'+k)]))):null;
   const cleaned=Sci.clean(next),c=Sci.compare(sciProject(loan),cleaned,d.sale);
   if(c.down+1e-6<cleaned.capital)throw Error('Le capital ne peut dépasser le versement initial de '+cash(c.down)+'.');
   d.sci=cleaned;if(loan)d.sciLoan=loan;else delete d.sciLoan;
   $('dialog').close();save();render();toast('SCI et comparateur recalculés');
  }catch(err){$('scError').textContent=err.message}
 };
}
function scAction(k,v){
 if(k==='sc-edit')return scForm();
 if(k==='sc-reset'){
  const prev=d;try{d={...prev,sci:Sci.clean(),sciLoan:null};scForm()}finally{d=prev}return
 }
 if(k==='sc-csv'){
  try{return scCSV(Sci.compare(sciProject(),d.sci,d.sale))}catch(err){return toast(err.message)}
 }
 if(k==='sc-mode')scMode=+v;
 if(k==='sc-at')scAt=+v;
 const offset=$('scYearBox')?.getBoundingClientRect().top;render();
 if(k==='sc-at'&&offset!=null)window.scrollBy(0,$('scYearBox').getBoundingClientRect().top-offset);
}
function scCSV(c){
 const head=['Année','Loyers','Charges du bien','Frais SCI','Frais initiaux en charges','Intérêts','Assurance','Dotations','VNC','Résultat courant','Déficit utilisé','Report IS','Base IS courante','IS courant','Apport initial et constitution','Avance annuelle','Avances cumulées hors apport','CCA remboursé','Solde CCA A','Solde CCA B','Dividende brut','Impôt dividende','Trésorerie libre','Réserve','Prix de vente','Frais de vente','Dette','Plus-value brute','Base IS avec vente','IS supplémentaire','Trésorerie après vente','Liquidation','CCA récupéré','Capital récupéré','Boni ou dividende final','Droit de partage','Impôt sur distribution finale','Solde SCI','Net à la sortie','Déjà reçu net','Fiscalité cumulée avec sortie','Gain du foyer',...scComponents,'Amortissement travaux'];
 const fields='n rent operating expenses upfront interest insurance amort vnc result used pool base is down deposit paid repay ccaA ccaB div divTax cash reserve price fees balance pv exitBase exitIS treasury closing ccaOut capitalOut bonus rights exitTax residual net received total gain'.split(' ');
 const rows=c.sets.flatMap(t=>t.annual.slice(0,r.horizon).map(y=>[t.name,...[...fields.map(k=>y[k]),...y.components,y.workAmort].map(v=>v.toFixed(2).replace('.',','))].join(';')));
 const a=document.createElement('a');a.download='Locatif-SCI-IS.csv';a.href=URL.createObjectURL(new Blob(['\uFEFF'+[['Stratégie',...head].join(';'),...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function scThreshold(q,x,free,n){
 if(!x.liquidate||r.errors.length)return '';
 let direct;
 try{direct=RegimeStudy.compare(p,{},d.sale).sets[0].annual[n-1].gain}catch{return ''}
 if(free<direct)return '<p class="sub">Même sans ces honoraires, le nu au réel en direct garde une avance de '+cash(direct-free)+' sur la SCI.</p>';
 const delta=h=>Sci.compare(q,{...x,books:h,legal:0},d.sale).sets[scMode].annual[n-1].gain-direct;
 let lo=0,hi=10000;
 if(delta(hi)>0)return '';
 for(let i=0;i<22;i++){let mid=(lo+hi)/2;if(delta(mid)>=0)lo=mid;else hi=mid}
 if(Math.abs(delta(lo))>1)return '';
 return '<p class="sub"><b>Environ '+cash(lo)+' par an</b> de comptabilité et juridique réunis en année 1 donnent le même gain que le nu au réel en direct. Estimation à '+yearsLabel(n)+', avec la même indexation des frais et hors coût du temps passé.</p>'
}
function sciPage(){
 const settings=btn('sc-edit','Réglages SCI','settings','btn primary'),n=r.horizon,q=sciProject();
 let c;try{c=Sci.compare(q,d.sci,d.sale)}catch(e){return notice(safe(e.message),'caution')+settings}
 const x=c.x,series=c.sets[scMode].annual.slice(0,n),z=series.at(-1),first=series[0];
 const a=Math.min(n,scAt),y=series[a-1],start=p.plan?.start||2026;
 const sum=k=>series.reduce((s,v)=>s+v[k],0);
 const noBooks=Sci.compare(q,{...x,books:0,legal:0},d.sale).sets[scMode].annual[n-1];
 const totalFees=sum('expenses')*(x.books+x.legal)/(x.books+x.legal+x.bank||1);
 const noDiv=c.sets[1].annual[n-1].received<.005;
 const cell=(title,v,desc)=>`<div><span>${title}</span><strong>${v}</strong><small>${desc}</small></div>`;
 const money=(label,v,b=false)=>line(label,cash(v),b);
 const tabs=['Capitalisation','Distribution'].map((m,i)=>btn('sc-mode:'+i,m,'','tlchip '+(i===scMode?'rgActive':''))).join('');
 const detail=(t,body)=>`<section class="box"><h2>${t}</h2><div class="lines compact">${body}</div></section>`;
 const max=Math.max(1,...series.map(v=>Math.abs(v.result)));
 const bars=series.map(v=>`<button type="button" class="${v.n===a?'active':''}" aria-label="Année ${v.n} · ${cash(v.result)}" title="${start+v.n-1} · ${cash(v.result)}" data-act="sc-at:${v.n}"><i style="${v.result>=0?'bottom:50%;background:#12816d':'top:50%;background:#d17a44'};height:${Math.max(.5,Math.abs(v.result)*46/max)}%"></i><span>${v.n===1||v.n===n||v.n%5===0?v.n:''}</span></button>`).join('');
 const parts=['Terrain',...scComponents],vals=[c.land,...c.amounts],colors=['#becbc4','#11695c','#4f9e89','#5985ac','#dd9850'];
 const dep=tbl(['Composant','Base','Durée','Dotation an '+a,'VNC fin an '+a],parts.map((title,i)=>{
  const life=x.lives[i-1],amount=vals[i];
  return `<tr><td><i class="scSw" style="background:${colors[i]}"></i>${title}</td><td>${cash(amount)}</td><td>${i?yearsLabel(life):'Exclu'}</td><td>${cash(i?y.components[i-1]:0)}</td><td>${cash(i?amount*Math.max(0,1-a/life):amount)}</td></tr>`
 }).join('')+`<tr><td>Travaux</td><td>${cash(p.works+series.slice(0,a).reduce((s,v)=>s+v.additions,0))}</td><td>${yearsLabel(x.workLife)}</td><td>${cash(y.workAmort)}</td><td>${cash(p.works+series.slice(0,a).reduce((s,v)=>s+v.additions-v.workAmort,0))}</td></tr>`);
 const loan=E.run(q,n);
 const annual=tbl(['An','Résultat','Base IS','IS','Déficits restants','CCA versé','CCA remboursé','Solde CCA','Dividendes bruts','Trésorerie','VNC','Gain si vente'],series.map(v=>`<tr><td>${v.n}</td>${[v.result,v.base,v.is,v.pool,v.deposit,v.repay,v.cca,v.div,v.cash,v.vnc,v.gain].map(t=>'<td>'+cash(t)+'</td>').join('')}</tr>`).join(''));
 return `<div class="stack rgPage scPage">
 <div class="between"><div class="scTabs">${tabs}</div>${settings}</div>
 <section class="scHero">
 ${cell(x.liquidate?'Gain net du foyer à '+yearsLabel(n):'Gain encaissé hors solde SCI',signed(z.gain),x.liquidate?'Après revente et liquidation':'SCI maintenue en activité')}
 ${cell('Effort mensuel moyen',cash(z.paid/(12*n)),'Avances sur '+yearsLabel(n)+', hors apport')}
 ${cell('Fiscalité totale',cash(z.total),'IS, associés et partage')}
 </section>
 <div class="scHint">${scMode?'La SCI rembourse les comptes courants, puis distribue le bénéfice antérieur disponible dans la limite de sa trésorerie.':'La SCI conserve ses excédents sans intérêts et rembourse les comptes courants à la vente.'} ${noDiv?'Sur cette durée, aucune somme ne revient aux associés avant la vente, les deux stratégies donnent donc le même gain.':''}</div>
 ${c.capital!==x.capital||!c.capital?notice('Capital limité au versement initial de '+cash(c.down)+'. Vérifie le financement et les statuts de la SCI.','caution'):''}
 ${!x.liquidate?notice('Le solde de '+cash(z.residual)+' reste dans la SCI. Le calcul exclut les frais futurs de maintien de la société.','caution'):''}
 <section class="box"><div class="between"><h2>De la vente au gain du foyer</h2>${btn('go:sale','Prix et frais de vente','chart','link')}</div>
 <div class="scBridge">${cell('1 · Prix de vente',eur(z.price),'Dette de '+eur(z.balance))}${cell(z.treasury<-.005?'2 · Besoin de la SCI':'2 · Disponible en SCI',cash(abs(z.treasury)),'Après dette, frais de vente et IS')}${cell(z.net<-.005?'3 · À verser à la sortie':'3 · Net reçu à la sortie',cash(abs(z.net)),'Après fiscalité des associés')}${cell('4 · Gain du foyer',signedSale(z.gain),'Tous versements déduits')}</div>
 <div class="rgPair"><div class="lines compact">
 ${money('Valeur nette comptable (VNC)',z.vnc)+money('Plus-value brute · prix − VNC',z.pv,true)+money('Résultat courant de l’année',z.result)+money('Frais de vente et pénalités',-z.fees)+(z.deductClosing?money('Clôture déduite du résultat',-z.deductClosing):'')+money('Déficits antérieurs utilisés',-z.exitUsed)+money('Base IS avec vente',z.exitBase,true)+money('IS de l’exercice avec vente',z.is+z.exitIS)+money('Dont variation due à la vente',z.exitIS)}
 </div><div class="lines compact">
 ${money('Trésorerie et réserve avant revente',z.cash+z.reserve)+money('Prix net de frais et dette',z.price-z.fees-z.balance)+money('Garantie récupérée',z.refund)+money('Variation d’IS à déduire',-z.exitIS)+money('Solde de la SCI avant liquidation',z.treasury,true)+money('Frais de liquidation et partage',-z.closing-z.rights)+money('Impôt des associés à la sortie',-z.exitTax)+(z.residual?money('Solde maintenu en SCI',-z.residual):'')+money(z.net<-.005?'Solde à financer par le foyer':'Sortie nette du foyer',z.net,true)}
 </div></div>
 <p class="note">${cash(z.received)} déjà reçus nets ${z.net<-.005?'− '+cash(-z.net)+' à verser à la vente':'+ '+cash(z.net)+' reçus à la vente'} − ${cash(c.down)} au départ − ${cash(z.paid)} d’avances = <b>${signed(z.gain)}</b>.</p>
 ${z.cca-z.ccaOut>.005||z.shortfall>.005?notice('Comptes courants non récupérés · '+cash(z.cca-z.ccaOut)+'. Besoin de fonds supplémentaire à la vente · '+cash(z.shortfall)+'. Ces montants sont déjà pris en compte.','caution'):''}
 <details><summary>Ordre de remboursement et impôts cumulés</summary><div class="rgPair"><div>${money('Remboursement du CCA',z.ccaOut)+money('Capital récupéré',z.capitalOut)+money(x.liquidate?'Boni brut de liquidation':'Dividende brut final',z.bonus)+money('Fiscalité de sortie et partage',-z.exitTax-z.rights)+money('Complément à financer',-z.shortfall)+money('Net pour les associés',z.net,true)}</div>
 <div>${money('IS cumulé hors vente',sum('is'))+money('Variation d’IS à la vente',z.exitIS)+money('Impôt sur dividendes courants',sum('divTax'))+money('Impôt sur la distribution finale',z.exitTax)+money('Droit de partage',z.rights)+money('Impôts et droits cumulés',z.total,true)}</div></div><p class="sub">L’IS est calculé une seule fois sur l’exercice de vente. La taxe foncière est incluse dans les charges du bien.</p></details>
 </section>
 <div class="rgPair">
 ${detail('Comptabilité et juridique',money('Comptes et liasse · an 1',x.books)+money('Suivi juridique · an 1',x.legal)+money('Banque · an 1',x.bank)+money('Constitution à la création',x.setup)+money('Comptabilité et juridique sur '+yearsLabel(n),totalFees,true)+`<p class="note">Sans ces deux honoraires, le gain passerait à <b>${cash(noBooks.gain)}</b>, soit ${signed(noBooks.gain-z.gain)} après impôts. Banque inchangée, hors temps passé et logiciels.</p><p class="sub">Le recours à un cabinet est facultatif. Prévois la comptabilité, la déclaration 2065 et ses annexes ainsi que le rapport écrit annuel aux associés. Vérifie le contenu de la lettre de mission.</p>${scThreshold(q,x,noBooks.gain,n)}${btn('sc-edit','Saisir mes devis','settings','link')}`)}
 ${detail('Financement et associés',line(d.sciLoan?'Prêt propre à la SCI':'Prêt partagé avec le projet',yearsLabel(loan.term))+money('Capital emprunté',loan.principal)+money('Échéance assurée',loan.payment)+money('Apport avec constitution',c.down,true)+money('Dont capital social',c.capital)+money('Dont CCA au départ',c.down-c.capital)+money('Avances complémentaires',z.paid)+money('CCA déjà remboursés',-sum('repay'))+money('CCA juste avant la vente',z.cca,true)+`<p class="sub">Le remboursement d’une avance restitue l’argent prêté par les associés. Chaque euro récupéré est compté une seule fois.</p>
 <details><summary>Part de chaque associé à la vente</summary>
 ${tbl(['Répartition','Associé A','Associé B'],[['Capital initial',z.capitalA,z.capitalB],['CCA avant vente',z.ccaA,z.ccaB],['Sortie nette',z.moneyA,z.moneyB],['Gain personnel',z.gainA,z.gainB]].map(([l,u,v])=>'<tr><td>'+l+'</td><td>'+cash(u)+'</td><td>'+cash(v)+'</td></tr>').join(''))}
 <p class="sub">Les avances suivent la clé de financement des CCA. Les autres flux nets, impôts du foyer compris, suivent les parts sociales.</p></details>`)}
 </div>
 <section class="box" id="scYearBox"><div class="between"><div><h2>Résultat avant IS, hors vente</h2><p class="sub">Choisis une barre pour suivre le résultat et les avances d’une année.</p></div>
 <select aria-label="Année comptable" class="select" id="scYearPick">${series.map(v=>`<option value="${v.n}" ${v.n===a?'selected':''}>An ${v.n} · ${start+v.n-1}</option>`).join('')}</select></div>
 <div class="scChart">${bars}</div><p class="note">Année ${a} · Résultat <b>${signed(y.result)}</b> · IS <b>${cash(y.is)}</b> · Avances <b>${cash(y.deposit)}</b></p>
 <div class="rgPair"><div><h3>Résultat fiscal</h3>${money('Loyers',y.rent)+money('Charges du bien',-y.operating)+money('Frais SCI et frais initiaux',-y.expenses-y.upfront)+money('Intérêts et assurance',-y.interest-y.insurance)+money('Amortissements',-y.amort)+money('Résultat avant reports',y.result,true)+money('Déficits imputés',-y.used)+money('Bénéfice imposable',y.base)+money('IS de l’année',y.is,true)+money('Déficits à reporter',y.pool)}</div>
 <div><h3>Comptes courants et versements</h3>${money('CCA à l’ouverture',y.cca-y.deposit+y.repay)+money('Avances des associés',y.deposit)+money('Remboursements',-y.repay)+money('CCA à la clôture',y.cca,true)+money('Dont associé A · '+pct(x.ccaShare,1),y.ccaA)+money('Dont associé B · '+pct(100-x.ccaShare,1),y.ccaB)+money('Dividendes bruts',y.div)+money('Impôts sur dividendes',-y.divTax)+money('Trésorerie libre en SCI',y.cash,true)+money('Réserve d’entretien',y.reserve)}</div></div>
 <h3>Amortissements par composants · an ${a}</h3>
 <div class="scStrip">${vals.map((v,i)=>`<i style="flex:${v};background:${colors[i]}"></i>`).join('')}</div>
 ${dep}
 <p class="sub">Prix, agence et notaire représentent ${cash(c.basis)}. Le terrain est exclu des dotations. Valeur nette comptable avec travaux en fin d’année ${a} · <b>${cash(y.vnc)}</b>.</p>
 <details><summary>Journal des ${yearsLabel(n)} de détention</summary>${annual}</details>${btn('sc-csv','Exporter les deux stratégies en CSV','download','link')}
 </section>
 <section class="box"><details class="rgMethod"><summary>Hypothèses, limites et textes de référence</summary>
 <p>Deux associés d’un seul foyer, détenant ${pct(x.share,1)} et ${pct(100-x.share,1)} du capital. CCA non rémunérés. Location nue, année pleine, mise en service en janvier, sans TVA. Pas de cession de parts ni de refinancement. Les excédents et les remboursements reçus restent disponibles sans intérêts.</p>
 <p>Les travaux initiaux sont immobilisés. Pour les travaux suivants, la fraction déclarée déductible dans le projet est passée en charges, le reste est amorti sur ${yearsLabel(x.workLife)}. Valide les durées, le terrain, les travaux et le traitement des frais avec le professionnel chargé des comptes. Les appels de copropriété sont modélisés au coût net. Les déficits IS restent dans la société.</p>
 <p>${x.reduced?'IS réduit de '+pct(x.low)+' jusqu’à '+eur(x.limit)+' sous conditions, puis ':''}IS normal de ${pct(x.high)}. ${x.bar?'Barème du foyer avec abattement supposé de 40 % et CSG déductible dans la limite de 6,8 points. Les autres placements ne sont pas simulés.':'PFU de '+pct(x.pfu)+' sur distributions.'} Frais de liquidation supposés déductibles à ${pct(x.closeDed,1)} sur l’exercice de vente. Ne retiens que les frais engagés par la SCI et imputables à cet exercice. Droit de ${pct(x.split)} sur le boni en cas de partage. Les prix de revente suivent le projet, l’impôt de cession saisi en direct ne s’applique pas à la SCI.</p>
 <p><a href="https://entreprendre.service-public.gouv.fr/vosdroits/F31447" target="_blank" rel="noopener">Expert-comptable</a> · <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006444320/" target="_blank" rel="noopener">Article 1856</a> · <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F23575" target="_blank" rel="noopener">IS</a> · <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F33162" target="_blank" rel="noopener">Plus-values</a> · <a href="https://entreprendre.service-public.gouv.fr/actualites/A18796" target="_blank" rel="noopener">PFU</a> · <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F23744" target="_blank" rel="noopener">Liquidation</a></p></details></section>
 ${patrimoinePanel(undefined,c)}
 </div>`
}
