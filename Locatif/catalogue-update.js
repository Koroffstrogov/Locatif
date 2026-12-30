// Les deux migrations ne remplacent que les données du relevé d'origine.
// L'identifiant de l'annonce reste indépendant de celui du dossier importé.
const catalogV1=/*CATALOGUE_REF*/{};
function sameCatalogSource(before,now){
 return !!before&&!!now&&Object.keys(before).every(key=>before[key]===now[key]);
}
function restoreListing(x,item){
 const sample=exampleProjects.find(s=>isExample(item,s));
 const prior=sample&&catalogV1[sample.uid];
 if(item.catalogCopy===true)x.catalogCopy=true;
 if(Number.isInteger(item.catalogVersion)&&item.catalogVersion>=2)x.catalogVersion=item.catalogVersion;
 if(item.estimation)x.estimation=estimateConfig(item.estimation);
 // Les toutes premières sauvegardes ne contenaient que les chiffres et les notes.
 const legacy=prior&&!item.listing&&!x.catalogVersion;
 const original=legacy?{...sample.listing,sources:{...sample.listing.sources,...prior.sources}}:sample?.listing;
 x.listing=Listing.restore(item.listing||original,x.p);
 if(sample&&!item.listing&&x.p.rent!==sample.p.rent)x.listing.mode='hc';
 if(!prior||x.catalogVersion>=3||x.catalogCopy)return;
 const l=x.listing,template=sample.listing;
 const first=x.catalogVersion!==2;
 x.catalogVersion=3;
 // Les anciennes variantes de négociation et les fiches réaffectées à un autre bien
 // ne sont pas des annonces d'origine. Une reprise ne modifie pas ces scénarios.
 if(x.name!==prior.name||l.area!==template.area||l.town!==template.town||l.url!==template.url)return;
 if(first)updateCatalogCharges(x,sample,prior);
 updateCatalogFacts(x,sample,prior.v2);
 // Les premières notes n'avaient pas la ligne des estimations. Reconnaître
 // exactement ce texte pour qu'un réimport de l'original retrouve le même bien.
 if(first&&sample.estimation.auto.every(k=>x.estimation?.auto.includes(k))&&
    x.notes===sample.notes.split('\n').filter(line=>!line.startsWith('ESTIMATIONS · ')).join('\n'))x.notes=sample.notes;
}
function updateCatalogCharges(x,sample,prior){
 const l=x.listing,template=sample.listing;
 const same=k=>prior.sources[k]?.at===x.p[k]&&sameCatalogSource(prior.sources[k],l.sources[k]);
 const changes=new Set(),oldOptions=x.estimation;
 const options=estimateConfig(oldOptions||{...sample.estimation,agencyMode:sample.p.agency?'included':'unknown',asking:undefined,auto:[]});
 if(!oldOptions&&x.p.price===sample.p.price&&x.p.agency===sample.p.agency)options.asking=sample.estimation.asking;
 for(const k of sample.estimation.auto){
  if(!same(k)||options[k==='propertyTax'?'taxRate':'condoRate']!==null)continue;
  const amount=sample.p[k];
  if(k==='propertyTax'&&x.p.rules.teom>amount)continue;
  if(k==='condo'&&(x.p.fiscal21?.copro||l.recoveryMode==='provision'&&l.provision*12>amount))continue;
  if(k==='condo'&&l.recoveryMode==='provision'){
   const unchanged=same('recovery')&&l.provision===template.provision;
   x.p.recovery=l.provision*1200/amount;
   if(unchanged)l.sources.recovery=clone(template.sources.recovery);
  }
  x.p[k]=amount;l.sources[k]=clone(template.sources[k]);
  if(!options.auto.includes(k))options.auto.push(k);
  changes.add(k);
 }
 if(same('price')&&x.p.agency===sample.p.agency&&
   (sample.p.agency||sameCatalogSource(l.sources.agency,template.sources.agency)||sameCatalogSource(prior.v2.sources.agency,l.sources.agency))){
  l.sources.price=clone(template.sources.price);changes.add('price');
 }
 if(changes.size)x.estimation=options;
 const marker={'ACHAT':'price','COPRO':'condo','TAXE FONCIÈRE':'propertyTax'};
 const updates=sample.notes.split('\n');
 const notes=x.notes.split('\n').map(line=>{
  if(!prior.notes.includes(line))return line;
  const key=line.split(' · ')[0],field=marker[key];
  const confirmed=field&&x.p[field]===sample.p[field]&&sameCatalogSource(template.sources[field],l.sources[field]);
  if(!changes.has(field)&&!confirmed&&key!=='SIMULATION')return line;
  return updates.find(s=>s.startsWith(key+' · '))||line;
 }).join('\n');
 if(notes.length<=3000)x.notes=notes;
}
// Troisième édition. Les références v2 ne contiennent que les champs corrigés.
// Comparer montant ET origine avant d'actualiser une hypothèse. Une saisie ou
// une source personnelle, même au même prix, reste prioritaire.
function updateCatalogFacts(x,sample,prior){
 const l=x.listing,target=sample.listing,opt=x.estimation;
 const original=k=>sameCatalogSource(prior.sources[k],l.sources[k]);
 const seller=sample.estimation.agencyMode==='seller'&&x.p.agency===0&&!x.p.rules.indexedAgency&&
  (!opt||opt.agencyMode==='unknown'&&opt.agencyRate===5)&&
  (original('agency')||sameCatalogSource(target.sources.agency,l.sources.agency));
 if(seller){
  if(!opt)x.estimation=estimateConfig({});
  x.estimation.agencyMode='seller';
 }
 for(const key of Object.keys(prior.sources)){
  if(!original(key)||x.p[key]!==sample.p[key])continue;
  if((key==='agency'||key==='price')&&!seller)continue;
  if(key==='notary'&&!x.p.deed?.auto)continue;
  l.sources[key]=clone(target.sources[key]);
 }
 for(const [key,old] of Object.entries(prior.facts)){
  if(l[key]!==old.value||l.quality[key]!==old.quality)continue;
  l[key]=target[key];l.quality[key]=target.quality[key];
 }
 const updates=sample.notes.split('\n');
 const notes=x.notes.split('\n').map(line=>{
  if(!prior.notes.includes(line))return line;
  const prefix=line.split(' · ')[0];
  if(prefix==='ACHAT'&&(!seller||x.p.price!==sample.p.price))return line;
  if(prefix==='LOYER'&&!sameCatalogSource(target.sources.rent,l.sources.rent))return line;
  return updates.find(s=>s.startsWith(prefix+' · '))||line;
 }).join('\n');
 if(notes.length<=3000)x.notes=notes;
}
