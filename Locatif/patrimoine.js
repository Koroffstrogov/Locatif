// TRI du patrimoine consolidé, avec les excédents conservés jusqu'à la vente.
// Les paiements du foyer sont les seuls flux intermédiaires de cette convention.
function patrimoineMetrics(set,n,rate){
 const row=set.annual[n-1],months=[],i=Investment.monthlyRate(rate);
 let balance=row.down;
 for(let y=0;y<n;y++){
  for(const deposit of set.annual[y].deposits){
   balance=balance*(1+i)+deposit;
   months.push({deposit});
  }
 }
 const cost=row.down+row.paid;
 return {tri:Investment.equivalent(row.down,months,cost+row.gain),fundGain:rate===0?0:balance-cost};
}

function patrimoinePanel(c,sci){
 try{
  c??=RegimeStudy.compare(p,d.furnished,d.sale);
  sci??=Sci.compare(sciProject(),d.sci,d.sale);
  const sets=[...c.sets,...sci.sets],n=d.sale.selected,dates=Resale.datesFor(n),rate=d.investRate;
  const palette=['#15765f','#7199ab','#bd722d','#916aad','#305887','#2a909f'];
  const excluded=(set,b)=>Boolean(b.blocked||(!sci.x.liquidate&&set.id>=4));
  const matrix=sets.map(set=>dates.map(age=>{
   const b=set.annual[age-1],skip=excluded(set,b);
   return {b,set,skip,age,...(skip?{}:patrimoineMetrics(set,age,rate))};
  }));
  const top=dates.map((_,j)=>Math.max(...matrix.filter(row=>!row[j].skip).map(row=>row[j].b.gain)));
  const rows=matrix.map(cols=>cols[dates.indexOf(n)]);
  const valid=rows.filter(v=>!v.skip),values=valid.map(v=>v.b.gain);
  const lo=Math.min(0,...values),hi=Math.max(0,...values),span=hi-lo||1,z=-100*lo/span;
  const mark=({set})=>`<i class="pt22Swatch" style="background:${palette[set.id]}"></i>${safe(set.name)}`;
  const reason=({b})=>b.blocked||'Hors classement · sortie incomplète';
  const money=v=>eur(v,0),asRate=v=>Number.isFinite(v)?pct(v):'—';
  const bar=v=>{
   const {b,tri,fundGain,skip,set}=v;
   const gain=b.gain,gap=gain-fundGain;
   if(skip)return `<div class="pt22Row pt22Off"><span class="pt22Name">${mark(v)}</span><span>${safe(reason(v))}</span></div>`;
   return `<div class="pt22Row ${Math.abs(hi-gain)<.005&&hi>0?'pt22Top':''}">
    <span class="pt22Name">${mark(v)}${b.risk?' *':''}</span>
    <span class="pt22Track" aria-hidden="true"><i style="left:${100*(Math.min(0,gain)-lo)/span}%;width:${100*Math.abs(gain)/span}%;background:${palette[set.id]}"></i></span>
    <strong class="pt22Gain" title="${cash(gain)}">${money(gain)}</strong>
    <span class="pt22Stat"><small>TRI</small>${asRate(tri)}</span>
    <span class="pt22Stat" title="${cash(fundGain)}"><small>Placement</small>${money(fundGain)}</span>
    <span class="pt22Stat ${gap<-.005?'orange':'green'}" title="${signed(gap)}"><small>Écart</small>${signedSale(gap)}</span>
   </div>`;
  };
  const ages=dates.map(t=>`<button type="button" class="tlchip ${n===t?'rgActive':''}" data-act="rgAge:${t}" aria-pressed="${n===t}">${yearsLabel(t)}</button>`).join('');
  const grid=tbl(['Gain net',...dates.map(t=>yearsLabel(t))],matrix.map(cols=>
    `<tr><td>${mark(cols[0])}</td>${cols.map(({b,skip,age,tri},j)=>skip?'<td>—</td>':
      `<td class="${Math.abs(top[j]-b.gain)<.005?'pt22Best':''} ${age===n?'pt22Pick':''}" title="${cash(b.gain)}">${money(b.gain)}<small>${asRate(tri)}</small></td>`
    ).join('')}</tr>`
  ).join(''));
  const csv=['Scénario;Années;Apport initial;Efforts cumulés;Gain net foyer;TRI annuel (%);Taux placement (%);Gain placement;Écart;Statut'];
  const csvNum=v=>Number.isFinite(v)?v.toFixed(2).replace('.',','):'';
  for(const cols of matrix)for(const v of cols){
   const {b,set,age,skip,tri,fundGain}=v;
   csv.push([set.name,age,...[b.down,b.paid,skip?null:b.gain,tri,rate,fundGain,b.gain-fundGain].map(csvNum),skip?reason(v):b.risk?'Statut LMNP à vérifier':''].join(';'));
  }
  return `<section class="box pt22" aria-label="Comparateur patrimonial">
   <div class="between"><div><h2>Comparateur patrimonial</h2><p class="sub">Gain net du foyer à ${yearsLabel(n)} après vente et remboursement du prêt</p></div>
    ${view==='study'?btn('go:sci','Paramétrer la SCI','settings','btn'):btn('go:study','Détail des régimes en direct','compare','btn')}
   </div>
   <div class="pt22Menu">${ages}</div>
   <div class="pt22Plot" style="--pt22zero:${z}%">
    <div class="pt22Row pt22Titles"><span>Scénario</span><span></span><span>Gain net</span><span>TRI annuel</span><span>Placement</span><span>Écart</span></div>
    ${rows.map(bar).join('')}
   </div>
   <p class="sub">Pour chaque scénario, le placement reçoit le même apport et les mêmes efforts mensuels. Un écart positif favorise l’immobilier. ${btn('go:invest','Taux net de '+pct(rate),'wallet','link')}</p>
   ${sci.x.liquidate&&rows[5].b.received<.005&&Math.abs(rows[4].b.gain-rows[5].b.gain)<.005?'<p class="sub"><b>Pourquoi deux gains SCI identiques ?</b> Jusqu’à la vente, la SCI n’a pu ni rembourser les comptes courants ni verser de dividendes. Les deux stratégies aboutissent donc au même résultat.</p>':''}
   ${sci.x.liquidate?'':'<p class="sub orange">Sans liquidation, une partie du patrimoine reste dans la SCI. Les gains encaissés sont détaillés dans l’onglet SCI.</p>'}
   ${rows.some(v=>v.b.risk)?'<p class="sub orange">* Vérifie ton statut LMNP avant de comparer les gains du meublé.</p>':''}
   ${!p.rules.autoTax||Object.keys(c.s.taxes).length?'<p class="sub orange">Le calcul de l’impôt de cession du nu dépend des montants saisis dans Revente. Vérifie chaque horizon.</p>':''}
   <div class="pt22Foot"><a download="Locatif-6-scenarios.csv" class="link" href="data:text/csv;charset=utf-8,${encodeURIComponent('\uFEFF'+csv.join('\r\n'))}">${ic('download')}Exporter les six scénarios</a></div>
   <details class="pt22More"><summary>Gains et TRI à toutes les échéances</summary>
    <p class="sub">Le plus grand gain de chaque colonne est surligné. Les tirets signalent un scénario écarté ou un taux impossible à calculer.</p>
    ${grid}
    <p class="sub">Le taux de rendement interne (TRI) annualisé tient compte de la date des versements. Les excédents sont conservés jusqu’à la vente. En direct, ils suivent le taux de trésorerie du projet. En SCI, les sommes disponibles et les distributions sont conservées sans intérêts. Le gain déduit l’apport initial et les efforts cumulés.</p>
   </details>
  </section>`;
 }catch(error){return notice('Comparaison indisponible · '+safe(error.message),'caution')}
}
