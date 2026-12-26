// 兵種與場景在獨立 10v10 試練驗收。正式戰役可另行指定佈署。
export function addFieldUnits(battle) {
  const info={rattan:[],chariot:[]};
  for(const team of [0,1]){
    const pool=battle.units.filter(u=>u.team===team && u!==battle.player && !u.lead &&
      !u.off && !u.ranged && !u.supply && !u.horse && !!u.gear);
    for(const u of pool.slice(0,2)){
      const {gear}=u;
      u.fieldUnit='rattan';
      u.civil=false;
      // 原裝備沿用；把藤甲的一點軀幹防護明確加到裝備層。
      const woven={skin:'field:rattan',c:'l',t:Math.max(1,u.tier||1)};
      battle.dress(u,{...gear,kg:gear.kg+1.7,D:{...gear.D,torso:(gear.D.torso||0)+110},
        look:{...(u.worn||gear.look),helm:woven,outer:woven}});
      info.rattan.push(u);
    }
    if (pool.length>2) {
      const u=pool.at(-1);
      u.fieldUnit='chariot';
      u.fieldChariot=true;
      u.x+=(team?-1:1)*3.1;
      u.z+=(team?1:-1)*2.6;
      battle.rearm(u,'spear',false);
      battle.ride(u);
      info.chariot.push(u);
    }
  }
  return info;
}

