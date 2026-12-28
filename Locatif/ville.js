// Maquette orthographique. Les miniatures partagent leur maillage Three.js et le
// rasteriseur de secours. La scène statique est mise en cache hors du flux animé.
(()=>{
'use strict';
const labels={home:'Foyer',bank:'Banque',tenant:'Locataire',property:'Bien loué',state:'État',pro:'Cabinet',sci:'SCI',saving:'Épargne',works:'Charges',notary:'Notaire'};
const cosmos=new Map(),W=6,H=5.6,origin=3.92,sa=.52,ca=Math.sqrt(1-sa*sa),sb=.54,cb=Math.sqrt(1-sb*sb);
const walls=0xfff2d5,white=0xfffff6,roof=0xde694a,dark=0x284959,teal=0x187769,plinth=0xd4e1db,sky=0xb6e5ec,copper=0xf49c56,lime=0xafcc68,wood=0x975139;
function miniature(key,kids,adults){
 const faces=[];
 const scale=(c,k)=>((Math.min(255,(c>>16)*k)|0)<<16)|((Math.min(255,((c>>8)&255)*k)|0)<<8)|(Math.min(255,(c&255)*k)|0);
 function face(c,...pts){faces.push([c,pts])}
 // Les axes +x, +y, +z pointent vers la caméra, faces opposées masquées.
 function box(c,x,y,z,w,h,d){
  const l=x-w/2,r=x+w/2,b=y,t=y+h,f=z+d/2,a=z-d/2;
  face(scale(c,.75),[r,b,a],[r,t,a],[r,t,f],[r,b,f]);
  face(scale(c,.95),[l,b,f],[r,b,f],[r,t,f],[l,t,f]);
  face(scale(c,1.08),[l,t,a],[l,t,f],[r,t,f],[r,t,a]);
 }
 function cone(c,x,y,z,r,h,R=0,n=12){
  let base=[],top=[];
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,cos=Math.cos(a),sin=Math.sin(a);
   base.push([x+r*cos,y,z+r*sin]);top.push([x+R*cos,y+h,z+R*sin]);
  }
  for(let j=0;j<n;j++){
   const i=(j+1)%n,a=2*Math.PI*(j+.5)/n;
   face(scale(c,.82+Math.sin(a-.55)*.17),base[j],base[i],top[i],top[j]);
  }
  if(R)face(scale(c,1.08),...top);
 }
 const col=(c,x,y,z,r,h)=>cone(c,x,y,z,r,h,r);
 function tree(x,z,h=1.38,type=0){
  col(wood,x,0,z,.053,h*.53);
  if(type){
   cone(0x24745c,x,h*.26,z,h*.23,h*.55,0,8);
   cone(0x499c72,x,h*.49,z,h*.21,h*.59,0,8);
  }else{
   const r=h*.22,c=h>1.3?0x54a773:0xa2c85b;
   cone(c,x,h*.29,z,r*.3,h*.24,r,8);cone(c,x,h*.53,z,r,h*.29,r*.86,8);cone(c,x,h*.82,z,r*.86,h*.18,r*.42,8);
  }
  col(0x8db9a0,x+.085,.012,z,.26,.012);
 }
 function gable(x,y,z,w,d,h,c=roof){
  let l=x-w/2,r=x+w/2,f=z+d/2,a=z-d/2;
  face(scale(walls,.8),[r-.08,y,a],[r-.08,y,f],[r-.08,y+h,z]);
  face(scale(c,.72),[l,y,a],[r,y,a],[r,y+h,z],[l,y+h,z]);
  face(c,[l,y,f],[r,y,f],[r,y+h,z],[l,y+h,z]);
  face(scale(c,.72),[r,y,f],[r,y-.08,f],[r,y+h-.08,z],[r,y+h,z]);
  face(scale(c,.8),[r,y,a],[r,y-.08,a],[r,y+h-.08,z],[r,y+h,z]);
  box(scale(c,.67),x,y-.08,f,w,.08,.04); box(scale(c,1.12),x,y+h-.04,z,w,.08,.1);
  for(let j=1;j<=6;j++)box(scale(c,1.08),x,y+h*j/7,z+d*(1-j/7)/2,w,.021,.028);
 }
 function win(x,y,z,w=.32,h=.48,colour=teal){
  box(white,x,y,z,w+.07,h+.07,.08);box(dark,x,y+.04,z+.05,w,h,.03);
  box(sky,x-w*.1,y+.14,z+.07,w*.6,h*.68,.03);
  box(white,x,y+.04,z+.09,.03,h,.02);box(white,x,y,z+.06,w+.14,.053,.16);
  if(colour)for(let f of [-1,1])box(colour,x+f*(w*.5+.09),y+.025,z+.06,.117,h,.08);
 }
 function door(x,z,y=0,c=teal){
  box(white,x,y,z,.52,.78,.08);box(c,x,y,z+.06,.425,.704,.08);
  box(sky,x,y+.4,z+.11,.28,.2,.05);box(0xf5bd4a,x+.13,y+.27,z+.14,.06,.06,.05);
  box(plinth,x,y,z+.17,.64,.053,.3);
 }
 function person(x,z,h,c,skin=0xffc28d,hair=0x65372c){
  for(const f of [-1,1]){
   box(dark,x+f*h*.084,0,z,h*.108,h*.33,h*.136);
   box(hair,x+f*h*.084,.02,z+h*.036,h*.127,h*.08,h*.208);
   box(c,x+f*h*.185,h*.39,z,h*.08,h*.28,h*.105);
   box(skin,x+f*h*.185,h*.33,z,h*.083,h*.1,h*.111);
  }
  box(c,x,h*.28,z,h*.314,h*.427,h*.217);box(skin,x,h*.698,z,h*.303,h*.271,h*.28);
  box(hair,x,h*.916,z-h*.015,h*.335,h*.106,h*.31);
  box(hair,x,h*.77,z-h*.097,h*.338,h*.18,h*.107);
  for(let f of [-1,1])box(dark,x+h*f*.079,h*.807,z+h*.145,h*.032,h*.04,h*.02);
 }
 // Socle, pelouse et cour.
 box(0xc0d5cc,0,-.25,0,3.8,.22,2.7);box(0xf0f1df,0,-.08,0,3.86,.08,2.77);
 box(0xc6de9a,0,0,-.18,3.64,.018,2.15);
 box(0xe4ddc9,-.08,.021,.21,2.7,.035,2.27);
 box(0xacc4a6,.23,.048,-.22,2.42,.022,1.62);
 tree(-1.51,-.85,1.69,1);tree(1.47,-.74,1.61);tree(-1.52,.31,1.15);
 box(0x7fb562,1.51,0,.81,.51,.26,.67);box(lime,1.53,.25,.83,.44,.09,.63);
 if(['home','tenant','property','notary'].includes(key)){
  const main=key==='property',family=key==='home',tenant=key==='tenant',levels=main?3:family?1:2;
  const h=levels*.81+.21,w=main?2.45:2.08,z=-.38,f=z+.67;
  const color=main?roof:family?0xd95d37:tenant?0xd98b4b:0x435f71;
  box(tenant?0xffdda0:walls,0,.03,z,w,h,1.34);box(0xddd2bb,0,.03,z,w+.06,.13,1.42);
  for(let i=0;i<levels;i++){
   const y=.18+.81*i;
   for(let j of [-.68,0,.68])if(j||i)win(j,y,f,.28,.445,main?0x388476:tenant?dark:0x458673);
   if(i===0)door(0,f,.025);
   if(i>0)box(0xfffcdd,0,y-.14,z,w+.09,.08,1.43);
   for(let j of [-.32,.32]){
    box(white,w/2,y,z+j,.06,.53,.36);
    box(dark,w/2+.03,y+.05,z+j,.05,.44,.27);
    box(0x8fbecb,w/2+.07,y+.125,z+j,.03,.35,.17)
   }
   if(main&&i>0){
    box(white,0,y-.04,f+.21,2.29,.09,.38);box(dark,0,y+.23,f+.4,2.29,.035,.038);
    for(let b=-1.05;b<=1.05;b+=.17)box(dark,b,y,f+.4,.023,.24,.02);
    box(0x6da347,-.71,y+.08,f+.34,.53,.21,.17);
   }
  }
  gable(0,h+.075,z,w+.36,1.75,main?.63:.73,color);
  box(0xd89669,.66,h+.14,z-.23,.245,.714,.285);box(walls,.66,h+.84,z-.23,.32,.11,.343);
  if(family){
   const count=adults+Math.min(kids,5);
   for(let i=0;i<count;i++){
    const adult=i<adults,sz=adult?1.12:.84-.05*(i-adults);
    person((i-(count-1)/2)*Math.min(.5,2.2/Math.max(1,count-1)),1.08,sz,[teal,0xc3574a,0xec922d,0x5683c3,0x9b6094][i%5],i%3===2?0xc7865c:0xffc28d);
   }
  }else if(tenant)person(.52,.98,1.32,0x2d729b);
  else if(main){
   for(let x of [-.86,.88])box(0x629e56,x,.11,.79,.64,.35,.4);
  }else person(.71,.95,1.23,dark);
 }else if(key==='bank'||key==='state'){
  const gov=key==='state';
  box(0xd7d8ca,0,.06,.05,2.68,.17,1.91);box(white,0,.23,-.025,2.55,.13,1.68);
  box(gov?0xf9d1ab:0xe4e9e9,0,.34,-.355,2.24,1.35,1.24);
  door(0,.27,.39,dark);for(let x of [-.73,.73])win(x,.55,.27,.34,.68,0);
  for(let x of [-1.025,-.37,.37,1.025]){
   box(white,x,.36,.606,.34,.137,.34);col(white,x,.482,.606,.12,1.084);box(white,x,1.54,.606,.33,.13,.33);
  }
  box(white,0,1.64,-.08,2.65,.24,1.84);box(gov?dark:teal,0,1.72,-.08,2.695,.104,1.9);
  const c=gov?0x415c6b:0x36836f;
  face(white,[-1.28,1.88,.8],[1.28,1.88,.8],[0,2.54,.8]);
  face(c,[-1.02,1.942,.82],[1.02,1.942,.82],[0,2.414,.82]);
  face(c,[1.34,1.87,.86],[0,2.58,.86],[0,2.58,-1.02],[1.34,1.87,-1.02]);
  face(scale(c,1.22),[-1.34,1.87,.86],[0,2.58,.86],[0,2.58,-1.02],[-1.34,1.87,-1.02]);
  box(0xffce62,0,2.026,.86,.204,.204,.07);
  if(gov){
   col(dark,0,2.535,0,.034,.89);
   [0x345d9d,white,0xda543b].forEach((co,i)=>box(co,.144+.236*i,3,0,.24,.39,.052));
  }
 }else if(key==='sci'||key==='pro'){
  const corp=key==='sci',frame=corp?0x246871:0x596a92;
  const floors=corp?3:2;
  box(frame,0,.036,-.1,2.07,.766*floors+.25,1.5);
  for(let i=0;i<floors;i++){
   const y=.17+i*.766;
   for(let j=-1;j<2;j++)box(i&&j?0xa9dce6:0x589cad,j*.62,y,.65,.53,.55,.055);
   for(let j of [-.35,.35])box(0x6eafbb,1.035,y,-.1+j,.05,.55,.538);
   box(white,0,y+.587,-.1,2.26,.14,1.64);
  }
  box(0x579381,0,.766*floors+.17,-.1,1.963,.09,1.363);
  box(white,-.481,.766*floors+.14,-.38,.69,.32,.58);
  door(0,.665,.06);person(.85,1.01,1.08,frame);
 }else if(key==='saving'){
  for(let [x,z,n] of [[-.78,-.29,5],[.1,-.38,8],[.87,-.25,3],[-.15,.62,3]]){
   for(let j=0;j<n;j++)col(j%2?0xf5ab33:0xffcb53,x,.076+.237*j,z,.523,.219);
   col(0xffda73,x,.074+.237*n,z,.393,.021);
  }
  cone(teal,.1,1.99,-.38,.56,.58,.02);
 }else{
  box(walls,0,.05,-.42,2.1,1.3,1.18);gable(0,1.38,-.42,2.35,1.47,.54);
  box(dark,0,.05,.183,1.71,1,.082);
  for(let i=0;i<7;i++)box(0x91acaf,0,.17+.129*i,.251,1.62,.105,.038);
  box(copper,0,1.14,.28,2.08,.172,.34);
  box(copper,-.065,.205,.835,1.77,.483,.663);
  box(white,-.47,.62,.835,.95,.415,.673);
  box(0x478899,.31,.62,.835,.496,.415,.673);
  for(let x of [-.622,.459]){box(dark,x,.045,1.16,.35,.334,.14);box(plinth,x,.115,1.24,.19,.175,.064)}
  person(1.12,.47,1.13,copper);col(0xffd654,1.12,1.03,.47,.24,.15);
 }
 return faces
}
let renderer,attempted=false;
function sprite(id,k,a){
 const cache=id==='home'?id+k+'/'+a:id;
 if(cosmos.has(cache))return cosmos.get(cache);
 const T=window.THREE,faces=miniature(id,k,a),image=document.createElement('canvas');
 image.width=360;image.height=336;
 const ctx=image.getContext('2d');
 const camera=new T.OrthographicCamera(-W/2,W/2,origin,origin-H,.1,80);
 camera.position.set(sa*cb*25,sb*25,ca*cb*25);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 if(!attempted){
  attempted=true;
  const canvas=document.createElement('canvas');
  let context=null;
  try{
   const opts={antialias:true,alpha:true,preserveDrawingBuffer:true};
   context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts);
   if(context){
    renderer=new T.WebGLRenderer({...opts,canvas,context});
    renderer.setSize(image.width,image.height);
    canvas.addEventListener('webglcontextlost',()=>{renderer=null});
   }
  }catch{renderer=null}
 }
 let rendered=false;
 if(renderer){
  const scene=new T.Scene(),g=new T.BufferGeometry(),positions=[],colors=[];
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  for(const [color,f] of faces){
   const c=new T.Color(color);
   for(let i=1;i<f.length-1;i++)for(let v of [f[0],f[i],f[i+1]]){positions.push(...v);colors.push(c.r,c.g,c.b)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  try{
   scene.add(new T.Mesh(g,material));renderer.render(scene,camera);
   ctx.drawImage(renderer.domElement,0,0);rendered=true;
  }catch{renderer=null}finally{g.dispose();material.dispose()}
 }
 if(!rendered){
  // Tampon de profondeur CPU. Même caméra Three.js sur les appareils sans WebGL.
  const w=image.width,h=image.height,I=ctx.createImageData(w,h),Z=new Float32Array(w*h).fill(2);
  for(const [col,f] of faces){
   const q=f.map(p=>{
    const v=new T.Vector3(...p).project(camera);
    return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]
   });
   for(let j=1;j<q.length-1;j++){
    const [x0,y0,z0]=q[0],[x1,y1,z1]=q[j],[x2,y2,z2]=q[j+1];
    const xMin=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xMax=Math.min(w,Math.ceil(Math.max(x0,x1,x2)));
    const yMin=Math.max(0,Math.floor(Math.min(y0,y1,y2))),yMax=Math.min(h,Math.ceil(Math.max(y0,y1,y2)));
    const D=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
    if(Math.abs(D)<1e-8)continue;
    for(let y=yMin;y<yMax;y++)for(let x=xMin;x<xMax;x++){
     const a=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/D;
     const b=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/D,c=1-a-b;
     if(a<0||b<0||c<0)continue;
     const z=a*z0+b*z1+c*z2,i=y*w+x;
     if(Z[i]<z)continue;
     Z[i]=z;I.data[4*i]=col>>16;I.data[4*i+1]=(col>>8)&255;I.data[4*i+2]=col&255;I.data[4*i+3]=255;
    }
   }
  }
  ctx.putImageData(I,0,0);
 }
 cosmos.set(cache,image);return image
}
function mount(el,model,onPick){
 const T=window.THREE,div=document.createElement('div'),land=document.createElement('canvas'),motion=document.createElement('canvas');
 div.style.cssText='position:absolute;inset:0;overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at 50% 34%,#f6fcf5,#dfefe8 90%)';
 if(getComputedStyle(el).position==='static')el.style.position='relative';
 el.append(div);div.append(land,motion);
 for(let c of [land,motion])c.style.cssText='display:block;width:100%;height:100%;position:absolute;inset:0';
 land.setAttribute('aria-hidden','true');motion.setAttribute('aria-hidden','true');
 let w,h,world,base,nodes,buttons=[],paths=[],selected=-1,hover=-1,active=null,time=0,stopped=false,disposed=false,raf=0,last=0;
 const fr=v=>v.toLocaleString('fr-FR',{maximumFractionDigits:0})+' €';
 const tip=document.createElement('div');
 tip.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);z-index:4;font:700 12px/1.1 inherit;font-size:12px;font-weight:700;background:#143d37;color:white;padding:5px 8px;white-space:nowrap;border:1px solid #fff9;border-radius:8px;box-shadow:0 2px 6px #19352322';
 tip.hidden=true;div.append(tip);
 const actor=id=>{active=id;refresh();onPick(id)};
 function resize(){
  if(disposed)return;
  w=div.clientWidth;h=div.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  function config(c){
   c.width=Math.floor(w*ratio);c.height=Math.floor(h*ratio);
   const g=c.getContext('2d');g.scale(ratio,ratio);return g
  }
  base=config(land);world=config(motion);
  buttons.forEach(b=>b.remove());buttons=[];
  const kids=Math.max(0,Math.min(5,model.kids??3)),adults=model.adults===1?1:2;
  const hub=model.sci?'sci':'home',slots={home:[.5,.5],bank:[.84,.18],tenant:[.16,.18],state:[.84,.81],pro:[.5,.81],works:[.84,.495],notary:[.5,.81],property:[.5,.18],saving:[.16,.81]};
  let ids=new Set(['property','home',hub]);
  for(let f of model.flows){if(labels[f.from])ids.add(f.from);if(labels[f.to])ids.add(f.to)}
  if(model.sci){slots.home=[.16,.5];slots.sci=[.5,.5]}
  else if(ids.has('saving')&&!ids.has('tenant'))slots.saving=[.16,.5];
  if(ids.has('pro')&&ids.has('notary')){
   const free=[[.16,.18],[.16,.81],[.84,.18],[.84,.81],[.84,.495],[.16,.5]].find(a=>![...ids].some(id=>slots[id][0]===a[0]&&Math.abs(slots[id][1]-a[1])<.02));
   if(free)slots.notary=free;
  }
  if(!ids.has('tenant')&&ids.has('saving')&&!ids.has('notary'))slots.saving=[.16,.18];
  if(!ids.has('saving')&&!ids.has('tenant')&&ids.has('pro')&&!ids.has('notary'))slots.pro=[.16,.81];
  if(!model.sci&&ids.has('saving')&&ids.has('tenant'))slots.saving=[.16,.81];
  if(!model.sci&&!ids.has('pro')&&!ids.has('notary')&&ids.has('works'))slots.works=[.84,.49];
  if(ids.size<=5&&ids.has('state')&&!ids.has('works'))slots.state=[.84,.64];
  if(ids.size<=5&&!model.sci&&!ids.has('tenant')&&ids.has('saving'))slots.saving=[.16,.49];
  const small=w<490;
  if(model.phase==='buy'){
   Object.assign(slots,{property:[.165,.18],bank:[.835,.18],notary:[.165,.805],works:[.835,.805],home:model.sci?[.16,.49]:[.5,.49],saving:[.16,.49],pro:[.83,.49]});
  }
  if(model.phase==='sale'){
   if(model.sci){
    Object.assign(slots,{home:[.17,.41],property:[.83,.24],state:[.18,.79],pro:[.82,.79],sci:[.5,.49],bank:[.5,.17],works:[.5,.82],saving:[.165,.136]});
    if(ids.has('saving'))slots.home=[.17,.465];
    if(!ids.has('bank')&&!ids.has('saving')){slots.home=[.18,.28];slots.state=[.18,.72];slots.pro=[.82,.72];slots.property=[.82,.28]}
   }else{
    const rest=[...ids].filter(k=>!['property','home'].includes(k));
    slots.property=[.17,.26];slots.home=[.5,.49];
    const fill=[[[.83,.72]],[[.83,.26],[.5,.8]],[[.83,.26],[.18,.78],[.82,.78]],[[.83,.24],[.18,.78],[.82,.78],[.5,.17]]][rest.length-1]||[];
    if(rest.length===2)fill[1]=[.28,.78];
    rest.forEach((id,i)=>{if(fill[i])slots[id]=fill[i]});
   }
  }
  if(ids.size===2)Object.assign(slots,{property:[.255,.36],home:[.745,.615]});
  const size=ids.size===2?Math.min(w*.53,h*.76):Math.min(w*.326,h*.377);
  nodes={};
  for(let id of ids){
   const [px,py]=slots[id],s=size*(id==='property'?1.04:id===hub?1:.9);
   const x=w*px,y=h*py;
   nodes[id]={id,x,y,s}
  }
  // Trame du quartier, rues et promenades.
  const scale=Math.min(w/810,h/500);
  base.save();base.globalAlpha=.42;
  for(let y=-1;y<7;y++)for(let x=-1;x<11;x++){
   const ix=x*w/8+y*17,iy=y*h/5;
   base.fillStyle='#bad8cb';base.beginPath();base.arc(ix,iy,1.35,0,Math.PI*2);base.fill();
  }
  for(const [from,to] of [[[0,.26],[1,.785]],[[0,.902],[1,.07]],[[.05,.74],[.62,1.17]],[[.4,-.08],[1,.34]],[[-.04,.45],[.42,.015]]]){
   base.beginPath();base.moveTo(from[0]*w,from[1]*h);base.lineTo(to[0]*w,to[1]*h);
   base.lineWidth=scale*17;base.strokeStyle='#d5e6db';base.stroke();
   base.lineWidth=scale*14;base.strokeStyle='#fffef5';base.stroke();
  }
  base.restore();
  for(let n of Object.values(nodes)){
   let {id,x,y,s}=n;
   const by=y+s*.235,top=by-s*origin/W;
   base.save();base.translate(x,y);
   base.scale(s/200,s/200);
   const halo=base.createRadialGradient(0,51,9,0,51,102);halo.addColorStop(0,'#38615666');halo.addColorStop(1,'#38615600');
   base.translate(2,34);base.scale(1,.5);base.fillStyle=halo;base.fillRect(-120,-60,240,240);base.restore();
   base.drawImage(sprite(id,kids,adults),x-s/2,top,s,s*H/W);
   const b=document.createElement('button');
   b.type='button';b.textContent=id==='property'?(model.phase==='buy'?'Achat':model.phase==='sale'?'Revente':'Bien loué'):labels[id];
   b.style.cssText='position:absolute;transform:translateX(-50%);line-height:1.2;font-family:inherit;font-weight:660;letter-spacing:-.12px;padding:4px '+(small?7:10)+'px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 5px #25413418;max-width:31%;font-size:'+(small?10.6:12.5)+'px;left:'+x+'px;top:'+Math.min(h-27,y+s*.389)+'px';
   b.setAttribute('aria-label','Comprendre · '+b.textContent);
   b.onclick=()=>actor(id);b.dataset.ville=id;
   div.append(b);buttons.push(b);
  }
  const combined=new Map();
  model.flows.forEach((f,i)=>{
   if(!nodes[f.from]||!nodes[f.to]||f.from===f.to||!(Math.abs(f.amount)>.00499))return;
   const key=f.from+':'+f.to;
   if(!combined.has(key))combined.set(key,{from:f.from,to:f.to,ids:[],amount:0});
   let group=combined.get(key);group.ids.push(i);group.amount+=Math.abs(f.amount)
  });
  const maxi=Math.max(1,...Array.from(combined.values(),v=>v.amount));
  paths=Array.from(combined.values(),({from,to,ids,amount},j)=>{
   const A=nodes[from],B=nodes[to],dx=B.x-A.x,dy=B.y-A.y,len=Math.max(1,Math.hypot(dx,dy));
   const V=(x,y)=>new T.Vector3(x,y,0);
   const d=new T.Vector3(dx,dy,0).normalize(),n=V(-d.y,d.x);
   const start=V(A.x,A.y).addScaledVector(d,Math.min(A.s*.30,len*.312));
   const end=V(B.x,B.y).addScaledVector(d,-Math.min(B.s*.30,len*.312));
   let lift=Math.min(42,len*.185)*(d.x<0?-1:1);
   if(Math.abs(d.x)<.28)lift=(A.x<w*.45?1:-1)*Math.sign(d.y)*Math.min(len*.48,84);
   if(Math.abs(d.x)<.28&&Math.abs(d.y)>.82){
    const offset=Math.min(41,Math.abs(22*d.y))*Math.sign(d.y*lift);
    if(d.y>0)start.x+=offset;else end.x+=offset
   }
   if(combined.has(to+':'+from))lift=Math.abs(lift);
   if(len>h*.55&&Math.abs(dx)<w*.1)lift*=1.44;
   const mid=start.clone().lerp(end,.5).addScaledVector(n,-lift);
   const curve=new T.QuadraticBezierCurve3(start,mid,end),pts=curve.getPoints(36);
   const col=['state','works','pro','notary'].includes(to)?'#b66027':to==='bank'?'#345f98':['home','sci'].includes(from)&&['saving','home','sci'].includes(to)?'#7759a3':'#067361';
   return {from,to,amount,ids,curve,pts,color:col,width:(small?1.2:1.6)+Math.sqrt(amount/maxi)*(small?2.45:3.85),offset:j*.31}
  });
  refresh();
 }
 const nearest=(e)=>{
  const rect=motion.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  let min=11,id=-1;
  for(let m of paths){
   for(const p of m.pts){
    const dist=Math.hypot(x-p.x,y-p.y);
    if(dist<min){min=dist;id=m.ids.includes(selected)?selected:m.ids[0]}
   }
  }
  if(id>=0)return id;
  for(const n of Object.values(nodes||{})){
   if(Math.hypot(n.x-x,n.y-y)<n.s*.34)return n.id
  }
  return -1
 };
 motion.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const to=nearest(e);motion.style.cursor=to===-1?'':'pointer';
  if(hover!==to){hover=to;refresh()}
 });
 motion.addEventListener('pointerleave',()=>{hover=-1;refresh()});
 motion.addEventListener('click',e=>{
  const id=nearest(e);if(typeof id==='string')actor(id);
  else if(id!==-1){
   const group=paths.find(f=>f.ids.includes(id));
   active=null;hover=-1;
   selected=group&&group.ids.includes(selected)?group.ids[(group.ids.indexOf(selected)+1)%group.ids.length]:id;
   refresh();onPick(selected)
  }
 });
 function draw(){
  if(!world||!w||!h||disposed)return;
  world.clearRect(0,0,w,h);
  const target=hover===-1?(active??selected):hover;
  for(const p of paths){
   const focused=p.ids.includes(target)||p.from===target||p.to===target;
   world.globalAlpha=target===-1||focused?1:.19;
   const shade=p.color,ww=p.width+(focused?1.6:0);
   world.lineCap='round';world.beginPath();
   world.moveTo(p.pts[0].x,p.pts[0].y);world.quadraticCurveTo(p.curve.v1.x,p.curve.v1.y,p.curve.v2.x,p.curve.v2.y);
   world.strokeStyle='rgba(255,255,255,.92)';world.lineWidth=ww+2.6;world.stroke();
   world.strokeStyle=shade;world.lineWidth=ww;world.stroke();
   const tip=p.pts[35],tan=p.curve.getTangent(.975);
   world.save();world.translate(tip.x,tip.y);world.rotate(Math.atan2(tan.y,tan.x));
   const arrow=ww*.52+3;
   world.beginPath();world.moveTo(arrow,0);world.lineTo(-arrow,-arrow);world.lineTo(-arrow,arrow);world.closePath();
   world.strokeStyle=shade;world.lineWidth=1.5;world.lineJoin='round';world.stroke();world.fillStyle=shade;world.fill();world.restore();
   if(target!==-1&&!focused)continue;
   const step=((time*.37+p.offset+.33)%1),point=p.curve.getPointAt(.025+.875*step);
   const rad=w<460?5:7;
   world.save();world.translate(point.x,point.y);world.scale(.78+.22*Math.cos(step*Math.PI*4),1);
   world.beginPath();world.arc(0,0,rad,0,2*Math.PI);world.fillStyle='#ffce61';world.fill();
   world.lineWidth=1.3;world.strokeStyle='#fff9de';world.stroke();
   world.font='bold '+(rad+2)+'px Arial';world.textAlign='center';world.textBaseline='middle';world.fillStyle='#75450b';world.fillText('€',-.1,.5);world.restore();
  }
  world.globalAlpha=1;
 }
 function refresh(){
  if(!world||!w||!h||disposed)return;
  const target=hover===-1?(active??selected):hover;
  const p=paths.find(f=>f.ids.includes(target));
  buttons.forEach(b=>{
   const id=b.dataset.ville,focus=p?p.from===id||p.to===id:target===id;
   const high=focus||target===-1&&id===(model.sci?'sci':'home');
   Object.assign(b.style,{color:high?'#fff':'#153f3a',background:high?'#13574b':'#fffffffa',border:'1px solid '+(high?'#13574b':'#d6e5df')});
  });
  tip.hidden=!p;
  if(p){
   const v=p.curve.getPoint(.5);
   tip.textContent=hover!==-1&&p.ids.length>1?'Total '+fr(p.amount):fr(Math.abs(model.flows[target].amount));
   tip.style.left=Math.max(72,Math.min(w-72,v.x))+'px';tip.style.top=Math.max(17,v.y-19)+'px';
  }
  draw()
 }
 function animate(now){
  if(disposed||stopped)return;
  if(!last||now-last>=32){
   time+=last?Math.min(.1,(now-last)/1000)*(model.speed||1):0;last=now;draw()
  }
  raf=requestAnimationFrame(animate)
 }
 function pause(flag){
  stopped=!!flag;cancelAnimationFrame(raf);last=0;
  if(!stopped&&!disposed)raf=requestAnimationFrame(animate)
 }
 const watcher=new ResizeObserver(()=>{if(w!==div.clientWidth||h!==div.clientHeight)resize()});
 watcher.observe(div);resize();pause(!!model.paused);
 return {
  pause,
  highlight(index){selected=index;hover=-1;active=null;refresh()},
  update(next){model=next;selected=-1;hover=-1;active=null;resize()},
  dispose(){disposed=true;cancelAnimationFrame(raf);watcher.disconnect();div.remove()}
 }
}
globalThis.Ville=Object.freeze({mount});
})();
