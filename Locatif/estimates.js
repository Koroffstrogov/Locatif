// Repères indépendants des montants saisis et du moteur de projection.
(()=>{
'use strict';
const limit=1e8;
const number=(n,max=limit)=>Number.isFinite(n)&&n>=0&&n<=max?n:null;
const cents=n=>Math.round((n+1e-9)*100)/100;
const fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:4});
const euros=n=>fmt(n)+' €';
const modes=['unknown','seller','included','extra'];
function clean(raw){
 const o=raw||{},asking=number(o.asking);
 const opts={
  taxRate:number(o.taxRate,1000),condoRate:number(o.condoRate,1000),
  agencyRate:number(o.agencyRate,100)??5,agencyMode:modes.includes(o.agencyMode)?o.agencyMode:'unknown',
  managementRate:number(o.managementRate,100)??7,management:o.management===true
 };
 if(asking!==null)opts.asking=cents(asking);
 return opts;
}

// Annonces relevées le 29 décembre 2026. Seuls les montants publiés servent
// de références, jamais une valeur estimée ou modifiée dans un projet.
const chavanoz=[
 ['Chavanoz · Evrovilla',808,64,'https://www.evrovilla.com/chavanoz%2B38%2Bappartement%2Bvente%2Br32529215.html?com=chavanoz&dep=38&marche=1&offset=1&sous_type=1&transaction=1'],
 ['Chavanoz · Figaro',880,63.72,'https://immobilier.lefigaro.fr/annonces/annonce-110504283.html']
];
const pont=[
 ['P2 · Pont-de-Chéruy',997,64,'https://www.orpi.com/annonce-vente-appartement-t3-pont-de-cheruy-38230-dca16b1a-d418-402d-bfb6-fd8afb875e4a/']
];
const condo=[
 ['C3 · Chavanoz',918,59,'https://www.efficity.com/achat-immobilier/appartement_59-m2_chavanoz_38230_30054867/'],
 ['P4 · Pont-de-Chéruy',1740,95.2,'https://www.orpi.com/annonce-vente-appartement-t4-pont-de-cheruy-38230-f698207e-ee68-48b3-b360-c255d2632329/'],
 ['C4 · Chavanoz',2320,84.71,'https://bskimmobilier.com/bien/chavanoz/appartement-de-84-71-m/355020']
];
function localTax(town){
 if(typeof town!=='string')return null;
 const name=town.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[\s()‐‑–—-]+/g,' ').trim().replace(/^38230 | 38230$/g,'');
 if(name==='chavanoz')return chavanoz;
 if(name==='pont de cheruy')return pont;
 return null;
}
function result(value,detail,refs=[],low=null,high=null){
 return {value,low,high,detail,refs};
}
function annual(listing,rate,tax){
 const area=number(listing.area,100000)||number(listing.carrez,100000);
 const basis=listing.area===area?'':' Carrez';
 const refs=tax?[{label:'Impôts · Base de calcul',url:'https://www.impots.gouv.fr/particulier/base-de-calcul'}]:[];
 const caution=tax?'La taxe dépend de la valeur locative cadastrale et des taux locaux. Demander le dernier avis.'
  :'Budget total avant récupération. Demander le décompte du syndic et la répartition des charges.';
 if(!area)return result(null,'Indiquer une surface en m² pour obtenir un montant annuel.',refs);
 if(rate!==null){
  const value=cents(area*rate);
  return result(value,'Hypothèse personnalisée de '+fmt(rate)+' €/m²/an × '+fmt(area)+' m²'+basis+' = '+euros(value)+'/an. '+caution,refs);
 }
 const local=localTax(listing.town);
 if(!local)return result(null,'Repères limités à Chavanoz et Pont-de-Chéruy. Préciser la commune ou saisir un montant personnalisé en €/m²/an.',refs);
 const rows=tax?local:condo;
 const rates=rows.map(([,amount,surface])=>amount/surface).sort((a,b)=>a-b);
 const center=tax?rates.reduce((sum,n)=>sum+n,0)/rates.length:rates[1];
 const method=tax?(rates.length===1?'Une seule annonce, sans fourchette':'Moyenne des deux annonces de Chavanoz au m²')
  :'Médiane des trois annonces au m² des deux communes';
 const links=rows.map(([name,amount,surface,url])=>({label:name+' · '+euros(amount)+'/an pour '+fmt(surface)+' m²',url}));
 // On extrapole avant l'arrondi. Les bornes sont les exemples extrêmes.
 const project=n=>50*Math.round(area*n/50);
 const value=project(center),range=rates.length>1;
 const detail=method+'. Environ '+fmt(cents(center))+' €/m²/an × '+fmt(area)+' m²'+basis+
  ', soit '+euros(value)+'/an après arrondi aux 50 € les plus proches. '+
  (range?'Les bornes reprennent les deux extrêmes. ':'')+caution;
 return result(value,detail,[...links,...refs],range?project(rates[0]):null,range?project(rates.at(-1)):null);
}
function agency(p,o){
 const refs=[{label:'Légifrance · Honoraires acquéreur',url:'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000033889160'}];
 const mode=o.agencyMode,rate=o.agencyRate;
 const net=number(p.price),fees=mode==='extra'?0:number(p.agency??0);
 const asking=o.asking??(net!==null&&fees!==null?number(cents(net+fees)):null);
 const invalid=()=>({...result(null,'Préciser un prix affiché et un total compris entre 0 et 100 000 000 €.',refs),price:0,total:0});
 if(asking===null)return invalid();
 const quote=(value,price,total,detail)=>({...result(value,detail,refs),price,total});
 if(mode==='seller')return quote(0,asking,asking,'Honoraires à la charge du vendeur. L’acheteur conserve le prix affiché de '+euros(asking)+' sans supplément.');
 const pct=fmt(rate)+' % TTC';
 if(mode==='included'){
  const price=cents(asking/(1+rate/100));
  return quote(cents(asking-price),price,asking,'Honoraires inclus. Prix net estimé à '+euros(price)+' en divisant '+euros(asking)+' par (1 + '+pct+'). La différence est déjà comprise dans le prix affiché. Vérifier le mandat.');
 }
 const amount=cents(asking*rate/100);
 if(mode==='extra'){
  const total=cents(asking+amount);
  if(total>limit)return invalid();
  return quote(amount,asking,total,'Honoraires en supplément. Hypothèse de '+pct+' sur '+euros(asking)+' hors honoraires. Total acheteur de '+euros(total)+' avant frais d’acte. Vérifier le mandat.');
 }
 return quote(amount,asking,asking,'Payeur inconnu. Ordre de grandeur de '+pct+' sur les '+euros(asking)+' affichés. Ne rien ajouter avant de vérifier le mandat.');
}
function management(p,o){
 const rate=o.management?o.managementRate:0;
 const rent=number(p.rent),monthly=rate===0?0:rent===null?null:cents(rent*rate/100);
 const detail=o.management?'Hypothèse de '+fmt(rate)+' % TTC des loyers hors charges encaissés.'+
  (rent===null?' Renseigner un loyer HC.':' Pour un mois complet, '+fmt(rate)+' % de '+euros(rent)+' donnent '+euros(monthly)+'.')+
  ' Vérifier le mandat et les frais de mise en location.':'Gestion directe, sans honoraires mensuels de gestion.';
 return {...result(rate,detail,[{label:'ANIL · Gestion locative',url:'https://www.anil.org/votre-besoin/gerer-un-bien/bailleur/gestion-de-la-location/'}]),monthly};
}
function quote(p,listing,options){
 const o=clean(options);
 return {propertyTax:annual(listing||{},o.taxRate,true),condo:annual(listing||{},o.condoRate,false),
  agency:agency(p||{},o),management:management(p||{},o)};
}
globalThis.Estimates=Object.freeze({clean,quote});
})();
