// 呂布武裝。外觀專用，沿用現有裝備槽、骨架位置與道具規格。
const BLACK = 0x191d23;
const IRON = 0x252c33;
const IRON_HIGH = 0x454e56;
const GOLD = 0xa68048;
const GOLD_LIT = 0xd4ab63;
const GOLD_DARK = 0x695333;
const RED = 0x9f242d;
const RED_HOT = 0xd04b3b;
const RED_DARK = 0x571a24;
const SHADOW = 0x1e151e;
const SILVER = 0xdce8ef;

function panel(K, color, points, z, depth = .009) {
  return K.plate(color, points, depth).translate(0,0,z);
}

function sidePanel(K,s,color,points,z,depth) {
  return panel(K,color,points.map(([x,y])=>[s*x,y]),z,depth);
}

function surface(T, rows, cols, vertex, indices) {
  const position=[], color=[], uv=[], index=[];
  const tint=new T.Color();
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,[x,y,z,hex,shade=1]=vertex(u,v,i,j);
    position.push(x,y,z);uv.push(u,v);
    tint.setHex(hex).multiplyScalar(shade);color.push(tint.r,tint.g,tint.b);
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      if(indices===false)index.push(a,a+1,b,a+1,b+1,b);
      else index.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(position),3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(color),3));
  g.setIndex(index);g.computeVertexNormals();
  return g;
}

// 扁平的雉尾羽片，中央羽軸略隆起，前後與羽緣用不同色塊。
// 保留原雙翎的視覺高度與後伸量，取消珠串狀的圓球。
function plume(T,K,s) {
  const points=[
    [s*.040,.145,-.028],[s*.096,.346,-.073],
    [s*.179,.475,-.220],[s*.266,.435,-.403],[s*.280,.337,-.558],
  ];
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const steps=K.near?21:K.mid?13:7;
  const g=surface(T,steps,K.near?4:2,(u,v)=>{
    const p=path.getPoint(v), across=2*u-1;
    const width=(.011 + .034*Math.sin(Math.PI*Math.pow(v,.74))) * (1-v*.72);
    const wave=.82+.18*Math.sin(v*11+Math.abs(across)*2.3);
    const stripes=Math.floor(v*8+Math.abs(across)*.30)%2;
    const hex=v<.14?GOLD_DARK:Math.abs(across)<.10?GOLD_LIT:
      v>.76?RED_DARK:stripes?RED_HOT:RED;
    return [p.x+width*across,p.y-s*width*across*.31,
      p.z+width*.20*(1-across*across),hex,wave];
  },false);
  K.add(g,null);
  if(!K.far)K.rope(GOLD_DARK,points,.0070,.0016);
}

function helm(T,K) {
  K.dome(BLACK,.107,.104,.057,-.012,Math.PI/2);
  K.band(RED_DARK,.112,.113,.054,.020,-.010,1.07);
  K.band(GOLD,.112,.116,.067,.010,-.010,1.08);
  // 盔眉維持在眼區上方，三峰冠片用黑鋼底反襯金線。
  panel(K,GOLD_DARK,[[-.076,.055],[.076,.055],[.088,.121],[.054,.105],[0,.171],
    [-.054,.105],[-.088,.121]],.105,.016);
  panel(K,GOLD_LIT,[[-.059,.066],[.059,.066],[.067,.104],[.034,.087],
    [0,.151],[-.034,.087],[-.067,.104]],.115,.009);
  panel(K,RED_DARK,[[-.020,.088],[0,.112],[.020,.088],[0,.071]],.122,.009);
  for(const s of [-1,1]){
    plume(T,K,s);
    if(!K.far){
      K.cyl(GOLD,.015,.020,.051,s*.045,.143,-.031,-.36,0,-s*.27,6);
      K.arc(BLACK,.104,.12,.074,s>0?1.32:-2.66,1.34,.011,0,.016,-.014,0,0,0,1.07);
      K.box(GOLD,.014,.040,.035,s*.113,.031,.014,.14,0,-s*.12);
    }
  }
}

const THORAX=[
  [-.232,.150,.109,0],[-.145,.158,.119,0],[-.036,.178,.135,.003],
  [.057,.188,.139,.003],[.121,.147,.107,0],
];

