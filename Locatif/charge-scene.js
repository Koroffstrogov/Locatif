// Une unité du plan de la caméra = un pixel CSS. Le lecteur pilote seul le temps.
(()=>{
 'use strict';
 const T=globalThis.THREE,M=globalThis.Maquettes,PI=Math.PI;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const islands=new Map(),sprites=new Map();
 let coin,largeCoin;

 function place(n,w){
  const side=n.x<w/2?1:-1,key=n.id+':'+side;
  if(!islands.has(key)){
   const {geo,effects}=M.island(n.id);
   const rotation=new T.Euler(.462,.44*side,0);
   // Le centre d'une façade et celui de son socle sont différents. Mesurer
   // l'encombrement après rotation permet de placer le libellé sous chaque bien.
   const matrix=new T.Matrix4().makeRotationFromEuler(rotation);
   const projected=geo.attributes.position.clone().applyMatrix4(matrix);
   const box=new T.Box3().setFromBufferAttribute(projected);
   const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
   // Enveloppe convexe approchée par 24 droites d'appui, calculée une
   // seule fois par orientation. L'axe vertical de l'écran va vers le bas.
   const edges=Array.from({length:24},(_,j)=>{
    const dx=Math.cos(PI*j/12),dy=Math.sin(PI*j/12);
    let limit=-Infinity;
    for(let i=0;i<projected.count;i++)limit=Math.max(limit,dx*projected.getX(i)-dy*projected.getY(i));
    return {dx,dy,limit};
   });
   islands.set(key,{geo,effects,rotation,center,size,matrix,edges});
  }
  const model=islands.get(key),scale=n.size/Math.max(model.size.x,model.size.y);
  return {...n,model,scale,ox:n.x-model.center.x*scale,oy:n.y+model.center.y*scale};
 }

 function endpoint(curve,b){
  let lo=.55,hi=1;
  for(let i=0;i<12;i++){
   const mid=(lo+hi)/2,p=curve.getPointAt(mid);
   const inside=b.model.edges.every(e=>(p.x-b.ox)*e.dx+(p.y-b.oy)*e.dy<=b.scale*e.limit+3.5);
   if(inside)hi=mid;else lo=mid;
  }
  return lo;
 }
 function route(f,a,b,max,w){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d<1)return null;
  // Le déport indiqué est celui du milieu de la courbe, en pixels.
  const k=2*(f.bend||0)/d;
  const curve=new T.QuadraticBezierCurve(new T.Vector2(a.x,a.y),
   new T.Vector2((a.x+b.x)/2-k*dy,(a.y+b.y)/2+k*dx),new T.Vector2(b.x,b.y));
  const length=curve.getLength(),share=f.amount/max;
  const width=Math.max(2.5,clamp(w/38,10,20)*share);
  // La pointe s'arrête juste avant le destinataire. Une partie du départ
  // reste sous l'îlot pour éviter une coupure visible au bord du socle.
  const start=Math.min(.32,.29*a.size/length),end=endpoint(curve,b);
  const span=(end-start)*length;
  const head=Math.min(span*.46,Math.max(11,width*1.14));
  const neck=end-head/length;
  const shaft=new Path2D(),glint=new Path2D(),r=width/2;
  const edges=[];
  for(let i=0;i<=40;i++){
   const u=start+(neck-start)*i/40,p=curve.getPointAt(u),v=curve.getTangentAt(u);
   const nx=-v.y*r,ny=v.x*r;
   shaft.lineTo(p.x+nx,p.y+ny);
   glint.lineTo(p.x-nx*.62,p.y-ny*.62);
   edges.push([p.x-nx,p.y-ny]);
  }
  const base=curve.getPointAt(neck),tip=curve.getPointAt(end);
  const normal=tip.clone().sub(base).normalize().multiplyScalar(Math.max(r+3,r*1.65,5.4));
  shaft.lineTo(base.x-normal.y,base.y+normal.x);
  shaft.lineTo(tip.x,tip.y);
  shaft.lineTo(base.x+normal.y,base.y-normal.x);
  for(let i=edges.length-1;i>=0;i--)shaft.lineTo(...edges[i]);
  shaft.closePath();
  const radius=clamp(Math.min(w/66,span*.16),5.4,11.8);
  return {curve,shaft,glint,width,radius,color:f.color,count:Math.max(1,Math.round(share*8)),
   start:f.start??0,end:f.end??1,first:start,last:end};
 }

 function ribbon(ctx,line,upcoming,ratio){
  ctx.save();
  ctx.globalAlpha=upcoming?.3:1;
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.shadowBlur=4*ratio;ctx.shadowOffsetY=2*ratio;ctx.shadowColor='#124c5f47';
  ctx.lineWidth=3.5;ctx.strokeStyle='#fffffff5';ctx.stroke(line.shaft);
  ctx.shadowColor='transparent';ctx.fillStyle=line.color;ctx.fill(line.shaft);
  if(line.width>5){
   ctx.lineWidth=line.width*.2;ctx.strokeStyle='#ffffff38';ctx.stroke(line.glint);
  }
  ctx.restore();
 }
 function ground(ctx,n){
  ctx.save();
  ctx.translate(n.ox,n.oy+.08*n.size);
  ctx.scale(n.size,n.size*.47);
  const shadow=ctx.createRadialGradient(.02,.04,.31,.02,.04,.615);
  shadow.addColorStop(0,'#174a54a6');shadow.addColorStop(.59,'#27736f55');shadow.addColorStop(1,'#29787800');
  ctx.fillStyle=shadow;ctx.fillRect(-.65,-.65,1.3,1.3);
  ctx.strokeStyle='#ffffffb8';ctx.lineWidth=2/n.size;
  for(const [r,a,b] of [[.534,.18,1.32],[.56,2,3.8],[.54,4.9,6.12]]){
   ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.stroke();
  }
  ctx.restore();
 }

 // Toutes les pièces terminent leur course à l'intérieur de la plage de
 // la transaction. L'espacement autorise au plus deux pièces par trajet.
 function moving(lines,t){
  const result=[];
  for(const l of lines){
   if(t<=l.start||t>=l.end)continue;
   const progress=(t-l.start)/(l.end-l.start)*(l.count+1);
   for(let i=0;i<l.count;i++){
    const u=(progress-i)/2;
    if(u<=0||u>=1)continue;
    const point=l.curve.getPointAt(l.first+u*(l.last-l.first));
    const r=l.radius*Math.min(1,9*u,9*(1-u));
    const spin=.85*Math.sin(2*PI*u+i*.72);
    result.push({x:point.x,y:point.y-r*.4*Math.sin(PI*u),r,spin});
   }
  }
  return result;
 }
 function layer(){
  const el=document.createElement('canvas');
  el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  el.setAttribute('aria-hidden','true');
  return el;
 }
 function fit(ctx,w,h,ratio){
  ctx.canvas.width=Math.round(w*ratio);ctx.canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
 }

 // Les géométries partagées des acteurs sont réutilisées entre les étapes.
 function three(canvas){
  const opts={alpha:true,antialias:true,powerPreference:'low-power'};
  const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts);
  if(!context)return null;
  const renderer=new T.WebGLRenderer({...opts,canvas,context});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,3500);
  camera.position.z=1500;
  const sun=new T.DirectionalLight(0xffeed9,2.14),sky=new T.HemisphereLight(0xfffaff,0xacc5ee,1.9);
  const rim=new T.DirectionalLight(0xa6ebff,.65);
  sun.position.set(-500,910,610);rim.position.set(1,1,-.5);
  sun.castShadow=true;sun.shadow.bias=-.00036;sun.shadow.normalBias=.43;
  sun.shadow.mapSize.set(1024,1024);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const paint=new T.MeshLambertMaterial({vertexColors:true});
  const gold=new T.MeshPhongMaterial({vertexColors:true,specular:0xffe6a3,shininess:23,emissive:0x291000});
  const cloth=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const vapor=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.73,depthWrite:false});
  const puff=new T.IcosahedronGeometry(1,1);
  const land=new T.Group(),tokens=new T.InstancedMesh(coin,gold,6),dummy=new T.Object3D();
  tokens.instanceMatrix.setUsage(T.DynamicDrawUsage);tokens.frustumCulled=false;
  scene.add(sun,sky,rim,land,tokens);
  const flags=[],smoke=[];
  let w,h;
  function clear(){
   land.clear();
   for(const flag of flags)flag.geometry.dispose();
   flags.length=smoke.length=0;
  }
  function resize(nodes,width,height,ratio){
   clear();w=width;h=height;
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
   Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();
   const extent=Math.max(w,h)*.69;
   Object.assign(sun.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:3000});
   sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
   for(const n of nodes){
    const {geo,effects,rotation}=n.model;
    const group=new T.Group(),mesh=new T.Mesh(geo,paint);
    group.position.set(n.ox-w/2,h/2-n.oy,0);
    group.rotation.copy(rotation);group.scale.setScalar(n.scale);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);land.add(group);
    for(const e of effects){
     if(e.type==='flag'){
      const flag=new T.Mesh(M.flag(),cloth);flag.position.set(e.x,e.y,e.z);group.add(flag);flags.push(flag);
     }else if(e.type==='smoke'){
      for(let j=0;j<4;j++){
       const ball=new T.Mesh(puff,vapor);group.add(ball);smoke.push({ball,e,j});
      }
     }else if(e.type==='euro'){
      const badge=new T.Mesh(coin,gold);badge.position.set(e.x,e.y,e.z);
      badge.scale.setScalar(.441);badge.rotation.x=PI/2;group.add(badge);
     }
    }
   }
  }
  function draw(time,coins){
   for(const flag of flags){
    const p=flag.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getX(i)*.152*Math.sin(5.2*time-5*p.getX(i)+p.getY(i)));
    p.needsUpdate=true;flag.geometry.computeVertexNormals();
   }
   for(const {ball,e,j} of smoke){
    const k=(time*.37+j*.25)%1;
    ball.position.set(e.x+k*.72+.16*Math.sin(6*k+time),e.y+k*1.35,e.z+k*.21);
    ball.scale.setScalar(.214*Math.sin(PI*k)**.66);
   }
   tokens.count=coins.length;
   for(let i=0;i<coins.length;i++){
    const c=coins[i];
    dummy.position.set(c.x-w/2,h/2-c.y,-150+i);
    dummy.rotation.set(PI/2+.1,c.spin,.14*c.spin,'YXZ');
    dummy.scale.setScalar(c.r);dummy.updateMatrix();tokens.setMatrixAt(i,dummy.matrix);
   }
   tokens.instanceMatrix.needsUpdate=true;
   renderer.render(scene,camera);
  }
  function dispose(){
   clear();tokens.dispose();paint.dispose();gold.dispose();cloth.dispose();vapor.dispose();puff.dispose();sun.shadow.dispose();
   renderer.dispose();
   if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return {resize,draw,dispose};
 }

 // Projection CPU des maillages originaux. Les angles des pièces sont
 // précalculés à la demande et mis en cache sous forme de petites images.
 function sprite(spin){
  const k=Math.round(spin*9);
  if(!sprites.has(k)){
   largeCoin??=coin.clone().scale(3,3,3);
   const angle=k/9;
   const raw=M.raster(largeCoin,new T.Euler(PI/2+.1,angle,.14*angle,'YXZ'));
   const image=document.createElement('canvas');image.width=image.height=64;
   const side=raw.width*6.6/11;
   image.getContext('2d').drawImage(raw,raw.width*.5-side/2,raw.height*.67-side/2,side,side,0,0,64,64);
   sprites.set(k,image);
  }
  return sprites.get(k);
 }
 function local(canvas){
  const ctx=canvas.getContext('2d');
  let actors,w,h;
  function resize(nodes,width,height,ratio){
   w=width;h=height;fit(ctx,w,h,ratio);
   actors=nodes.map(n=>{
    const m=n.model;
    m.image??=M.raster(m.geo,m.rotation);
    const effects=m.effects.map(e=>{
     const v=new T.Vector3(e.x,e.y,e.z).applyMatrix4(m.matrix);
     return {type:e.type,x:n.ox+v.x*n.scale,y:n.oy-v.y*n.scale};
    });
    return {...n,effects};
   });
  }
  function draw(time,coins){
   ctx.clearRect(0,0,w,h);
   for(const {x,y,r,spin} of coins)ctx.drawImage(sprite(spin),x-1.1*r,y-1.1*r,2.2*r,2.2*r);
   for(const {model,scale:s,ox,oy,effects} of actors){
    ctx.drawImage(model.image,ox-5.5*s,oy-7.37*s,11*s,11*s);
    for(const {type,x,y} of effects){
     if(type==='flag')for(let j=0;j<3;j++){
      ctx.fillStyle=['#1556b9','#fff','#e34739'][j];
      ctx.fillRect(x+j*.44*s,y+.07*s*Math.sin(5.2*time-j),.46*s,.8*s);
     }
     if(type==='euro')ctx.drawImage(sprite(model.rotation.y),x-.46*s,y-.46*s,.92*s,.92*s);
     if(type==='smoke')for(let j=0;j<4;j++){
      const k=(time*.37+j*.25)%1;
      ctx.fillStyle='rgba(255,255,255,.73)';ctx.beginPath();
      ctx.arc(x+s*(k*.72+.16*Math.sin(6*k+time)),y-s*k*1.23,s*.214*Math.sin(PI*k)**.66,0,2*PI);ctx.fill();
     }
    }
   }
  }
  return {resize,draw,dispose(){}};
 }

 function mount(host){
  coin??=M.coin();
  const back=layer(),ctx=back.getContext('2d');
  let front=layer(),stage=null,w=0,h=0,ratio=1,t=0,disposed=false;
  let actors=[],lines=[],phase=-1;
  try{stage=three(front)}catch{front=layer()}
  host.dataset.render=stage?'three':'local';
  if(!stage)stage=local(front);
  host.append(back,front);
  function fallback(){
   if(disposed||host.dataset.render==='local')return;
   front.removeEventListener('webglcontextlost',fallback);
   stage.dispose();
   const replacement=layer();front.replaceWith(replacement);front=replacement;
   host.dataset.render='local';stage=local(front);
   if(w&&h){stage.resize(actors,w,h,ratio);seek(t)}
  }
  front.addEventListener('webglcontextlost',fallback);
  function update(nodes,routes){
   if(disposed)return;
   w=host.clientWidth;h=host.clientHeight;
   if(!w||!h)return;
   ratio=clamp(globalThis.devicePixelRatio||1,1.5,2);
   fit(ctx,w,h,ratio);phase=-1;
   actors=nodes.map(n=>place(n,w));
   const byId=new Map(actors.map(n=>[n.id,n]));
   const flows=routes.filter(f=>Number.isFinite(f.amount)&&f.amount>0&&byId.has(f.from)&&byId.has(f.to));
   const max=Math.max(0,...flows.map(f=>f.amount));
   lines=flows.map(f=>route(f,byId.get(f.from),byId.get(f.to),max,w)).filter(Boolean);
   stage.resize(actors,w,h,ratio);seek(t);
  }
  function seek(value){
   if(disposed)return;
   t=clamp(value,0,1);
   if(!w||!h)return;
   const started=lines.filter(l=>t>=l.start).length;
   if(phase!==started){
    phase=started;ctx.clearRect(0,0,w,h);
    for(const n of actors)ground(ctx,n);
    for(const line of lines)ribbon(ctx,line,t<line.start,ratio);
   }
   stage.draw(7*t,moving(lines,t));
  }
  function dispose(){
   if(disposed)return;
   disposed=true;
   front.removeEventListener('webglcontextlost',fallback);
   stage.dispose();back.remove();front.remove();delete host.dataset.render;
  }
  return {update,seek,dispose};
 }
 globalThis.ChargeScene=Object.freeze({mount});
})();
