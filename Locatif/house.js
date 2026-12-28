function houseControls(){
 const h=p.house,on=h?.active,stages=h?Object.keys(h.stages).map(Number):[],start=p.plan?.start||2026;
 return `<section class="box hhMode">${familyBanner()}<div class="between"><div><h2>${on?'Barème du foyer':'TMI manuelle'}</h2><p class="sub">${on?'Impôt calculé avec et sans le bien · barème 2026 figé':'Pour tenir compte des revenus et des enfants, choisis le barème du foyer.'}</p></div>
 <div class="hhSwitch">${on?btn('hhOff','Revenir à la TMI manuelle','','btn'):btn(h?'hhOn':'hhEdit:1',h?'Réactiver le barème':'Simuler mon foyer','settings','btn primary')}</div></div>
 ${on?`<div class="hhStages">${stages.map((k,i)=>{const a=h.stages[k],end=Math.min(r.horizon,(stages[i+1]||51)-1);return `<button data-act="hhEdit:${k}"><small>${start+k-1}${k>r.horizon?' · hors détention':end>k?' – '+(start+end-1):''} ✎</small><b>${eur(a.income)} · ${a.kids} enfant${a.kids>1?'s':''}</b><span>${a.joint?'Couple':'Déclaration individuelle'} · ${E.incomeTax(a.income,a).parts} parts · ${tlPct(a.growth)}/an · ${a.provisional?'RFR à confirmer':'Imposable'}</span></button>`}).join('')}${btn('hhAdd','+ Nouvelle période','','tlchip')}</div>`:''}
 <details><summary>Hypothèses et limites du barème</summary><p>France métropolitaine, revenus ordinaires au barème 2026 sur les revenus 2025, seuils constants. Enfants à charge exclusive ou principale, sans majoration particulière. Les deux premiers ajoutent une demi-part chacun, puis chaque enfant ajoute une part. Avantage plafonné à 1 807 € par demi-part supplémentaire. La décote est intégrée.</p><p>Hors parent isolé, garde alternée, invalidité, réductions et crédits, seuil de recouvrement, contributions sur les hauts revenus et autres particularités. Aucun calcul de rattachement automatique. Les autres revenus fonciers sont agrégés si tu actives cette option dans Foncier du foyer. Une baisse de revenu sous zéro ne génère pas de report de déficit global. Calcul continu sans arrondis fiscaux intermédiaires.</p><p><a target="_blank" rel="noopener" href="https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mon-impot-sur-le-revenu/loi-de-finances-2026-ce-qui-change-pour-les-particuliers">Barème de référence</a> · <a target="_blank" rel="noopener" href="https://bofip.impots.gouv.fr/bofip/2495-PGP.html/identifiant=BOI-IR-LIQ-20-20-30-20260407">Décote au BOFiP</a></p></details></section>`;
}
function houseRead(y){
 if(!y.family)return '';
 const {s,before:b,after:a,delta}=y.family;
 const row=(name,key)=>`<tr><th>${name}</th><td>${cash(b[key])}</td><td>${cash(a[key])}</td></tr>`;
 return `<section class="box hhRead"><div class="between"><h2>Que coûte ce bien en impôts ?</h2>${yrMenu()}</div>
 <div class="hhFigures"><div>Revenu hors projet<b>${eur(s.income)}</b></div><div>Parts fiscales<b>${a.parts} parts</b></div><div>Tranche avant → après<b>${tlPct(b.rate)} → ${tlPct(a.rate)}</b></div><div>Effet fiscal annuel<b>${signed(y.tax)}</b></div></div>
 <div class="hhEquation">IR du foyer avec le bien <b>${cash(a.net)}</b> − IR sans le bien <b>${cash(b.net)}</b> = <strong>${signed(delta)}</strong>. Les prélèvements sociaux ajoutent <b>${cash(y.social)}</b>.</div>
 <p class="note">${a.cap>.005||b.cap>.005?'Le plafonnement limite l’avantage des enfants. La tranche affichée tient compte du plafond. ':''}${abs(a.rebate-b.rebate)>.005?'La décote varie de '+signed(a.rebate-b.rebate)+' avec le bien. ':''}${a.rate!==b.rate?'Une tranche est franchie. Seule la fraction concernée change de taux, avant plafonnement et décote. ':''}La tranche affichée ne suffit pas toujours à retrouver le supplément d’impôt.</p>
 <details><summary>Vérifier le calcul du foyer · année ${year}</summary><div class="scroll"><table><thead><tr><th>Impôt annuel</th><th>Sans le bien</th><th>Avec le bien</th></tr></thead><tbody>${row('Revenu imposable','income')+row('Barème avec les parts','raw')+row('Plafonnement ajouté','cap')+row('Impôt brut','gross')+row('Décote à retrancher','rebate')+row('IR avant réductions','net')}</tbody></table></div><p>Variation de la base IR du projet · ${signed(y.baseIR)}. La base du foyer est limitée à zéro.</p></details>
 ${btn('hhEdit:'+year,'Modifier le foyer à partir de cette année','edit','link')}</section>`;
}
function houseCompare(){
 const real=studyProjection({...p,regime:'reel'}),micro=studyProjection({...p,regime:'micro'}),over=micro.years.find(a=>a.regime!=='micro');
 if(over)return box('Régimes sur la durée de détention','<p class="note">Le plafond du micro-foncier est dépassé en année '+over.year+'. Une comparaison sur toute la durée au micro seul serait trompeuse.</p>');
 const gap=micro.totalTax-real.totalTax;
 return box('Quel régime sur '+yearsLabel(r.horizon)+' ?',chartRows([['Réel',real.totalTax,'#157565'],['Micro-foncier',micro.totalTax,'#6886ad']])+`<p class="note">${abs(gap)<.005?'Les deux projections sont équivalentes.':(gap>0?'Le réel':'Le micro-foncier')+' réduit la fiscalité estimée de '+cash(abs(gap))+' sur la durée de détention.'} Deux scénarios à régime constant, sous réserve d’éligibilité. Hors impôt à la revente et hors changement de régime en cours de détention.</p>`);
}
function hhDraft(){
 const form=$('hhForm');if(!form?.checkValidity())return null;
 const n=+$('hhStart').value,s={income:+$('hhIncome').value,kids:+$('hhKids').value,joint:$('hhJoint').value==='yes',growth:+$('hhGrowth').value};
 const init=p.house?E.profile(p.house,n):null;
 if(init?.provisional&&s.income===+init.income.toFixed(2)&&!$('hhConfirmed').checked)s.provisional=true;
 const stages={...p.house?.stages,[n]:s};
 if($('hhScope').checked){
  for(const k of Object.keys(stages).map(Number).filter(k=>k>n)){
   const income=s.income*(1+s.growth/100)**(k-n);
   if(!Number.isFinite(income)||income>1e8)return null;
   stages[k]={...stages[k],income,growth:s.growth,provisional:!!s.provisional};
  }
 }
 return E.household({active:true,stages});
}
function hhPreview(){
 const h=hhDraft();if(!h){$('hhPreview').textContent='Complète les champs pour voir la projection.';return}
 const n=+$('hhStart').value;
 const a=studyProjection({...p,preset:undefined,house:h});
 const y=a.years[n-1];
 const preview=y?`<b>Année ${n} · ${y.family.after.parts} parts · tranche de ${tlPct(y.tmi)}</b><p>Impôts liés au bien cette année · ${cash(y.tax)}</p>`:`<b>Année ${n} · après la vente</b><p>Cette période est conservée pour une détention plus longue. Elle ne modifie pas le cumul actuel.</p>`;
 $('hhPreview').innerHTML=preview+`<p>Sur ${yearsLabel(r.horizon)} · <strong>${cash(a.totalTax)}</strong> (${signed(a.totalTax-r.totalTax)} par rapport au projet actuel).</p>`;
}
function hhFill(n){
 const s=p.house?E.profile(p.house,n):null;
 $('hhIncome').value=s?+s.income.toFixed(2):'';$('hhKids').value=s?.kids??3;$('hhJoint').value=s?.joint===false?'no':'yes';$('hhGrowth').value=s?.growth??0;
 $('hhConfirmed').checked=false;$('hhConfirmed').parentElement.hidden=!s?.provisional;
 hhPreview();
}
function houseAction(k,v){
 const h=p.house;
 function apply(next,n=year){
  if(k==='hhSave'||k==='hhDelete'){if(p.preset)p.priorProfile=p.preset;delete p.preset;}
  p.house=E.household(next);year=Math.min(n,r.horizon);demoTax=false;if($('dialog').open)$('dialog').close();render();save();toast(next.active?'Barème du foyer appliqué':'TMI manuelles rétablies');
 }
 if(k==='hhOff'||k==='hhOn')return apply({...h,active:k==='hhOn'});
 if(k==='hhSave'){if(!$('hhForm').reportValidity())return;const draft=hhDraft();if(!draft)return toast('Revenu projeté hors limites. Vérifie le taux de progression.');return apply(draft,+$('hhStart').value)}
 if(k==='hhDelete'){const q=clone(h);delete q.stages[v];return apply(q,+v)}
 const add=k==='hhAdd',existing=h&&h.stages[v],start=p.plan?.start||2026;
 const options=add?r.years.map(a=>a.year).filter(i=>!h.stages[i]):[+v];
 if(!options.length)return toast('Toutes les années ont déjà une période. Sélectionne celle à modifier.');
 const first=add?(options.find(i=>i>=Math.max(2,year))||options[0]):+v;
 show(add?'Nouvelle période fiscale':h?'Mon foyer · année '+first:'Simuler mon foyer',`<form id="hhForm"><p>${p.preset?'Une modification manuelle conserve les périodes actuelles et désactive la mise à jour automatique des âges. ':''}Cette situation vaut jusqu’à la prochaine période définie. Elle remplace la TMI manuelle sans effacer tes taux.</p>
 <div class="hhInputs"><label>À partir de<select id="hhStart" ${add?'':'disabled'}>${options.map(n=>`<option value="${n}" ${n===first?'selected':''}>An ${n} · ${start+n-1}</option>`).join('')}</select></label>
 <label>Déclaration<select id="hhJoint"><option value="yes">Commune · couple</option><option value="no">Individuelle</option></select></label>
 <label>Enfants à charge<input type="number" id="hhKids" min="0" max="15" step="1" required></label>
 <label>Évolution du revenu (% / an)<input type="number" id="hhGrowth" min="-100" max="25" step="any" required></label>
 <label>Revenu net imposable annuel hors projet (€)<input type="number" id="hhIncome" min="0" max="100000000" step="any" required placeholder="À renseigner"></label></div>
 <p class="note">Indique le revenu imposable du foyer après abattements, hors ce logement. Écarte les revenus soumis à un taux forfaitaire. Vérifie le type de déclaration et les enfants rattachés. Les seuils restent fixes. Si tu enregistres ce projet, son export JSON contiendra les revenus saisis.</p>
 <label class="ag19"><input id="hhConfirmed" type="checkbox"> Je confirme que ce montant correspond au revenu net imposable hors projet.</label>
 <label class="ag19"><input id="hhScope" type="checkbox"> Appliquer ce revenu et son évolution aux périodes suivantes, en gardant les dates et les enfants.</label>
 <div id="hhPreview"  aria-live="polite"></div><div class="tlband">${btn('hhSave','Appliquer le barème','check','btn primary')}${existing&&first>1?btn('hhDelete:'+first,'Retirer cette période','','link'):''}</div></form>`);
 $('hhForm').onsubmit=e=>{e.preventDefault();houseAction('hhSave')};
 $('hhForm').oninput=e=>e.target.id==='hhStart'?hhFill(+e.target.value):hhPreview();hhFill(first);
}