const PLACEMENTS=[
  ['standard',-5,-5,0,0],['standard',5,5,Math.PI,1],
  ['tent',-10,-6,.22],['tent',10,6,Math.PI+.22],
  ['rail',-9,-3,0],['rail',9,3,Math.PI],['rail',-12,-5,Math.PI/2],
  ['wallStraight',-8,16,0],['wallGate',0,16,0],['wallStraight',8,16,0],
  ['wallCorner',13.44,16,0],['wallTower',-13.78,16,0],['beacon',13.44,20,0],
];
const wood=0x62462d, metal=0x535357, ash=0x51483e;
function makeFlag(T,width,height,color,time) {
  const n=9, rows=3, p=[],ix=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const x=i/n, y=j/rows;
    p.push(x*width,-y*height + .09*x*Math.max(0,(y-.50)*2),0);
    if(i<n&&j<rows){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));
  geo.setIndex(ix);geo.computeVertexNormals();
  const material=new T.MeshToonMaterial({color,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.fieldFlag=time;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 fieldFlag;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
float x=position.x;
float wind=fieldFlag.y;
transformed.z+=x*x*(0.15+0.25*wind)*sin(9.6*x-fieldFlag.x*(3.0+2.1*wind)+position.y*2.3);
transformed.y+=x*(.03+.035*wind)*sin(6.6*x-fieldFlag.x*3.8);
`);
  };
  return new T.Mesh(geo,material);
}

function addFireStand(T,join,list,kind,x,z) {
  const add=(geometry,color)=>list.push([geometry.translate(x,0,z),color]);
  if(kind==='camp'){
    add(new T.CylinderGeometry(.43,.46,.09,8).translate(0,.045,0),ash);
    for (const a of [0,1.1,2.2]) {
      add(new T.BoxGeometry(.68,.13,.14).rotateY(a).translate(0,.13,0),wood);
    }
    return .20;
  }
  const torch=kind==='torch', top=torch?1.66:.92;
  add(new T.CylinderGeometry(torch?.031:.096,torch?.072:.18,top,6).translate(0,top/2,0),wood);
  add(new T.CylinderGeometry(torch?.112:.28,torch?.07:.16,.16,8).translate(0,top,0),metal);
  return top+.07;
}

export function createFieldLayer(T,join,scene) {
  const weather=createFieldWeather(T,scene,join), fires=createFieldFires(T,scene), water=createWaterSurge(T,scene);
  const set=new T.Group(), active=new Map();
  const color=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const clock={value:[0,.4]};
  const pieces=[], readyFires=[];
  for(const [kind,x,z,yaw,team] of PLACEMENTS){
    const part=buildFieldModel(T,join,kind,kind.startsWith('wall')?1:0);
    pieces.push([part.body.rotateY(yaw).translate(x,0,z),null]);
    if(part.flag){
      const f=makeFlag(T,part.flag.width,part.flag.height,team?0xa9433a:0x51758f,clock);
      f.position.set(x,part.flag.pivot[1],z);f.rotation.y=yaw;set.add(f);
    }
    for(const fire of part.fires)readyFires.push({kind:fire.kind,at:[x+fire.at[0],fire.at[1],z+fire.at[2]]});
  }
  for(const [kind,x,z] of [['camp',-7,-6],['torch',-2,15],['torch',2,15],['brazier',8,8]]){
    readyFires.push({kind,at:[x,addFireStand(T,join,pieces,kind,x,z),z]});
  }
  const merged=join(pieces);
  for(const [g] of pieces)g.dispose();
  set.add(new T.Mesh(merged,color));set.visible=false;scene.add(set);

  const vehicle=buildFieldModel(T,join,'chariot',0), wheels=new T.Mesh(vehicle.axle,color);
  wheels.position.y=CHARIOT.wheelRadius;
  function makeVehicle(u) {
    const frame=new T.Group(), axle=wheels.clone();
    frame.add(new T.Mesh(vehicle.body,color),axle);scene.add(frame);
    const state={frame,axle,lastX:u.x,lastZ:u.z,roll:0};active.set(u,state);return state;
  }
  let lit=false;
  function draw(battle,camera,sun,quality) {
    const event=battle.fieldVisual, on=!!event;
    set.visible=on;
    if(lit!==on){
      fires.set(on?readyFires:[]);
      lit=on;
      const button = document.getElementById('fieldWater');
      if (!on && button) button.hidden=true;
    }
    const time=battle.time||0;
    clock.value[0]=time;
    clock.value[1]=event?.weather==='wind'?1:event?.weather==='thunder'?.88:.44;
    fires.tick(time);water(event?.water,time);
    for(const [u,s] of active)if(!event?.lineup?.chariot.includes(u)){
      scene.remove(s.frame);active.delete(u);
    }
    for(const u of event?.lineup?.chariot||[]){
      const s=active.get(u)||makeVehicle(u);
      s.frame.visible=!u.gone&&!u.unseen;
      if(u.horse){
        const x=u.x-Math.sin(u.yaw)*CHARIOT.driverOffset,z=u.z-Math.cos(u.yaw)*CHARIOT.driverOffset;
        const dx=u.x-s.lastX,dz=u.z-s.lastZ;
        if(Math.hypot(dx,dz)<2)s.roll+=(dx*Math.sin(u.yaw)+dz*Math.cos(u.yaw))/CHARIOT.wheelRadius;
        s.frame.position.set(x,0,z);s.frame.rotation.y=u.yaw;s.axle.rotation.x=s.roll;
        s.lastX=u.x;s.lastZ=u.z;
      }
    }
    return weather.draw(battle,camera,scene.fog,sun,quality);
  }
  return {draw,fieldTriangles:merged.attributes.position.count/3,fireBatch:fires.instances,
    weatherBatch:weather.particles};
}

// 留在單檔測試包的 UI，整合者可從自己的訓練入口呼叫 addFieldUnits。
export function installFieldTrial(document, host) {
  const start=document.getElementById('fieldTrial'), selector=document.getElementById('fieldWeather'),
    water=document.getElementById('fieldWater'), picker=document.getElementById('choose');
  if(!start||!selector||!water)return;
  let starting=false;
  for(const [value,label] of Object.entries(WEATHER)){
    const opt=document.createElement('option');opt.value=value;opt.textContent=label;selector.append(opt);
  }
  start.addEventListener('click',async()=>{
    const api=host.__sb;
    if(!api||starting||api.busy?.())return;
    starting=true;start.disabled=true;
    try {
      await api.newBattle(10,true);
      const battle=api.battle;
      if(battle.units.length<4)throw new Error('未建立試練戰場');
      battle.fieldVisual={weather:selector.value,lineup:addFieldUnits(battle),water:null};
      picker.hidden=true;
      document.getElementById('panel').hidden=true;
      water.hidden=false;
      api.say('戰場試練 · 藤甲兵與馬戰車');
    } catch(e) { api.say('試練載入失敗：'+e.message); }
    finally {starting=false;start.disabled=false;}
  });
  water.addEventListener('click',()=>{
    const api=host.__sb,battle=api?.battle,p=battle?.player;
    if(!battle?.fieldVisual||!p){water.hidden=true;return;}
    if(battle.time-(battle.fieldVisual.water?.at??-99)<2.3)return;
    battle.fieldVisual.water={x:p.x,z:p.z,yaw:p.yaw,at:battle.time};
  });
  new MutationObserver(()=>{if(!picker.hidden)water.hidden=true;}).observe(picker,{attributes:true,attributeFilter:['hidden']});
}