function chestEmblem(K) {
  if(K.far){
    panel(K,GOLD_DARK,[[-.088,.017],[-.057,.050],[0,.021],[.057,.050],[.088,.017],[0,-.072]],.147,.016);
    panel(K,IRON,[[-.059,.017],[0,.004],[.059,.017],[0,-.052]],.160,.009);
    for(const s of [-1,1])K.box(RED,.025,.009,.010,s*.027,.007,.166);
    return;
  }
  panel(K,GOLD_DARK,[[-.102,-.012],[-.082,.055],[-.044,.063],[0,.034],
    [.044,.063],[.082,.055],[.102,-.012],[.065,-.068],[0,-.091],[-.065,-.068]],.147,.019);
  panel(K,GOLD_LIT,[[-.082,.019],[-.060,.050],[-.023,.037],[0,.015],[.023,.037],
    [.060,.050],[.082,.019],[.046,.013],[.052,-.027],[0,-.067],[-.052,-.027],[-.046,.013]],.162,.011);
  panel(K,RED_DARK,[[-.057,.016],[-.014,-.001],[0,-.027],[.014,-.001],
    [.057,.016],[.040,-.013],[.044,-.036],[0,-.058],[-.044,-.036],[-.040,-.013]],.171,.006);
  for(const s of [-1,1]){
    // 銳眼、鼻樑與交錯下牙構成從中距離可讀的獸面。
    K.box(RED_HOT,.028,.010,.009,s*.033,.005,.177,0,0,s*.32);
    if(!K.far)sidePanel(K,s,GOLD,[[.034,-.029],[.016,-.028],[.020,-.051]],.174,.005);
    if(K.near)K.rope(GOLD,[[s*.045,.034,.169],[s*.066,.066,.156],[s*.047,.083,.132]],.006,.002);
  }
  if(K.near)panel(K,GOLD_LIT,[[0,.009],[.013,-.015],[0,-.034],[-.013,-.015]],.177,.007);
}

function shoulders(K) {
  for(const s of [-1,1]){
    K.ball(IRON,.084,.061,.093,s*.194,.080,-.004);
    const p0=s>0?.36:-2.78;
    if(K.far){
      K.box(BLACK,.126,.053,.128,s*.216,.034,.004,0,0,-s*.25);
      continue;
    }
    const rows=K.near?3:2;
    for(let i=0;i<rows;i++){
      const y=.070-i*.037,x=s*(.200+i*.009),r=.096-i*.011;
      K.arc(i===0?IRON:i===1?BLACK:IRON,r*.83,r,.044,p0+i*.055,2.42-i*.10,
        .013,x,y,-.003,0,0,-s*.27,1.08);
      K.arc(i===0?GOLD_LIT:GOLD,r*.99,r*1.02,.010,p0+i*.055,2.42-i*.10,
        .016,x,y-.019,-.003,0,0,-s*.27,1.08);
    }
    // 鎏金肩獸單向罩住披膊，少量高對比線條代替大球裝飾。
    sidePanel(K,s,GOLD_DARK,[[.158,.113],[.180,.151],[.244,.136],[.274,.097],
      [.265,.059],[.219,.054],[.186,.072]],.089,.024);
    sidePanel(K,s,BLACK,[[.183,.113],[.213,.124],[.255,.102],[.256,.079],
      [.228,.074],[.212,.101]],.105,.008);
    K.box(RED_HOT,.023,.013,.010,s*.223,.103,.113,0,0,-s*.25);
    if(K.near){
      K.cone(GOLD_LIT,.014,.045,s*.187,.140,.063,-.14,0,-s*.47);
      K.box(GOLD_LIT,.024,.010,.012,s*.246,.065,.110,0,0,-s*.28);
    }
  }
}

