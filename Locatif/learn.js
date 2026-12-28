let v3Phase='year',v3N=1,v3Lens='cash',v3Scene=null,v3Data=null,v3Focus=null,v3Speed=1,v3Play=false,v3Timer=null,v3Paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const v3Actor={home:'Foyer',bank:'Banque',tenant:'Locataire',property:'Bien',state:'État',pro:'Cabinet',sci:'SCI',saving:'Épargne',works:'Charges et travaux',notary:'Notaire'};
const v3Lenses={cash:'Trésorerie',book:'Comptabilité',tax:'Fiscalité',wealth:'Patrimoine'};
const v3Phases={buy:'Achat',year:'Location',sale:'Revente'};
const v3Step=()=>v3Phase==='buy'?0:v3Phase==='sale'?r.horizon+1:v3N;
const v3Start=()=>p.plan?.start||2026;
const v3Status=()=>v3Phase==='year'?'An '+v3N+' · '+(v3Start()+v3N-1):v3Phase==='buy'?'Achat · '+v3Start():'Revente · '+(v3Start()+r.horizon-1);
function v3Learn(){
 v3N=Math.min(v3N,r.horizon);if(v3Phase==='sale')v3N=r.horizon;
 if(r.errors.length)return v3Error();
 const speeds=choice('Vitesse de lecture',{'0.5':'× 0,5',1:'× 1',2:'× 2',4:'× 4'},v3Speed,'','id="v3Speed"');
 return `<section class="vExplorer">
 <div class="vTop"><div class="vStages" id="vStages"></div><div class="vTools">${btn('v3Choose','Choisir','help','link')}${btn('v3How','Démarches','receipt','link')}${btn('go:duel','Comparer','compare','link')}</div></div>
 <div class="vChrono"><div id="vControls"></div><div class="vTrack"><input type="range" min="0" max="${r.horizon+1}" step="1" value="${v3Step()}" id="v3Range" aria-label="Période de la simulation"></div><strong id="vCurrent"></strong>${speeds}</div>
 <div class="vSceneBody"><div class="vPane"><div id="vOnMap"></div><div id="vCanvas"></div><div class="vMapFoot">${btn('v3Motion','','pause','vCircle','Suspendre les mouvements')}</div></div>
 <section class="vAside"><div id="vAside"></div></section></div>
 <div id="vEventBar"></div>
 </section>
 <div class="vDeep"><div id="vRead"></div><div id="vWarning"></div><div id="vMore"></div></div>`
}
function v3Dispose(){
 clearTimeout(v3Timer);v3Play=false;v3Scene?.dispose();v3Scene=null;v3Data=null;v3Focus=null
}
function v3Mount(){if($('vCanvas'))v3Paint()}
function v3Controls(){
 $('vControls').innerHTML=btn('v3Back','','back','vCircle','Période précédente')+btn('v3Play',v3Play?'Pause':'Lecture',v3Play?'pause':'play','vPlay')+btn('v3Next','','next','vCircle','Période suivante');
 const motion=document.querySelector('[data-act="v3Motion"]');
 const txt=v3Paused?'Animer les trajets':'Suspendre les mouvements';motion.title=txt;motion.setAttribute('aria-label',txt);motion.innerHTML=ic(v3Paused?'play':'pause');
}
function v3Events(){
 const opts=new Map(),start=v3Start();
 for(let i=1;i<=r.horizon;i++){
  const y=r.years[i-1],prev=r.years[i-2],arr=[];
  if(i===1)arr.push('Début');
  if(prev&&y?.family&&prev.family&&prev.family.s.kids!==y.family.s.kids)arr.push(y.family.s.kids<prev.family.s.kids?'Départ fiscal':'Nouveau foyer');
  else if(prev&&y?.family&&y.family.s.start===i)arr.push('Foyer');
  if(y?.billed)arr.push('Travaux');
  if(p.fiscal21?.other&&p.fiscal21.otherFrom===i&&i>1)arr.push('Autre location');
  if(p.plan?.events?.[i])arr.push(p.plan.events[i]);
  if(p.plan?.rates?.[i]!=null&&!p.house?.active)arr.push('TMI');
  if(i===(v3Regime>=4&&d.sciLoan?d.sciLoan.term:r.term))arr.push('Fin du prêt');
  if(arr.length)opts.set(i,arr.join(' · '))
 }
 return `<div class="vMoments"><span>Moments clés</span>${Array.from(opts,([i,t])=>btn('v3Jump:'+i,(start+i-1)+' · '+safe(t),'','vMoment'+(v3Phase==='year'&&i===v3N?' current':''))).join('')}${btn('v3Timeline','Modifier','edit','link')}</div>`
}
function v3Paint(){
 if(!$('vCanvas'))return;
 $('vStages').innerHTML=tabs('v3Phase',v3Phases,v3Phase);
 const bar=$('v3Range');bar.value=v3Step();bar.setAttribute('aria-valuetext',v3Status());bar.style.setProperty('--pos',100*v3Step()/(r.horizon+1)+'%');
 $('vCurrent').textContent=v3Status();
 v3Controls();$('vEventBar').innerHTML=v3Events();
 let m;
 try{
  m=Flux.model(p,d,v3Regime,v3Phase,v3N);if(m.blocked)throw Error(m.blocked);
 }catch(e){
  v3Dispose();$('vCanvas').innerHTML=`<div class="vInvalid">${notice(safe(e.message),'caution')}<p>Modifie la période ou choisis une autre stratégie.</p>${btn('go:project','Mes réglages','settings')}</div>`;
  for(const id of ['vAside','vRead','vOnMap','vWarning','vMore'])$(id).innerHTML='';
  v3Controls();return
 }
 v3Data=m;const model={...m,speed:v3Speed,paused:v3Paused};
 if(!v3Scene){
  $('vCanvas').innerHTML='';
  try{v3Scene=Ville.mount($('vCanvas'),model,v3Pick)}catch(e){console.warn('Scène',e);$('vCanvas').innerHTML='<p class="vInvalid">La scène est indisponible sur cet appareil. Les mouvements restent consultables dans la liste.</p>'}
 }else v3Scene.update(model);
 v3Scene?.pause(v3Paused);
 $('vOnMap').innerHTML=`<b>${m.sci?'Propriétaire · SCI':'Propriétaire · foyer'}</b><span>${m.hasProfile?m.kids+' enfant'+(m.kids===1?'':'s')+' à charge · '+num(m.parts,Number.isInteger(m.parts)?0:1)+' parts':'TMI manuelle'} · ${tlPct(m.tmi)}</span>`;
 $('vWarning').innerHTML=(m.risk?notice(safe(m.risk),'caution'):'')+(p.preset&&p.preset.net==null&&p.house?.active?`<div class="vProvisional">Revenu imposable estimé à partir du RFR de ${eur(p.preset.rfr)}. ${btn('localFamily','Corriger','edit','link')}</div>`:'');
 $('vMore').innerHTML=`<section class="box vBottom"><h2>Et dans la pratique ?</h2><div class="vLinks"><button class="vLink" data-act="v3How"><span class="soft">${ic('receipt')}</span><span><b>Les démarches</b><small>Qui fait quoi, de l’achat à la vente ?</small></span>${ic('chev')}</button>${v3Card(v3Regime>=4?'sci':v3Regime>=2?'study':'tax','Calculs, paramètres et hypothèses','Détail de cette stratégie')+v3Card('duel','Expliquer l’écart de gain poste par poste')+v3Card('timeline','Prévoir une évolution de revenu ou du foyer','Modifier la frise')}</div></section>`;
 v3Details();v3Read()
}
function v3Read(){
 const m=v3Data;if(!m)return;
 const desc={cash:'Ce qui entre et sort réellement des comptes.',book:'Les amortissements répartissent un coût dans le temps, sans sortie d’argent supplémentaire.',tax:'Ce que la société ou le foyer doit à l’État au titre du projet.',wealth:'Ce qui appartient au foyer après prise en compte des dettes.'};
 $('vRead').innerHTML=`<section class="box vMeasure"><div class="between"><h2>${v3Status()}</h2>${tabs('v3Lens',v3Lenses,v3Lens)}</div><p class="sub">${desc[v3Lens]}</p>
 <div class="vNumbers">${m.metrics[v3Lens].map(t=>`<div><span>${safe(t.label)}</span><b>${cash(t.value)}</b><p>${safe(t.detail)}</p></div>`).join('')}</div>
 ${v3Book(m)}${m.events.map(t=>'<p class="vEvent">'+safe(t)+'</p>').join('')}</section>`
}
function v3Details(){
 const m=v3Data;if(!m)return;
 const f=typeof v3Focus==='number'?m.flows[v3Focus]:null,actor=typeof v3Focus==='string'?v3Focus:'';
 const list=m.flows.map((t,i)=>{
  if(actor&&![t.from,t.to].includes(actor))return '';
  return `<button data-act="v3Flow:${i}" class="vFlow ${f===t?'focus':''}" aria-pressed="${f===t}"><span><b>${safe(t.label)}</b><small>${v3Actor[t.from]} → ${v3Actor[t.to]}</small></span><strong>${cash(t.amount)}</strong></button>`
 }).join('');
 const title=f?f.label:actor?v3Actor[actor]:m.events.length?'Ce qui change':v3Phase==='year'?'Le bilan de l’année':v3Phase==='buy'?'Le financement':'Le gain du foyer';
 const tip=actor?m.actors[actor]:f?f.detail:m.events[0]||m.note;
 const heading=f?v3Actor[f.from]+' → '+v3Actor[f.to]:actor?'Acteur sélectionné':v3Names[v3Regime];
 $('vAside').innerHTML=`<div class="vExplain"><div class="between"><small>${safe(heading)}</small>${v3Focus!==null?btn('v3Clear','Tout voir','','link'):''}</div><h2>${safe(title)}${f?' · '+cash(f.amount):''}</h2><p>${safe(tip||m.note)}</p>${m.events.length&&!f&&!actor?'<p>'+safe(m.note)+'</p>':''}</div>
 <div class="vFlows">${list||'<p class="sub">Aucun mouvement sur cette période.</p>'}</div>`;
 v3Scene?.highlight(f?v3Focus:actor||-1);
 const selected=$('vAside').querySelector('.focus'),scroller=$('vAside').querySelector('.vFlows');if(selected)scroller.scrollTop=Math.max(0,selected.offsetTop-scroller.offsetTop-54);
}
function v3Pick(id){
 v3Stop();v3Focus=v3Focus===id?null:id;v3Details()
}
function v3Stop(){
 clearTimeout(v3Timer);v3Play=false;if($('vControls'))v3Controls()
}
function v3Seek(step,playing=false){
 if(!playing)v3Stop();
 const h=r.horizon;v3N=Math.max(1,Math.min(h,step));v3Phase=step<=0?'buy':step>h?'sale':'year';v3Focus=null;v3Paint()
}
function v3Schedule(){
 clearTimeout(v3Timer);
 if(!v3Play||!v3Data)return;
 v3Timer=setTimeout(()=>{
  if(!v3Play||!v3Data)return;
  if($('dialog').open||document.hidden){v3Stop();return}
  if(v3Phase!=='year'&&v3Data.flows.length&&(v3Focus==null||v3Focus+1<v3Data.flows.length)){
   v3Focus=v3Focus==null?0:v3Focus+1;v3Details()
  }else if(v3Phase==='sale'){v3Focus=null;v3Details();v3Stop();return}
  else v3Seek(v3Step()+1,true);
  v3Schedule()
 },(v3Phase==='year'&&v3Data.events.length?6600:3400)/v3Speed)
}
function v3Act(k,v){
 if(k==='v3Choose'){v3Stop();return v3Choose()}
 if(k==='v3Strategy'){$('dialog').close();return v3Change({id:'v3Selector',value:v})}
 if(k==='v3Resume'){v3N=year;v3Phase='year';return go('learn')}
 if(k==='v3GoStep'){$('dialog').close();return v3Seek(v==='0'?0:v==='1'?1:r.horizon+1)}
 if(k==='v3Motion'){v3Paused=!v3Paused;v3Scene?.pause(v3Paused);if(v3Paused)v3Stop();v3Controls();return}
 if(k==='v3Play'){
  if(!v3Data)return;
  if(v3Play){v3Paused=true;v3Scene?.pause(true);return v3Stop()}
  if(v3Phase==='sale'&&v3Focus===v3Data.flows.length-1)v3Seek(0);
  v3Play=true;v3Paused=false;v3Scene?.pause(false);
  if(v3Phase==='year'){v3Focus=null;v3Details()}
  else if(typeof v3Focus!=='number'){v3Focus=0;v3Details()}
  v3Controls();v3Schedule();return
 }
 if(k==='v3Phase')return v3Seek(v==='buy'?0:v==='sale'?r.horizon+1:v3Phase==='sale'?1:v3N);
 if(k==='v3Jump')return v3Seek(+v);
 if(k==='v3Back')return v3Seek(Math.max(0,v3Step()-1));
 if(k==='v3Next')return v3Seek(Math.min(r.horizon+1,v3Step()+1));
 if(k==='v3Timeline'){year=v3N;return go('timeline')}
 if(k==='v3Lens'){v3Lens=v;v3Stop();v3Focus=({tax:'state',book:'property',wealth:'home'})[v]||null;v3Details();return v3Read()}
 if(k==='v3Flow')return v3Pick(+v);
 if(k==='v3Clear'){v3Focus=null;v3Stop();return v3Details()}
 if(k==='v3How'){v3Stop();return v3How()}
}
function v3How(){
 const sci=v3Regime>=4,meuble=v3Regime===2||v3Regime===3;
 const tasks=[
 ['À l’achat',sci?'Rédiger les statuts, répartir les parts et désigner le gérant. Prévoir l’annonce légale, l’immatriculation et l’option à l’IS. Documenter les avances des associés. La SCI signe l’acte d’achat.':meuble?'Acheter en direct, équiper le logement et dresser l’inventaire. Déclarer le début d’activité au guichet unique pour obtenir un numéro SIRET.':'Acheter en direct et préparer le bail de location nue, les diagnostics et l’état des lieux. Le foyer perçoit les loyers.'],
 ['Chaque année',[
 'Recenser loyers et charges déductibles, intérêts et travaux. Établir la déclaration foncière 2044 dans le cas général et reporter le résultat sur la 2042.',
 'Vérifier l’éligibilité au micro-foncier pour l’ensemble du foyer. Déclarer les recettes brutes sur la 2042. L’abattement remplace les charges réelles.',
 'Tenir la comptabilité et le tableau des immobilisations. Suivre les déficits et les amortissements non déduits. Préparer la 2031 et ses annexes, puis la 2042-C-PRO.',
 'Suivre les recettes, charges comprises, et vérifier les seuils. Déclarer les recettes sur la 2042-C-PRO. Au micro, pas de déduction séparée des amortissements.',
 'Le gérant présente un rapport écrit aux associés. Tenir la comptabilité et les comptes courants, télétransmettre la 2065 et sa liasse. Dans cette simulation, les liquidités restent en société.',
 'Même comptabilité et déclaration 2065. Préparer le rapport annuel, formaliser les décisions et les distributions. Rembourser les comptes courants puis verser les dividendes disponibles et les déclarer.'
 ][v3Regime]],
 ['À la revente',sci?'La SCI cède le logement. Elle solde le prêt et calcule l’IS à partir de la valeur nette comptable. Rembourser les avances, décider du maintien ou de la liquidation de la société et chiffrer la fiscalité des associés.':'Le notaire établit la plus-value selon les justificatifs. Solder le prêt et vérifier les engagements fiscaux en cours.'+(meuble?' Vérifier le traitement des amortissements et déclarer la cessation si l’activité s’arrête.':'')]
 ];
 const url=sci?'https://entreprendre.service-public.gouv.fr/vosdroits/F38553':meuble?'https://www.impots.gouv.fr/particulier/location-meublee':'https://www.impots.gouv.fr/particulier/questions/je-mets-en-location-un-logement-vide-comment-declarer-les-loyers-percus';
 show(v3Names[v3Regime],`<div class="vManual"><p>${v3Routes[v3Regime]}</p>${tasks.map(([l,t],i)=>`<h3>${i+1} · ${l}</h3><p>${t}</p>${btn('v3GoStep:'+i,'Voir cette étape','cube','link')}`).join('')}<p>${sci?'Le cabinet est facultatif. Vérifie les prestations comptables et juridiques prévues au devis. ':''}Repères pour une location longue durée, à adapter à ta situation. <a href="${url}" target="_blank" rel="noopener">Fiche officielle</a></p></div>`)
}

