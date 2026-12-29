// Une seule agrégation pour la carte, les répartitions et la visite guidée.
(() => {
 'use strict';
 const colors = {
  tenant:'#008d72', saving:'#8655c0', home:'#8655c0', sci:'#087e73',
  bank:'#236fd0', works:'#db7716', state:'#cf4558', pro:'#087f99',
  property:'#008d72', notary:'#9f5a37'
 };
 function names(phase) {
  return {
   home:'Foyer', bank:'Banque', tenant:'Locataire', state:'État', sci:'SCI',
   works:'Prestataires', pro:'Cabinet', notary:'Notaire', saving:'Réserve',
   property:phase==='buy'?'Vendeur':phase==='sale'?'Acheteur':'Bien loué'
  };
 }
 function coinValue(largest) {
  // Une graduation 1, 2 ou 5, pour environ douze passages sur le trajet principal.
  const target=Math.max(.01,largest/12), ten=10**Math.floor(Math.log10(target));
  return Math.max(.01,[1,2,5,10].map(i=>i*ten).reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b));
 }
 const sum=rows=>rows.reduce((s,f)=>s+f.amount,0);
 function plan(m,monthly=false) {
  const divisor=monthly&&m.phase==='year'?12:1;
  const hub=m.sci?'sci':'home', routes=[], labels=names(m.phase);
  m.flows.forEach(({from,to,amount},i)=>{
   let line=routes.find(f=>f.from===from&&f.to===to);
   if(!line){
    const side=to===hub?'in':from===hub?'out':'other';
    const actor=side==='in'?from:to;
    // Une diminution d’impôt est une économie, jamais un virement du Trésor.
    const relief=from==='state';
    line={from,to,actor,side,relief,amount:0,ids:[],key:i,color:colors[actor]};
    routes.push(line);
   }
   line.ids.push(i);
   line.amount+=amount;
  });
  for(const f of routes)f.amount/=divisor;
  // En direct, la maison centrale est le budget du projet. La tirelire
  // illustre la part financée par le foyer ou le mouvement d’une réserve.
  if(!m.sci){
   labels.home='Projet';
   if(m.phase==='buy')labels.saving='Apport';
   if(m.phase==='year'&&m.effort>.005){
    const sources=routes.filter(f=>f.actor==='saving');
    labels.saving=sources.length===1&&sources[0].ids.length===1?'Complément':'Mon budget';
   }
  }
  const groups=['in','out','other'].map(side=>{
   const rows=routes.filter(f=>f.side===side).sort((a,b)=>b.amount-a.amount);
   const total=sum(rows);
   for(const f of rows)f.share=total?f.amount/total:0;
   return {side,rows,total};
  });
  const [income,outgoing,other]=groups;
  const ordered=groups.flatMap(g=>g.rows);
  const max=Math.max(.01,...routes.map(f=>f.amount));
  const unit=coinValue(max);
  return {hub,labels,routes:ordered,income,outgoing,other,max,unit,divisor,
          delta:income.total-outgoing.total,period:6};
 }
 // L’écart temporel entre deux passages dépend de la somme, jamais de la
 // longueur du trajet. L’animation est une boucle de comparaison des débits.
 function interval(line,plan) {
  return line.relief||!(line.amount>0)?Infinity:plan.period*plan.unit/line.amount;
 }
 // En pas à pas, un passage unique de chaque pièce puis du reliquat.
 // Le dernier crédit est toujours égal au montant d’origine, sans cumul d’arrondis.
 function batch(line,plan,length){
  if(line.relief||!(line.amount>0))return null;
  const count=Math.ceil(line.amount/plan.unit-1e-10)||1;
  const spacing=plan.period*plan.unit/plan.max;
  const travel=Math.min(2.1,Math.max(.92,length/88));
  const end=(count-1)*spacing+travel;
  return {count,spacing,travel,end,amount:line.amount,unit:plan.unit};
 }
 function progress(batch,t){
  const {count,spacing,travel,amount,unit,end}=batch;
  const done=t>=end;
  const delivered=done?count:Math.max(0,Math.floor((t-travel)/spacing)+1);
  const moving=[];
  for(let i=delivered;i<count&&i*spacing<=t;i++){
   moving.push({t:(t-i*spacing)/travel,fraction:Math.min(1,amount/unit-i)});
  }
  return {done,delivered,total:done?amount:delivered*unit,moving};
 }
 globalThis.Circuits=Object.freeze({plan,interval,names,batch,progress});
})();
