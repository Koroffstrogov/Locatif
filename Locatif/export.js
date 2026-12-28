// Rendu hors ligne. Seules les données fournies au moment de l'export sont lues.
(() => {
  'use strict';
  const fr = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const rounded = (x, decimals) => Math.abs(x) < 0.5 / 10 ** decimals ? 0 : x;
  const fmt = (x, digits = 2) => Number.isFinite(x)
    ? (digits === 2 ? fr : whole).format(rounded(x, digits)) : '—';
  const eur = (x, digits = 2) => fmt(x, digits) + ' €';
  const pct = x => fmt(x) + ' %';
  const escape = v => String(v ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch]);
  const plainName = value => String(value || 'Mon projet').normalize('NFC')
    .replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\s+/g,' ').trim().slice(0,100) || 'Mon projet';
  const stem = name => 'Locatif-' + (plainName(name).replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .slice(0,66).replace(/^-+|-+$/g, '') || 'Projet');
  const check = r => {
    if (!r?.years?.length || !r?.months?.length || r.errors?.length) {
      throw new Error('Corrige les hypothèses du projet avant de lancer cet export.');
    }
  };
  function csv(p, r, name) {
    check(r);
    const offer = p.mode === 'offer';
    const headers = [
      'Mois de détention','Année','Mois dans l’année',
      offer ? 'Intérêts et assurance estimés (€)' : 'Intérêts (€)',
      ...offer ? [] : ['Assurance (€)'],
      'Capital remboursé (€)','Échéance assurance comprise (€)','Capital restant dû (€)',
      'Net avant financement (€)','Trésorerie avant impôts (€)','Impôts lissés (€)','Trésorerie après impôts (€)','Versement personnel (€)','Excédent (€)','Mise en réserve (€)','Prélèvement sur réserve (€)','Réserve disponible (€)','TMI (%)'
    ];
    const decimal = value => {
      if (!Number.isFinite(value)) throw new Error('Montant manquant dans l’échéancier.');
      return rounded(value,2).toFixed(2).replace('.',',');
    };
    // Les seules cellules textuelles sont des libellés constants. Aucune saisie
    // utilisateur, notamment le nom du projet, ne devient une formule Excel.
    const lines = r.months.map((m,i) => {
      const amounts = [m.interest, ...offer ? [] : [m.insurance], m.principal, m.payment,
        m.balance, m.before + m.payment, m.before, m.before - m.after, m.after,Math.max(0,-m.after),Math.max(0,m.after),r.years[m.year-1].contribution/12,i%12===0?r.years[m.year-1].drawn:0,r.years[m.year-1].wallet-(11-i%12)*r.years[m.year-1].contribution/12,r.years[m.year-1].tmi];
      return [i+1,Math.floor(i/12)+1,i%12+1,...amounts.map(decimal)].join(';');
    });
    const file = new Blob(['\uFEFF', headers.join(';'), '\r\n', lines.join('\r\n'), '\r\n'],
      { type:'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(file);
    try {
      a.href = url;
      a.download = stem(name) + '-mensuel.csv';
      a.hidden = true;
      document.body.appendChild(a);
      a.click();
    } finally {
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }
  const css = `
    @page {size:A4 landscape;margin:10mm 11mm}
    *{box-sizing:border-box}
    html{font:12px/1.36 system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#142e40;background:#fff}
    body,h1,h2,h3,p{margin:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .page{display:flex;flex-direction:column;min-height:187mm;break-before:page;page-break-before:always}
    .page:first-child{break-before:auto;page-break-before:auto}
    header,footer,.line,.heading{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
    header{border-bottom:1px solid #bcd1d3;padding-bottom:7px;align-items:center;font-size:11px;color:#425f71}
    header strong{font-size:19px;color:#102d41;letter-spacing:-.7px;margin-right:14px}
    header strong:before{display:inline-block;content:'';height:15px;width:5px;border-left:5px solid #d97430;vertical-align:-1px;margin-right:3px}
    .heading{align-items:center;margin:15px 0 12px}
    .heading>div{min-width:0}h1{font-size:24px;line-height:1.15;letter-spacing:-.7px;overflow-wrap:anywhere}
    h2{color:#0a615f;font-size:14px;margin-bottom:6px;letter-spacing:-.2px}
    .heading p{color:#4b6473;font-size:11.5px;margin-top:4px;overflow-wrap:anywhere}
    .context{color:#0a615f;font-size:12px;font-weight:650;white-space:nowrap}
    .kpis{display:grid;grid-template-columns:repeat(4,1fr);background:#eff6f5;margin-bottom:14px;border-top:2px solid #0a6b69;break-inside:avoid}
    .kpi{padding:10px 13px}.kpi+.kpi{border-left:1px solid #cfe0df}
    .kpi span,.kpi small{display:block;color:#365260;font-size:11px}
    .kpi b{display:block;font-size:21px;line-height:1.3;letter-spacing:-.4px;margin:3px 0}
    .kpi:last-child b{color:#96430d}
    .panels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
    .line{font-size:11.5px;border-bottom:1px solid #e1eaeb;padding:4px 0;gap:6px;break-inside:avoid}
    .line b{font-weight:600;white-space:nowrap}
    .line.final{color:#075b59;border-bottom:none;font-weight:700}
    .notes{font-size:11px;color:#385364;margin:12px 0 2px}
    .notes p{margin:4px 0;overflow-wrap:anywhere;break-inside:avoid}
    .warning{border-left:3px solid #da7332;padding-left:9px;color:#7e3a15}
    footer{margin-top:auto;color:#4c6575;border-top:1px solid #bcd1d3;padding-top:7px;font-size:10.5px;break-inside:avoid}
    footer b{white-space:nowrap;color:#0a615f}
    .tail{min-height:10px;flex-grow:1}
    table{width:100%;border-spacing:0;border-collapse:collapse;font-size:10.8px;line-height:1.24}
    th,td{text-align:right;padding:6px 3px;white-space:nowrap;border-bottom:1px solid #dce5e7}
    thead th{color:#153449;font-weight:650;background:#e8f1f1;border-top:2px solid #0c6667;vertical-align:bottom;padding:8px 3px}
    tr{break-inside:avoid}tbody tr:nth-child(even){background:#f5f8f9}
    tr>*:first-child{text-align:center}td:last-child,th:last-child{font-weight:700;color:#075b59;padding-right:6px}
    .peak th:first-child{color:#994414;border-left:3px solid #d97430}
    tfoot{color:#153449;font-weight:700;border-top:2px solid #b1c8cc}
    .long{font-size:9.2px}.long th,.long td{padding-left:1.5px;padding-right:1.5px}
    @media screen{html{background:#e5ecee}body{width:297mm;margin:18px auto}.page{background:#fff;margin-bottom:14px;padding:10mm 11mm;min-height:210mm}}

    html{color:#173832;font:12.5px/1.35 "Segoe UI",system-ui,sans-serif}
    header{border-bottom-color:#b9d1c9}
    header strong,h1{color:#123e38}
    header strong:before{display:none}
    .brand{width:24px;height:24px;vertical-align:-5px;margin-right:8px}
    .heading>div:first-child{flex:1}
    .heading .context{max-width:39%;overflow-wrap:anywhere;white-space:normal;text-align:right}
    h2,.context,.line.final,footer b,td:last-child,th:last-child{color:#09594b}
    h2{font-size:15px}
    .kpis{background:#edf5f1;border:none;border-radius:10px;overflow:hidden}
    .kpi{padding:9px 14px}
    .kpi:first-child{background:#123e38;color:#d6efb0}
    .kpi:first-child span,.kpi:first-child small{color:white}
    .kpi:last-child b{color:#123e38}
    .kpi b{line-height:1.15;letter-spacing:-.7px;font-size:22px}
    .kpi span,.kpi small{font-size:11.5px}
    .kpi span{font-weight:600}
    .explain{margin:0 0 15px;display:grid;grid-template-columns:1.8fr 1fr;gap:22px;align-items:center}
    .story{font-size:13px;line-height:1.48;background:#f8f2e7;border-radius:10px;padding:13px 15px}
    .story h2{color:#814517;margin:0 0 5px}
    .story p+p{margin-top:7px}
    .bar,.legend{display:flex;align-items:center}
    .bar{border-radius:4px;overflow:hidden;background:#e4eeea;height:19px}
    .bar i{display:block;height:100%}
    .legend{gap:4px 14px;flex-wrap:wrap;font-size:11.4px;margin:6px 0 12px}
    .legend span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
    .legend i{display:inline-block;width:9px;height:9px;border-radius:50%}
    .explain .legend:last-child{margin-bottom:0}
    .bar-title{font-size:11.5px;font-weight:650;color:#335853;margin:6px 0 4px;display:flex;justify-content:space-between}
    .panels{gap:19px}
    .line{font-size:11.8px;padding:4px 0}
    .small-note{font-size:11.5px;color:#425f5a;line-height:1.42;margin:10px 0 0}
    .pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}
    .pair>section{min-width:0}
    .chart-sub{font-size:11px;color:#47675e;margin-bottom:4px}
    .pair figure{margin:0}
    .pair svg{display:block;width:100%;height:auto}
    .pair .key{margin-top:1px;display:flex;gap:12px;flex-wrap:wrap;font-size:12px;font-weight:600}
    .chart-note{font-size:12.5px;line-height:1.38;color:#253f3e;margin:6px 0 2px}
    .pair h2{margin-bottom:2px}
    .taxbox{margin:14px 0 10px;padding:12px 15px;background:#edf5f1;border-radius:10px}
    .taxbox p{font-size:12.5px}
    .taxbox h2{margin-bottom:4px}
    .facts{display:grid;grid-template-columns:1fr 1fr;gap:18px;font-size:11.7px;line-height:1.44}
    .facts p+p{margin-top:4px}
    .caveats{font-size:11px;color:#734019;background:#fbf4e8;padding:8px 12px;margin:9px 0 2px;border-radius:7px}
    .caveats p+p{margin-top:2px}
    .notes p{font-size:11px;line-height:1.4}
    .peak th:first-child{border-left-color:#c97742}
    thead th{color:#123e38;border-top-color:#087963;background:#e8f3ed}
    .dense .heading{margin:10px 0}
    .dense .heading h1{font-size:21px}
    .dense .line{font-size:11px;padding:3px 0}
    .dense .kpi b{font-size:18px}
    .dense .story{font-size:12px}
    .dense .chart-note,.dense .taxbox p,.dense .facts{font-size:11.5px}
    .dense .caveats{font-size:10.4px}
    .dense .taxbox{margin:8px 0}
    .dense .bar{height:16px}
    .dense .legend{font-size:10.4px;margin-bottom:6px}
    .dense .pair svg{height:125px}
    tbody td,tbody th{padding-top:5px;padding-bottom:5px}
    .resale .heading{margin:9px 0}
    .resale .heading h1{font-size:23px}
    .exit-overview{display:grid;grid-template-columns:1.45fr 1fr;gap:22px;margin-bottom:9px}
    .exit-overview h2{margin-bottom:3px}
    .exit-plot svg{width:100%;height:171px;display:block;margin:3px 0}
    .exit-plot .chart-sub{font-size:11.5px}
    .exit-ledger{background:#edf5f1;border-radius:10px;padding:10px 15px}
    .exit-ledger .line{padding:2px 0;border-bottom-color:#d5e4dd}
    .exit-ledger .subtotal{font-weight:650;color:#09594b}
    .exit-ledger .final{font-weight:700;font-size:14px;border:0;padding:5px 0 0}
    .resale .loss,.resale .loss b{color:#9e451c}
    .resale tbody .chosen{background:#e2f1e9}
    .resale tbody .chosen th{border-left:3px solid #087963}
    .resale tbody td,.resale tbody th{padding-top:4px;padding-bottom:4px}
    .resale .notes{font-size:11.4px;margin-top:8px}
    .resale .notes p{font-size:inherit;margin:3px 0}
    .resale .notes b{color:#09594b}
    .resale .notes .tax-note{color:#78431f}
    .resale.dense .exit-ledger .line{padding:2px 0}
    .resale.dense .exit-plot svg{height:157px}
    .resale.dense .notes{font-size:10.7px}
    .alternatives .exit-overview{grid-template-columns:1.55fr 1fr;gap:21px;margin-bottom:12px}
    .alternatives .legend{margin:4px 0 3px;font-size:12px;font-weight:600;gap:13px}
    .alternatives .exit-plot svg{height:auto;max-height:211px}
    .alternatives .exit-ledger{padding:12px 16px}
    .alternatives .exit-ledger .line{padding:4px 0;font-size:12.4px}
    .alternatives .exit-ledger .headline{color:#075b50;line-height:1.2;font-size:20px;letter-spacing:-.4px;margin:6px 0 3px;text-wrap:balance}
    .alternatives .exit-ledger .fund,.alternatives .fund{color:#365d96}
    .alternatives .equal-note{margin-top:7px;line-height:1.35;font-size:12px;color:#294c43}
    .alternatives table{font-size:11.5px}
    .alternatives table.long{font-size:9.6px}
    .alternatives .notes p{font-size:11.6px}
    .alternatives.dense .exit-plot svg{height:184px}
    .alternatives.dense .exit-ledger .line{font-size:11.5px;padding:2px 0}
    .alternatives.dense .exit-ledger .headline{font-size:17px}
    .alternatives.dense .equal-note,.alternatives.dense .notes p{font-size:10.8px}
    @media print{.page{min-height:186mm}}
  `;

  const ink='#123e38', green='#087963', clay='#c97742', indigo='#607aa1', mint='#7bb5a1', sage='#d6efb0';
  // Les deux barres réunissent les mêmes euros vus depuis les deux côtés du budget.
  function budgetBar(label,parts){
    const total=parts.reduce((n,[,v])=>n+v,0);
    const shown=parts.filter(([,v])=>v>0.00001);
    return `<div class="bar-title"><span>${label}</span><b>${eur(total)}</b></div>
      <div class="bar" aria-hidden="true">${shown.map(([,v,c])=>'<i style="width:'+100*v/total+'%;background:'+c+'"></i>').join('')}</div>
      <div class="legend">${shown.map(([t,v,c])=>'<span><i style="background:'+c+'"></i>'+t+' <b>'+eur(v)+'</b></span>').join('')||'Aucun flux'}</div>`;
  }
  // Les efforts peuvent être positifs ou négatifs. Toujours matérialiser le zéro.
  function monthlyChart(years,kind){
    const funding=kind==='credit';
    const values=years.map(row=>funding?row.payment/12:row.effort);
    const n=years.length,left=74,right=491,top=10,bottom=124;
    const high=Math.max(0,...values),low=Math.min(0,...values);
    const max=high===low?1:high,min=low;
    const scale=(bottom-top)/(max-min);
    const y=v=>bottom-(v-min)*scale;
    const w=(right-left)/n;
    const x=i=>left+w*(i+.5);
    const width=Math.min(w*.8,38);
    const bluegrey='#466960',grid='#d9e7e2';
    const axisText=(xp,yp,text,anchor='end')=>`<text x="${xp}" y="${yp}" font-size="11.5" fill="${bluegrey}" text-anchor="${anchor}">${text}</text>`;
    const tickText=v=>Math.abs(v)>=1000000?fmt(v/1e6,2)+' M':Math.abs(v)>=10000?fmt(v/1000,0)+' k':fmt(v,max-min<10?2:0);
    const ticks=[min,max];
    if(min<0&&max>0){
      if(y(min)-y(0)<15)ticks.shift();
      else if(y(0)-y(max)<15)ticks.pop();
      ticks.push(0);
    }else ticks.push((max+min)/2);
    const axes=ticks.map(v=>`<path d="M${left} ${y(v)}H${right}" fill="none" stroke="${v===0?bluegrey:grid}" stroke-width="1"/>${axisText(left-7,y(v)+4,tickText(v))}`).join('');
    const idx=Array.from(new Set(Array.from({length:Math.min(n,6)},(_,i)=>Math.round(i*(n-1)/Math.max(1,Math.min(n,6)-1)))));
    const legend=idx.map(i=>axisText(Math.max(left+10,Math.min(x(i),right-14)),bottom+18,'An '+(i+1),'middle')).join('');
    const plot=years.map((row,i)=>{
      const rect=(base,value,color)=>`<rect x="${x(i)-width/2}" y="${y(base+Math.max(value,0))}" width="${width}" height="${scale*Math.abs(value)}" fill="${color}"/>`;
      return funding?rect(0,row.principal/12,green)+rect(row.principal/12,(row.interest+row.insurance)/12,clay):
        rect(0,row.effort,row.effort>0?clay:green);
    }).join('');
    const key=funding?[['Capital remboursé',green],['Intérêts et assurance',clay]]:[['À verser',clay],['Excédent',green]];
    return `<figure><svg role="img" aria-label="${funding?'Répartition de la mensualité par année':'Effort mensuel moyen après impôts par année'}" viewBox="0 0 510 150">${axes}${plot}${legend}</svg>
      <figcaption class="legend">${key.map(([t,c])=>'<span><i style="background:'+c+'"></i>'+t+'</span>').join('')}</figcaption></figure>`;
  }
  const yearsText=term=>fmt(term,0)+(term===1?' an':' ans');
  // Les cinq prix correspondent à des ventes alternatives du même bien.
  function exitPage(sale,r,title,head,foot,dense){
    const {rows,settings:s,selected}=sale;
    const a=rows.find(row=>row.year===selected)||rows[rows.length-1];
    const signed=(v,d=0)=>(rounded(v,d)>0?'+':'')+eur(v,d);
    const manual=rows.filter(v=>v.manualPrice),unpriced=rows.filter(v=>!v.taxSet);
    const reserved=rows.some(v=>v.reserve>.004);
    const wide=rows.some(v=>[v.price,v.effort,v.balance,v.gain,v.proceeds].some(t=>Math.abs(t)>=1e7));
    const high=Math.max(0,...rows.map(v=>v.gain));
    const low=Math.min(0,...rows.map(v=>v.gain));
    const x=v=>68+364*(v-low)/(high-low||1);
    const chart=rows.map((v,i)=>{
      const y=rows.length===5?19+i*34:15+i*28;
      const color=v.gain<-.004?'#aa4d24':green;
      const chosen=v.year===a.year,weight=chosen?'700':'550';
      const barStart=Math.min(x(v.gain),x(0)),length=Math.abs(x(v.gain)-x(0));
      const d=Math.abs(v.gain)<1?2:0;
      return `<g>${chosen?'<rect x="0" y="'+(y-17)+'" width="587" height="34" rx="6" fill="#e2f1e9"/>':''}
        <text x="8" y="${y+4}" fill="${ink}" font-weight="${weight}">${yearsText(v.year)}</text>
        <rect x="68" y="${y-8}" width="364" height="16" rx="3" fill="${chosen?'#d4e5dc':'#f0f4f3'}"/>
        <rect x="${barStart}" y="${y-8}" width="${length}" height="16" rx="2" fill="${color}"/>
        <text x="578" y="${y+4}" fill="${color}" font-weight="700" text-anchor="end" font-size="${Math.abs(v.gain)>1e10?10:14}">${signed(v.gain,d)}</text></g>`;
    }).join('');
    const line=(t,v,kind='')=>`<div class="line ${kind}"><span>${t}</span><b>${v}</b></div>`;
    const ledger=line('Prix de vente',eur(a.price))+
      line('Frais nets de garantie rendue',eur(-a.fees-a.penalty+(a.refund||0)))+
      (a.adjustment?line('Régularisation du déficit',eur(-a.adjustment)):'')+line('Impôt sur la plus-value',a.taxSet?eur(-a.tax):'Non renseigné')+
      line('Capital à rembourser',eur(-a.balance))+
      line('Solde de la vente',eur(a.proceeds),'subtotal')+
      line('Apport initial',eur(-a.down))+
      line(a.effort<-.004?'Excédents locatifs cumulés':'Effort d’épargne cumulé',signed(-a.effort,2))+
      (reserved?line('Réserve encore disponible',signed(a.reserve,2)):'')+
      line(a.gain<-.004?'Perte estimée':a.gain>.004?'Gain estimé':'À l’équilibre',signed(a.gain,2),'final'+(a.gain<-.004?' loss':''));
    const table=rows.map(v=>`<tr class="${v===a?'chosen':''}"><th scope="row">${yearsText(v.year)}</th>
      <td>${fmt(v.price,0)}${v.manualPrice?'*':''}</td><td>${fmt(v.fees+v.penalty-(v.refund||0),0)}</td>
      <td>${v.taxSet?fmt(v.tax+v.adjustment,0):'—'}</td><td>${fmt(v.balance,0)}</td><td><b>${fmt(v.proceeds,0)}</b></td>
      <td>${fmt(v.effort,0)}</td>${reserved?'<td>'+fmt(v.reserve,0)+'</td>':''}
      <td>${fmt(v.invested,0)}</td><td class="${v.gain<-.004?'loss':''}">${rounded(v.gain,0)>0?'+':''}${fmt(v.gain,0)}</td></tr>`).join('');
    const taxNote=unpriced.length===rows.length?'Aucun impôt sur la plus-value n’a été renseigné. Les résultats sont indiqués avant cet impôt.':
      unpriced.length?'Un tiret indique un impôt sur la plus-value non renseigné et donc exclu du calcul. Les autres montants sont saisis manuellement.':
      'Impôt de cession estimé ou remplacé par le montant saisi, selon les réglages.';
    const assumptions=manual.length===rows.length?'* Tous les prix sont saisis manuellement.':
      'Variation du prix de '+pct(s.growth)+' par an.'+(manual.length?' * Prix saisi manuellement.':'');
    const threshold=Number.isFinite(a.breakeven)&&a.breakeven>0
      ? ' À '+yearsText(a.year)+', l’équilibre se situe à <b>'+eur(a.breakeven)+'</b> selon les paramètres de cession.' : '';
    return `<article class="page resale${dense||wide?' dense':''}">${head}
      <div class="heading"><div><h1>Que me reste-t-il à la revente ?</h1><p>${title} · Vente en fin d’année</p></div><div class="context">Apport initial de ${eur(a.down,0)}</div></div>
      <div class="exit-overview"><section class="exit-plot">
        <h2>Gain ou perte sur l’ensemble de l’opération</h2>
        <p class="chart-sub">Chaque barre représente une date de vente possible. Le trait vertical marque l’équilibre.</p>
        <svg viewBox="0 0 587 174" role="img" aria-label="Gain ou perte par durée de détention" font-size="13">
          ${chart}<path d="M${x(0)} 2V172" stroke="#41645d" stroke-width="1.25"/></svg>
        <p class="chart-sub">Gain = solde de vente − mise nette.${threshold}</p>
      </section>
      <section class="exit-ledger"><h2>Calcul à ${yearsText(a.year)}</h2>${ledger}</section></div>
      <h2>Comparaison des ventes possibles, en euros</h2>
      <table class="${wide?'long':''}"><thead><tr><th>Durée</th><th>Prix de<br>vente</th><th>Frais nets<br>et indemnité</th><th>Impôt de<br>cession</th><th>Capital<br>restant dû</th><th>Solde de<br>la vente</th><th>Effort<br>cumulé</th>${reserved?'<th>Réserve<br>disponible</th>':''}<th>Mise<br>nette</th><th>Gain ou<br>perte</th></tr></thead>
      <tbody>${table}</tbody></table>
      <div class="notes">
      <p><b>Mise nette.</b> Apport initial et effort cumulé après impôts locatifs${reserved?', déduction faite de la réserve non dépensée':''}. Un effort négatif représente un excédent. ${r.term<Math.max(25,r.horizon)?'La location continue sans mensualité après '+yearsText(r.term)+'. ':''}Les montants sont arrondis après calcul.</p>
      <p><b>Hypothèses.</b> ${assumptions} Frais de vente de ${pct(s.percent)} du prix et ${eur(s.fixed)} de frais fixes. Indemnité de ${eur(s.penalty)} si une dette reste à solder. Le gain nominal exclut l’inflation et le rendement d’un autre placement.</p>
      <p class="tax-note"><b>Fiscalité de la vente.</b> ${taxNote}</p></div>${foot(3)}</article>`;
  }
  // Les deux séries utilisent la même échelle et le même zéro.
  function comparisonPage(comparison,title,head,foot,dense){
    const {rate,selected,rows}=comparison;
    const a=rows.find(v=>v.year===selected)||rows[rows.length-1];
    const blue='#4c70a9';
    const signed=(v,d=0)=>(rounded(v,d)>0?'+':'')+eur(v,d);
    const wide=rows.some(v=>[v.contributed,v.propertyCapital,v.fundCapital,v.propertyGain,v.fundGain].some(t=>Math.abs(t)>=1e7));
    const values=rows.flatMap(v=>[v.propertyGain,v.fundGain]);
    const lo=Math.min(0,...values),hi=Math.max(0,...values);
    const pos=v=>68+360*(hi===lo ? .5 : (v-lo)/(hi-lo)),zero=pos(0);
    const graph=rows.map((v,i)=>{
      const y=rows.length===5?22+i*41:18+i*34,chosen=v===a;
      const bar=(n,cy,color)=>{
        const x=pos(n),width=Math.abs(x-zero);
        const label=signed(n,Math.abs(n)<1&&Math.abs(n)>=.005?2:0);
        return `<rect x="${Math.min(x,zero)}" y="${cy-6}" height="12" width="${width}" rx="2" fill="${color}"/>
          <text x="581" y="${cy+4.5}" font-size="${Math.min(13.5,231/label.length)}" fill="${color}" text-anchor="end" font-weight="650">${label}</text>`;
      };
      return `<g>${chosen?'<rect x="0" y="'+(y-20)+'" width="590" height="40" rx="6" fill="#e2f1e9"/>':''}
        <text x="7" y="${y+4}" font-weight="${chosen?'700':'550'}" fill="${ink}">${yearsText(v.year)}</text>
        ${bar(v.propertyGain,y-8,green)}${bar(v.fundGain,y+8,blue)}</g>`;
    }).join('');
    const label=(title,value)=>`<div class="line"><span>${title}</span><b>${eur(value)}</b></div>`;
    const winner=rounded(a.delta,2);
    const advantage=winner===0?'Les deux options sont à égalité.':
      eur(Math.abs(a.delta))+' d’avance pour '+(winner>0?'l’immobilier':'le placement');
    const target=Number.isFinite(a.equalRate)?
      'Le placement doit rapporter <b>'+pct(a.equalRate)+' net par an</b> pour égaler l’immobilier sur cette durée.':
      'Aucun taux équivalent n’est disponible pour cette durée.';
    const table=rows.map(v=>`<tr class="${v===a?'chosen':''}">
      <th scope="row">${yearsText(v.year)}</th><td>${fmt(v.contributed,0)}</td>
      <td>${fmt(v.propertyCapital,0)}</td><td>${fmt(v.fundCapital,0)}</td>
      <td><b>${fmt(v.propertyGain,0)}</b></td><td class="fund"><b>${fmt(v.fundGain,0)}</b></td>
      <td>${Number.isFinite(v.equalRate)?pct(v.equalRate):'—'}</td>
      <td class="${v.delta<-.005?'fund':''}">${rounded(v.delta,0)>0?'+':''}${fmt(v.delta,0)}</td></tr>`).join('');
    const taxes=rows.filter(v=>v.taxSet).length;
    const taxNote=taxes===0?'L’impôt de cession est exclu des scénarios.':
      taxes===rows.length?'La fiscalité de vente est incluse.':'L’impôt de cession est déduit uniquement aux dates renseignées.';
    return `<article class="page resale alternatives${dense||wide?' dense':''}">${head}
      <div class="heading"><div><h1>Immobilier ou placement ?</h1><p>${title} · Même apport et mêmes versements mensuels</p></div>
      <div class="context">Placement à ${pct(rate)} net par an</div></div>
      <div class="exit-overview">
      <section class="exit-plot"><h2>Gain ou perte après déduction des sommes versées</h2>
        <div class="legend"><span><i style="background:${green}"></i>Immobilier</span><span><i style="background:${blue}"></i>Placement</span><span class="chart-sub">À gauche du trait, c’est une perte.</span></div>
        <svg viewBox="0 0 590 208" role="img" aria-label="Gains comparés en euros pour chaque durée" font-family="Segoe UI, sans-serif" font-size="13">
          ${graph}<path d="M${zero} 2V206" stroke="#41645d" stroke-width="1.25"/></svg>
      </section>
      <section class="exit-ledger"><h2>À ${yearsText(a.year)}</h2>
        <p class="headline${winner<0?' fund':''}"><b>${advantage}</b></p>
        ${label('Apport initial',a.down)}${label('Versements cumulés hors apport',a.deposits)}
        ${label('Total versé de chaque côté',a.contributed)}
        ${label('Capital final immobilier',a.propertyCapital)}${label('Capital final du placement',a.fundCapital)}
        <p class="equal-note">${target}</p>
      </section></div>
      <h2>Comparaison en euros · Un écart positif favorise l’immobilier</h2>
      <table class="${wide?'long':''}"><thead><tr><th>Durée</th><th>Total<br>versé</th><th>Capital final<br>immobilier</th><th>Capital final<br>du placement</th><th>Gain<br>immobilier</th><th>Gain du<br>placement</th><th>Taux annuel<br>équivalent</th><th>Écart de gain<br>immobilier − placement</th></tr></thead>
      <tbody>${table}</tbody></table>
      <div class="notes">
        <p><b>Placement.</b> Tu places l’apport au départ. En fin de mois, tu ajoutes la somme que tu aurais dû verser pour le logement après loyers, charges, crédit et impôts. Les intérêts sont capitalisés chaque mois au taux équivalent au taux annuel net de frais et d’impôts. Ce taux est une hypothèse constante.</p>
        <p><b>Immobilier.</b> Le capital final comprend le solde de vente de la page 3, les excédents de loyers et la réserve disponible, selon les paramètres du projet. ${taxNote}</p>
        <p><b>Lecture.</b> Le gain est le capital final moins le total versé. L’écart est calculé avant arrondi, en euros courants. Les risques et la disponibilité de l’argent peuvent différer.</p>
      </div>${foot(4)}</article>`;
  }
  function report(p,r,name,sale,comparison){
    const title = escape(plainName(name));
    const offer = p.mode === 'offer';
    const y = r.years[0];
    const years = r.years;
    const pages = Math.ceil(years.length/16);
    const hasSale=Array.isArray(sale?.rows)&&sale.rows.length>=5;
    const hasComparison=hasSale&&Array.isArray(comparison?.rows)&&comparison.rows.length===sale.rows.length;
    const introPages=hasComparison?4:hasSale?3:2;
    const perPage = Math.ceil(years.length/pages);
    const date = new Date().toLocaleDateString('fr-FR',{year:'numeric', month:'long', day:'numeric'});
    const regimen = p.regime === 'micro' ? 'Micro-foncier demandé' : 'Régime réel';

    const credit=(offer?'Offre bancaire':'Prêt simulé')+' · '+yearsText(r.term);
    const head=`<header><div><strong><svg class="brand" viewBox="0 0 36 37" fill="none" stroke="#087963" stroke-width="2.7" stroke-linejoin="round"><path d="M3 32V15L18 3l15 12v19H3Zm7 0V19l8-6 8 6v14m-8 0V21"/></svg>Locatif</strong>Étude personnelle · V3.0</div><div>Location nue · ${date}</div></header>`;
    const foot=i=>`<div class="tail"></div><footer><span>${credit} · ${regimen} · Estimations en euros courants</span><b>${i} / ${pages+introPages}</b></footer>`;
    const metric=(label,value,detail)=>
      `<div class="kpi"><span>${label}</span><b>${value}</b><small>${detail}</small></div>`;
    const panel=(label,rows)=>'<section><h2>'+label+'</h2>'+rows.map(([k,v],i)=>
      `<div class="line${i===rows.length-1?' final':''}"><span>${k}</span><b>${v}</b></div>`).join('')+'</section>';
    const dense=plainName(name).length>65 || r.warnings.length>3 || r.cost>=1e7 || Math.abs(r.peak)>=1e5;
    const cls=dense?'page dense':'page';
    const last=years[years.length-1];
    const peak=years[r.worstYear-1];
    const least=r.months.reduce((a,b)=>a.after<b.after?a:b);
    const direction=y.effort>0.004?'Combien dois-je ajouter ?':y.effort<-.004?'Combien reste-t-il ?':'Le mois est à l’équilibre';
    const gap=Math.abs(y.effort)<.005?'Les loyers encaissés couvrent exactement le budget estimé.':
       y.effort>0?`Après les charges, le prêt et les impôts, il faut ajouter <b>${eur(y.effort)}</b> par mois en moyenne.`:
       `Après les charges, le prêt et les impôts, il reste <b>${eur(-y.effort)}</b> par mois en moyenne.`;
    const vacancy=y.rent/12;
    const volume=years.reduce((a,s)=>a+s.reserve,0);
    const offerName=offer?(p.offer<3?['Offre initiale','Courtier 2','Courtier 2'][p.offer]:p.quotes?.[p.offer-3]?.name):'';
    const summary=`<article class="${cls}">${head}
      <div class="heading"><div><h1>${title}</h1><p>Budget du projet · ${regimen}</p></div><div class="context">${offerName?escape(offerName)+' · '+yearsText(r.term):credit}</div></div>
      <div class="kpis">
      ${metric(r.mean>=0?'À verser par mois':'Excédent par mois',eur(Math.abs(r.mean)),'Versements sur '+yearsText(r.budgetYears)+' de crédit')}
      ${metric('Coût total du projet',eur(r.cost,0),'Dont '+eur(r.down,0)+' d’apport')}
      ${metric('Mensualité du prêt',eur(r.payment),'Assurance comprise')}
      ${metric('Rendement net de l’an 1',r.cost>0?pct(r.netYield):'Non calculé','Avant crédit et impôts')}
      </div>
      <div class="explain"><section>
        <h2>Un mois moyen de la première année</h2>
        ${budgetBar('D’où vient l’argent ?',[['Loyer encaissé',vacancy,green],['Économie fiscale',Math.max(0,-y.tax/12),mint],['Versement personnel',Math.max(0,y.effort),clay]])}
        ${budgetBar('Où va cet argent ?',[['Charges',Math.max(0,y.expenses-y.reserve)/12,mint],['Réserve',y.reserve/12,'#b2a25f'],['Prêt',r.payment,ink],['Impôts',Math.max(0,y.tax/12),indigo],['Excédent',Math.max(0,-y.effort),'#659a43']])}
      </section>
      <section class="story"><h2>${direction}</h2><p>${gap}</p>
        <p>${p.rent>vacancy?'Sur un loyer prévu de '+eur(p.rent)+', le calcul retire '+eur(p.rent-vacancy)+' pour les périodes sans locataire et les impayés.':'La simulation suppose que chaque mois de loyer est intégralement encaissé.'}</p>
      </section></div>
      <div class="panels">
      ${panel('Achat et financement',[
        ['Prix net vendeur',eur(p.price,0)],['Agence et notaire',eur(p.agency+p.notary,0)],
        ['Travaux initiaux',eur(p.works,0)],['Frais bancaires',eur(r.fees,0)],
        [offer?'Taux global estimé':'Taux nominal',pct(r.rate)],
        ['Assurance par mois',offer?'Incluse':eur(r.insurance)],
        ['Intérêts et assurance avant vente',eur(r.totalInterest+r.totalInsurance,0)],['Capital emprunté',eur(r.principal,0)]
      ])}
      ${panel('Chaque mois de l’an 1 en moyenne',[
        ['Loyer hors charges',eur(p.rent)],['Loyer encaissé',eur(y.rent/12)],
        ['Charges et réserves',eur(y.expenses/12)],['Net avant le prêt',eur(y.net/12)],
        ['Mensualité assurée',eur(y.payment/12)],['Solde avant impôts',eur(y.before/12)],
        ['Impôts estimés',eur(y.tax/12)],['Solde après impôts',eur(y.after/12)]
      ])}
      ${panel('Budget sur '+yearsText(r.horizon),[
        ['TMI sur la détention',years.some(a=>a.tmi!==y.tmi)?pct(Math.min(...years.map(a=>a.tmi)))+' à '+pct(Math.max(...years.map(a=>a.tmi))):pct(y.tmi)],['Prélèvements sociaux',pct(p.social)],
        ['Base imposable en année 1',eur(y.taxable,0)],['Impôts locatifs',eur(r.totalTax,2)],
        ['Effort mensuel en année 1',eur(r.first)],['Effort maximal en année '+fmt(r.worstYear,0),eur(r.peak)],
        ['Effort cumulé hors apport',eur(r.totalEffort,0)],['Apport et effort cumulés',eur(r.down+r.totalEffort,0)]
      ])}
      </div>
      <p class="small-note"><b>Lire les résultats.</b> Un solde négatif indique un montant à verser. Un effort négatif signale un excédent. La moyenne des versements exclut l’apport et s’arrête au terme du prêt ou à la vente si elle est anticipée. ${r.horizon>r.term?'Impôts locatifs dont '+eur(r.afterLoanTax)+' après le crédit.':''} ${r.cost>0?'Le rendement brut de '+pct(r.grossYield)+' compare les loyers annuels prévus au coût total. Le rendement net utilise les loyers encaissés après charges et mises en réserve.':''}</p>
      ${foot(1)}</article>`;
    const change=last.tax-y.tax;
    const debtText=r.principal>0?
       `En année 1, <b>${eur(y.principal/12)}</b> de la mensualité réduisent la dette. Le reste couvre les intérêts et l’assurance.${years.length>1?' En dernière année, le capital remboursé atteint <b>'+eur(last.principal/12)+'</b> par mois.':''}`:
       'Le financement ne comporte aucun emprunt. Toutes les mensualités sont nulles.';
    const taxText=y.regime==='micro'?
       `Avec l’abattement de 30 %, ${eur(y.taxable,0)} de loyers sont imposables. Les dépenses réelles ne se déduisent pas séparément.`:
       `Après déduction des charges retenues, la base imposable atteint ${eur(y.taxable,0)}. ${r.principal>0?'Le capital remboursé réduit la dette. Seuls les intérêts et l’assurance du prêt sont ici déduits des loyers au titre des mensualités.':''}`;
    const effortShift=years.length===1?'':Math.abs(last.effort)<.005?'La dernière année est à l’équilibre.':
      'La dernière année '+(last.effort>0?'demande ':'dégage un excédent de ')+eur(Math.abs(last.effort))+' par mois en moyenne.';
    const peakText=r.peak>.004?`L’année <b>${r.worstYear}</b> demande le plus d’épargne, soit <b>${eur(r.peak)}</b> par mois en moyenne.`:
      `Le budget reste équilibré sur chaque moyenne annuelle. L’année ${r.worstYear} laisse le moins de marge.`;
    const alerts=Array.from(new Set(r.warnings || [])).filter(s=>!s.includes('CSG déductible différée'));
    const learning=`<article class="${cls}">${head}
      <div class="heading"><div><h1>Comment évolue mon budget ?</h1><p>${title} · Moyennes mensuelles par année, en euros</p></div><div class="context">${credit}</div></div>
      <div class="pair">
      <section><h2>Ce que rembourse la mensualité</h2>${monthlyChart(years,'credit')}<p class="chart-note">${debtText}</p></section>
      <section><h2>Ce que je dois ajouter après impôts</h2>${monthlyChart(years,'effort')}<p class="chart-note">${peakText} ${peak.extra>0?'Les travaux de '+eur(peak.extra,0)+' sont intégrés à cette moyenne.':effortShift}</p></section>
      </div>
      <section class="taxbox"><h2>Comment sont calculés les impôts de la première année ?</h2>
      <p>${taxText} L’estimation comprend <b>${eur(y.ir)}</b> d’impôt sur le revenu et <b>${eur(y.social)}</b> de prélèvements sociaux, soit <b>${eur(y.tax/12)} par mois</b>.
      ${years.length>1&&Math.abs(change)>.005?'Entre la première et la dernière année, les impôts '+(change>0?'augmentent':'diminuent')+' de '+eur(Math.abs(change)/12)+' par mois.':''}</p></section>
      <div class="facts">
      <section><h2>Hypothèses de location</h2>
      <p>Vacance de ${pct(p.vacancy)} et pertes de ${pct(p.rules?.badDebt||0)} sur loyers occupés. Assurance contre les impayés de ${pct(p.gli)} et frais de gestion de ${pct(p.management)}. Assurance propriétaire de ${eur(p.pno)}/mois. Taxe foncière de ${eur(p.propertyTax,0)}/an et copropriété de ${eur(p.condo,0)}/an dont ${pct(p.recovery)} récupérables.</p>
      <p>Variation annuelle des loyers de ${pct(p.rentGrowth)} et des charges de ${pct(p.costGrowth)}. ${p.maintenancePaid?'L’entretien de '+eur(p.maintenance)+'/mois est supposé payé et déductible au réel.':'Réserve disponible au terme du crédit · '+eur(volume,0)+'. Les retraits financent les travaux selon le réglage choisi.'}</p>
      ${p.extra>0?'<p>Travaux de '+eur(p.extra,0)+' en année '+p.extraYear+(p.extraDeductible?', déductibles au réel.':', sans déduction.')+(p.extraYear<=r.horizon?' Au mois '+least.month+', le solde le plus bas atteint '+eur(least.after)+', impôts lissés compris.':'')+'</p>':''}</section>
      <section><h2>Ce que l’estimation suppose</h2>
      <p>${p.house?.active?(r.years.some(y=>y.family?.s.provisional)?'Barème 2026 · RFR utilisé comme revenu imposable provisoire.':'Barème 2026 du foyer, avec et sans le bien, avant réductions et crédits.'):'Les taux suivent la frise annuelle du projet.'} Au réel, le calcul inclut un forfait de gestion de 20 €/an. Le micro-foncier suppose l’éligibilité du foyer et des recettes brutes de 15 000 € par an au plus, dont ${eur(p.otherRent,0)} d’autres loyers annuels.</p>
      <p>Le calcul fiscal intègre les reports et les déductions selon les paramètres du dossier. ${hasSale?'La revente est présentée en page 3.':''} L’engagement lié à l’option pour le réel n’est pas modélisé. Les impôts sont répartis sur douze mois.</p>
      </section></div>
      ${alerts.length?'<div class="caveats"><b>À vérifier.</b> '+alerts.map(escape).join(' ')+'</div>':''}
      ${foot(2)}</article>`;
    const resale=hasSale?exitPage(sale,r,title,head,foot,dense):'';
    const alternatives=hasComparison?comparisonPage(comparison,title,head,foot,dense):'';
    const cols = [['rent','Loyers<br>encaissés'],['expenses','Charges et<br>réserves'],['net','Net avant<br>crédit'],
      ['interest',offer?'Intérêts et<br>assurance':'Intérêts'],...offer?[]:[['insurance','Assur.<br>prêt']],
      ['principal','Capital<br>remboursé'],['payment','Total<br>échéances'],['balance','Capital<br>restant dû'],
      ['taxable','Base<br>imposable'],['ir','IR'],['social','Prélèv.<br>sociaux'],['before','Solde<br>avant imp.'],
      ['after','Solde<br>après imp.'],['effort','Effort<br>par mois']];
    const cells = obj => cols.map(([k])=>'<td>'+fmt(obj[k],k==='effort'?2:0)+'</td>').join('');
    let projections = '';
    for(let i=0;i<pages;i++){
      const slice = years.slice(i*perPage,(i+1)*perPage);
      const start = slice[0].year, last = slice[slice.length-1];
      const totals = {};
      cols.forEach(([key])=>{totals[key]=slice.reduce((sum,row)=>sum+row[key],0)});
      totals.balance=last.balance;
      totals.effort=-totals.after/(12*slice.length);
      const large = Object.values(totals).some(v=>Math.abs(v)>=1000000);
      projections += `<article class="page">${head}
        <div class="heading"><div><h1>Projection annuelle</h1><p>${title} · Montants en euros</p></div>
        <div class="context">${slice.length===1?'Année '+fmt(start,0):'Années '+fmt(start,0)+' à '+fmt(last.year,0)}</div></div>
        <table class="${large?'long':''}"><thead><tr><th>An · TMI</th>${cols.map(([,label])=>'<th>'+label+'</th>').join('')}</tr></thead>
        <tbody>${slice.map(row=>`<tr class="${row.year===r.worstYear?'peak':''}"><th scope="row">${fmt(row.year,0)} · ${fmt(row.tmi,Number.isInteger(row.tmi)?0:2)}%</th>${cells(row)}</tr>`).join('')}</tbody>
        <tfoot><tr><th>Tot.</th>${cells(totals)}</tr></tfoot></table>
        <div class="notes"><p>Les totaux portent sur les années de cette page. Le capital restant dû est le solde de fin de période et l’effort par mois est une moyenne. Les calculs précèdent l’arrondi à l’euro.</p>
        <p>Le repère orange indique l’année où l’effort mensuel moyen est le plus élevé sur la durée de détention. Un solde négatif correspond à une sortie de trésorerie.</p></div>
        ${foot(i+introPages+1)}</article>`;
    }
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Locatif · ${title}</title><style>${css}</style></head><body>${summary}${learning}${resale}${alternatives}${projections}</body></html>`;
  }
  function print(p,r,name,sale,comparison){
    check(r);
    const html = report(p,r,name,sale,comparison);
    const popup = window.open('','_blank');
    if (!popup || popup.closed) throw new Error('Autorise les fenêtres surgissantes pour imprimer l’étude.');
    try {
      popup.opener=null;
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      popup.print();
    } catch (e) {
      throw new Error('Impression indisponible. Ouvre le simulateur dans un navigateur autorisant l’impression.');
    }
  }
  globalThis.ExportLoc = Object.freeze({csv, print});
})();
