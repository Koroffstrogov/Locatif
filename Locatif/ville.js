// Vue orthographique. L’eau et les rubans sont sous la scène Three.js.
// La projection utilise le pixel CSS comme unité sur le plan de la caméra.
(() => {
 'use strict';
 const T=globalThis.THREE, PI=Math.PI, TAU=2*PI;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
 const money=n=>n<.005?'< 0,01 €':n.toLocaleString('fr-FR',{maximumFractionDigits:n<100?2:0})+' €';
 const exact=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
 const vector=(x,y)=>new T.Vector2(x,y);
 const tilt=.49;
 function layout(plan,w,h){
  const {hub,routes}=plan, portrait=w<505;
  const ids=new Set([hub]);
  for(const f of routes){ids.add(f.from);ids.add(f.to)}
  const sidePayment=plan.other.rows.length>0;
  // Un interlocuteur garde un seul îlot même si l’argent circule en sens inverse.
  const sides=[[],[]],nodes={};
  for(const id of ids){
   if(id===hub)continue;
   const input=plan.income.rows.some(f=>f.actor===id);
   let left=input;
   if(id==='home'||id==='saving')left=true;
   if(id==='state'&&sidePayment)left=false;
   sides[left?0:1].push(id);
  }
  const rank=['tenant','property','bank','notary','works','pro','saving','home','state'];
  for(const side of sides)side.sort((a,b)=>rank.indexOf(a)-rank.indexOf(b));
  const two=ids.size===2;
  const narrow=w<665;
  const labelH=id=>{
   const count=routes.filter(f=>f.from===id||f.to===id).length;
   return id===hub?32:(narrow?39:31)+(count>1?17*(count-1):0);
  };
  function put(id,x,y,D,side,port=0){
   const links=routes.filter(f=>f.from===id||f.to===id);
   const maxHeight=({state:.74,tenant:.69,property:.69,sci:.68,saving:.63})[id]||.6;
   const loss=labelH(id);
   y=clamp(y,maxHeight*D+4,h-loss-D*.235-4);
   const rotation=new T.Euler(tilt,side===0?.52:-.52,0);
   if(id===hub)rotation.y=-.58;
   if(id==='saving')rotation.y=.38;
   nodes[id]={id,x,y,D,side,port,rotation,links};
  }
  if(two){
   const D=Math.min(w*(portrait?.42:.335),h*.65);
   put(hub,w*(portrait?.5:.772),h*(portrait?.76:.59),D,1);
   const id=[...ids].find(id=>id!==hub);
   put(id,w*(portrait?.5:.228),h*(portrait?.26:.41),D,0);
  }else if(!portrait){
   const D=Math.min(w*.278,h*(sidePayment?.397:.484));
   put(hub,w*.496,h*(sidePayment?.42:.5)+D*.06,D,-1);
   sides.forEach((side,j)=>{
    const count=side.length;
    side.forEach((id,i)=>{
     const offset=(i+.5)/count-.5;
     const fan=count>=4&&Math.abs(offset)>.31;
     const size=Math.min(w*(count<3?.249:.218),(h/count-labelH(id)*.77)*1.025,h*.395);
     const x=Math.max(size*.52+5,w*(fan?.209:count<3?.15:.128));
     const y=h*(.5+offset*(count===2?.94:1))+.15*size-labelH(id)*.42;
     put(id,j?w-x:x,y,size,j,offset);
    });
   });
  }else{
   // Sur téléphone, les fonds arrivent par le haut et repartent vers le bas.
   const D=Math.min(w*.39,h*.255);
   put(hub,w*.5,h*.518,D,-1);
   sides.forEach((side,j)=>{
    const n=side.length;
    side.forEach((id,i)=>{
     const offset=(i+.5)/n-.5;
     const size=Math.min(w/n*.895,h*(j?.211:labelH(id)>44?.18:.196));
     put(id,w*(.5+offset),j?h-labelH(id)-size*.237-9:labelH(id)+size*.598+8,size,j,offset);
    });
   });
  }
  return {nodes,portrait};
 }
 function conduit(f,plan,nodes,portrait,w,h){
  const a=nodes[f.from],b=nodes[f.to],hub=nodes[plan.hub];
  const other=a===hub?b:a;
  const reverse=plan.routes.some(g=>g.from===f.to&&g.to===f.from);
  const lane=reverse?(a===hub?1:-1)*(portrait?.135:.116):0;
  let start,end,c1,c2;
  const V=vector;
  if(f.side==='other'&&!portrait){
   const y=Math.min(h-48,Math.max(a.y,b.y,hub.y+hub.D*.43));
   start=V(a.x+a.D*.42,a.y+.07*a.D);end=V(b.x-b.D*.525,b.y+.1*b.D);
   c1=V(start.x+(end.x-start.x)*.33,y);c2=V(start.x+(end.x-start.x)*.69,y);
  }else if(!portrait){
   const dir=Math.sign(b.x-a.x)||1;
   const endpoint=(n,arrival)=>{
    const dy=(n===hub?other.port*.51:0)+lane;
    const dx=Math.sqrt(Math.max(.092,.276-dy*dy*1.16))-(arrival?0:.085);
    return V(n.x+dir*(arrival?-1:1)*n.D*dx,n.y+dy*n.D);
   };
   start=endpoint(a,false);end=endpoint(b,true);
   const dx=Math.max(16,Math.abs(end.x-start.x)*.449);
   c1=V(start.x+dx*dir,start.y);c2=V(end.x-dx*dir,end.y);
   c1.y+=lane*108;c2.y+=lane*108;
  }else{
   const dir=Math.sign(b.y-a.y)||1;
   if(reverse&&other.side===0){
    const sign=other.port>0?-1:1;
    const towardHub=b===hub;
    if(towardHub){
     start=V(other.x-sign*other.D*.14,other.y+other.D*.27);
     end=V(hub.x+other.port*hub.D-sign*hub.D*.107,hub.y-hub.D*.49);
     c1=V(start.x,start.y+25);c2=V(end.x-8*sign,end.y-19);
    }else{
     start=V(hub.x+other.port*hub.D+sign*hub.D*.17,hub.y-hub.D*.515);
     end=V(other.x+sign*other.D*.422,other.y+other.D*.237);
     c1=V(start.x+sign*4,start.y-23);c2=V(end.x+sign*17,end.y+11);
    }
   }else if(f.side==='other'){
    start=V(a.x+a.D*.39,a.y);end=V(b.x+b.D*.355,b.y-b.D*.51);
    c1=V(w-5,h*.35);c2=V(w-5,h*.72);
   }else{
    const endpoint=(n,arrival)=>{
     const bottom=dir*(arrival?-1:1)>0;
     const dx=(n===hub?other.port*1.06:0)+lane;
     const label=n===hub&&Math.abs(dx)<.24;
     const roof=({state:.74,property:.7,sci:.65,bank:.61})[n.id]||.555;
     const y=bottom?n.D*(arrival?.342:.21)+(label?(arrival?40:32):0):-n.D*(roof-(arrival?0:.13));
     return V(n.x+n.D*dx,n.y+y);
    };
    start=endpoint(a,false);end=endpoint(b,true);
    const dy=Math.max(13,Math.abs(end.y-start.y)*.48);
    c1=V(start.x+lane*96,start.y+dir*dy);c2=V(end.x+lane*96,end.y-dir*dy);
   }
  }
  const curve=new T.CubicBezierCurve(start,c1,c2,end);
  const length=curve.getLength(),maxWidth=clamp(w/29,13,32);
  const width=maxWidth*f.amount/plan.max;
  const head=Math.min(length*.32,Math.max(11,width*1.06));
  const points=Array.from({length:61},(_,i)=>curve.getPointAt(i/60));
  return {...f,curve,length,points,width,head,interval:Circuits.interval(f,plan)};
 }
 function ellipse(ctx,x,y,rx,ry,color,stroke=false){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);
  if(stroke){ctx.strokeStyle=color;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 function water(g,w,h,nodes){
  const bg=g.createLinearGradient(0,0,w*.35,h);
  bg.addColorStop(0,'#e1f7ee');bg.addColorStop(.52,'#c7ece7');bg.addColorStop(1,'#a8e0de');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  let seed=827;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<w*h/450;i++){
   const x=rand()*w,y=rand()*h;
   ellipse(g,x,y,rand()*8+1,rand()*1.1+.2,i%5?'#ffffff3c':'#288a9915');
  }
  for(const {x,y,D} of Object.values(nodes)){
   const r=.53*D,cy=y+.084*D;
   g.save();g.translate(x,cy);g.scale(1,.486);
   const shallow=g.createRadialGradient(0,0,0,0,0,r*1.7);
   shallow.addColorStop(0,'#108b91');shallow.addColorStop(.55,'#56c7c3aa');shallow.addColorStop(.64,'#94e6d955');shallow.addColorStop(1,'#ccf4e900');
   g.fillStyle=shallow;g.fillRect(-2*r,-2*r,r*4,r*4);
   const shadow=g.createRadialGradient(0,0,0,0,0,r*1.24);
   shadow.addColorStop(.59,'#11595aa0');shadow.addColorStop(.8,'#1c697565');shadow.addColorStop(1,'#00697300');
   g.translate(.044*D,.036*D);g.fillStyle=shadow;g.fillRect(-2*r,-2*r,4*r,4*r);
   g.restore();
   g.lineWidth=1.6;
   for(let j=0;j<20;j++){
    const a=rand()*TAU,d=r*(1+rand()*.32);
    g.strokeStyle=j%3?'#ffffffbb':'#499da548';g.beginPath();g.ellipse(x,cy,d,d*.48,0,a,a+rand()*.75);g.stroke();
   }
   for(let j=0;j<4;j++){
    const a=(j<2?.21:.85)*PI+rand()*.23;
    const X=x+Math.cos(a)*r*(j%2?1.24:1.04),Y=cy+Math.sin(a)*r*.58;
    const s=D*(.012+rand()*.021);
    ellipse(g,X,Y+s*.75,s*1.62,s*.52,'#ffffffcd');
    ellipse(g,X,Y,s,s*.83,'#808b82');
    ellipse(g,X-.23*s,Y-.36*s,.78*s,.49*s,'#bfc4aa');
   }
  }
 }

 function ribbon(g,line,focus){
  const {curve,color,head,length,width,relief}=line;
  if(length<3)return;
  g.save();
  const t=clamp(1-head/length,.5,.95),tip=curve.getPointAt(1);
  const pts=Array.from({length:43},(_,i)=>{
   const u=t*i/42;
   const p=curve.getPointAt(u),tan=curve.getTangentAt(u);
   return {x:p.x,y:p.y,nx:-tan.y,ny:tan.x};
  });
  const a=pts.at(-1),r=Math.max(1.05,width*.5);
  function shape(){
   const size=Math.max(6.4,r*1.67);
   g.beginPath();
   for(const p of pts)g.lineTo(p.x+p.nx*r,p.y+p.ny*r);
   g.lineTo(a.x+a.nx*size,a.y+a.ny*size);g.lineTo(tip.x,tip.y);
   g.lineTo(a.x-a.nx*size,a.y-a.ny*size);
   for(let j=pts.length-1;j>=0;j--){
    const p=pts[j];g.lineTo(p.x-p.nx*r,p.y-p.ny*r);
   }
   g.closePath();
  }
  g.lineJoin='round';g.lineCap='round';
  if(relief){
   g.beginPath();
   for(const p of pts)g.lineTo(p.x,p.y);
   g.setLineDash([6,6]);g.lineWidth=3.3;g.strokeStyle=color;g.stroke();g.setLineDash([]);
   g.beginPath();g.moveTo(a.x+a.nx*7,a.y+a.ny*7);g.lineTo(tip.x,tip.y);
   g.lineTo(a.x-a.nx*7,a.y-a.ny*7);g.closePath();g.fillStyle=color;g.fill();
  }else{
   shape();g.lineWidth=focus?6:3;g.strokeStyle='#fffffff2';
   g.shadowColor=focus?color+'94':'#113e593d';g.shadowBlur=focus?11:4;g.shadowOffsetY=3;g.stroke();
   g.shadowColor='transparent';g.fillStyle=color;g.fill();
   if(width>7){
    g.clip();g.lineWidth=width*.25;
    g.beginPath();
    for(const p of pts)g.lineTo(p.x-p.nx*r*.65,p.y-p.ny*r*.65);
    g.strokeStyle='#ffffff38';g.stroke();
   }
   if(width>9&&length>75){
    const p=curve.getPointAt(t*.8),u=curve.getTangentAt(t*.8);
    g.translate(p.x,p.y);g.rotate(Math.atan2(u.y,u.x));g.strokeStyle='#ffffffc7';g.lineWidth=2;
    g.beginPath();g.moveTo(-r*.36,-r*.55);g.lineTo(r*.29,0);g.lineTo(-r*.36,r*.55);g.stroke();
   }
  }
  g.restore();
 }
 const charts=new Map(),fallback=new Map();
 function modelFor(id,model){
  const key=id==='home'?id+Math.min(5,model.kids)+'-'+model.adults:id;
  if(!charts.has(key))charts.set(key,Maquettes.island(id,model.kids,model.adults));
  return charts.get(key);
 }
 function rendererFor(canvas){
  const opts={alpha:true,antialias:true,powerPreference:'low-power'};
  try{
   const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts);
   if(context)return new T.WebGLRenderer({...opts,canvas,context});
  }catch(e){console.warn('Projection locale de secours',e)}
  return null;
 }
 // Un contexte WebGL réutilisé après navigation. Les décors immobiles et
 // les pièces instanciées partagent les mêmes repères et le même éclairage.
 let gpu=null,token=null;
 function stage(canvas,renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4500);
  camera.position.z=2000;
  const light=new T.DirectionalLight(0xffeed9,2.14);
  const sky=new T.HemisphereLight(0xfffaff,0xacc5ee,1.9);
  const bounce=new T.DirectionalLight(0xa6ebff,.65);
  bounce.position.set(1,1,-.5);
  scene.add(sky,light,bounce);
  light.position.set(-500,910,610);
  light.castShadow=true;
  light.shadow.bias=-.00036;light.shadow.normalBias=.64;light.shadow.radius=2;
  light.shadow.mapSize.set(2048,2048);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const paint=new T.MeshLambertMaterial({vertexColors:true});
  const gold=new T.MeshPhongMaterial({vertexColors:true,specular:0xffe6a3,shininess:24,emissive:0x291000});
  const cloth=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const vapor=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false});
  const puff=new T.IcosahedronGeometry(1,1);
  if(!token)token=Maquettes.coin();
  const pieces=new T.InstancedMesh(token,gold,96),dummy=new T.Object3D();
  pieces.instanceMatrix.setUsage(T.DynamicDrawUsage);pieces.frustumCulled=false;scene.add(pieces);
  const land=new T.Group();scene.add(land);
  let flags=[],smoke=[],floating=[],w,h;
  function clear(){
   for(const flag of flags)flag.geometry.dispose();
   land.clear();flags=[];smoke=[];floating=[];
  }
  function resize(model,nodes,width,height,ratio){
   clear();w=width;h=height;
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
   Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();
   const extent=Math.max(w,h)*.69;
   Object.assign(light.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:3000});
   light.shadow.camera.updateProjectionMatrix();
   renderer.shadowMap.needsUpdate=true;
   for(const node of Object.values(nodes)){
    const {id,x,y,D,rotation}=node,{geo,effects}=modelFor(id,model);
    const group=new T.Group(),mesh=new T.Mesh(geo,paint);
    group.position.set(x-w/2,h/2-y,0);group.rotation.copy(rotation);group.scale.setScalar(D/8.8);
    land.add(group);group.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
    for(const e of effects){
     if(e.type==='flag'){
      const flag=new T.Mesh(Maquettes.flag(),cloth);flag.position.set(e.x,e.y,e.z);group.add(flag);flags.push(flag);
     }else if(e.type==='smoke'){
      for(let j=0;j<4;j++){
       const ball=new T.Mesh(puff,vapor);group.add(ball);smoke.push({ball,e,j});
      }
     }else{
      const coin=new T.Mesh(token,gold);
      coin.scale.setScalar(e.type==='euro'?.441:.735);
      coin.position.set(e.x,e.y,e.z);
      coin.rotation.x=PI/2;group.add(coin);
      if(e.type==='savings')floating.push({coin,e});
     }
    }
   }
  }
  function render(time,coins){
   for(const flag of flags){
    const p=flag.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getX(i)*.152*Math.sin(5.2*time-5*p.getX(i)+p.getY(i)));
    p.needsUpdate=true;flag.geometry.computeVertexNormals();
   }
   for(const {ball,e,j} of smoke){
    const t=(time*.37+j*.25)%1;
    ball.position.set(e.x+t*.72+.16*Math.sin(6*t+time),e.y+t*1.92,e.z+t*.21);
    ball.scale.setScalar(.236*Math.sin(PI*t)**.66);
   }
   for(const {coin,e} of floating){
    coin.position.y=e.y+.245*Math.sin(time*2.7);coin.rotation.set(PI/2,.095,.35*Math.sin(time*1.6),'ZXY');
   }
   pieces.count=Math.min(coins.length,96);
   for(let i=0;i<pieces.count;i++){
    const c=coins[i];
    dummy.position.set(c.x-w/2,h/2-c.y,330+i*.4);
    dummy.rotation.set(PI/2+.24*Math.cos(5*c.t),c.spin,.13*Math.sin(c.spin),'YXZ');
    dummy.scale.setScalar(c.r);dummy.updateMatrix();pieces.setMatrixAt(i,dummy.matrix);
   }
   pieces.instanceMatrix.needsUpdate=true;
   renderer.render(scene,camera);
  }
  function dispose(){
   clear();pieces.dispose();paint.dispose();gold.dispose();cloth.dispose();vapor.dispose();puff.dispose();light.shadow.dispose();
   renderer.renderLists.dispose();
  }
  return {resize,render,dispose};
 }

 function projection(canvas){
  const g=canvas.getContext('2d');
  let islands=[],w,h;
  function resize(model,nodes,width,height,ratio){
   w=width;h=height;
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);g.setTransform(ratio,0,0,ratio,0,0);
   islands=Object.values(nodes).map(n=>{
    const {geo}=modelFor(n.id,model),key=geo.id+'/'+n.rotation.y;
    if(!fallback.has(key))fallback.set(key,Maquettes.raster(geo,n.rotation));
    return {...n,image:fallback.get(key)};
   });
  }
  function coin(x,y,r,spin){
   g.save();g.translate(x,y);
   const v=Math.abs(Math.cos(spin));
   ellipse(g,0,1,r*(.22+.78*v),r,'#b86303');
   g.scale(.12+.88*v,1);
   const fill=g.createLinearGradient(-r,-r,r,r);
   fill.addColorStop(0,'#fffa8a');fill.addColorStop(1,'#ff9800');
   ellipse(g,0,0,r,r,fill);g.lineWidth=r*.11;ellipse(g,0,0,r*.86,r*.86,'#fff797',true);
   g.fillStyle='#924003';g.textAlign='center';g.textBaseline='middle';g.font='bold '+r*1.35+'px Arial';g.fillText('€',0,.1*r);g.restore();
  }
  function render(time,coins){
   g.clearRect(0,0,w,h);
   for(const {image,x,y,D,id} of islands){
    const size=D*11/8.8;
    g.drawImage(image,x-size*.5,y-size*.67,size,size);
    if(id==='saving')coin(x,y-D*(.44+.027*Math.sin(time*2.7)),D*.08,.37*Math.sin(time));
    if(id==='state'){
     for(let i=0;i<3;i++){
      g.fillStyle=['#1556b9','white','#e34739'][i];
      g.fillRect(x-D*.056+i*.057*D,y-D*.695,D*.057,D*.084);
     }
    }
   }
   for(const c of coins)coin(c.x,c.y,c.r,c.spin);
  }
  return {resize,render,dispose(){}};
 }
 function mount(el,model,onPick,onProgress){
  const div=document.createElement('div'),land=document.createElement('canvas');
  let frame=gpu?.domElement||document.createElement('canvas');
  if(!gpu)gpu=rendererFor(frame);
  div.className='vArchipelago';div.dataset.render=gpu?'three':'local';
  div.append(land,frame);el.append(div);
  land.setAttribute('aria-hidden','true');frame.setAttribute('aria-hidden','true');
  let display=gpu?stage(frame,gpu):projection(frame);
  const surface=document.createElement('canvas'),g=land.getContext('2d'),base=surface.getContext('2d');
  let w,h,ratio,nodes={},paths=[],buttons=[],selected=-1,hover=-1,raf=0,stopped=true,
      time=0,last=0,disposed=false,visible=true,portrait=false;
  let packet=null;
  const target=()=>selected!==-1?selected:hover;
  const has=(p,t)=>p.from===t||p.to===t||p.ids.includes(t);
  const angleLabel=(n,f)=>{
   const other=nodes[f.from===n.id?f.to:f.from];
   const sign=f.from===n.id?1:-1;
   if(n.id==='state'&&n.links.every(l=>l.to==='state'))return model.plan.labels[other.id];
   if(portrait)return (other.y-n.y)*sign>0?'↓':'↑';
   return (other.x-n.x)*sign>0?'→':'←';
  };
  function captions(){
   buttons.forEach(b=>b.remove());buttons=[];
   for(const n of Object.values(nodes)){
    const {id,x,y,D,links}=n;
    const hub=id===model.plan.hub,label=model.plan.labels[id];
    const b=document.createElement('button');
    b.type='button';b.dataset.ville=id;
    b.className='vIsland'+(hub?' hub':'')+(links.length>1&&!hub?' multi':'');
    const name=document.createElement('b');name.textContent=label;b.append(name);
    let aria=label;
    if(!hub)for(const f of links){
     const t=document.createElement('span');
     const dir=links.length>1?angleLabel(n,f)+' ':'';
     t.style.setProperty('--route',f.color);
     t.textContent=dir+(model.plan.divisor===12&&f.amount>=.005?exact(f.amount):money(f.amount));b.append(t);
     aria+=', '+model.plan.labels[f.from]+' vers '+model.plan.labels[f.to]+' '+exact(f.amount);
    }
    b.title=aria;b.setAttribute('aria-label',aria);
    b.onclick=()=>onPick(id);
    b.style.left=x+'px';b.style.top=(y+D*.233)+'px';div.append(b);buttons.push(b);
    const bw=b.offsetWidth, bh=b.offsetHeight;
    b.style.left=clamp(x,bw/2+3,w-bw/2-3)+'px';
    b.style.top=(portrait&&n.side===0?4:Math.min(h-bh-4,y+D*.233))+'px';
   }
  }
  function decorate(){
   if(!w||!h||disposed)return;
   const focus=target();
   water(base,w,h,nodes);
   for(const line of paths){
    const lit=has(line,focus);
    base.globalAlpha=focus===-1||lit?1:.14;
    ribbon(base,line,lit);
   }
   base.globalAlpha=1;
   buttons.forEach(b=>{
    const id=b.dataset.ville,related=id===focus||nodes[id].links.some(f=>has(f,focus));
    b.classList.toggle('highlight',focus!==-1&&related);
    b.classList.toggle('quiet',focus!==-1&&!related);
    b.setAttribute('aria-pressed',String(selected===id));
   });
  }
  function resize(){
   if(disposed)return;
   w=div.clientWidth;h=div.clientHeight;
   if(!w||!h)return;
   ratio=Math.min(2,Math.max(1.25,devicePixelRatio||1));
   for(const c of [land,surface]){
    c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
    c.getContext('2d').setTransform(ratio,0,0,ratio,0,0);
   }
   ({nodes,portrait}=layout(model.plan,w,h));
   paths=model.plan.routes.map(f=>conduit(f,model.plan,nodes,portrait,w,h));
   div.dataset.compact=w<665?'true':'false';div.dataset.portrait=String(portrait);
   div.dataset.dense=String(portrait&&Object.values(nodes).filter(n=>n.side===1).length>3);
   display.resize(model,nodes,w,h,ratio);captions();decorate();draw();
  }
  function glLost(){
   if(disposed)return;
   gpu=null;display.dispose();
   const cpu=document.createElement('canvas');cpu.setAttribute('aria-hidden','true');
   frame.replaceWith(cpu);frame=cpu;display=projection(cpu);div.dataset.render='local';resize();
  }
  frame.addEventListener('webglcontextlost',glLost);
  function springs(){
   // Reflets discrets, sans vitesse ni direction associée aux flux.
   for(let i=0;i<w/13;i++){
    const x=(i*173.37%w)+Math.sin(time+i)*4,y=(i*67.29%h);
    const k=.48+.41*Math.sin(1.72*time+i);
    ellipse(g,x,y,1+5*k,.91,'rgba(255,255,255,'+k+')');
   }
   if(!portrait&&Object.keys(nodes).length>2){
    g.beginPath();g.lineWidth=1.5;g.strokeStyle='#487c80a6';g.lineCap='round';
    for(let i=0;i<3;i++){
     const x=w*.51+Math.sin(time*.23)*w*.065+19*i,y=h*.091+Math.cos(time*.61+i)*4+i*i*3;
     const r=6-i,dy=2*Math.sin(time*3.1+i);
     g.moveTo(x-r,y+dy);g.quadraticCurveTo(x-r*.35,y-1,x,y+2);
     g.quadraticCurveTo(x+r*.35,y-1,x+r,y+dy);
    }
    g.stroke();
   }
  }
  function draw(){
   if(disposed||!w||!h)return;
   g.drawImage(surface,0,0,w,h);springs();
   const coins=[],focus=target();
   paths.forEach((p,i)=>{
    if(!Number.isFinite(p.interval)||focus!==-1&&!has(p,focus))return;
    const travel=clamp(p.length/82,.85,2.24);
    const r=clamp(Math.min(w/69,p.length/9),5.5,13);
    function place(t,fraction){
     const u=.012+(1-.58*p.head/p.length)*t,pt=p.curve.getPointAt(u);
     const size=r*Math.min(1,t*9,(1-t)*9)*Math.max(.43,Math.sqrt(fraction));
     const rise=Math.sin(t*PI)*size*.36;
     ellipse(g,pt.x+1,pt.y+size*.52,size*.98,size*.49,'#2c351f4d');
     coins.push({x:pt.x,y:pt.y-rise,r:size,t,spin:t*PI*1.63+i*.7});
    }
    if(packet&&p.key===selected){
     const step=Circuits.progress(packet,time-packet.start);
     for(const c of step.moving)place(c.t,c.fraction);
     if(packet.last!==step.delivered){
      packet.last=step.delivered;onProgress(step,packet);
     }
    }else{
     const front=(time+travel*(.46+.125*Math.sin(i*9)))%p.interval;
     for(let age=front;age<travel;age+=p.interval)place(age/travel,Math.min(1,p.amount/model.plan.unit));
    }
   });
   display.render(time,coins);
  }
  function nearest(e){
   const rect=div.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   let min=Infinity,id=-1;
   for(const p of paths){
    for(const v of p.points){
     const d=Math.hypot(v.x-x,v.y-y)-p.width*.5;
     if(d<min&&d<12){min=d;id=p.key}
    }
   }
   if(id!==-1)return id;
   for(const n of Object.values(nodes)){
    if(Math.hypot(n.x-x,n.y-n.D*.145-y)<n.D*.47)return n.id;
   }
   return -1;
  }
  function point(t){
   if(t!==hover){
    hover=t;div.style.cursor=t===-1?'':'pointer';decorate();draw();
   }
  }
  div.addEventListener('pointermove',e=>{
   if(e.pointerType!=='touch')point(e.target.closest('[data-ville]')?.dataset.ville??nearest(e));
  });
  div.addEventListener('pointerleave',()=>point(-1));
  div.addEventListener('click',e=>{
   if(e.target.closest('button'))return;
   const t=nearest(e);
   if(t!==-1)onPick(t);
  });
  function animate(now){
   if(disposed||stopped||!visible||document.hidden)return;
   if(!last||now-last>=16){
    if(last)time+=Math.min(.5,(now-last)/1000)*model.speed;
    last=now;draw();
   }
   raf=requestAnimationFrame(animate);
  }
  function pause(flag){
   stopped=flag;cancelAnimationFrame(raf);last=0;
   if(!stopped&&!disposed&&visible&&!document.hidden)raf=requestAnimationFrame(animate);
  }
  const watcher=new ResizeObserver(()=>{if(w!==div.clientWidth||h!==div.clientHeight)resize()});
  const visibility=()=>pause(stopped);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()});
  document.addEventListener('visibilitychange',visibility);
  watcher.observe(div);observer.observe(el.closest('.vSceneBody')||div);resize();pause(model.paused);
  return {
   pause,
   speed(value){model.speed=value},
   highlight(index,once=false){
    const dirty=index!==selected||hover!==-1;
    selected=index;hover=-1;packet=null;
    const path=once&&paths.find(p=>p.key===index);
    if(path&&!path.relief){
     packet=Circuits.batch(path,model.plan,path.length);
     packet.start=stopped?time-packet.end-1:time;
    }
    if(dirty||packet){decorate();draw()}
   },
   update(next){
    const same=next.phase===model.phase&&next.sci===model.sci&&next.kids===model.kids&&next.adults===model.adults&&
     next.plan.routes.map(f=>f.from+f.to).join('/')===model.plan.routes.map(f=>f.from+f.to).join('/');
    model=next;selected=hover=-1;packet=null;
    if(!same){time=0;resize();return}
    const view=layout(model.plan,w,h);nodes=view.nodes;
    paths=model.plan.routes.map(f=>conduit(f,model.plan,nodes,portrait,w,h));
    captions();decorate();draw();
   },
   dispose(){
    disposed=true;cancelAnimationFrame(raf);watcher.disconnect();observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    frame.removeEventListener('webglcontextlost',glLost);
    display.dispose();div.remove();
   }
  };
 }
 globalThis.Ville=Object.freeze({mount});
})();