function cuirass(K) {
  K.loft(BLACK,K.far?[THORAX[0],THORAX[3],THORAX[4]]:THORAX);
  K.box(RED_DARK,.215,.037,.022,0,-.178,.127);
  panel(K,GOLD,[[-.039,-.173],[-.024,-.153],[.024,-.153],[.039,-.173],
    [.024,-.194],[-.024,-.194]],.145,.014);
  if(!K.far){
    for(const s of [-1,1])K.rope(RED,[[s*.093,.113,.077],[s*.054,.078,.126],
      [s*.010,.037,.146]],.014,.011);
    const rows=K.near?4:3;
    for(let row=0;row<rows;row++){
      const y=-.084-row*.022,r=.171-row*.005;
      K.arc(row===1?RED_DARK:IRON,r,r+.007,.027,-1.23,2.46,.008,0,y,.004,0,0,0,.77);
      if(K.near)for(const s of [-1,1,0])K.box(GOLD,.009,.013,.011,s*.063,y-.003,.138-.011*Math.abs(s));
    }
    for(const s of [-1,1]) {
      K.arc(BLACK,.168,.193,.093,s>0?.15:-1.48,1.30,.011,0,-.236,0,0,0,0,.79);
      K.arc(GOLD,.192,.194,.011,s>0?.15:-1.48,1.30,.012,0,-.277,0,0,0,0,.79);
    }
  }
  chestEmblem(K);
  shoulders(K);
}

function greaves(K){
  K.cyl(BLACK,.083,.061,.325,0,-.052,-.002,0,0,0,K.near?12:K.mid?8:6);
  panel(K,IRON,[[-.063,.112],[0,.171],[.063,.112],[.040,-.152],[0,-.190],[-.04,-.152]],.064,.024);
  if(!K.far){
    panel(K,IRON,[[-.045,.109],[0,.149],[.045,.109],[.027,-.145],[0,-.166],[-.027,-.145]],.082,.014);
    K.box(RED,.017,.117,.009,0,-.039,.094);
    if(K.near)K.box(GOLD_LIT,.010,.077,.009,0,-.044,.101);
  }
}

function cape(T,K,tier){
  const length=.28+Math.max(5,Math.min(7,Number(tier)||7))*.082;
  const cols=K.near?16:K.mid?10:6, rows=K.near?15:K.mid?9:4;
  const n=K.near?.43:.38;
  const g=surface(T,rows,cols,(u,v)=>{
    const wing=2*u-1;
    const w=.156+.078*v+.009*Math.sin(v*Math.PI);
    const y=.12-(length+.12)*v+.028*(Math.abs(wing)**2)*v;
    const x=w*wing;
    const z=-.126-.097*v-.030*(1-wing*wing)+.014*Math.cos(wing*10.4+v*1.8)*v;
    const stripe=Math.abs(wing)>.88||v>1-1/rows || (Math.abs(wing)>.74&&v>n);
    const red=(u<.21||u>.79)?RED_DARK:RED;
    return[x,y,z,stripe?GOLD:red,stripe?.93+.10*v:.76+.18*Math.cos(wing*8.9+v*1.7)**2+.15*v];
  },false);
  K.add(g,null);
}

