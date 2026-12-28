const tlPct=n=>num(n,Number.isInteger(n)?0:2)+' %';
let tlUndo=null;
function tlBands(){
 const runs=[];
 for(const a of r.years){
  if(runs.at(-1)?.t===a.tmi)runs.at(-1).end=a.year;
  else runs.push({start:a.year,end:a.year,t:a.tmi});
 }
 return runs.map(x=>`<button data-act="tlJump:${x.start}" class="tlchip ${x.t!==p.tmi?'diff':''}">An ${x.start}${x.end>x.start?'–'+x.end:''} · <b>${tlPct(x.t)}</b></button>`).join('');
}
function taxHead(){
 if(r.errors.length)return notice('Vérifie les paramètres pour afficher le cumul.','caution')+btn('go:timeline','Ouvrir la frise');
 const ref=studyProjection({...p,preset:undefined,house:undefined,plan:undefined,rules:{...p.rules,bracket:0}}),delta=r.totalTax-ref.totalTax,ir=r.years.reduce((s,a)=>s+a.ir,0);
 return `<div class="tlhead"><div><span>Impôts cumulés sur ${yearsLabel(r.horizon)}</span><strong>${cash(r.totalTax)}</strong><small>Location · économies fiscales incluses, hors vente</small></div>
 <div><span>Impôt sur le revenu</span><b>${cash(ir)}</b><span>Prélèvements sociaux</span><b>${cash(r.totalTax-ir)}</b></div>
 <div><span>Écart avec une TMI fixe de ${tlPct(p.tmi)}</span><strong>${ref.errors.length?'—':signed(delta)}</strong><small>${ref.errors.length?'Taux de référence incompatible avec les prélèvements.':'Versement moyen sur '+yearsLabel(r.budgetYears)+' de prêt · '+cash(r.mean)+'/mois ('+signed(r.mean-ref.mean)+')'}</small></div></div>
 <div class="holdSplit" id="taxSplit">
 <span>${r.horizon<r.term?'Avant la vente':'Pendant le prêt'} · <b>${cash(r.loanTax)}</b></span>
 ${r.horizon>r.term?`<span>Après le prêt · <b class="hl">${cash(r.afterLoanTax)}</b></span>`:''}
 ${r.houseAfter!==null?`<span>IR du foyer sans le bien · <b>${cash(r.houseBefore)}</b></span><span>IR avec le bien · <b>${cash(r.houseAfter)}</b></span>`:''}
 <p>${r.houseAfter!==null?'L’écart entre les deux montants d’IR correspond à la part liée au bien, avant réductions et crédits. ':''}Taxe foncière nette déjà comptée dans les charges · ${cash(r.landTax)}. La fiscalité de la vente est détaillée dans Revente.${r.horizon>r.term?' Les arrondis peuvent expliquer un centime d’écart.':''}</p></div>
 <div class="tlband">${tlBands()}${view==='tax'?btn('go:timeline','Modifier la frise','calendar','link'):btn('go:tax','Détail fiscal','receipt','link')}</div>`;
}
function timelinePage(){
 const t=E.plan(p.plan),rows=r.years,y=rows[year-1],end=r.horizon;
 if(!y||r.errors.length)return notice('Vérifie le prêt et les hypothèses pour afficher la frise.','caution')+btn('tlReset','Effacer les taux personnalisés')+btn('go:tax','Fiscalité');
 const ref=studyProjection({...p,preset:undefined,house:undefined,plan:undefined,rules:{...p.rules,bracket:0}}),amt=a=>a.regime==='micro'?a.rent*.7:a.real;
 const date=i=>t.start+i-1;
 const labels=['Année','Événements','TMI','Loyers / an','Intérêts'+(p.mode==='offer'?' + ass.':''),'Résultat¹','Impôts / an','Effort / mois','Capital dû'];
 const metrics=[a=>a.rent,a=>a.interest,amt,a=>a.tax,a=>a.monthlyEffort,a=>a.balance];
 const peaks=metrics.map(fn=>Math.max(1,...rows.map(a=>abs(fn(a)))));
 const cells=rows.map(a=>{
  const i=a.year,ev=[t.events[i],a.family&&p.house.stages[i]?(p.preset&&a.year>1?'Sortie du foyer · ':'')+a.family.after.parts+' parts':''].filter(Boolean).join(' · '),note=[ev,a.extra?'Travaux '+eur(a.extra):'',i===1?'Achat':'',i===r.term?'Fin du prêt':'',i===end?'Revente':''].filter(Boolean).join(' · ');
  return `<button class="tlcol ${a.tmi!==p.tmi?'diff':''} ${year===i?'sel':''}" data-act="tlYear:${i}" aria-pressed="${year===i}" title="${safe(date(i)+' · '+note+' · TMI '+tlPct(a.tmi)+' · Impôts '+cash(a.tax))}">
  <span><b>${i}</b><small>${date(i)}</small></span><span class="tlmark">${note?'◆':'·'}</span><span class="tlrate" style="font-size:${a.tmi%1?9:11}px">${tlPct(a.tmi).replace(' ','')}</span>
  ${metrics.map((fn,j)=>`<span class="tlbar" aria-label="${labels[j+3]} ${cash(fn(a))}" title="${labels[j+3]} · ${cash(fn(a))}"><i style="height:${abs(fn(a))*29/peaks[j]}px;background:${fn(a)<0?'#d57c42':['#91b6b1','#d2a554','#7198c4','#24665f','#8876b0','#537e8b'][j]}"></i></span>`).join('')}</button>`;
 }).join('');
 const events=rows.filter(a=>t.events[a.year]||(a.family&&p.house.stages[a.year])||a.extra||a.year===1||a.year===end||a.year===r.term).map(a=>`<button class="tlchip" data-act="tlYear:${a.year}"><b>${date(a.year)}</b> · ${safe([a.year===1?'Achat':'',t.events[a.year],a.family&&p.house.stages[a.year]?(p.preset&&a.year>1?'Sortie du foyer · ':'')+a.family.after.parts+' parts':'',a.extra?'Travaux '+eur(a.extra):'',a.year===r.term?'Fin du prêt':'',a.year===end?'Revente':''].filter(Boolean).join(' · '))}</button>`).join('');
 const opts=rows.map(a=>`<option value="${a.year}" ${year===a.year?'selected':''}>An ${a.year} · ${date(a.year)}</option>`).join('');
 return `<div id="tlRoot">${taxHead()}<div class="vEventsEdit"><b>Planifier un changement</b>${btn('hhAdd','Revenus ou foyer','calendar')+btn('advanced','Travaux ou autre location','home')+btn('v3Resume','Voir l’année en 3D','cube','btn primary')}</div>${houseControls()}
 <section class="box tlmain"><div class="tltools"><h2>De l’achat à la revente</h2><label>Première année <input id="tlStart" type="number" min="1900" max="2200" required value="${t.start}"></label>${btn('tlDate','Dater la frise','','tlchip')}
 <select aria-label="Année à modifier" id="tlSelect">${opts}</select></div>
 <div id="tlScroll"><div class="tlgrid" style="--n:${end}"><div class="tlaxis">${labels.map(l=>'<span>'+l+'</span>').join('')}</div>${cells}</div></div>
 <div class="tlband">${events}</div>
 <p class="note">Choisis une colonne pour modifier l’année. Chaque ligne a sa propre échelle. L’orange indique une valeur négative. ¹ Résultat avant reports. Les années correspondent à 12 mois de location, y compris après le prêt.</p>
 <div class="tledit"><div><h2>${date(year)} · Année ${year}</h2><div class="tlinputs">
 <label>Événement personnel<input maxlength="90" id="tlNote" placeholder="Ex. Fin de rattachement fiscal" value="${safe(t.events[year]||'')}"></label>
 ${y.family?'<label hidden>':'<label>'}TMI (%)<input id="tlRate" type="number" min="0" max="${100-p.social}" step="any" value="${y.tmi}" required></label>
 <label ${y.family?'hidden':''}>Appliquer la TMI<select id="tlScope"><option value="one">Cette année seulement</option><option value="end">Jusqu’à la vente</option>${year<=r.term&&r.term<end?'<option value="loan">Jusqu’à la fin du crédit</option>':''}<option value="range">Jusqu’à une année…</option><option value="note" ${y.family?'selected':''}>Événement seul</option></select></label>
 <label id="tlUntilLabel" hidden>Dernière année incluse<select id="tlUntil">${rows.slice(year-1).map(a=>`<option value="${a.year}">${date(a.year)} · An ${a.year}</option>`).join('')}</select></label></div>
 <div class="tlband">${y.family?btn('hhEdit:'+year,'Modifier le foyer','settings','btn'):[0,11,30,41,45].map(n=>btn('tlRate:'+n,n+' %','','tlchip')).join('')}${btn('tlApply','Enregistrer','check','btn primary')}</div>
 <p id="tlPreview" role="status"></p><div class="tlband">${y.family?'':btn('tlClear','TMI de référence sur la période','','link')}${tlUndo?.p===p?btn('tlUndo','Annuler la dernière modification','','link'):''}</div></div>
 <div class="tlread"><h3>Année ${year} · TMI ${tlPct(y.tmi)}</h3>
 ${y.family?line('Revenu hors projet',eur(y.family.s.income))+line('Enfants · parts',y.family.s.kids+' · '+y.family.after.parts):''}${line('Loyers encaissés',cash(y.rent))+line('Intérêts'+(p.mode==='offer'?' et assurance':''),cash(y.interest))+line('Résultat avant reports',cash(amt(y)))+line('Impôts annuels',cash(y.tax),true)+line('Écart avec '+tlPct(p.tmi),ref.errors.length?'—':signed(y.tax-ref.years[year-1].tax))+line('Effort mensuel moyen',cash(y.monthlyEffort))+line('Capital restant dû',cash(y.balance))}
 ${btn('go:tax','Comprendre ces impôts','receipt','link')}</div></div>
 ${y.family?'<p class="note">La TMI affichée est celle du barème avec le bien, compte tenu du plafonnement. Le calcul suit le dernier profil défini, y compris au-delà du prêt. Les événements personnels restent des annotations.</p>':`<p class="note">Les événements sont des repères. Tu choisis la TMI selon les revenus et la composition de ton foyer. Les prélèvements sociaux gardent leur propre taux. Après le prêt, la dernière TMI du crédit sert de référence aux années sans taux explicite. Lorsque la TMI diffère du taux de référence, la simulation applique cette TMI seule, sans la seconde tranche optionnelle. Changer la première année décale les dates et conserve les numéros d’année.</p>`}
 ${y.family?'':btn('tlReset','Rétablir la TMI de référence sur toute la frise','','link')}</section></div>`;
}
function alignTimeline(){
 const sc=$('tlScroll'),sel=sc?.querySelector('.sel');
 if(sc&&sel)sc.scrollLeft+=sel.getBoundingClientRect().left-sc.getBoundingClientRect().left-sc.clientWidth/2;
 tlPreview();
}
function tlDraft(clear=false){
 const t=E.plan(p.plan),scope=$('tlScope').value,limit=scope==='range'?+$('tlUntil').value:scope==='end'?r.horizon:scope==='loan'?r.term:year;
 if(!$('tlStart').checkValidity()||(!clear&&scope!=='note'&&!$('tlRate').checkValidity()))return null;
 t.start=+$('tlStart').value;
 if(!clear){const note=$('tlNote').value.trim();if(note)t.events[year]=note;else delete t.events[year]}
 if(scope!=='note')for(let i=year;i<=limit;i++){
  if(clear||+$('tlRate').value===p.tmi){if(i>r.term&&t.rates[r.term]!=null)t.rates[i]=p.tmi;else delete t.rates[i]}else t.rates[i]=+$('tlRate').value;
 }
 return t;
}
function tlPreview(){
 if(!$('tlScope'))return;
 const scope=$('tlScope').value;
 $('tlUntilLabel').hidden=scope!=='range';$('tlRate').disabled=scope==='note';
 const t=tlDraft(),a=t&&studyProjection({...p,plan:t});
 $('tlPreview').textContent=p.house?.active?'Le barème détermine le taux. Enregistrer conserve ton événement.':a?'Après enregistrement · '+cash(a.totalTax)+' d’impôts cumulés ('+signed(a.totalTax-r.totalTax)+'). Seul le taux est recopié.':'Vérifie le taux et l’année de départ.';
}
document.addEventListener('input',e=>{if(['tlNote','tlRate','tlScope','tlStart','tlUntil'].includes(e.target.id))tlPreview()});
function timelineAction(k,v){
 if(k==='tlJump'){year=+v;go('timeline');return}
 if(k==='tlYear'){year=+v;render();if(window.innerWidth<=760)document.querySelector('.tledit')?.scrollIntoView({block:'start'});return}
 if(k==='tlRate'){$('tlRate').value=v;if($('tlScope').value==='note')$('tlScope').value='one';tlPreview();return}
 function commit(t,undo=false){
  tlUndo=undo?null:{p,old:E.plan(p.plan)};p.plan=t;render();save();toast(undo?'Modification annulée':'Frise enregistrée');
 }
 if(k==='tlUndo'&&tlUndo?.p===p)return commit(tlUndo.old,true);
 if(k==='tlReset')return confirmDo('Rétablir la TMI de référence ?','Les taux personnalisés seront retirés. Les événements resteront sur la frise.','Rétablir',()=>commit({...E.plan(p.plan),rates:{}}));
 if(k==='tlDate'){
  if(!$('tlStart').reportValidity())return;
  return commit({...E.plan(p.plan),start:+$('tlStart').value})
 }
 if(k==='tlClear'&&$('tlScope').value==='note')return toast('Choisis une période pour rétablir le taux.');
 const t=tlDraft(k==='tlClear');
 if(!t){if($('tlStart').reportValidity())$('tlRate').reportValidity();return}
 commit(t);
}
