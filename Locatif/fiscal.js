let demoTax=false,demoYear=14;
function fiscalView(){
 if(r.errors.length)return '';
 const data=demoTax?E.run({...E.base,rules:E.rules(),rent:630}):r;
 const n=demoTax?demoYear:year,rows=data.years.map(a=>{
  const micro=a.regime==='micro',cost=micro?a.rent*.3:a.deductible+a.bank+20;
  return {...a,micro,cost,loan:micro?0:a.interest,cover:micro?0:a.insurance,result:micro?a.rent*.7:a.real};
 });
 const y=rows[n-1],prev=rows[n-2],first=rows[0],last=rows.at(-1),N=rows.length;
 const plus=a=>a.result>=.005,neg=a=>a.result<=-.005;
 const flips=rows.filter((a,i)=>i&&plus(a)&&!plus(rows[i-1])&&rows.slice(0,i).some(neg));
 const pivot=flips[0],hasMicro=rows.some(a=>a.micro),onlyMicro=rows.every(a=>a.micro);
 const title=onlyMicro?'Le forfait remplace les charges réelles':pivot?'Passage au bénéfice en année '+pivot.year:rows.every(plus)?'Bénéfice dès la première année':rows.every(neg)?'Déficit pendant toute la détention':rows.some(neg)?'Des années en déficit':'Aucune année en déficit';
 const signed=v=>(v>=.005?'+':'')+cash(v);
 const state=a=>neg(a)?'Déficit':plus(a)?'Bénéfice':'Équilibre';
 const peak=Math.max(1,...rows.map(a=>Math.max(a.rent,a.cost+a.loan+a.cover)));
 const high=Math.max(0,...rows.map(a=>Math.max(a.result,a.tax))),low=Math.min(0,...rows.map(a=>Math.min(a.result,a.tax)));
 const top=v=>100-94*v/peak,bot=v=>96-92*(v-low)/Math.max(1,high-low),zero=bot(0);
 function plot(lower){
  const val=a=>lower?a.tax:a.rent,coord=lower?bot:top;
  const points=rows.map((a,i)=>[(i+.5)*100/N,coord(val(a))]);
  const strip=(start,end,color)=>`<i style="bottom:${100-Math.max(start,end)}%;height:${abs(end-start)}%;background:${color}"></i>`;
  return `<div class="fxplot ${lower?'fxbottom':''}" style="--cols:${N};--zero:${lower?zero:100}%">
  ${rows.map((a,i)=>`<button type="button" class="${a.year===n?'chosen':''} ${a===pivot?'pivot':''}" data-act="fx:${a.year}" aria-pressed="${a.year===n}" aria-label="Année ${a.year}, ${lower?state(a)+' '+cash(abs(a.result))+', effet fiscal '+cash(a.tax):'loyers '+cash(a.rent)+', déductions '+cash(a.cost+a.loan+a.cover)}" title="An ${a.year} · ${lower?'Résultat '+signed(a.result)+' · Fiscalité '+signed(a.tax):'Loyers '+cash(a.rent)+' · Déductions '+cash(a.cost+a.loan+a.cover)}">
  ${lower?strip(zero,bot(a.result),neg(a)?'#d47a41':'#16836f'):strip(100,top(a.cost),'#708eaf')+strip(top(a.cost),top(a.cost+a.cover),'#b2a1ce')+strip(top(a.cost+a.cover),top(a.cost+a.cover+a.loan),'#dfab48')}
  ${lower&&(i===0||i===N-1||((i+1)%5===0&&N-i>3))?`<small>${i+1}</small>`:''}</button>`).join('')}
  <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${points.join(' ')}" fill="none" stroke="#163a43" stroke-width="2.6" vector-effect="non-scaling-stroke"/></svg>
  <span class="fxdot" style="left:${points[n-1][0]}%;top:${points[n-1][1]}%"></span><span class="fxzero">0 €</span></div>`;
 }
 const item=(color,name,v)=>`<span><i style="background:${color}"></i>${name} <b>${cash(v)}</b></span>`;
 const jump=(k,label)=>btn('fx:'+k,label,'','fxjump'+(k===n?' active':''));
 let why=y.micro?'Le micro-foncier applique un abattement de 30 % aux loyers. Les intérêts ne se déduisent pas en plus.':neg(y)?'Les déductions dépassent les loyers. Aucun prélèvement social ne s’applique à ce déficit.':plus(y)?'Les loyers dépassent les déductions. Le bénéfice peut être réduit par les déficits reportés avant le calcul des prélèvements sociaux.':'Les loyers couvrent exactement les déductions.';
 if(y.globalLoss>.004)why+=' Le calcul impute '+cash(y.globalLoss)+' au revenu global, sous réserve des conditions fiscales du foyer.';
 if(y.used>.004)why+=' Les reports absorbent '+cash(y.used)+' cette année.';
 if(y.pool>.004)why+=' Il reste '+cash(y.pool)+' à reporter.';
 if(y.csg>.004)why+=' La CSG déductible estimée de '+cash(y.csg)+' réduit la base de l’impôt sur le revenu.';
 if(y.family)why+=' L’impôt du foyer passe de '+cash(y.family.before.net)+' sans le bien à '+cash(y.family.after.net)+' avec le bien, avant réductions et crédits.';
 if(y.tax<-.004)why+=' Le montant négatif représente une économie estimée sur l’impôt du foyer, sans garantie de remboursement.';
 const story=onlyMicro?'Les dépenses réelles peuvent peser sur ton budget même si le résultat fiscal reste positif.':hasMicro?'Le régime change au cours de la détention. Les barres représentent les déductions du régime retenu chaque année.':`Les ${!demoTax&&p.mode==='offer'?'intérêts et l’assurance regroupés passent':'intérêts passent'} de <b>${cash(first.loan)}</b> en année 1 à <b>${cash(last.loan)}</b> en année ${N}. Le capital remboursé ne se déduit pas. À loyers et charges constants, chaque euro d’intérêts en moins augmente le résultat foncier d’un euro.`;
 const change=prev&&prev.regime===y.regime&&abs(y.rent-prev.rent)<.005&&abs(y.cost-prev.cost)<.005&&abs(y.cover-prev.cover)<.005&&prev.loan-y.loan>.005?`À loyer et autres charges inchangés, tu déduis <b>${cash(prev.loan-y.loan)}</b> de moins sur le prêt. Ton résultat passe de <b>${signed(prev.result)}</b> à <b>${signed(y.result)}</b>.`:prev&&prev.regime===y.regime?`Par rapport à l’année ${n-1}, les loyers varient de ${signed(y.rent-prev.rent)} et les déductions de ${signed(y.rent-y.result-prev.rent+prev.result)}. Le résultat varie donc de <b>${signed(y.result-prev.result)}</b>.`:prev?'Le régime change cette année.':'';
 return `<section class="box fx"><div class="between"><h2>Du loyer à l’impôt</h2>${btn('fxDemo:toggle',demoTax?'Revenir à mon projet':'Voir un exemple de bascule','','link')}</div>
 ${demoTax?'<div class="fxsample">Exemple fictif · 140 000 € · loyer de 630 €/mois · prêt sur 25 ans. Ton projet reste inchangé.</div>':''}
 <div class="fxintro"><strong>${title}</strong><p>${story}</p>${pivot?`<p>En année ${pivot.year}, les loyers dépassent les déductions de <b>${cash(pivot.result)}</b> avant reports. ${pivot.tax>.004?'La fiscalité estimée atteint '+cash(pivot.tax)+'.':'L’effet fiscal reste nul ou négatif cette année-là.'}</p>`:''}</div>
 <div class="fxnav">${jump(1,'An 1')}${flips.map(a=>jump(a.year-1,'Avant · '+(a.year-1))+jump(a.year,'Bascule · '+a.year)).join('')}${jump(N,'An '+N)}
 <label>Année <select id="fxYear" aria-label="Année de décomposition fiscale">${rows.map(a=>`<option ${a.year===n?'selected':''}>${a.year}</option>`).join('')}</select></label></div>
 <div class="fxbody"><div class="fxcharts">
 <h3>1 · Ce que tu peux déduire</h3>
 <div class="fxkey">${item('#163a43','Loyers',y.rent)+item('#708eaf',y.micro?'Abattement':'Autres charges',y.cost)+(y.micro?'':item('#dfab48',!demoTax&&p.mode==='offer'?'Intérêts + assurance':'Intérêts',y.loan)+(!demoTax&&p.mode==='offer'?'':item('#b2a1ce','Assurance du prêt',y.cover)))}</div>
 ${plot(false)}
 <h3>2 · Du résultat à la fiscalité</h3>
 <div class="fxkey">${item('#163a43','Effet fiscal',y.tax)}<b>An ${n} · ${signed(y.result)} avant reports</b><span><i style="background:#d47a41"></i>Déficit</span><span><i style="background:#16836f"></i>Bénéfice</span></div>
 ${plot(true)}<p class="sub">Années de détention · Choisis une barre pour lire les montants annuels. Chaque graphique a sa propre échelle.</p></div>
 <div class="fxdetail"><strong>Année ${n} · ${y.micro?'Micro-foncier':'Régime réel'} · TMI ${tlPct(y.tmi)}</strong>${!y.family&&prev&&prev.tmi!==y.tmi?`<p>Ta TMI passe de ${tlPct(prev.tmi)} à ${tlPct(y.tmi)}. À résultat identique, la variation d’impôt sur le revenu par rapport à la TMI de référence est de <b>${signed(y.ir-studyProjection({...p,plan:undefined}).years[n-1].ir)}</b>. Le taux des prélèvements sociaux reste inchangé.</p>`:''}
 ${line('Loyers encaissés',cash(y.rent))+line(y.micro?'Abattement':'Total déductible',cash(y.result-y.rent))+line(state(y)+' avant reports',signed(y.result),true)}
 <p>${change}</p><p>${why}</p>
 ${line('Variation de base sociale',cash(y.taxable))+line('Variation de la base IR',cash(y.baseIR))+line('Impôt sur le revenu',cash(y.ir))+line('Prélèvements sociaux',cash(y.social))+line(y.tax<-.004?'Économie estimée':'Impôt estimé',cash(abs(y.tax)),true)}
 </div></div>
 <details><summary>Pourquoi la pente peut-elle changer à zéro ?</summary><p>Au réel, un déficit imputable peut réduire l’impôt du foyer. Une fois les reports épuisés, un bénéfice peut déclencher à la fois l’impôt sur le revenu et les prélèvements sociaux. Le premier bénéfice et le premier impôt positif peuvent donc tomber sur deux années différentes.</p><p>Exemple à 11 % d’impôt et 17,2 % de prélèvements, hors CSG déductible et reports. Passer de −100 € à 0 € fait perdre 11 € d’économie si tout le déficit est imputable. Passer de 0 € à +100 € ajoute 28,20 € de fiscalité.</p><p>Les autres biens sont inclus si tu actives le calcul du foyer. L’imputation dépend des autres revenus fonciers, de la nature des dépenses, des plafonds et du maintien en location.</p></details></section>`;
}
function pickFiscal(k,focus){
 if(demoTax)demoYear=k;else year=k;
 if(view==='dash')updateYear();else {$('live').innerHTML=taxResult();$('taxHead').innerHTML=taxHead()}
 if(focus==='menu')$('fxYear')?.focus({preventScroll:true});
 else if(focus)document.querySelector(focus)?.focus({preventScroll:true});
}