function v3Choose(){
 const pairs=[
  ['J’achète en direct et je loue vide','Le foyer encaisse le loyer et paie les charges. Le revenu foncier entre dans son impôt.','Déduire les frais admissibles, suivre les déficits.','Appliquer le forfait de 30 % si le foyer est éligible.'],
  ['J’achète en direct et je loue meublé','Le foyer finance le mobilier et perçoit les recettes. Le simulateur suppose une activité non professionnelle.','Tenir une comptabilité et déduire les amortissements admissibles.','Bénéficier du forfait du meublé longue durée, sous conditions.'],
  ['La SCI achète et loue vide','La société possède le logement, encaisse les loyers et paie l’IS. Elle peut devoir de l’argent aux associés.','Garder les liquidités dans la SCI jusqu’à la vente.','Rembourser les avances, puis distribuer si le bénéfice et la trésorerie le permettent.']
 ];
 show('Qui achète, qui encaisse ?',`<div class="vManual"><p>Choisis une piste pour voir les circuits d’argent. Les chiffres du bien, du foyer et du prêt restent disponibles dans Mon projet.</p>${pairs.map(([title,intro,a,b],i)=>`<h3>${title}</h3><p>${intro}</p><div class="vList">${[a,b].map((note,j)=>`<button data-act="v3Strategy:${2*i+j}" class="vLink ${v3Regime===2*i+j?'chosen':''}"><span class="soft">${ic(i===2?'bank':'home')}</span><span><b>${v3Names[2*i+j]}</b><small>${note}</small></span>${ic('chev')}</button>`).join('')}</div>`).join('')}<p class="note">Ces six hypothèses couvrent la location longue durée proposée par le simulateur. Les deux modes de gestion de la SCI ont la même fiscalité de société.</p></div>`)
}

function v3Book(m){
 if(v3Phase!=='year')return '';
 if(v3Lens==='tax'&&m.hasProfile)return `<p class="vEvent">${m.sci?'L’IS est calculé dans la société. La composition du foyer peut agir sur le barème choisi pour les distributions.':'Le taux marginal de '+tlPct(m.tmi)+' correspond au foyer avant le projet. Le simulateur recalcule son impôt avec et sans le bien pour isoler l’écart, puis ajoute les prélèvements sociaux.'}</p>`;
 if(v3Lens!=='book')return '';
 if(![2,4,5].includes(v3Regime))return '<p class="vEvent">Dans cette stratégie, aucun amortissement du bien n’est déduit. Le remboursement du capital réduit la dette et ne constitue pas une charge fiscale.</p>';
 const row=m.row,amort=m.amort,ded=m.sci?amort:row.cutI+row.cutM;
 return `<div class="vCalc"><b>${cash(amort)} de dotation</b><span>${cash(ded)} pris en compte au titre des amortissements${!m.sci?' avec les reports éventuels':''}</span><b>0 € décaissé pour cette écriture</b></div>`
}
