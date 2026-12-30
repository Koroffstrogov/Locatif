let v3Phase='year',v3N=1,v3Lens='cash',v3Scene=null,v3Data=null,v3Focus=null,v3Speed=1,v3Play=false,v3Timer=null,v3Paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let v3Monthly=false;
const v3Lenses={cash:'Trésorerie',book:'Comptabilité',tax:'Fiscalité',wealth:'Patrimoine'};
const v3Phases={buy:'Achat',year:'Location',sale:'Revente'};
const v3Step=()=>v3Phase==='buy'?0:v3Phase==='sale'?r.horizon+1:v3N;
const v3Start=()=>p.plan?.start||2026;
const v3Status=()=>v3Phase==='year'?'An '+v3N+' · '+(v3Start()+v3N-1):v3Phase==='buy'?'Achat · '+v3Start():'Revente · '+(v3Start()+r.horizon-1);
function v3Learn(){
 v3N=Math.min(v3N,r.horizon);if(v3Phase==='sale')v3N=r.horizon;
 if(chargeMode)return chargePage();
 if(r.errors.length)return v3Error();
 const speeds=choice('Vitesse de lecture',{'0.5':'× 0,5',1:'× 1',2:'× 2',4:'× 4'},v3Speed,'','id="v3Speed"');
 return chargeSwitch()+`<section class="vExplorer">
 <div class="vTop"><div class="vStages" id="vStages"></div><div class="vTools">${btn('v3Choose','Choisir','help','link')}${btn('v3How','Démarches','receipt','link')}${btn('go:duel','Comparer','compare','link')}</div></div>
 <div class="vChrono"><div id="vControls"></div><div class="vTrack"><input type="range" min="0" max="${r.horizon+1}" step="1" value="${v3Step()}" id="v3Range" aria-label="Période de la simulation"></div><strong id="vCurrent"></strong>${speeds}</div>
 <div class="vSceneBody"><div class="vPane"><div id="vOnMap"></div><div id="vCanvas"></div>
 <div class="vMapFoot">${btn('v3Motion','','pause','vCircle','Suspendre les mouvements')}<button class="vScale" data-act="v3Scale" id="vScale"></button><div id="vWalkStart"></div></div></div>
 <section class="vAside"><div id="vAside"></div></section></div>
 <div id="vEventBar"></div>
 </section>
 <div class="vDeep"><div id="vRead"></div><div id="vWarning"></div><div id="vMore"></div></div>`
}
function v3Dispose(){
 chargePlayer?.dispose();chargePlayer=null;
 clearTimeout(v3Timer);v3Play=false;v3Scene?.dispose();v3Scene=null;v3Data=null;v3Focus=null
}
function v3Mount(){
 if($('chLesson'))chargePlayer=chargeMount();
 else if($('vCanvas'))v3Paint();
}
function v3Controls(){
 $('vControls').innerHTML=btn('v3Back','','back','vCircle','Période précédente')+btn('v3Play',v3Play?'Pause':'Lecture',v3Play?'pause':'play','vPlay',v3Play?'Suspendre la lecture':'Parcourir les périodes jusqu’à la vente')+btn('v3Next','','next','vCircle','Période suivante');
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
  for(const id of ['vAside','vRead','vOnMap','vWarning','vMore','vScale','vWalkStart'])$(id).innerHTML='';
  v3Controls();return
 }
 m.plan=Circuits.plan(m,v3Monthly);
 $('vScale').innerHTML='<i aria-hidden="true">€</i> 1 pièce ≈ '+eur(m.plan.unit,m.plan.unit<1?2:0)+ic('help');
 $('vScale').title='Comment lire les flux et les montants ?';
 v3Data=m;const model={...m,speed:v3Speed,paused:v3Paused};
 if(!v3Scene){
  $('vCanvas').innerHTML='';
  try{v3Scene=Ville.mount($('vCanvas'),model,v3Pick,v3Progress)}catch(e){console.warn('Scène',e);$('vCanvas').innerHTML='<p class="vInvalid">La scène est indisponible sur cet appareil. Les mouvements restent consultables dans la liste.</p>'}
 }else v3Scene.update(model);
 v3Scene?.pause(v3Paused);
 const household=m.hasProfile?m.kids+' enfant'+(m.kids>1?'s':'')+' à charge · '+num(m.parts,Number.isInteger(m.parts)?0:1)+' part'+(m.parts>1?'s':'')+' · TMI':'TMI manuelle';
 const period=v3Phase==='year'?tabs('v3Unit',{year:'Année',month:'Mois moyen'},v3Monthly?'month':'year'):'';
 $('vOnMap').innerHTML=`<button data-act="v3Property">${ic('home')}${m.sci?'Bien de la SCI':'Bien du foyer'}</button>${period}<span>${household} ${tlPct(m.tmi)}</span>`;
 $('vCanvas').parentElement.classList.toggle('hasPeriod',!!period);
 $('vWarning').innerHTML=(m.risk?notice(safe(m.risk),'caution'):'')+(p.preset&&p.preset.net==null&&p.house?.active?`<div class="vProvisional">Revenu imposable estimé à partir du RFR de ${eur(p.preset.rfr)}. ${btn('localFamily','Corriger','edit','link')}</div>`:'');
 $('vMore').innerHTML=`<section class="box vBottom"><h2>Et dans la pratique ?</h2><div class="vLinks"><button class="vLink" data-act="v3How"><span class="soft">${ic('receipt')}</span><span><b>Les démarches</b><small>Qui fait quoi, de l’achat à la vente ?</small></span>${ic('chev')}</button>${v3Card(v3Regime>=4?'sci':v3Regime>=2?'study':'tax','Calculs, paramètres et hypothèses','Détail de cette stratégie')+v3Card('duel','Expliquer l’écart de gain poste par poste')+v3Card('timeline','Prévoir une évolution de revenu ou du foyer','Modifier la frise')}</div></section>`;
 v3Details();v3Read()
}
function v3Read(){
 const m=v3Data;if(!m)return;
 const desc={cash:'Ce qui entre et sort réellement des comptes.',book:'Les amortissements répartissent un coût dans le temps, sans sortie d’argent supplémentaire.',tax:'Ce que la société ou le foyer doit à l’État au titre du projet.',wealth:'Ce qui appartient au foyer après prise en compte des dettes.'};
 $('vRead').innerHTML=`<section class="box vMeasure"><div class="between"><h2>${v3Status()}</h2>${tabs('v3Lens',v3Lenses,v3Lens)}</div><p class="sub">${v3Phase==='year'?'<b>Montants annuels et soldes de fin d’année.</b> '+(v3Monthly?'La carte affiche un mois moyen. ':''):''}${desc[v3Lens]}</p>
 <div class="vNumbers">${m.metrics[v3Lens].map(t=>`<div><span>${safe(t.label)}</span><b>${cash(t.value)}</b><p>${safe(t.detail)}</p></div>`).join('')}</div>
 ${v3Book(m)}${m.events.map(t=>'<p class="vEvent">'+safe(t)+'</p>').join('')}</section>`
}
function v3Amount(n){
 return n>0&&n<.005?'&lt; 0,01 €':cash(n)
}
function v3Share(n){
 return n>0&&n<.0005?'&lt; 0,1 %':pct(100*n,n===1||n===0?0:1)
}
function v3SummaryText(m){
 const {income,outgoing,delta}=m.plan;
 const rent=income.rows.find(f=>f.actor==='tenant')?.amount||0;
 let title='',note=m.note;
 if(m.phase==='buy'){
  title=cash(m.row.down)+' au départ';
 }else if(m.phase==='sale'){
  title=cash(Math.abs(m.net))+(m.net<0?' de perte':' de gain');
 }else{
  const owner=m.sci?'La SCI':'Le foyer';
  if(m.effort>.005){
   title=cash(m.effort/12)+' par mois';
   const share=rent&&outgoing.total?'Les loyers représentent '+pct(100*rent/income.total,1)+' du financement. ':'';
   note=share+(m.sci?'Le foyer avance ':'Tu ajoutes ')+cash(m.effort)+' sur l’année.';
   if(!m.sci&&Math.abs((income.total-rent)*m.plan.divisor-m.effort)<.005)
    note='Sur l’année, tu encaisses '+cash(rent*m.plan.divisor)+' de loyers et tu ajoutes '+cash(m.effort)+' de ta poche.';
  }else if(m.sci){
   title=cash(m.row.cash)+' dans la SCI';
   note='Le foyer récupère '+cash(m.row.div-m.row.divTax+m.row.repay)+' nets sur l’année.';
  }else{
   title=cash(m.metrics.cash[2].value/m.plan.divisor)+(v3Monthly?' mis de côté / mois':' mis de côté / an');
   if(v3Monthly)note='Le montant correspond à la moyenne sur 12 mois, soit '+cash(m.metrics.cash[2].value)+' sur l’année.';
  }
  if(m.sci&&Math.abs(delta)>.005){
   note+=' '+owner+(delta>0?' conserve ':' puise ')+cash(Math.abs(delta)*m.plan.divisor)+(delta>0?' de plus en trésorerie sur l’année.':' dans sa trésorerie sur l’année.');
  }
 }
 return {title,note};
}
function v3Distribution(group,plan){
 const {side,rows,total}=group;
 if(!rows.length)return '';
 const input=side==='in',other=side==='other';
 const label=other?'Fiscalité du foyer':input?(rows.some(f=>f.relief||f.actor==='saving'||f.actor==='home')?'Financement':'Entrées'):'Sorties';
 const slices=rows.map(f=>`<i style="width:${100*f.share}%;background:${f.color}"></i>`).join('');
 const owner=plan.hub==='sci'?' de la SCI':' du projet';
 return `<section class="vBreakdown" data-side="${side}">
 <div class="vGroupHead"><h3>${label}${other?'':owner}</h3><b>${v3Amount(total)}${v3Phase==='year'?plan.divisor===12?' / mois':' / an':''}</b></div>
 <div class="vSplit" aria-hidden="true">${slices}</div>
 ${rows.map(f=>`<button class="vFlow vRouteLine" data-act="v3Flow:${f.key}" style="--route:${f.color}">
 <span>${f.relief?'Impôt évité':other?'Foyer → État':plan.labels[f.actor]}</span>
 <small>${v3Share(f.share)}</small><strong>${v3Amount(f.amount)}</strong>${ic('chev')}</button>`).join('')}
 </section>`
}
function v3Lesson(m,line){
 const {labels,divisor}=m.plan;
 const title=line.relief?'Économie fiscale':labels[line.from]+' → '+labels[line.to];
 const side=line.side==='in'?'des entrées':'des sorties';
 let note='';
 if(line.relief){
  note='Cette économie réduit l’impôt à payer. Le trait pointillé indique un impôt évité, sans versement de l’État.';
 }else if(line.side==='other'){
  note='Cette somme est payée par le foyer sur les sommes reçues de la SCI. Elle est comptée à part des sorties de la société.';
 }else{
  const group=line.side==='in'?m.plan.income:m.plan.outgoing;
  const what=line.side==='in'&&group.rows.some(f=>f.relief||f.actor==='saving'||f.actor==='home')?'du financement':side;
  note=v3Share(line.share)+' '+what+(m.sci?' de la SCI. ':' du projet. ');
  if(m.phase==='year'&&line.to==='bank'){
   const principal=m.capitalPaid/divisor;
   note+=principal?'Sur 100 € versés à la banque, '+cash(100*principal/line.amount)+' réduisent la dette. Le reste paie les intérêts, l’assurance et les frais éventuels.':'Les frais bancaires ne réduisent pas la dette.';
  }else if(line.ids.length===1){
   note+=(divisor===12?'Sur l’année, '+cash(line.amount*12)+'. ':'')+safe(m.flows[line.key].detail);
  }else if(m.sci&&line.to==='home'){
   note+='La restitution des avances est distincte du bénéfice versé aux associés.';
  }else if(m.sci&&line.from==='home'){
   note+='Le capital donne des parts. Les avances constituent une dette de la société envers les associés.';
  }else{
   note+=safe(m.actors[line.actor]);
  }
 }
 return {title,note};
}
function v3Progress(step,batch){
 const read=$('vDelivered');if(!read)return;
 read.innerHTML=v3Amount(step.total);
 $('vDelivery').style.width=100*step.total/batch.amount+'%';
 $('vDeliveryLabel').textContent=step.done?'Versement terminé':'Montant transféré';
}
function v3Parts(m,line){
 const remainder=line.amount%m.plan.unit;
 const count=Math.floor(line.amount/m.plan.unit);
 const parts=[];
 if(count)parts.push(count+' × '+cash(m.plan.unit));
 if(remainder>=.005||!count)parts.push(v3Amount(remainder));
 const meter=line.relief||!v3Scene?'':`<div class="vMeter">
  <div class="between"><b id="vDeliveryLabel">Montant transféré</b><strong id="vDelivered">0,00 €</strong></div>
  <div class="vPartBar"><i id="vDelivery"></i></div>
  <div class="between"><small>${parts.join(' + ')}</small>${btn('v3Replay','Rejouer','reset','link')}</div>
 </div>`;
 return `<section class="vParts" style="--route:${line.color}">
 ${meter}
 <h3>${line.ids.length>1?'Répartition du montant':'Opération'}</h3>
 ${line.ids.map(i=>{
   const f=m.flows[i],amount=f.amount/m.plan.divisor;
   return `<details class="vFlow focus">
    <summary><b>${safe(f.label)}</b><strong>${v3Amount(amount)}</strong>${ic('chev')}
    ${line.ids.length>1?`<span class="vPartBar"><i style="width:${100*amount/line.amount}%"></i></span><small>${v3Share(amount/line.amount)}</small>`:''}</summary>
    <p>${m.plan.divisor===12?'Sur l’année, '+cash(f.amount)+'. ':''}${safe(f.detail)}</p>
   </details>`;
 }).join('')}</section>`
}
function v3Details(){
 const m=v3Data;if(!m)return;
 const {plan}=m,{labels,routes,income,outgoing,other}=plan;
 const actor=typeof v3Focus==='string'?v3Focus:null;
 const related=actor?routes.filter(f=>f.from===actor||f.to===actor):[];
 const index=related.length===1?routes.indexOf(related[0]):routes.findIndex(f=>f.ids.includes(v3Focus)),line=routes[index];
 const summary=v3SummaryText(m);
 let heading=v3Phase==='year'?(m.effort>.005?'Effort moyen du foyer':m.sci?'Trésorerie en fin d’année':v3Monthly?'Mois moyen':'Bilan de l’année'):v3Phase==='buy'?'Apport du foyer':'Bilan après revente';
 let title=summary.title,tip=safe(summary.note),content='';
 if(line){
  const lesson=v3Lesson(m,line);
  heading=lesson.title+(v3Phase==='year'?plan.divisor===12?' · Mois moyen':' · Année':'');title=v3Amount(line.amount);tip=lesson.note;
  if(actor&&line.ids.length>1&&!tip.includes(safe(m.actors[actor])))tip+=' '+safe(m.actors[actor]);
  content=v3Parts(m,line);
 }else if(actor){
  heading='Rôle dans le projet'+(v3Phase==='year'?plan.divisor===12?' · Mois moyen':' · Année':'');title=labels[actor];tip=safe(m.actors[actor]);
  const list=related;
  content=list.map(f=>`<button class="vFlow vActorLine" data-act="v3Flow:${f.key}" style="--route:${f.color}">
    <span><b>${labels[f.from]} → ${labels[f.to]}</b><small>${f.ids.length>1?f.ids.length+' opérations':safe(m.flows[f.key].label)}</small></span><strong>${v3Amount(f.amount)}</strong>${ic('chev')}</button>`).join('');
  if(!list.length)content='<p class="sub">Aucun versement associé sur cette période.</p>';
 }else{
  content=[income,outgoing,other].map(g=>v3Distribution(g,plan)).join('');
  if(!routes.length)content='<p class="sub">Aucun mouvement sur cette période.</p>';
  if(v3Phase==='sale'){
   const [paid,recovered]=m.metrics.wealth;
   if(m.sci&&Math.abs(plan.delta)>.005){
    content+='<p class="vNews">La SCI dispose de '+cash(m.row.cash)+' en trésorerie avant la vente. Après la sortie, elle conserve '+cash(m.row.residual)+'.</p>';
   }
   content+=`<div class="vExit"><h3>Du prix de vente au gain</h3>${lineForSale(m.metrics.cash[2].label,m.metrics.cash[2].value)}${m.row.received?lineForSale('Déjà reçu',m.row.received):''}${lineForSale(recovered.label,recovered.value)}${lineForSale(paid.label,-paid.value)}${lineForSale('Gain du foyer',m.net)}</div>`;
  }
 }
 function lineForSale(text,n){return `<div><span>${text}</span><b>${cash(n)}</b></div>`}
 const active=line||actor;
 const event=!active&&m.events.length?'<p class="vNews">'+safe(m.events[0])+'</p>':'';
 const steps=line?`<div class="vWalk">${index>0?btn('v3Walk:'+(index-1),'Précédent','back','link'):btn('v3Clear','Bilan','back','link')}<b>${index+1} / ${routes.length}</b>${index+1===routes.length?btn('v3Clear','Bilan','next','link'):btn('v3Walk:'+(index+1),'Suivant','next','link')}</div>`:'';
 $('vAside').innerHTML=`<div class="vExplain" aria-live="polite">
 <div class="between"><small>${heading}</small>${active?btn('v3Clear','Tout voir','close','link'):''}</div>
 <h2>${title}</h2><p>${tip}</p>${event}</div>
 ${steps}<div class="vFlows">${content}</div>`;
 $('vWalkStart').innerHTML=routes.length?btn(line?'v3Clear':'v3Walk:0',line?'Bilan':'Pas à pas',line?'grid':'next','vLesson'):'';
 v3Scene?.highlight(line?line.key:related.length?actor:-1,!!line);
}
function v3Scale(){
 const {plan}=v3Data;
 const allowance=plan.income.rows.some(f=>f.relief);
 show('Comment lire les flux ?',`<div class="vManual">
 <h3>La largeur donne le montant</h3>
 <p>Les flèches vont du payeur vers le destinataire. La couleur relie le trajet à la ligne du bilan. Le trait reste visible pour les petites sommes. Les barres de répartition donnent les proportions exactes.</p>
 <h3>Une pièce représente environ ${eur(plan.unit,plan.unit<1?2:0)}</h3>
 <p>À vitesse normale, le nombre moyen de pièces émises en ${plan.period} secondes représente le montant de la période. Deux fois plus d’argent donne deux fois plus de passages. Un petit montant peut demander plusieurs cycles.</p>
 <p>Les pièces circulent en boucle. L’échelle s’adapte à la période affichée. Les mouvements illustrent des totaux simulés, sans calendrier de prélèvements.</p>
 ${v3Phase==='year'?'<p>Mois moyen divise chaque flux annuel par 12, même pour les dépenses ponctuelles. Les montants sur les îlots sont arrondis. Le tableau sous la carte conserve les chiffres annuels et les soldes de fin d’année.</p>':''}
 <p>En mode Pas à pas, le trajet sélectionné est joué une fois. Le compteur progresse à chaque arrivée. La dernière pièce, plus petite, peut représenter le solde.</p>
 ${allowance?'<p>Les pointillés montrent une économie fiscale. Aucun paiement ne vient de l’État.</p>':''}
 <h3>Ce que mesurent les pourcentages</h3>
 <p>Les entrées et les sorties ont chacune leur propre total. ${plan.hub==='sci'?'Les impôts personnels payés après un versement de la société sont isolés du budget de la SCI. ':''}Choisis une ligne pour voir les montants au centime et le détail des opérations.</p>
 </div>`);
}
function v3Pick(id){
 v3Stop();v3Focus=v3Focus===id?null:id;v3Details();v3Reveal()
}
function v3Reveal(){
 if(!matchMedia('(max-width:1090px)').matches||v3Focus===null)return;
 const top=$('vAside').getBoundingClientRect().top,space=Math.min(325,innerHeight*.42);
 if(top>innerHeight-space)window.scrollBy({top:top-innerHeight+space,behavior:v3Paused?'instant':'smooth'});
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
  const routes=v3Data.plan.routes,index=routes.findIndex(f=>f.ids.includes(v3Focus));
  if(v3Phase!=='year'&&routes[index+1]){
   v3Focus=routes[index+1].key;v3Details()
  }else if(v3Phase==='sale'){v3Focus=null;v3Details();v3Stop();return}
  else v3Seek(v3Step()+1,true);
  v3Schedule()
 },(v3Phase!=='year'&&v3Focus!==null?8500:v3Phase==='year'&&v3Data.events.length?6600:3400)/v3Speed)
}
function v3Act(k,v){
 if(k==='v3Unit'&&v3Data){
  if(v3Monthly===(v==='month'))return;
  v3Stop();v3Monthly=v==='month';return v3Paint()
 }
 if(k==='v3Replay'&&v3Data){
  v3Paused=false;v3Scene?.pause(false);v3Stop();return v3Details()
 }
 if(k==='v3Walk'&&v3Data){
  v3Stop();v3Focus=v3Data.plan.routes[+v]?.key??null;v3Details();v3Reveal();return
 }
 if(k==='v3Property'&&v3Data)return v3Pick('property');
 if(k==='v3Scale'&&v3Data){v3Stop();return v3Scale()}
 if(k==='v3Choose'){v3Stop();return v3Choose()}
 if(k==='v3Strategy'){$('dialog').close();return v3Change({id:'v3Selector',value:v})}
 if(k==='v3Resume'){v3N=year;v3Phase='year';return go('learn')}
 if(k==='v3GoStep'){$('dialog').close();return v3Seek(v==='0'?0:v==='1'?1:r.horizon+1)}
 if(k==='v3Motion'){v3Paused=!v3Paused;v3Scene?.pause(v3Paused);if(v3Paused)v3Stop();v3Controls();return}
 if(k==='v3Play'){
  if(!v3Data)return;
  if(v3Play){v3Paused=true;v3Scene?.pause(true);return v3Stop()}
  if(v3Phase==='sale'&&v3Focus===v3Data.plan.routes.at(-1)?.key)v3Seek(0);
  v3Play=true;v3Paused=false;v3Scene?.pause(false);
  if(v3Phase==='year'){v3Focus=null;v3Details()}
  else if(typeof v3Focus!=='number'){v3Focus=v3Data.plan.routes[0]?.key??null;v3Details()}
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
