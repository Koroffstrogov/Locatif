const test=require('node:test');
const assert=require('node:assert/strict');
for(const k of ['engine','resale','regimes','sci','flux','circuits'])require('./'+k);
const p=Engine.personal({...Engine.base,rules:Engine.rules()});
test('Le budget du projet distingue apport, complément et réserve',()=>{
 const labels=(phase,id=0,q=p)=>Circuits.plan(Flux.model(q,{},id,phase,1)).labels;
 assert.equal(labels('buy').saving,'Apport');
 assert.equal(labels('year').home,'Projet');
 assert.equal(labels('year').saving,'Complément');
 assert.equal(labels('sale').saving,'Réserve');
 assert.equal(labels('year',0,{...p,rent:1900}).saving,'Réserve');
 assert.equal(labels('year',4).home,'Foyer');
});
function near(a,b,tolerance=.005){
 assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tolerance,a+' / '+b);
}
function inspect(model){
 const plan=Circuits.plan(model);
 const {routes,income,outgoing,other,delta,hub,max,unit,period}=plan;
 assert.equal(hub,model.sci?'sci':'home');
 assert.deepEqual(routes.flatMap(f=>f.ids).sort((a,b)=>a-b),model.flows.map((_,i)=>i));
 const net=model.flows.reduce((s,f)=>s+f.amount*((f.to===hub)-(f.from===hub)),0);
 near(delta,net);
 for(const group of [income,outgoing,other]){
  if(group.rows.length)near(group.rows.reduce((s,f)=>s+f.share,0),1,1e-10);
  for(const f of group.rows){
   const parts=f.ids.map(i=>model.flows[i]);
   assert.ok(parts.every(t=>t.from===f.from&&t.to===f.to));
   near(f.amount,parts.reduce((s,t)=>s+t.amount,0));
   near(group.total*f.share,f.amount);
   const packets=Circuits.batch(f,plan,138);
   if(f.relief){
    assert.equal(f.from,'state');
    assert.equal(Circuits.interval(f,plan),Infinity);
    assert.equal(packets,null);
    continue;
   }
   assert.ok(f.amount>0&&f.amount<=max);
   near(period*unit/Circuits.interval(f,plan),f.amount);
   assert.ok(packets.count>=1&&packets.count<=19);
   let last=0;
   for(let i=0;i<packets.count;i++){
    const t=i*packets.spacing+packets.travel;
    const before=Circuits.progress(packets,t-1e-5),after=Circuits.progress(packets,t+1e-5);
    near(before.total,last);
    assert.ok(after.total>=last&&after.total<=last+unit+.0001);
    last=after.total;
   }
   const end=Circuits.progress(packets,packets.end);
   assert.equal(end.total,f.amount);assert.equal(end.done,true);assert.equal(end.moving.length,0);
  }
 }
 return plan;
}
test('Six stratégies et trois phases, chaque versement est compté une seule fois',()=>{
 for(let id=0;id<6;id++){
  for(const [phase,n] of [['buy',1],['year',1],['year',10],['year',26],['sale',5],['sale',25]]){
   const model=Flux.model(p,{},id,phase,n);
   const {income,outgoing,other}=inspect(model);
   if(phase==='buy')near(income.total,outgoing.total);
   if(phase==='sale'&&model.sci)near(other.total,model.row.rights+model.row.exitTax);
   if(!model.sci)near(other.total,0);
  }
 }
});
test('Le prêt, les frais en sens inverse, le capital et les intérêts restent identifiables',()=>{
 const first=inspect(Flux.model(p,{},0,'year',1));
 near(first.income.total,13669.83);
 near(first.outgoing.total,13669.83);
 near(first.income.rows[0].amount,11172);
 const bank=first.outgoing.rows.find(f=>f.actor==='bank');
 near(bank.amount,10138.55);near(bank.share*100,74.2,.05);assert.equal(bank.ids.length,2);
 const buy=inspect(Flux.model(p,{},4,'buy',1));
 near(buy.income.rows.find(f=>f.actor==='bank').amount,143504.92);
 near(buy.outgoing.rows.find(f=>f.actor==='bank').amount,3500);
 assert.equal(buy.income.rows.find(f=>f.actor==='home').ids.length,2);
});
test('Économie fiscale sans pièce et variation de trésorerie isolée en SCI',()=>{
 const cut=inspect(Flux.model({...p,extraYear:1,extra:15500,extraDeductible:true},{},0,'year',1));
 assert.ok(cut.income.rows.some(f=>f.relief));
 for(const id of [4,5]){
  let cash=0;
  for(let n=1;n<=8;n++){
   const m=Flux.model({...p,rent:2050,maintenancePaid:false},{},id,'year',n);
   const view=inspect(m);
   near(view.delta,m.row.cash-cash);
   cash=m.row.cash;
  }
 }
});
test('Le mois moyen divise seulement les flux de location, en conservant toutes les parts',()=>{
 for(let id=0;id<6;id++)for(const phase of ['year','buy','sale']){
  const model=Flux.model(p,{},id,phase,8),a=Circuits.plan(model),b=Circuits.plan(model,true);
  const factor=phase==='year'?12:1;
  for(const [i,row] of a.routes.entries()){
   near(row.amount,b.routes[i].amount*factor);
   near(row.share,b.routes[i].share,1e-10);
  }
 }
});
test('Une fraction de pièce arrive en une seule fois, un compte vide reste vide',()=>{
 const line={from:'home',to:'bank',amount:500},plan=Circuits.plan({flows:[line,{from:'home',to:'property',amount:140000}]});
 const pack=Circuits.batch(line,plan,70);
 assert.equal(pack.count,1);near(Circuits.progress(pack,.3).moving[0].fraction,.05);
 near(Circuits.progress(pack,1).total,500);
 const empty=Circuits.plan({flows:[]});assert.equal(empty.delta,0);assert.equal(empty.routes.length,0);
});
