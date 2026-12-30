// Une quittance à occupation complète, puis les moyennes du moteur.
// Les essais de provision sont temporaires et ne modifient jamais le bail.
let chargeMode=false,chargeStep=0,chargePlayer=null;
const chargeSteps=['Loyer','Syndic','Taxe foncière','Tes charges','Déductions'];
function chargeSwitch(){
 return `<nav class="chSwitch" aria-label="Lecture des flux">
 <button data-act="chargeLesson:off" aria-pressed="${!chargeMode}">${ic('cube')}Tous les flux</button>
 <button data-act="chargeLesson:on" aria-pressed="${chargeMode}">${ic('play')}Charges · Qui paie quoi ?</button></nav>`;
}
function chargePage(){
 const years=Object.fromEntries(Array.from({length:r.horizon},(_,i)=>[i+1,'Année '+(i+1)+' · '+(v3Start()+i)]));
 if(r.errors.length)return chargeSwitch()+v3Error();
 return chargeSwitch()+`<section class="chLesson" id="chLesson">
 <nav class="chSteps" aria-label="Étapes de la leçon">${chargeSteps.map((s,i)=>'<button data-ch-step="'+i+'"><i>'+(i+1)+'</i>'+s+'</button>').join('')}</nav>
 <div class="chHeading"><h2 id="chQuestion"></h2>${choice('Année à illustrer',years,v3N,'','id="chYear"')}</div>
 <div id="chError" role="alert"></div>
 <div class="chGrid">
  <div class="chFilm">
   <div id="chDisplay">
    <div id="chBanner"></div>
    <div id="chWorld"><div id="chCanvas" aria-hidden="true"></div><div id="chLabels"></div></div>
    <div id="chLedger"></div>
    <div id="chStrip"></div>
   </div>
   <div class="chControls">
    <button id="chPrev" aria-label="Étape précédente">${ic('back')}</button>
    <button id="chPlay"></button>
    <input id="chTime" type="range" min="0" max="1000" step="1" value="0" aria-label="Progression de l’animation">
    <button id="chNext">Suite ${ic('next')}</button>
   </div>
   <div class="chMeta"><label><input id="chChain" type="checkbox"> Enchaîner les étapes</label>${choice('Vitesse de l’animation',{1:'× 1',2:'× 2','0.5':'× 0,5'},1,'','id="chSpeed"')}</div>
  </div>
  <div id="chExplain" aria-live="polite"></div>
 </div>
 <div id="chFoot"></div>
 </section>`;
}
const chColor={rent:'#06846c',advance:'#3170ca',cost:'#d57821',tax:'#c04071',deduct:'#7749b5',other:'#657990'};
function chRow(label,v,color='other',key=false){
 return `<div class="chRow ${key?'chStrong':''}" style="--ch-color:${chColor[color]}"><span>${label}</span><b>${cash(v)}</b></div>`;
}
function chSceneInfo(m,advance,trialTax){
 if(chargeStep===2&&trialTax!==null){
  const teomFull=trialTax/12,teom=teomFull*(1-p.vacancy/100);
  m={...m,teomFull,teom,ownerTax:m.tax-teom};
 }
 const owner=m.sci?'sci':'home',who=m.sci?'La SCI':'Le propriétaire';
 const flow=(from,to,label,v,tone,start,end)=>({from,to,label,amount:v,color:chColor[tone],start,end});
 const phase={names:{[owner]:who,tenant:'Locataire',pro:'Syndic',state:'Impôts',works:'Services'},flows:[],note:'',head:'',rows:'',caption:'',time:'Mois occupé'};
 const add=(...args)=>{if(args[3]>.0001)phase.flows.push(flow(...args))};
 const a=m.provision===null&&advance===null?m.recoverable:(advance??m.provision);
 const demo=advance!==null,unknown=m.provision===null;
 const c=m.hc+a;
 const reason=demo?'Essai local, sans modifier la simulation.':unknown?'Provision inconnue. L’exemple utilise la part de copropriété récupérable à pleine occupation.':(m.n>1?'Provision conservée à son montant initial pour illustrer la régularisation.':'La provision est une avance sur les dépenses du locataire.');
 phase.a=a;
 phase.owner=owner;
 phase.hint=reason;
 const row=chRow;
 if(chargeStep===0){
  phase.question='Que paie le locataire chaque mois ?';
  phase.metric='Versement du locataire'+(demo?' · essai':unknown?' · estimé':'');
  phase.count=(u,v)=>u+v;
  add('tenant',owner,'Loyer HC',m.hc,'rent',0,.66);
  add('tenant',owner,'Provisions',a,'advance',.55,1);
  phase.actors=['tenant',owner];
  phase.head='Une quittance, deux montants';
  phase.rows=row(m.meuble?'Loyer meublé HC':'Loyer hors charges',m.hc,'rent')+row('Avance sur les charges',a,'advance')+row('Charges comprises',c,'rent',true);
  phase.note='Sur '+cash(c)+' versés, '+cash(m.hc)+' rémunèrent la location. '+(a>.004?'Les '+cash(a)+' restants servent à régler des dépenses récupérables. Les ajouter au loyer HC dans la simulation gonflerait le revenu.':'Aucune avance n’est représentée ce mois-ci.');
  phase.caption='HC signifie hors charges. CC signifie charges comprises.';
  phase.more=(m.meuble&&abs(m.hc-m.baseHC)>.005?'Le loyer de base de '+cash(m.baseHC)+' devient '+cash(m.hc)+' HC avec l’ajustement du meublé. ':'Le loyer HC est la base de la simulation. ')+'Les provisions peuvent couvrir l’eau collective, le nettoyage des communs ou l’entretien courant de l’ascenseur. Leur contenu dépend du bail et du décompte.';
 }else if(chargeStep===1){
  const balance=12*(m.recoverable-a);
  phase.question='Qui règle les factures de l’immeuble ?';
  phase.metric='Paiement du propriétaire au syndic';
  phase.count=(_,v,t)=>m.grossCondo*Math.min(1,t/.58);
  phase.actors=['tenant',owner,'pro'];
  add(owner,'pro','Syndic',m.grossCondo,'cost',0,.58);
  add('tenant',owner,'Part locative',m.recoverable,'advance',.43,1);
  phase.head='Du syndic au reste à payer';
  phase.rows=row('Appel de fonds lissé',m.grossCondo,'cost')+row('Part du locataire',-m.recoverable,'advance')+row('Reste au propriétaire',m.grossCondo-m.recoverable,'cost',true);
  phase.note=who+' paie le syndic. Sur ce montant, '+cash(m.recoverable)+' sont récupérables selon la simulation. Les provisions de la première étape viennent en déduction de cette somme.';
  phase.caption='Les provisions de l’étape 1 se déduisent de la part locative.';
  phase.hint=reason+' '+(abs(balance)<.005?'Sur 12 mois loués, aucun écart.':balance>0?'Sur 12 mois loués, le locataire doit compléter de '+cash(balance)+'.':'Sur 12 mois loués, il faut lui rendre '+cash(-balance)+'.');
  phase.more='Sur 12 mois loués, '+cash(a*12)+' de provisions pour '+cash(m.recoverable*12)+' de dépenses récupérables de copropriété. '+(abs(balance)<.005?'Les comptes sont à l’équilibre.':balance>0?'Le locataire devrait compléter de '+cash(balance)+'.':'Le propriétaire devrait rendre '+cash(-balance)+'.')+' Ce calcul suppose que les provisions ne couvrent que le syndic. Il faut le décompte réel pour régulariser.';
 }else if(chargeStep===2){
  phase.question='Qui supporte la taxe foncière ?';
  phase.time='Moyenne mensuelle';
  phase.metric='Taxe foncière avant récupération'+(trialTax===null?'':' · essai');
  phase.count=(u)=>u;
  phase.actors=m.teom>.0001?['tenant',owner,'state']:[owner,'state'];
  add(owner,'state','Taxe foncière',m.tax,'tax',0,m.teom>.0001?.61:1);
  add('tenant',owner,'Ordures',m.teom,'advance',.5,1);
  phase.head='Les ordures ménagères à part';
  phase.rows=row('Avis annuel ramené au mois',m.tax,'tax')+row('Ordures récupérées',-m.teom,'advance')+row('Reste au propriétaire',m.ownerTax,'tax',true);
  phase.note='L’avis annuel de '+cash(12*m.tax)+' est payé par le propriétaire. La taxe d’enlèvement des ordures ménagères (TEOM) peut être demandée au locataire, hors frais de gestion.';
  phase.caption=m.teomFull?(m.teomFull-m.teom>.005?'Récupération diminuée par la vacance.':'Part récupérable comptée à pleine occupation.'):'Aucun remboursement de TEOM retenu ici.';
  phase.more=(m.teomFull?'Part d’ordures renseignée à occupation complète · '+cash(m.teomFull*12)+'/an. ':'Regarde la ligne « Ordures ménagères » du dernier avis avant de compléter ce poste. ')+
   'Si les provisions la couvrent déjà, isole-la des charges du syndic pour éviter un double remboursement. La taxe figure dans les impôts de l’accueil.';
 }else if(chargeStep===3){
  phase.question='Que comprennent mes charges de propriétaire ?';
  phase.time='Moyenne mensuelle';
  phase.metric=m.reserve?'Dépenses hors mise en réserve':'Charges nettes du graphique';
  phase.count=(u,v)=>u+v;
  phase.actors=['pro',owner,'works'];phase.names.works='Prestataires';
  add(owner,'pro','Copro nette',m.ownerCondo,'cost',0,.59);
  add(owner,'works','Autres charges',m.costs-m.ownerCondo-m.reserve,'other',.42,1);
  phase.head='Les charges de l’accueil';
  phase.rows=[['Copropriété nette',m.ownerCondo,'cost'],['Assurance propriétaire',m.pno],['Loyers impayés · garantie',m.gli],['Entretien payé',m.maintenance-m.reserve],['Mise en réserve',m.reserve],['Gestion locative',m.management],['Travaux hors réserve',m.extra],['Comptabilité',m.books],['Structure SCI',m.company],['Mobilier',m.refresh]].filter(([,v],i)=>i===0||abs(v)>.0001).map(args=>row(...args)).join('')+row('Charges de l’accueil',m.costs,'cost',true);
  phase.note=cash(m.grossCondo)+' de copropriété moins '+cash(m.recovered)+' récupérés en moyenne donnent '+cash(m.ownerCondo)+' à ta charge. '+(m.recoverable-m.recovered>.005?'La vacance réduit la part récupérée de '+cash(m.recoverable-m.recovered)+' par mois.':'Les dépenses propres au propriétaire s’y ajoutent.');
  phase.caption=m.reserve?cash(m.reserve)+' mis de côté en plus. Cette réserve reste disponible pour tes travaux.':'Dépenses nettes après remboursement du locataire.';
  phase.more='Le crédit de '+cash(m.loan)+' et les impôts de '+cash(m.ownerTax+m.fiscal)+' sont comptés séparément sur l’accueil. '+(m.relief?'L’économie fiscale de '+cash(m.relief)+' est incluse dans les entrées. ':'')+'Le solde mensuel moyen du bien est de '+cash(m.net)+'.';
 }else{
  phase.question='Qu’est-ce qui réduit le revenu imposable ?';
  phase.time='Exercice '+m.year;
  const micro=[1,3].includes(m.id);
  const gross=m.meuble?m.receipts:m.received;
  const annual=m.real?m.real.result:m.taxable;
  const bars=m.real?[['Loyers encaissés',m.received,'rent'],['Charges retenues',-m.real.deductible,'deduct'],['Financement déductible',-m.real.finance,'deduct'],['Forfait de gestion',-m.real.allowance,'deduct']]:
   micro?[[m.id===3?'Recettes avec charges':'Loyers encaissés',gross,'rent'],['Abattement appliqué',-Math.min(gross,m.id===1?gross*.3:Math.max(305/12,gross*.5)),'deduct']]:
   [[m.meuble?'Recettes avec charges':'Loyers encaissés HC',gross,'rent'],['Charges et financement',m.bookResult-gross+(m.sci?m.amort:0),'deduct'],['Amortissements retenus',-m.amort,'deduct']];
  const diff=annual-bars.reduce((s,[,v])=>s+v,0);
  if(abs(diff)>.0001)bars.push([m.id===1?'Effet des reports du foyer':diff>0?'Base ramenée à zéro':'Reports utilisés',diff,diff>0?'other':'deduct']);
  phase.ledger=bars.map(([label,value,tone])=>[label,value*12,tone]);
  phase.metric=m.real?'Résultat avant reports':m.sci?'Base de l’IS':'Base des prélèvements sociaux';
  phase.head=micro?'Le forfait remplace les frais réels':'Dans la mensualité du crédit';
  const creditTone=micro?'other':'deduct';
  phase.rows=row(m.bundledInsurance?'Intérêts, assurance incluse':'Intérêts',m.loanInterest,creditTone)+(m.bundledInsurance?'':row('Assurance du prêt',m.loanInsurance,creditTone))+row('Capital non déduit',m.capital,'other')+row('Crédit par mois',m.loan,'other',true);
  phase.note=m.deductionNote;
  phase.caption=micro?'Le violet représente l’abattement. Les frais réels ne s’ajoutent pas au forfait.':'Le violet réduit le résultat fiscal. Il n’y a aucun versement au propriétaire.';
  const clarify=m.sci?'':m.real||abs(m.taxable-m.baseIR)>.0001?' Base d’impôt sur le revenu du bien après ajustements · '+cash(m.baseIR*12)+'. ':'';
  phase.more=(m.microWarning?safe(m.microWarning)+' ':'')+m.taxNote+' '+(m.real?'Un déficit avant reports ne signifie pas un remboursement du même montant. ':'')+clarify+
   (m.relief?'Économie fiscale modélisée · '+cash(m.relief*12)+' sur l’année. ':'')+
   (m.fiscal||!m.relief?'Impôts modélisés hors taxe foncière · '+cash(m.fiscal*12)+' sur l’année.':'');
 }
 return phase;
}
function chRealDetails(m){
 if(!m.real)return '';
 const {works,condoDeduction,bank}=m.real;
 const lines=[
  ['Taxe foncière après récupération',m.ownerTax],
  ['Copropriété retenue après régularisation',condoDeduction],
  ['Assurance propriétaire et garantie loyers impayés',m.pno+m.gli],
  ['Entretien payé',m.maintenance-m.reserve],
  ['Gestion locative',m.management],['Travaux retenus',works]
 ];
 return `<div class="chDetails"><h3>Comment retrouver les ${cash(m.real.deductible*12)} de charges retenues ?</h3>
 ${lines.filter(([,v])=>abs(v)>.0001).map(([label,v])=>chRow(label,v*12,'deduct')).join('')}
 <p>Les frais de financement sont déduits séparément. Sur l’année, ils comprennent ${cash((m.loanInterest+m.loanInsurance)*12)} d’intérêts et d’assurance${bank?' et '+cash(bank*12)+' de frais de prêt':''}. La part de capital remboursée, soit ${cash(m.capital*12)}, reste en dehors du calcul.${m.reserve?' Même principe pour les '+cash(12*m.reserve)+' simplement mis en réserve.':''}</p></div>`;
}

