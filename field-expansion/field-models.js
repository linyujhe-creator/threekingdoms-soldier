// 戰場擺設與新兵種模型。建模單位 m，+Z 為正面，所有尺寸只供渲染使用。
export const FIELD_MODELS = [
  'standard', 'tent', 'rail', 'wallStraight', 'wallCorner', 'wallGate', 'wallTower', 'beacon', 'chariot',
];
export const WALL = Object.freeze({span: 8, pitch: 8, baseHeight: 3.65, deckWidth: 2.65});
export const CHARIOT = Object.freeze({wheelRadius: .48, driverOffset: 1.47, driverHeight: .38});
export const FIRE_APPEARANCE = Object.freeze({
  torch: [.24, .57], camp: [.98, 1.45], brazier: [.66, .87], beacon: [1.22, 2.10],
});

const OAK = 0x785238, OILED = 0x3d3028, GOLD = 0xba9651;
const IRON = 0x454f56, TILE = 0x49535b;
const BRICK = 0x807e73, BASE = 0x646763, TRIM = 0xb0aa94;
const ROPE = 0xbda778, LINEN = 0xbcaa82;

function maker(T, join) {
  const items = [];
  function add(color, geo) { items.push([geo, color]); return geo; }
  function box(color, w, h, d, x, y, z, roll = 0) {
    return add(color, new T.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z));
  }
  function cyl(color, a,b,h, n, x,y,z, roll = 0) {
    return add(color, new T.CylinderGeometry(a,b,h,n).rotateZ(roll).translate(x,y,z));
  }
  function bar(color, a,b, radius, segments = 5) {
    const start = new T.Vector3(...a), delta = new T.Vector3(...b).sub(start);
    const direction = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
    const g = new T.CylinderGeometry(radius,radius,delta.length(),segments);
    return add(color, g.applyQuaternion(direction).translate(...start.addScaledVector(delta,.5).toArray()));
  }
  function plate(color, points, depth, x, y, z) {
    const path = new T.Shape(points.map(p=>new T.Vector2(...p)));
    return add(color,new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:1}).translate(x,y,z-depth/2));
  }
  function finish() {
    if(!items.length) return null;
    const geometry = join(items);
    for(const [g] of items) g.dispose();
    return geometry;
  }
  return {add,box,cyl,bar,plate,finish};
}

function parapet(k, span, lod, z) {
  k.box(TRIM,span,.19,.38,0,3.73,z);
  if(lod === 0) k.box(BASE,span,.13,.52,0,3.64,z);
  for (let i=0;i<Math.floor(span/.82);i++) {
    const x=(i-(Math.floor(span/.82)-1)/2)*.82;
    k.box(i%3===0?TRIM:BRICK,.49,.55,.36,x,4.08,z);
  }
}

function straight(k,lod) {
  k.box(BASE,WALL.span,.39,3.17,0,.195,0);
  k.box(BRICK,WALL.span,3.28,2.88,0,1.97,0);
  k.box(TRIM,WALL.span,.21,WALL.deckWidth,0,3.60,0);
  for(const z of [-1.26,1.26]) parapet(k,WALL.span,lod,z);
  if(lod===0) {
    for(const side of [-1,1])for(let row=0;row<4;row++) {
      k.box(row===0?BASE:TRIM,8,.045,.033,0,.75+row*.67,side*1.45);
      for(let x=-3.24+row%2*.52;x<3.85;x+=1.08) k.box(BASE,.026,.58,.028,x,1.08+row*.67,side*1.453);
    }
  }
}

function corner(k,lod) {
  k.box(BASE,3.16,.4,3.16,0,.2,0);
  k.box(BRICK,2.88,3.32,2.88,0,1.96,0);
  // Socket centre lines: negative X and positive Z. Open on those two faces.
  for(const side of [0,1]) {
    for(let i=-1;i<=1;i++) {
      k.box(TRIM,.44,.56,.44,side===0?1.24:i*.81,4.06,side===0?i*.81:-1.24);
    }
  }
  if(lod===0)for(const side of [-1,1]) {
    k.box(TRIM,2.9,.13,.08,0,3.55,side*1.44);
    k.box(TRIM,.08,.13,2.9,side*1.44,3.55,0);
  }
}