function fangtian(K,W){
  if(!W||W.kind!=='polearm'||W.parts?.[0]?.part!=='head')throw new TypeError('方天畫戟需使用道具引擎的戟規格');
  const front=W.len/2,bottom=-front,h=W.parts[0].len,neck=front-h;
  const cap=W.parts.find(p=>p.part==='butt')?.len || .10;
  const bladeWidth=Math.min(.162,W.parts[0].radius*2.25);
  const seg=K.near?12:K.mid?8:6;
  const shaftStart=bottom+cap;
  const connection=neck+h*.49;
  K.cyl(RED_DARK,.019,.020,connection-shaftStart,0,(connection+shaftStart)/2,0,0,0,0,seg);
  K.cyl(GOLD_DARK,.021,.027,cap*.45,0,bottom+cap*.775,0,0,0,0,seg);
  K.cone(IRON_HIGH,.024,cap*.55,0,bottom+cap*.275,0,Math.PI);
  K.cyl(GOLD,.032,.025,h*.22,0,neck+h*.20,0,0,0,0,seg);
  K.diamond(SILVER,[[0,neck+h*.26,.014,.008],[0,neck+h*.62,.028,.014],
    [0,neck+h*.84,.017,.008],[0,front,.0005,.0005]]);
  for(const s of [-1,1]){
    const xy=points=>points.map(([x,y])=>[s*bladeWidth*x,neck+y*h]);
    panel(K,SILVER,xy([[.30,.09],[.69,.14],[.94,.30],[1,.49],[.86,.68],[.56,.80],
      [.62,.60],[.64,.44],[.53,.27],[.36,.18]]),0,.021);
    if(!K.far){
      const inlay=xy([[.43,.16],[.71,.23],[.88,.45],[.81,.61],[.69,.69],
        [.71,.54],[.68,.39],[.56,.25]]);
      for(const face of [-1,1])panel(K,IRON_HIGH,inlay,face*.0115,.006);
    }
    K.box(GOLD_DARK,bladeWidth*.79,h*.065,.027,s*bladeWidth*.403,neck+h*.21,0);
    K.box(GOLD_LIT,bladeWidth*.82,h*.046,.022,s*bladeWidth*.419,neck+h*.52,0);
  }
  if(!K.far){
    const at=bottom+W.grip;
    for(let i=0;i<(K.near?6:3);i++){
      const count=K.near?6:3;
      K.cyl(i%2===0?BLACK:RED,.023,.023,.104/count,0,at-.063+(i+.5)*.126/count,0,0,0,0,seg);
    }
    K.cyl(GOLD_DARK,.028,.030,.027,0,neck-.034,0,0,0,0,seg);
    for(const s of [-1,1]){
      if(K.near)K.rope(RED,[[s*.012,neck-.028,0],[s*.040,neck-.067,-.016],
        [s*.046,neck-.162,-.048]],.015,.004);
      else K.box(RED,.016,.127,.008,s*.027,neck-.095,-.024,.30,0,s*.17);
    }
  }
}

export function buildLubuGear(T,kit,join,shoulderScale,slot,tier,lod,W){
  if(!['helm','outer','leg','cape','ji'].includes(slot))return null;
  const K=kit(lod);
  switch(slot){
    case 'helm': helm(T,K);break;
    case 'outer':
      cuirass(K);
      if(shoulderScale)for(const [g] of K.L){
        g.computeBoundingBox();
        const b=g.boundingBox,x=(b.min.x+b.max.x)/2,y=(b.min.y+b.max.y)/2;
        if(Math.abs(x)>.15&&y>-.10)shoulderScale(g,Math.sign(x));
        g.boundingBox=null;
      }
      break;
    case 'leg': greaves(K);break;
    case 'cape': cape(T,K,tier);break;
    case 'ji':
      if(!W)return null;
      fangtian(K,W);
      for(const [g] of K.L)g.rotateY(-Math.PI/2);
      break;
  }
  const mesh=join(K.L);
  for(const [g] of K.L)g.dispose();
  return mesh;
}

// 冷色鏡面亮帶在原 toon 光照之上，只供呂布鐵甲使用。無新貼圖與渲染 pass。
const ironMaterials = new WeakMap();
export function lubuIronMaterial(base, ghostable, skin, slot, lod) {
  if(skin!=='lubu'||lod===2||!['helm','outer','leg'].includes(slot))return base;
  const found=ironMaterials.get(base);
  if(found)return found;
  ghostable(base);
  const material=base.clone();
  material.userData.ghost=true;
  const variant=base.customProgramCacheKey();
  material.customProgramCacheKey=()=>variant+':lubu-black-iron';
  material.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 viewDir = normalize(vViewPosition);
      vec3 steelKey = normalize(mat3(viewMatrix) * vec3(-0.53, 0.76, 0.38));
      vec3 steelRim = normalize(mat3(viewMatrix) * vec3(0.42, 0.52, -0.70));
      float lobeKey = pow(max(0.0, dot(normal, normalize(viewDir + steelKey))), 30.0);
      float lobeRim = pow(max(0.0, dot(normal, normalize(viewDir + steelRim))), 18.0);
      float pigment = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
      float ironMask = 1.0 - smoothstep(0.09, 0.29, pigment);
      float silhouette = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 3.0);
      outgoingLight += ironMask * vec3(0.48,0.60,0.69) *
        (0.25*lobeKey + 0.15*lobeRim + 0.041*silhouette);
      #include <opaque_fragment>
    `);
  };
  ironMaterials.set(base,material);
  return material;
}