// Les légendes restent en HTML au-dessus des deux couches du rendu Three.js.
function chargeLayout(scene,phase){
 const host=$('chCanvas'),w=host.clientWidth,h=host.clientHeight;
 const three=phase.actors.length===3,narrow=w<520;
 const size=Math.min(three?134:170,w*(three?.205:.263),h*(three&&narrow?.325:.51));
 const nodes=phase.actors.map((id,i)=>{
  const x=three?(narrow?[.19,.5,.81]:[.14,.50,.86])[i]:[.177,.823][i];
  const y=three&&narrow?[.27,.70,.27][i]:three?.54:.49;
  return {id,x:x*w,y:y*h,size};
 });
 let html='';
 const put=(x,y,cls,body)=>{html+='<span class="'+cls+'" style="left:'+x+'px;top:'+y+'px">'+body+'</span>'};
 for(const [i,n] of nodes.entries()){
  const top=three&&narrow&&i!==1;
  put(n.x,top?Math.max(14,n.y-size*.45-14):n.y+size*.45+14,'chActor',phase.names[n.id]);
 }
 const flows=phase.flows.map((f,i)=>{
  const x=nodes.find(a=>a.id===f.from),y=nodes.find(a=>a.id===f.to);
  const two=!three&&phase.flows.length>1;
  const bend=three?(narrow?0:-h*.09):two?(i?1:-1)*h*.185:0;
  let mx=(x.x+y.x)/2,my=(x.y+y.y)/2+bend+(two&&i?1:-1)*(narrow?33:39);
  if(three&&narrow){mx=x.x<w/2||y.x<w/2?w*.19:w*.81;my=h*.555}
  put(mx,my,'chFlowLabel','<i style="background:'+f.color+'"></i>'+safe(f.label)+'<b>'+cash(f.amount)+'</b>');
  return {...f,bend};
 });
 if(!flows.length)put(w*.5,h*.21,'chActor','Aucun paiement');
 $('chLabels').innerHTML=html;
 scene.update(nodes,flows);
}
function chargeGuide(m){
 const micro=[1,3].includes(m.id);
 const detail=micro?'Forfait, sans déduction séparée':m.sci||m.meuble?'Selon les comptes et les justificatifs':'Déductible si justifié';
 const examples=[
  ['Eau collective, entretien courant de l’ascenseur','Locataire, selon décompte',micro?'Pas de déduction séparée':m.sci||m.meuble?'Prendre aussi en compte le remboursement':'Part remboursée à exclure'],
  ['Honoraires du syndic, gestion, assurance propriétaire','Propriétaire',detail],
  ['Taxe foncière hors TEOM','Propriétaire',detail],
  ['Ordures ménagères hors frais de gestion','Locataire si récupérées','Éviter de compter deux fois la part récupérée'],
  ['Entretien réellement payé','Selon la nature des réparations',micro?'Couvert par le forfait':'Part admissible du propriétaire, sur justificatif'],
  ['Capital remboursé, argent mis en réserve','Propriétaire','Non déductible'],
  ['Intérêts du prêt et assurance emprunteur','Propriétaire',detail]
 ];
 const url=m.sci?'https://entreprendre.service-public.gouv.fr/vosdroits/F23575':m.meuble?'https://www.impots.gouv.fr/particulier/les-regimes-dimposition':'https://www.service-public.gouv.fr/particuliers/vosdroits/F1991';
 const source=(href,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+t+' ↗</a>';
 return `<details class="chGuide" ${chargeStep===4?'open':''}><summary>Quelles dépenses sont récupérables ou déductibles ?</summary>
 <p><b>Récupérer</b> signifie demander au locataire sa part. <b>Déduire</b> signifie diminuer le revenu imposable dans les conditions du régime choisi. La déduction de 100 € ne donne pas droit à 100 € de remboursement.</p>
 <div class="chTable"><div><b>Dépense</b><b>Qui la supporte ?</b><b>${safe(v3Names[m.id])}</b></div>
 ${examples.map(([k,a,b])=>'<div><strong>'+k+'</strong><span>'+a+'</span><span>'+b+'</span></div>').join('')}</div>
 <p>Les provisions donnent lieu à une régularisation sur justificatifs. Avec un forfait de charges, le principe est différent. En location nue au réel, il faut aussi régulariser les provisions versées au syndic à partir du décompte approuvé.</p>
 <div class="chSources">${source('https://www.service-public.gouv.fr/particuliers/vosdroits/F947','Charges locatives')}${source('https://www.service-public.gouv.fr/particuliers/vosdroits/F22730','TEOM')}${source(url,'Fiscalité')}${source('https://www.impots.gouv.fr/particulier/questions/comment-puis-je-deduire-les-provisions-pour-charges-de-mes-revenus-fonciers','Provisions de copropriété')}</div>
 </details>`;
}
function chargeMount(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const slider=$('chTime'),play=$('chPlay'),next=$('chNext'),prev=$('chPrev');
 const world=$('chWorld'),ledger=$('chLedger');
 let m,phase,scene,frame=0,last=0,t=0,running=false,disposed=false,advance=null,trialTax=null;
 let meter,progress,ledgerBars,phaseCost;
 const clamp=x=>Math.max(0,Math.min(x,1));
 const duration=8000;
 const setPlay=()=>{
  const text=running?'Pause':t>=1?'Rejouer':'Lire';
  play.innerHTML=ic(running?'pause':'play')+text;play.setAttribute('aria-label',text);
 };
 function seek(time){
  t=clamp(time);
  slider.value=Math.round(t*1000);
  slider.setAttribute('aria-valuetext',Math.round(t*100)+' %');
  slider.style.setProperty('--progress',t*100+'%');
  let value=0;
  if(phase.ledger){
   phase.ledger.forEach(([,v],i)=>{
    const u=clamp(t*phase.ledger.length-i);
    ledgerBars[i].style.transform='scaleX('+u+')';
    ledgerBars[i].parentElement.parentElement.classList.toggle('chPending',u===0);
    value+=v*u;
   });
  }else{
   scene?.seek(t);
   const amounts=phase.flows.map(f=>f.amount*clamp((t-f.start)/(f.end-f.start)));
   value=phase.count(amounts[0]||0,amounts[1]||0,t);
  }
  meter.textContent=cash(abs(value)<.005?0:value);
  progress.style.width=(100*t)+'%';
  phaseCost.classList.toggle('chComplete',t===1);
 }
 function pause(){
  cancelAnimationFrame(frame);frame=0;running=false;setPlay();
 }
 function tick(now){
  if(!running||disposed)return;
  if(last&&!document.hidden)seek(t+Math.min(now-last,100)*Number($('chSpeed').value)/duration);
  last=now;
  if(t===1){
   pause();
   if($('chChain').checked&&chargeStep<4)display(chargeStep+1,true);
  }else frame=requestAnimationFrame(tick);
 }
 function start(){
  if(running)return;
  if(t===1)seek(0);
  running=true;last=0;setPlay();frame=requestAnimationFrame(tick);
 }
 function onVisibility(){if(document.hidden)pause()}
 function resize(){
  if(phase&&!phase.ledger&&scene&&!disposed){chargeLayout(scene,phase);scene.seek(t)}
 }
 const observer=new ResizeObserver(resize);
 observer.observe(world);
 function trial(){
  if(chargeStep===2&&m.tax>.001){
   const cap=Math.floor(m.tax*1200+.0001)/100;
   const val=trialTax??(m.teomFull?+(m.teomFull*12).toFixed(2):Math.min(cap,120));
   return `<div class="chTrial">
    <label>TEOM incluse dans l’avis annuel <span><input id="chTaxAmount" type="number" step="any" min="0" max="${cap}" required inputmode="decimal" value="${Math.min(cap,+val.toFixed(2))}"> €</span></label>
    <div><button id="chTestTax">Tester</button><button id="chResetTax">Réinitialiser</button></div>
    <small>${trialTax!==null?'Essai limité à cette étape. La simulation reste inchangée.':m.teomFull?'Montant à pleine occupation, avant correction de vacance.':'Exemple fictif à tester. Vérifie le montant sur l’avis.'}</small></div>`;
  }
  if(chargeStep>1)return '';
  return `<div class="chTrial">
   <label>Provisions par mois <span><input id="chTrialAmount" aria-label="Essai de provisions mensuelles" inputmode="decimal" type="number" step="any" min="0" max="1000000" value="${+phase.a.toFixed(2)}"> €</span></label>
   <div><button id="chTry">Tester</button><button id="chReset">Réinitialiser</button></div>
   <small>${safe(phase.hint)}</small></div>`;
 }
 function display(step,animate=!reduced){
  pause();
  chargeStep=step;
  if(step!==2)trialTax=null;
  phase=chSceneInfo(m,advance,trialTax);
  for(const b of all('[data-ch-step]'))b.setAttribute('aria-pressed',String(+b.dataset.chStep===step));
  prev.disabled=!step;next.innerHTML=step===4?ic('back')+'Début':'Suite '+ic('next');
  $('chQuestion').textContent=phase.question;
  phaseCost=$('chDisplay');phaseCost.classList.toggle('chFiscal',!!phase.ledger);
  $('chBanner').innerHTML='<div><small>'+phase.metric+'</small><b id="chMeter"></b></div><strong>'+phase.time+'</strong>';
  meter=$('chMeter');
  world.hidden=!!phase.ledger;ledger.hidden=!phase.ledger;
  if(phase.ledger){
   const max=Math.max(1,...phase.ledger.map(([,v])=>abs(v)));
   ledger.innerHTML=phase.ledger.map(([k,v,tone])=>`<div class="chLedgerLine"><div><span>${k}</span><b>${signed(v)}</b></div><div><i style="width:${100*abs(v)/max}%;background:${chColor[tone]}"></i></div></div>`).join('');
   ledgerBars=ledger.querySelectorAll('i');
  }else{
   if(!scene){
    try{scene=ChargeScene.mount($('chCanvas'))}catch(err){console.warn('Illustration indisponible',err)}
   }
   if(scene)resize();
   else $('chLabels').innerHTML='<p class="chUnavailable">Animation indisponible. Tous les montants figurent dans le détail.</p>';
  }
  $('chStrip').innerHTML='<span>'+phase.caption+'</span><i></i>';
  progress=$('chStrip').querySelector('i');
  $('chExplain').innerHTML=`<div class="chKicker">Étape ${step+1} sur 5 · ${m.year} · ${step===4?'Crédit mensuel':'Par mois'}</div><h3>${phase.head}</h3>
   <div class="chRows">${phase.rows}</div>
   <p>${phase.note}</p>${trial()}
   <div class="chAction">${step<=1?btn('rental','Modifier le loyer et les charges','edit','link'):step===2?btn('go:rules','Renseigner la TEOM','edit','link'):step===3?btn('go:home','Retrouver ces charges','home','link'):btn('go:'+(m.sci?'sci':m.meuble?'study':'tax'),'Voir le calcul fiscal','receipt','link')}</div>`;
  $('chFoot').innerHTML=`<div class="chPoint"><b>${['À retenir','Régularisation annuelle','Vérifier sur l’avis','Le solde du mois','Effet sur le résultat'][step]}</b><span>${phase.more}</span></div>
   ${phase.ledger?'':'<p class="chKey">Épaisseur et nombre de pièces selon le montant relatif dans cette scène. Les petites flèches restent visibles. Les calculs précèdent l’arrondi au centime. La somme des montants affichés peut donc différer du total.</p>'}
   ${phase.ledger?chRealDetails(m):''}
   ${chargeGuide(m)}`;
  if($('chTestTax')){
   const amount=$('chTaxAmount');
   $('chTestTax').onclick=()=>{
    if(!amount.reportValidity())return;
    trialTax=+amount.value;display(step);
   };
   amount.onkeydown=e=>{if(e.key==='Enter')$('chTestTax').click()};
   $('chResetTax').onclick=()=>{trialTax=null;display(step)};
  }
  if($('chTry')){
   const amount=$('chTrialAmount');
   $('chTry').onclick=()=>{
    if(!amount.value||!amount.validity.valid){amount.required=true;amount.reportValidity();return}
    advance=+amount.value;display(step);
   };
   amount.onkeydown=e=>{if(e.key==='Enter')$('chTry').click()};
   $('chReset').onclick=()=>{advance=null;display(step)};
  }
  seek(animate?0:1);setPlay();
  if(animate)start();
 }
 function month(){
  pause();advance=null;trialTax=null;
  try{
   m=Charges.model(p,d,v3Regime,v3N);
  }catch(e){
   phase=null;
   $('chQuestion').textContent='Essaie une autre année ou un autre régime';
   $('chError').innerHTML=v3Error(e.message);
   $('chLesson').classList.add('chBlocked');
   return;
  }
  $('chError').replaceChildren();$('chLesson').classList.remove('chBlocked');
  display(chargeStep);
 }
 play.onclick=()=>running?pause():start();
 slider.oninput=()=>{pause();seek(+slider.value/1000);setPlay()};
 prev.onclick=()=>display(Math.max(0,chargeStep-1));
 next.onclick=()=>display((chargeStep+1)%5);
 $('chYear').onchange=e=>{v3N=+e.target.value;month()};
 for(const b of all('[data-ch-step]'))b.onclick=()=>display(+b.dataset.chStep);
 document.addEventListener('visibilitychange',onVisibility);
 month();
 return {pause,dispose(){
  disposed=true;pause();observer.disconnect();scene?.dispose();
  document.removeEventListener('visibilitychange',onVisibility);
 }};
}
