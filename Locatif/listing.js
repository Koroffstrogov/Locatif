// Données de l'annonce. Le modèle financier conserve uniquement le loyer HC,
// le budget annuel de copropriété et la fraction récupérable.
(()=>{
 'use strict';
 const states=Object.freeze({confirmed:'Confirmé',calculated:'Calculé',estimated:'Estimé',missing:'Manquant'});
 const keys=[...Object.keys(Engine.base).filter(k=>typeof Engine.base[k]==='number'&&k!=='offer'),'rentCC','provision'];
 const docs=['mandate','dpe','tax','condo','minutes','lease','quotes'];
 const facts=['town','area','carrez','rooms','annexes','dpe','ges','occupancy','lease','workPlan'];
 const str=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
 const number=(x,low=0,high=1e8)=>Number.isFinite(x)&&x>=low&&x<=high?x:null;
 const euro=x=>Math.round((x+1e-9)*100)/100;
 function url(s){
  if(typeof s!=='string'||s.trim().length>1500||!/^https?:\/\//i.test(s.trim()))return '';
  try{
   const u=new URL(s.trim());
   return u.username||u.password||!u.hostname?'':s.trim();
  }catch{return ''}
 }
 function date(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return '';
  const t=new Date(s);
  return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===s?s:'';
 }
 function clean(input){
  const x=input||{},sources={},quality={};
  for(const key of facts){
   const state=x.quality?.[key];
   if(typeof state==='string'&&Object.hasOwn(states,state)&&x[key])quality[key]=state;
  }
  for(const key of keys){
   const src=x.sources?.[key];
   if(!src||typeof src.state!=='string'||!Object.hasOwn(states,src.state))continue;
   const original=number(src.original,-100,2e8);
   sources[key]={state:src.state,detail:str(src.detail,450),url:url(src.url),date:date(src.date),original,
    at:Object.hasOwn(src,'at')?number(src.at,-100,2e8):original};
  }
  const provision=number(x.provision);
  const energy=k=>typeof k==='string'&&/^[A-G]$/.test(k)?k:'';
  return {example:typeof x.example==='string'&&/^sample-[CP][1-4]-20261229$/.test(x.example)?x.example:'',town:str(x.town,100),url:url(x.url),seen:date(x.seen),area:number(x.area,.01,100000),
   carrez:number(x.carrez,.01,100000),rooms:Number.isInteger(x.rooms)?number(x.rooms,1,1000):null,
   annexes:str(x.annexes,600),dpe:energy(x.dpe),ges:energy(x.ges),
   occupancy:['rented','occupied','vacant'].includes(x.occupancy)?x.occupancy:'',lease:date(x.lease),
   workPlan:str(x.workPlan,1200),checks:docs.filter(k=>Array.isArray(x.checks)&&x.checks.includes(k)),
   mode:x.mode==='cc'&&provision!==null?'cc':'hc',provision,
   recoveryMode:x.recoveryMode==='provision'&&provision!==null?'provision':'manual',sources,quality};
 }
 function empty(){
  const listing=clean();
  for(const key of ['price','rent','agency','propertyTax','condo','recovery','pno','maintenance','works','fees','down','insurance','gli','vacancy']){
   listing.sources[key]={state:'missing',at:0,original:null,detail:'',url:'',date:''};
  }
  return listing;
 }
 // Ne jamais réécrire un budget importé à partir de métadonnées discordantes.
 function restore(input,p){
  const x=clean(input);
  if(x.recoveryMode==='provision'&&(!p.condo||12*x.provision>p.condo+1e-7||
    Math.abs(x.provision*1200/p.condo-p.recovery)>.000051))x.recoveryMode='manual';
  return x;
 }
 function value(x,p,key){
  if(key==='rentCC')return x.provision===null?null:euro(p.rent+x.provision);
  if(key==='provision')return x.provision;
  return p[key];
 }
 function computed(x,p,k){
  return (k==='rent'&&x.mode==='cc')||(k==='rentCC'&&x.mode==='hc'&&x.provision!==null)||
   (k==='recovery'&&x.recoveryMode==='provision')||(k==='notary'&&p.deed?.auto)||(k==='insurance'&&p.rules?.indexedCover);
 }
 function provenance(x,p,k){
  const src=x.sources[k],v=value(x,p,k),auto=computed(x,p,k);
  const changed=!!src&&v!==src.at&&!(Number.isFinite(src.at)&&Number.isFinite(v)&&Math.abs(v-src.at)<1e-6);
  let state=v===null?'missing':auto?'calculated':changed||!src?'estimated':src.state;
  // Une formule ne rend pas plus fiables les hypothèses qui l'alimentent.
  if(auto&&['rent','rentCC','recovery'].includes(k)){
   const base=k==='recovery'?'condo':k==='rent'?'rentCC':'rent';
   const assumed=[base,'provision'].some(name=>['missing','estimated'].includes(provenance(x,p,name).state));
   if(assumed)state='estimated';
  }
  return {src,v,changed,state,auto:!!auto};
 }
 function calculate({mode,amount,provision,condo,recoveryMode,recovery}){
  if(!['hc','cc'].includes(mode)||number(amount,0,mode==='cc'?2e8:1e8)===null)throw Error('Indique le loyer mensuel. Il doit être positif ou nul.');
  if(provision!==null&&number(provision)===null)throw Error('Les provisions doivent être positives ou nulles.');
  if(mode==='cc'&&provision===null)throw Error('Précise les provisions pour retrouver le loyer hors charges.');
  if(mode==='cc'&&amount<provision)throw Error('Les provisions ne peuvent pas dépasser le loyer charges comprises.');
  const rent=mode==='cc'?euro(amount-provision):amount;
  if(rent>1e8)throw Error('Loyer hors charges trop élevé.');
  if(number(condo)===null)throw Error('Indique le budget annuel de copropriété.');
  if(recoveryMode==='provision'){
   if(provision===null)throw Error('Renseigne les provisions ou choisis un pourcentage indépendant.');
   if(!condo)throw Error('Indique le budget du syndic pour calculer la part récupérable.');
   if(provision*12>condo+1e-7)throw Error('Les provisions dépassent le budget de copropriété. Vérifie les autres postes ou saisis un pourcentage indépendant.');
   recovery=Math.min(100,provision*1200/condo);
  }
  if(number(recovery,0,100)===null)throw Error('La part récupérable doit être comprise entre 0 et 100 %.');
  return {rent,cc:provision===null?null:euro(rent+provision),recovery,owner:condo*(1-recovery/100),recoverable:condo*recovery/100};
 }
 globalThis.Listing=Object.freeze({states,facts,clean,url,date,empty,restore,calculate,provenance,value});
})();