function gate(k,lod) {
  for(const s of [-1,1]) {
    k.box(BASE,2.32,.39,3.2,s*2.84,.195,0);
    k.box(BRICK,2.34,3.4,2.88,s*2.83,1.89,0);
  }
  k.box(TRIM,8,.24,2.8,0,3.62,0);
  for(const side of [-1,1]) {
    const z=side*1.43;
    k.plate(BRICK,[[-1.7,2.32],[-1.7,3.49],[1.7,3.49],[1.7,2.32],
      [1.22,2.32],[.8,2.77],[.35,2.98],[-.35,2.98],[-.8,2.77],[-1.22,2.32]],.20,0,0,z);
    parapet(k,8,lod,side*1.26);
    if(lod===0) k.box(OILED,1.2,.30,.09,0,3.27,z+side*.15);
  }
}

function tower(k,lod,beacon) {
  k.box(BASE,4.3,.48,4.3,0,.24,0);
  k.box(BRICK,3.92,3.65,3.92,0,2.02,0);
  k.box(TRIM,4.23,.21,4.23,0,3.99,0);
  for(const s of [-1,1])for(let i=-2;i<=2;i++) {
    k.box(BRICK,.49,.62,.39,i*.80,4.40,s*1.91);
    if(Math.abs(i)<2)k.box(TRIM,.39,.62,.49,s*1.91,4.40,i*.86);
  }
  if(beacon) {
    k.cyl(BASE,.70,.87,.25,8,0,4.21,0);
    k.cyl(IRON,.58,.44,.27,8,0,4.43,0);
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      k.box(OAK,.22,.14,.25,Math.sin(a)*.35,4.60,Math.cos(a)*.35);
    }
  } else {
    k.box(OAK,2.34,1.33,2.34,0,4.76,0);
    k.plate(TILE,[[-1.43,0],[0,.75],[1.43,0]],2.9,0,5.39,0);
    if(lod===0)for(const s of [-1,1])for(let i=-2;i<=2;i++) k.box(BASE,.16,.50,.08,i*.43,4.84,s*1.18);
  }
}

