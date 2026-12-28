// Petits décors en volume, sans texture distante. Une géométrie fusionnée par îlot.
// Les primitives s’appuient sur le sol en y=0. L’avant des façades est en +z.
(() => {
 'use strict';
 const T=globalThis.THREE, PI=Math.PI, TAU=2*PI;
 const white=0xfff9e6, cream=0xffdfa0, terra=0xe45125, brick=0xab3921,
       teal=0x077870, slate=0x234262, ink=0x213449, blue=0x69c3d9,
       wood=0x874329, honey=0xffbc28, steel=0x557183;
 const geometries=new Map();
 function primitive(key,make){
  if(!geometries.has(key)){
   const raw=make();
   geometries.set(key,raw.index?raw.toNonIndexed():raw);
  }
  return geometries.get(key);
 }
 function builder(){
  const positions=[],colors=[],normals=[];
  const point=new T.Vector3(),mat=new T.Matrix4(),normal=new T.Matrix3(),q=new T.Quaternion();
  function add(shape,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
   const {position:p,normal:n}=shape.attributes,col=new T.Color(c);
   q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
   mat.compose(point.set(x,y,z),q,new T.Vector3(w,h,d));
   normal.getNormalMatrix(mat);
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(mat);
    positions.push(point.x,point.y,point.z);
    const shade=1-.12*Math.max(0,Math.min(1,.4-p.getY(i)));
    colors.push(col.r*shade,col.g*shade,col.b*shade);
    point.fromBufferAttribute(n,i).applyNormalMatrix(normal);
    normals.push(point.x,point.y,point.z);
   }
  }
  const boxGeo=primitive('box',()=>new T.BoxGeometry());
  function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   add(boxGeo,c,x,y+h/2,z,w,h,d,rx,ry,rz);
  }
  function round(c,x,y,z,w,h,d,r=.12){
   const k=[w,h,d,r].join('/');
   const geo=primitive(k,()=>{
    const s=new T.Shape(),a=w/2-r,b=d/2-r;
    s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:h-2*r,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r});
    return g.rotateX(-PI/2).translate(0,r,0);
   });
   add(geo,c,x,y,z);
  }
  function tube(c,x,y,z,r,h,top=r,n=16,rx=0,rz=0){
   const geo=primitive('t'+n+'/'+top/r,()=>new T.CylinderGeometry(top/r,1,1,n));
   add(geo,c,x,y+h/2,z,r,h,r,rx,0,rz);
  }
  function orb(c,x,y,z,rx,ry=rx,rz=rx,detail=0,angle=0){
   const geo=primitive('o'+detail,()=>new T.IcosahedronGeometry(1,detail));
   add(geo,c,x,y,z,rx,ry,rz,0,angle,0);
  }
  function pediment(c,x,y,z,w,h,d){
   const geo=primitive('pediment',()=>{
    const s=new T.Shape();
    s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();
    return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
   });
   add(geo,c,x,y,z,w,h,d);
  }
  function geometry(){
   const geo=new T.BufferGeometry();
   for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors})){
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
   }
   geo.computeBoundingSphere();
   return geo;
  }
  return {box,tube,orb,round,pediment,geometry};
 }

 function island(id,kids=0,adults=2){
  const {box,tube,orb,round,pediment,geometry}=builder();
  const effects=[],home=id==='home',pig=id==='saving',civic=['bank','state','notary'].includes(id);
  let seed=771;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Socle en grès taillé, chemin sablé, talus planté et rochers en bord d’eau.
  tube(0x279994,0,-.85,0,4.14,.28,4.27,32);
  tube(0xd79857,0,-.64,0,4.2,.46,4.42,32);
  tube(0xffdf98,0,-.28,0,4.42,.22,4.4,32);
  tube(0x69ad45,0,-.14,0,4.4,.15,4.31,32);
  tube(0xadd458,0,.005,0,4.31,.055,4.22,32);
  tube(civic?0xeed4a6:0x9ec949,0,.064,0,3.42,.04,3.48,24);
  for(let i=0;i<30;i++){
   const a=TAU*i/30,r=4.12+rand()*.16,t=.16+rand()*.28;
   if(i%6<3)orb(i%2?0xf9dfaf:0xe6b578,r*Math.cos(a),-.46,r*Math.sin(a),t,.18+rand()*.28,t,0,a);
  }
  function bush(x,z,r=.42){
   orb(0x28875a,x,.16+r*.38,z,r*1.14,r*.85,r,1);
   orb(0x69b936,x+.08,r*.86,z+.05,r*.88,r*.66,r*.81,1);
  }
  function tree(x,z,h,pine=false){
   tube(0x639f45,x,.06,z,h*.23,.045,h*.26,12);
   tube(wood,x,.09,z,.13,h*.56,.09,8);
   if(pine){
    for(let i=0;i<3;i++)tube([0x075d52,0x098264,0x24aa74][i],x,h*(.18+i*.19),z,h*(.23-.031*i),h*.48,0,9);
   }else{
    orb(0x13794c,x,h*.59,z,h*.251,h*.31,h*.248,1);
    orb(0x3aa34b,x-.1,h*.72,z,h*.249,h*.32,h*.24,1,.6);
    orb(0x86c93b,x+.08,h*.84,z,h*.195,h*.22,h*.19,1);
    orb(0x5ab536,x+.3,h*.61,z+.26,h*.185,h*.21,h*.19,1);
   }
  }
  tree(-2.87,-1.62,home?4.5:3.72,true);
  tree(-3.33,-.12,2.77);
  tree(2.84,-1.75,home?4.12:3.6);
  tree(3.41,-.49,2.86,true);
  for(const [x,z,r] of [[-2.85,1.28,.6],[2.98,.97,.72],[-3.61,.91,.39],[3.58,.44,.33],[2.99,2,.44],[-2.8,2.29,.35]])bush(x,z,r);
  if(!pig){
   box(0xe4c889,0,.07,2.37,1.52,.05,3.54);
   for(let i=0;i<6;i++)box(0xffedcc,0,.125,1.65+.43*i,1.32,.05,.35);
  }
  function fence(x,z,n){
   box(0xffedcd,x,.3,z,(n-1)*.34,.12,.1);
   box(0xffedcd,x,.61,z,(n-1)*.34,.12,.1);
   for(let i=0;i<n;i++)box(white,x+(i-(n-1)/2)*.34,.09,z,.17,.77,.15);
  }
  for(const side of [-1,1]){
   if(home||id==='property')fence(side*1.83,3,6);
   for(let j=0;j<11;j++){
    const x=side*(1.15+1.6*rand()),z=3.67-.14*x*x-.4*rand();
    orb(0x449239,x,.18,z,.21,.17,.17);
    if(j%2)orb([0xff6070,0xffd21c,white][j%3],x,.34,z,.124,.14,.13);
   }
  }
  function windowAt(x,y,z,w=.63,h=.87,shutter=false){
   box(white,x,y,z,w+.14,h+.16,.17);
   box(ink,x,y+.095,z+.091,w,h,.067);
   box(blue,x,y+h*.38,z+.134,w*.88,h*.62,.034);
   box(white,x,y+.067,z+.17,.058,h,.035);
   box(white,x,y+h*.62,z+.17,w,.052,.04);
   box(white,x,y,z+.095,w+.27,.083,.32);
   if(shutter)for(let f of [-1,1])box(teal,x+f*(w/2+.18),y+.08,z+.065,.227,h,.091);
  }
  function sides(x,y,z,w=.63,h=.86){
   for(const f of [-1,1]){
    box(white,x*f,y,z,.12,h+.12,w+.124);
    box(slate,(x+.07)*f,y+.08,z,.071,h,w);
    box(blue,(x+.118)*f,y+.26,z,.03,h*.68,w*.8);
    box(white,(x+.14)*f,y+.02,z,.04,h+.05,.052);
   }
  }
  function door(x,y,z,c=teal){
   box(white,x,y,z,1.1,1.59,.18);
   box(c,x,y,z+.11,.9,1.48,.13);
   box(ink,x,y+.83,z+.19,.63,.45,.045);
   box(blue,x,y+.96,z+.22,.54,.27,.03);
   orb(honey,x+.29,y+.56,z+.22,.072,.077,.064,1);
   box(white,x,y-.08,z+.2,1.26,.15,.6);
  }
  function pitched(x,y,z,w,d,h,c,ridges=true){
   const angle=Math.atan2(h,w/2),len=Math.hypot(w/2,h);
   pediment(cream,x,y-.04,z,w-.3,h-.04,d-.37);
   for(const f of [-1,1]){
    box(brick,x+f*w/4,y+h/2-.16,z,len+.16,.17,d,0,0,-f*angle);
    box(c,x+f*w/4,y+h/2-.046,z,len+.23,.127,d+.08,0,0,-f*angle);
    if(ridges)for(let k=0;k<11;k++)box(0xf87238,x+f*w/4,y+h/2+.025,z-d/2+.11+k*(d-.22)/10,len+.21,.06,.092,0,0,-f*angle);
   }
   box(c,x,y+h-.035,z,.21,.175,d+.18);
  }
  function chimney(x,y,z){
   box(0xcd5333,x,y,z,.5,1.32,.53);
   box(cream,x,y+1.03,z,.65,.17,.64);
   box(slate,x,y+1.25,z,.53,.095,.54);
   effects.push({type:'smoke',x,y:y+1.34,z});
  }
  function person(x,z,h,c,hair,skin=0xffb779){
   for(let f of [-1,1]){
    tube(ink,x+f*h*.084,.14,z,h*.063,h*.33,h*.063,6);
    tube(c,x+f*h*.183,h*.43+.12,z,h*.062,h*.26,h*.074,7,0,f*.18);
    orb(skin,x+f*h*.202,h*.42+.08,z,h*.063,h*.079,h*.07,1);
   }
   tube(c,x,h*.28+.15,z,h*.157,h*.41,h*.173,9);
   orb(skin,x,h*.81+.15,z,h*.196,h*.194,h*.193,1);
   orb(hair,x,h*.91+.15,z-.042,h*.209,h*.14,h*.204,1);
   for(let f of [-1,1])orb(ink,x+f*h*.074,h*.815+.15,z+h*.173,h*.019,h*.029,h*.019);
  }
  if(home){
   // La maison du foyer, aile latérale, lucarne et perron.
   round(0xffe6af,-.41,.15,-.43,3.24,2.46,3.2);
   box(0xfcd796,1.38,.13,-.42,1.53,1.69,2.67);
   pitched(1.31,1.82,-.4,2.18,3,.94,terra);
   pitched(-.43,2.6,-.41,3.92,3.78,1.74,terra);
   chimney(.52,3.16,-1.17);
   windowAt(-.43,2.52,1.29,.53,.75,true);
   door(-.4,.26,1.2);
   for(let x of [-1.52,.71])windowAt(x,.77,1.201,.51,.79);
   windowAt(1.64,.58,.96,.53,.68);
   box(teal,-.41,1.96,1.51,1.48,.128,.81,.19);
   for(const x of [-1.05,.23])tube(white,x,.17,1.78,.057,1.84,.057,8);
   for(const z of [-1.15,.18])sides(2.14,.71,z,.54,.65);
   const count=adults+Math.min(kids,5);
   for(let i=0;i<count;i++){
    const size=i<adults?1.54:1.13-.037*(i-adults);
    const j=i===0?0:i===1&&adults===2?count-1:i-adults+1;
    person((j-(count-1)*.5)*Math.min(.62,3.27/Math.max(1,count-1)),2.51+(i>=adults?.24:0),size,
     [0x115e9b,0xe64238,0xffa51b,teal,0x984ebd][i%5],[wood,ink,0x924e27][i%3]);
   }
  }else if(id==='property'||id==='tenant'){
   const tenant=id==='tenant';
   const wall=tenant?0xffbe6e:0xffe3af;
   round(wall,0,.12,-.33,4.12,4.15,3.17);
   for(let j=0;j<3;j++){
    const y=.16+1.36*j;
    box(white,0,y,-.33,4.24,.14,3.32);
    for(const x of [-1.32,0,1.32]){
     if(!x&&!j)door(x,y+.04,1.27,slate);
     else windowAt(x,y+.29,1.29,.61,.8,true);
    }
    for(const z of [-1.08,.32])sides(2.06,y+.29,z);
    if(j){
     box(0xfff7dd,0,y+.178,1.68,3.89,.12,.59);
     box(slate,0,y+.748,1.96,3.91,.068,.07);
     for(let k=0;k<16;k++)box(slate,-1.86+k*.247,y+.25,1.965,.044,.46,.05);
     for(const x of [-1.27,1.26]){
      box(brick,x,y+.46,2,.66,.23,.17);
      for(let f of [-.21,0,.21])orb(f?0x4ca437:0xff375e,x+f,y+.8,2,.18,.18,.18,1);
     }
    }
   }
   box(white,0,4.19,-.34,4.46,.17,3.5);
   const roof=tenant?slate:terra;
   for(let i=0;i<8;i++)box(roof,0,4.35+i*.114,-.34,4.5-i*.129,.12,3.59-i*.16);
   box(tenant?steel:brick,0,5.25,-.34,3.68,.125,2.58);
   for(const x of [-1.07,1.07]){
    box(cream,x,4.38,1.11,.814,.63,.635);windowAt(x,4.37,1.44,.45,.51);
    pediment(white,x,5.02,1.18,1,.37,.87);
   }
   box(brick,1.3,5,-1.03,.53,.93,.6);box(cream,1.3,5.88,-1.03,.65,.14,.7);
   if(tenant)person(.18,2.57,1.69,0x0d8c85,ink);
  }else if(id==='bank'){
   for(let i=0;i<3;i++)box(i===0?0xbfbdac:white,0,.1+i*.18,.1,5.46-.31*i,.18,4.12-i*.38);
   box(0xc8d7dc,0,.62,-.69,4.03,2.35,2.13);
   box(slate,0,.68,.39,3.9,2.24,.14);
   door(0,.66,.461,0x164981);
   for(const x of [-1.91,-.69,.69,1.91]){
    box(white,x,.64,1.31,.62,.22,.61);
    tube(white,x,.84,1.31,.224,1.83,.178,14);
    tube(0xffd88b,x,2.6,1.31,.204,.127,.258,14);
    box(white,x,2.72,1.31,.6,.21,.62);
   }
   for(const z of [-1.31,-.27])sides(2.015,1.16,z,.57,1.06);
   box(0x2965a8,0,2.89,0,4.96,.21,3.89);
   box(white,0,3.08,0,5.16,.22,4.02);
   pediment(0x164a9c,0,3.29,0,5.15,1.58,4.025);
   pediment(white,0,3.29,2.039,5.13,1.56,.18);
   pediment(0x2454a0,0,3.413,2.14,4.14,1.16,.061);
   tube(honey,0,3.8,2.21,.43,.115,.43,24,PI/2);
   effects.push({type:'euro',x:0,y:3.86,z:2.28});
  }else if(id==='state'||id==='notary'){
   const gov=id==='state',c=gov?0x456183:0x33756c;
   round(gov?0xffcca2:cream,0,.14,-.29,4.69,2.74,2.99);
   box(white,0,1.52,-.29,4.87,.125,3.1);
   for(let j=0;j<2;j++){
    for(let x of [-1.69,1.69])windowAt(x,.45+j*1.26,1.24,.63,.79);
    for(const z of [-1.1,.39])sides(2.34,.49+j*1.26,z,.65,.78);
   }
   box(white,0,2.81,-.29,4.98,.23,3.28);
   for(let j=0;j<6;j++)box(c,0,3+j*.136,-.29,5-j*.31,.144,3.43-j*.31);
   box(white,0,.17,.99,1.99,3.76,1.37);
   door(0,.18,1.73,gov?0x972d25:wood);
   tube(c,0,2.29,1.73,.516,.128,.516,24,PI/2);
   tube(white,0,2.318,1.824,.41,.109,.41,24,PI/2);
   box(slate,0,2.39,1.907,.061,.32,.052);
   box(slate,.119,2.357,1.909,.287,.058,.052);
   box(c,0,3.76,1.02,2.31,.21,1.91);
   tube(c,0,3.91,1,1.46,1.02,.37,4);
   tube(honey,0,4.87,1,.19,.3,.12,10);
   if(gov){
    tube(wood,0,5,1,.043,1.44,.043,8);
    effects.push({type:'flag',x:0,y:6.42,z:1});
   }
  }else if(pig){
   // Tirelire, fente et piles de pièces.
   const rose=0xff8493;
   for(const x of [-.98,.98])for(const z of [-.76,.76])tube(0xd84e69,x,.125,z,.33,.79,.43,12);
   orb(rose,0,1.91,-.09,2.13,1.73,1.84,4);
   for(const f of [-1,1]){
    tube(rose,f*1.07,2.98,.47,.576,1.17,.085,6,0,-f*.27);
    tube(0xdd4d6c,f*1.04,3.14,.821,.35,.74,.02,6,0,-f*.27);
    orb(ink,f*.837,2.4,1.516,.15,.208,.143,2);
    orb(white,f*.8,2.479,1.625,.058,.077,.054,1);
    orb(0xff576e,f*1.23,1.929,1.41,.274,.14,.087,1);
   }
   orb(0xff506e,0,1.83,1.787,.856,.563,.454,3);
   for(const f of [-1,1])orb(0x942344,f*.326,1.84,2.2,.121,.194,.073,1);
   box(0x712446,0,3.54,-.068,1.37,.101,.21);
   for(const [x,z,count] of [[-2.23,1.75,4],[2.1,1.8,5],[1.37,2.78,2]]){
    for(let i=0;i<count;i++){
     tube(0xc4650a,x,.11+i*.224,z,.53,.102,.53,18);
     tube(honey,x,.205+i*.224,z,.55,.13,.55,18);
    }
    tube(0xffe56c,x,.111+count*.224,z,.441,.047,.441,18);
   }
   effects.push({type:'savings',x:0,y:4.34,z:0});
  }else if(id==='works'){
   round(0xffca7a,-.27,.12,-.77,4.26,2.46,2.71);
   box(ink,-.47,.15,.605,3.3,1.99,.16);
   for(let i=0;i<7;i++)box(steel,-.47,.34+i*.243,.713,3.08,.211,.09);
   box(terra,-.27,2.53,-.77,4.59,.38,3.04);
   for(let i=0;i<11;i++){
    const c=i%2?white:terra;
    box(c,-2.31+i*.414,2.21,1.12,.415,.15,1.29,.32);
    box(c,-2.31+i*.414,1.858,1.722,.415,.247,.12);
   }
   sides(1.86,.89,-.64,.71,.71);
   // Fourgonnette d’intervention avec chargement sur le toit.
   round(0xff9410,.35,.46,2.31,3.45,.82,1.47,.15);
   round(white,1.02,1.23,2.31,2.1,.74,1.46);
   round(slate,-.695,1.14,2.31,1.16,.722,1.39);
   box(blue,-.64,1.25,3.021,.76,.46,.051);
   box(white,-.698,1.844,2.31,1.16,.111,1.43);
   for(const x of [-.721,1.427]){
    tube(ink,x,.3,3.02,.38,.275,.38,18,PI/2);
    tube(white,x,.364,3.18,.21,.15,.21,18,PI/2);
   }
   for(const z of [1.96,2.68])box(steel,.74,2.041,z,2.55,.088,.08);
   for(let j=0;j<6;j++)box(steel,-.37+.448*j,2.04,2.32,.088,.083,.807);
   person(-2,.97,1.46,terra,wood);tube(honey,-2,1.49,.97,.355,.215,.28,12);
  }else{
   const corp=id==='sci',floors=corp?4:3,c=corp?teal:0x295a91;
   round(c,0,.15,-.35,3.86,1.25*floors,2.92);
   for(let i=0;i<floors;i++){
    const y=.22+i*1.25;
    for(let j=0;j<5;j++)box((j+i)%3?blue:0x3092ad,(j-2)*.728,y+.15,1.12,.651,.923,.09);
    for(let j=0;j<4;j++)for(let f of [-1,1])box(j%3?blue:0x207c92,f*1.923,y+.14,-1.371+j*.68,.096,.93,.584);
    round(white,0,y+1.034,-.35,4.38,.224,3.38,.085);
   }
   box(0x79ac54,0,1.25*floors+.25,-.38,3.94,.09,2.88);
   round(white,-.677,1.25*floors+.28,-.38,1.51,.599,1.73);
   door(0,.154,1.25,c);
   box(c,0,1.76,1.79,2.35,.17,1.28);
   for(const x of [-.99,.99])tube(white,x,.15,2.13,.098,1.64,.098,8);
   person(.67,2.8,1.43,slate,wood);
  }
  return {geo:geometry(),effects};
 }

 // La face de la pièce est dessinée en relief dans le maillage, y compris le €.
 function coin(){
  const {tube,box,geometry}=builder();
  tube(0xf39207,0,-.16,0,1,.32,1,40);
  for(let i=0;i<36;i++){
   const a=i*TAU/36;
   box(0xffcf38,.997*Math.sin(a),-.13,.997*Math.cos(a),.067,.26,.026,0,a);
  }
  for(const s of [-1,1]){
   tube(0xffdf53,0,s*.164-.044,0,1,.088,1,40);
   tube(0xb76205,0,s*.212-.014,0,.861,.028,.861,40);
   tube(0xffbe15,0,s*.23-.012,0,.798,.024,.798,40);
   for(let j=0;j<=16;j++){
    const a=PI*.27+j*PI*1.46/16;
    box(0x9b4900,s*(.105+.396*Math.cos(a)),s*.253-.026,.521*Math.sin(a),.14,.056,.182,0,-a*s);
   }
   for(const z of [-.135,.135])box(0x9b4900,-s*.104,s*.254-.028,z,.784,.061,.099);
  }
  return geometry();
 }
 function flag(){
  const geo=new T.PlaneGeometry(1.47,.84,12,2).translate(.735,-.42,0).toNonIndexed();
  const colors=[];
  for(let i=0;i<geo.attributes.position.count;i+=3){
   const x=[0,1,2].reduce((v,j)=>v+geo.attributes.position.getX(i+j),0)/3;
   const c=new T.Color(x<.49?0x204699:x<.98?white:0xed3a39);
   for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo;
 }
 // Secours sans WebGL. Même géométrie, même projection, tampon de profondeur CPU.
 function raster(geo,rotation){
  const image=document.createElement('canvas'),N=340;
  image.width=image.height=N;
  const ctx=image.getContext('2d'),I=ctx.createImageData(N,N),Z=new Float32Array(N*N).fill(-1e8);
  const {position,normal,color}=geo.attributes,light=new T.Vector3(-.44,.74,.5).normalize();
  const q=new T.Quaternion().setFromEuler(rotation),v=new T.Vector3(),n=new T.Vector3(),c=new T.Color();
  const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0;i<position.count;i+=3){
   n.fromBufferAttribute(normal,i).applyQuaternion(q);
   if(n.z<-.2)continue;
   c.fromBufferAttribute(color,i).multiplyScalar(.57+.59*Math.max(0,n.dot(light))+.11*n.y).convertLinearToSRGB();
   for(let a=0;a<3;a++){
    v.fromBufferAttribute(position,i+a).applyQuaternion(q).multiplyScalar(N/11);
    points[a].set(N/2+v.x,N*.67-v.y,v.z);
   }
   const [a,b,d]=points,den=(b.y-d.y)*(a.x-d.x)+(d.x-b.x)*(a.y-d.y);
   if(Math.abs(den)<1e-8)continue;
   const lx=Math.max(0,Math.floor(Math.min(a.x,b.x,d.x))),rx=Math.min(N,Math.ceil(Math.max(a.x,b.x,d.x)));
   const ly=Math.max(0,Math.floor(Math.min(a.y,b.y,d.y))),ry=Math.min(N,Math.ceil(Math.max(a.y,b.y,d.y)));
   for(let y=ly;y<ry;y++)for(let x=lx;x<rx;x++){
    const A=((b.y-d.y)*(x+.5-d.x)+(d.x-b.x)*(y+.5-d.y))/den;
    const B=((d.y-a.y)*(x+.5-d.x)+(a.x-d.x)*(y+.5-d.y))/den;
    if(A<0||B<0||A+B>1)continue;
    const z=A*a.z+B*b.z+(1-A-B)*d.z,j=y*N+x;
    if(z<Z[j])continue;
    Z[j]=z;I.data[4*j]=255*c.r;I.data[4*j+1]=255*c.g;I.data[4*j+2]=255*c.b;I.data[4*j+3]=255;
   }
  }
  ctx.putImageData(I,0,0);
  return image;
 }
 globalThis.Maquettes=Object.freeze({island,coin,flag,raster});
})();
