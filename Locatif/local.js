function familyBanner(){
 const c=p.preset;
 if(!c&&p.priorProfile)return `<div class="family19">Périodes personnalisées · les dates sont fixées en années de détention. ${btn('localFamily','Reprendre le profil automatique','settings','link')}</div>`;
 if(!c)return `<div class="localOld">${btn('localFamily','Charger le profil familial 2026','settings','link')}</div>`;
 const dates=c.ages.map(a=>2026+c.exit-a);
 return `<div class="family19"><div class="between"><div><b>Couple marié · 3 enfants · avis 2026</b><p>RFR sur les revenus 2025 · <b>${eur(c.rfr)}</b> · ${c.net==null?'revenu imposable à confirmer':'revenu imposable de départ '+cash(c.net)}</p></div>${btn('localFamily','Modifier le profil','edit','btn')}</div>
 <div class="ages19">${dates.map((v,i)=>`<span><b>${c.ages[i]} ans</b> en 2026 · sortie en <b>${v}</b></span>`).join('')}</div>
 <p>Sortie dès l’année des ${c.exit} ans. ${c.net===null?'Calcul provisoire sur le RFR. Vérifie la ligne « Revenu imposable » de ton avis.':'Évolution annuelle du revenu · '+tlPct(c.growth)+'.'} ${p.house.active?'':'Le mode TMI manuelle est actif.'}</p></div>`;
}
function localAction(k){
 if(k==='localCopy'){
  const copy=duplicate(d,'Profil 2026');copy.p=E.personal(copy.p);delete copy.deal;return add(copy,'tax')
 }
 if(k==='localFamily'){
  const c=E.preset(p.preset||p.priorProfile);
  show('Mon foyer · avis 2026',`<form id="fam19"><div class="hhInputs">
   <label>RFR 2025 (€)<input id="rfr19" required type="number" step=".01" min="0" max="100000000" value="${c.rfr}"></label>
   <label>Évolution annuelle (%)<input id="growth19" required type="number" step="any" min="-100" max="25" value="${c.growth}"></label>
   <label>Revenu net imposable hors projet (€)<input id="net19" type="number" step=".01" min="0" max="100000000" placeholder="À défaut, estimation sur le RFR" value="${c.net??''}"></label></div>
  <p class="note">Avis 2026 sur les revenus de 2025. Le revenu fiscal de référence peut inclure des sommes qui ne passent pas au barème. Le montant imposable, s’il est renseigné, est utilisé en priorité dès la première année du prêt.</p>
  <div class="hhInputs">${c.ages.map((a,i)=>`<label>Enfant ${i+1} · âge en 2026<input class="age19" required type="number" min="0" max="40" value="${a}"></label>`).join('')}<label>Sortie à l’âge de<input id="exit19" required type="number" min="1" max="40" value="${c.exit}"></label></div>
  <p class="note">Appliquer remplace les périodes fiscales de cette étude et active la déclaration commune. Les notes de la frise sont conservées. Les âges et montants sont inclus dans le JSON du projet.</p>
  <div class="tlband">${btn('localApply','Appliquer au foyer','check','btn primary')}${btn('close','Annuler','','link')}</div></form>`);
  $('fam19').onsubmit=e=>{e.preventDefault();localAction('localApply')};return;
 }
 if(k==='localApply'){
  if(!$('fam19').reportValidity())return;
  p.preset=E.preset({rfr:+$('rfr19').value,net:$('net19').value===''?null:+$('net19').value,growth:+$('growth19').value,ages:all('.age19').map(a=>+a.value),exit:+$('exit19').value});
  delete p.priorProfile;p.house={active:true};$('dialog').close();render();save();return
 }
}
function feeDetails(){
 const f=E.charges(p);
 return `<div class="lines">${line('Assiette de la vente',cash(f.amount))+line('Département',cash(f.dept))+line('Commune · 1,20 %',cash(f.town))+line('État · 2,37 % du droit départemental',cash(f.state))+line('Sécurité immobilière · 0,10 %',cash(f.csi))+line('Émoluments de vente TTC',cash(f.fees))+line('Formalités et débours estimés',cash(f.formalities))+line('Estimation totale',cash(f.total),true)}</div>`;
}
function deedBox(){
 const c=E.deed(p.deed||{auto:false});
 return `<div class="deed19"><div class="between"><h3>Frais de notaire</h3><b id="deedTotal">${cash(p.notary)}</b></div>
 <div class="hhInputs"><label>Département${choice('Département',E.areas,c.area,'','id="area19"')}</label>
 <label>Calcul${choice('Calcul des frais',{auto:'Ancien · estimation',manual:'Montant du devis'},c.auto?'auto':'manual','','id="mode19"')}</label></div>
 ${c.auto?`<p class="note">Achat locatif ancien. Les trois départements appliquent le même taux normal de 5 %, Rhône et métropole de Lyon compris. Estimation hors particularités locales.</p>
 <details><summary>Détailler et ajuster les frais</summary><div class="hhInputs"><label>Taux départemental (%)<input data-deed="rate" type="number" required min="0" max="10" step=".01" value="${c.rate}"></label><label>Formalités et débours (€)<input data-deed="formalities" type="number" required min="0" max="10000000" step=".01" value="${c.formalities}"></label></div>
 <label class="ag19"><input type="checkbox" id="agency19" ${c.agency?'checked':''}> Inclure la commission d’agence dans l’assiette</label>
 <div id="feeLines">${feeDetails()}</div>
 <p class="note">Par défaut, commission distincte à la charge de l’acquéreur. Vérifie le mandat et l’acte. Émoluments proportionnels hors remise, TVA de 20 %. Débours à remplacer par le devis.</p>
 <a href="https://www.impots.gouv.fr/sites/default/files/media/1_metier/3_partenaire/notaires/dmto/dmto_2026-06.pdf" target="_blank" rel="noopener">Barème départemental · DGFiP</a></details>`:field('notary','Montant du devis')}
 </div>`;
}
function updateDeed(){
 E.sync(p);if($('deedTotal'))$('deedTotal').textContent=cash(p.notary);if($('feeLines'))$('feeLines').innerHTML=feeDetails();
}
document.addEventListener('change',e=>{
 const a=e.target;if(!['area19','mode19','agency19'].includes(a.id))return;
 const c=E.deed(p.deed||{auto:false});
 if(a.id==='area19'){c.area=a.value;c.rate=5}
 if(a.id==='mode19'){c.auto=a.value==='auto';p.rules.indexedNotary=c.auto;if(p.prorata)delete p.prorata.notary}
 if(a.id==='agency19')c.agency=a.checked;
 p.deed=c;render();save();
});
document.addEventListener('input',e=>{
 const a=e.target;if(a.dataset.deed&&a.validity.valid){p.deed[a.dataset.deed]=a.valueAsNumber;refresh()}
});
document.addEventListener('focusout',e=>{const a=e.target;if(a.dataset?.deed&&!a.validity.valid)a.value=p.deed[a.dataset.deed]});