export function buildFieldModel(T, join, kind, lod = 0) {
  if(!FIELD_MODELS.includes(kind)||![0,1].includes(lod)) throw new RangeError(kind+' / '+lod);
  const k=maker(T,join);
  let flag=null, axle=null;
  const fires=[];
  if(kind==='standard'){
    k.cyl(IRON,.11,.20,.20,8,0,.10,0);
    k.cyl(OAK,.063,.083,3.82,lod===0?8:5,0,1.91,0);
    k.cyl(GOLD,.013,.097,.28,6,0,3.94,0);
    k.bar(OILED,[-.1,3.54,0],[1.10,3.54,0],.033);
    flag = {pivot:[0,3.54,0],width:1.06,height:.79};
  } else if(kind==='tent') {
    k.plate(LINEN,[[-1.63,0],[-1.47,.19],[0,2.47],[1.47,.19],[1.63,0]],3.62,0,.035,0);
    k.plate(OILED,[[-.49,0],[0,1.35],[.49,0]],.032,0,.03,1.821);
    k.bar(OAK,[0,0,1.84],[0,2.50,1.84],.036);
    k.bar(OAK,[0,2.49,-1.95],[0,2.49,1.95],.043);
    if(lod===0) for(const side of [-1,1])for(const z of [-1.43,1.43]) {
      k.bar(ROPE,[side*.97,.98,z],[side*2.44,.04,z],.012);
      k.cyl(OILED,.021,.028,.25,5,side*2.44,.125,z);
    }
    k.bar(GOLD,[-.44,.15,1.85],[0,1.47,1.85],.023);
    k.bar(GOLD,[0,1.47,1.85],[.44,.15,1.85],.023);
  } else if(kind==='rail') {
    for(const x of [-2,-.64,.64,2]) {
      k.box(OILED,.15,1.22,.17,x,.61,0);
      k.cyl(OAK,0,.12,.18,5,x,1.31,0);
    }
    for(const y of [.42,.96]) k.box(OAK,4.1,.17,.115,0,y,.045);
    if(lod===0) for(const x of [-2,-.64,.64,2]) k.box(IRON,.19,.09,.19,x,.94,.02);
  } else if(kind==='wallStraight') straight(k,lod);
  else if(kind==='wallCorner') corner(k,lod);
  else if(kind==='wallGate') gate(k,lod);
  else if(kind==='wallTower'||kind==='beacon'){
    tower(k,lod,kind==='beacon');
    if(kind==='beacon') fires.push({kind:'beacon',at:[0,4.59,0]});
  } else if(kind==='chariot'){
    k.box(OAK,1.20,.13,1.28,0,.54,0);
    k.plate(OILED,[[-.63,.59],[-.6,.97],[0,1.18],[.6,.97],[.63,.59]],.12,0,0,.60);
    for(const side of [-1,1]) {
      k.box(OAK,.10,.42,1.06,side*.61,.80,.08);
      k.bar(GOLD,[side*.66,.97,-.47],[side*.66,.97,.61],.035);
      k.bar(OILED,[side*.32,.53,.56],[side*.23,.66,1.78],.044);
    }
    k.box(IRON,1.55,.086,.085,0,CHARIOT.wheelRadius,0);
    const w=maker(T,join), seg=lod===0?12:8;
    for(const s of [-1,1]) {
      const x=s*.74,r=CHARIOT.wheelRadius;
      w.add(OILED,new T.TorusGeometry(r-.045,.045,4,seg).rotateY(Math.PI/2).translate(x,0,0));
      w.cyl(IRON,.119,.119,.16,8,x,0,0,Math.PI/2);
      for(let i=0;i<(lod===0?6:4);i++){
        const a=i*Math.PI/(lod===0?3:2);
        w.bar(OAK,[x,0,0],[x,Math.sin(a)*(r-.063),Math.cos(a)*(r-.063)],.026,4);
      }
    }
    axle=w.finish();
  }
  return {body:k.finish(),flag,axle,fires};
}

export function buildRattan(T,join,slot,lod) {
  const k=maker(T,join), near=lod===0, far=lod===2;
  if(slot==='helm'){
    k.add(ROPE,new T.SphereGeometry(1,near?15:far?7:10,near?7:4,0,Math.PI*2,0,Math.PI/2)
      .scale(.101,.084,.108).translate(0,.051,-.009));
    k.cyl(OILED,.103,.107,.020,near?14:8,0,.056,-.006);
    if(!far)for(const x of [-.041,0,.041])k.box(OAK,.014,.074,.019,x,.100,.080);
  } else if(slot==='outer') {
    k.add(0x766341,new T.CylinderGeometry(.146,.158,.27,near?14:far?7:10,1)
      .scale(1,1,.80).translate(0,-.032,0));
    for(const s of [-1,1]) k.box(OAK,.053,.184,.024,s*.093,.025,.108,0,.14*s,.13*s);
    const rows=near?7:far?2:4, cols=near?11:far?4:7;
    for(let row=0;row<rows;row++)for(let i=0;i<cols;i++){
      const a = -1.19+(i+.45*(row%2))/(cols-.35)*2.38;
      const x=Math.sin(a)*.153,z=Math.cos(a)*.125;
      const blade=k.box((i+row)%2?ROPE:0x9e8550,near?.035:.050,.022,.015,x,-.141+row*.028,z);
      blade.translate(-x,0,-z).rotateY(a).translate(x,0,z);
    }
  } else throw new RangeError(slot);
  return k.finish();
}
