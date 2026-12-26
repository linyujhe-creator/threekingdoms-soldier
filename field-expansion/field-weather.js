// 純視覺效果，時間用戰場時鐘；不改動視野、命中、士氣和物理。
export const WEATHER = Object.freeze({clear:'晴',rain:'雨',fog:'霧',wind:'風',snow:'雪',thunder:'雷雨'});
const phase = value => value - Math.floor(value);
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const random = n => phase(Math.sin(n * 93.425 + .17) * 43758.5453);
const uniform = value => ({value});

function quad(T) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array([
    -.5,0,0,.5,0,0,.5,1,0,-.5,0,0,.5,1,0,-.5,1,0,
  ]),3));
  return g;
}

const weatherVertex = `
attribute vec4 fieldSeed;
uniform float time;
uniform float mode;
uniform vec3 focus;
varying vec2 shape;
varying float opacity;
void main() {
  shape=position.xy;
  float rain=step(.5,mode)*step(mode,1.5) + step(3.5,mode);
  float snow=step(1.5,mode)*step(mode,2.5);
  float wind=step(2.5,mode)*step(mode,3.5);
  float speed=rain*(11.0 + fieldSeed.w*5.0)+snow*(.85+fieldSeed.w*.72)+wind*.17;
  float y=mod(fieldSeed.y*13.0-time*speed,13.0);
  float x=mod(fieldSeed.x*33.0 + time*(rain*2.0 + snow*1.15 + wind*5.1),33.0)-16.5;
  float z=mod(fieldSeed.z*33.0-time*(snow*.52+wind*1.05),33.0)-16.5;
  x+=snow*sin(time*1.85+y*.62+fieldSeed.z*6.2)*.56;
  vec4 eye=viewMatrix*vec4(focus.x+x,y+0.38,focus.z+z,1.0);
  float size=.024 + fieldSeed.w*.032;
  vec2 offset=vec2(position.x*size, (position.y-.5)*size);
  offset+=vec2(position.y*.23,position.y*.89)*rain*(.5+fieldSeed.w*.6);
  offset+=vec2(position.x*1.28,position.x*.11 + position.y*.038)*wind;
  eye.xy+=offset;
  float dist=length(vec2(x,z));
  opacity=(1.0-smoothstep(10.0,17.0,dist))*smoothstep(.4,2.0,-eye.z)*
    (.6+.4*fieldSeed.w);
  opacity*=wind*sin(clamp(y/13.0,0.0,1.0)*3.14159)+(1.0-wind);
  gl_Position=projectionMatrix*eye;
}
`;
const weatherFragment = `
uniform float mode;
varying vec2 shape;
varying float opacity;
void main(){
  float rain=step(.5,mode)*step(mode,1.5)+step(3.5,mode);
  float snow=step(1.5,mode)*step(mode,2.5);
  float wind=step(2.5,mode)*step(mode,3.5);
  float body=rain*max(0.0,1.0-abs(shape.x)*2.0)*sin(shape.y*3.14159)*.65;
  body+=snow*max(0.0,1.0-length(vec2(shape.x,shape.y-.5))*2.0)*.9;
  body+=wind*max(0.0,1.0-abs(shape.x)*2.0)*sin(shape.y*3.14159)*.27;
  vec3 col=mix(vec3(.69,.80,.89),vec3(.98,.93,.80),wind);
  gl_FragColor=vec4(col,opacity*body);
}
`;

const fireVertex = `
attribute vec4 flameSpec;
varying vec2 shape;
varying vec2 style;
void main(){
  shape=position.xy;
  style=flameSpec.zw;
  vec4 eye=viewMatrix*modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);
  eye.xy+=vec2(position.x*flameSpec.x,position.y*flameSpec.y);
  gl_Position=projectionMatrix*eye;
}
`;
const fireFragment = `
uniform float time;
varying vec2 shape;
varying vec2 style;
void main(){
  float mode=style.x, y=shape.y;
  float phase=time*(2.9+mode*.26)+style.y;
  float lean=sin(phase+y*8.0)*y*(.075+mode*.023)+y*.045;
  float flutter=.75+.25*sin(phase*2.3+shape.x*4.0+y*7.4);
  float height=.8+.15*sin(phase*1.6);
  float spread=(.47-.35*y)*flutter;
  float tongue=(1.0-smoothstep(.22,1.0,abs(shape.x-lean)/spread))
    *smoothstep(0.0,.14,y)*(1.0-smoothstep(height-.27,height,y));
  float heart=(1.0-smoothstep(.05,.29,abs(shape.x-lean*.65)))*(1.0-smoothstep(.12,.67,y));
  vec3 recolor=mix(vec3(.90,.17,.026),vec3(1.0,.68,.21),heart);
  float smoke=(step(2.5,mode)*.25 + step(.5,mode)*.055)*smoothstep(.33,.72,y)*
    (1.0-smoothstep(.85,1.0,y))*(1.0-smoothstep(.14,.45,abs(shape.x-lean-.05)));
  gl_FragColor=vec4(mix(vec3(.29,.25,.23),recolor,smoothstep(.02,.2,tongue)),clamp(tongue*.76+smoke,0.0,.88));
}
`;

function particleMaterial(T,vertexShader,fragmentShader,uniforms) {
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

export function createFieldWeather(T,scene,join) {
  const weatherUniforms={time:uniform(0),mode:uniform(0),focus:uniform(new T.Vector3())};
  const geometry=quad(T), max=360, seeds=new Float32Array(max*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=random(i+1);
  geometry.setAttribute('fieldSeed',new T.InstancedBufferAttribute(seeds,4));
  const particles=new T.InstancedMesh(geometry,particleMaterial(T,weatherVertex,weatherFragment,weatherUniforms),max);
  particles.count=0;particles.visible=false;particles.frustumCulled=false;particles.renderOrder=10;
  scene.add(particles);
  const lightning=new T.Group();
  const boltMaterial=new T.MeshBasicMaterial({color:0xd4e4ff,opacity:.71,transparent:true,
    depthWrite:false,toneMapped:false});
  const joints=[[0,24,0],[1.2,19,.2],[-.7,15,.5],[1.1,12,.7],[.55,8,1.0],[2.1,4,1.35],[1.8,1,1.55]];
  const branches=[joints,[joints[2],[-2.5,13,.5],[-3.4,10,.9],[-4.6,8,1.1]],
    [joints[4],[2.36,7.1,.9],[3.25,4.7,1.21]]];
  const support=new T.Vector3(0,1,0);
  const boltParts=[];
  for(const path of branches)for(let i=1;i<path.length;i++){
    const a=new T.Vector3(...path[i-1]),b=new T.Vector3(...path[i]),d=b.clone().sub(a);
    const length=d.length();
    const rotation=new T.Quaternion().setFromUnitVectors(support,d.normalize());
    const segment=new T.CylinderGeometry(.041,.071,length,5)
      .applyQuaternion(rotation).translate(...a.lerp(b,.5).toArray());
    boltParts.push([segment,0xffffff]);
  }
  const bolt=join(boltParts);
  for(const [segment] of boltParts)segment.dispose();
  lightning.add(new T.Mesh(bolt,boltMaterial));
  lightning.visible=false;scene.add(lightning);

  function draw(battle,camera,fog,sun,quality) {
    const mode=battle.fieldVisual?.weather||'clear', time=battle.time||0;
    const code=({rain:1,snow:2,wind:3,thunder:4})[mode]||0;
    const low=(quality?.dust||0)<=2;
    const count=code?(low?(code===3?56:110):(code===3?110:280)):0;
    particles.count=count;particles.visible=count>0;
    weatherUniforms.time.value=time;weatherUniforms.mode.value=code;
    const focal=battle.player;
    weatherUniforms.focus.value.set(focal?.x??camera.position.x,0,focal?.z??camera.position.z);
    if(fog && mode==='fog'){fog.near=Math.min(fog.near,7.5);fog.far=Math.min(fog.far,49);}
    else if(fog && (mode==='rain'||mode==='thunder'||mode==='snow')){
      fog.near*=.74;fog.far*=.82;
    }
    const period=12.8, tick=Math.floor(time/period), local=time-tick*period;
    const power=mode==='thunder'?Math.max(0,1-Math.abs(local-5.25)/.22):0;
    lightning.visible=power>.30;
    if(lightning.visible) {
      const angle=(random(tick+21)-.5)*.96+(focal?.yaw||0);
      lightning.position.set(weatherUniforms.focus.value.x+Math.sin(angle)*35,0,
        weatherUniforms.focus.value.z+Math.cos(angle)*35);
      lightning.rotation.y=angle;
      boltMaterial.opacity=power*.72;
    }
    const light=sun.intensity;
    if(power) sun.intensity=light+power*.54;
    return light;
  }
  return {draw,particles,lightning};
}

export function createFieldFires(T,scene) {
  const g=quad(T), max=20, uniforms={time:uniform(0)};
  const specs=new T.InstancedBufferAttribute(new Float32Array(max*4),4);
  g.setAttribute('flameSpec',specs);
  const instances=new T.InstancedMesh(g,particleMaterial(T,fireVertex,fireFragment,uniforms),max);
  instances.count=0;instances.visible=false;instances.frustumCulled=false;instances.renderOrder=9;
  scene.add(instances);
  const matrix=new T.Matrix4();
  const styles=['torch','camp','brazier','beacon'];
  function set(list) {
    let n=0;
    for(const {kind,at} of list){
      if(n===max||!Object.hasOwn(FIRE_APPEARANCE,kind)) break;
      instances.setMatrixAt(n,matrix.makeTranslation(...at));
      specs.setXYZW(n,...FIRE_APPEARANCE[kind],styles.indexOf(kind),random(n+17)*6.283);
      n++;
    }
    instances.count=n;instances.visible=n>0;
    instances.instanceMatrix.needsUpdate=true;specs.needsUpdate=true;
  }
  return {set, tick:time=>{uniforms.time.value=time;},instances};
}

// 水攻事件接點。以既有尺規描述預兆與浪頭；不直接操作傷害或擊倒。
export function createWaterSurge(T,scene) {
  const group=new T.Group(), uniforms={age:uniform(0)};
  const warning=new T.Mesh(new T.RingGeometry(.93,1,30,1,-.80,1.60).rotateX(Math.PI/2).rotateY(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x75bbdd,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  warning.position.y=.027;
  const schema=quad(T);
  const count=6, points=new Float32Array(count*4);
  for(let i=0;i<count;i++)points.set([i/(count-1),random(i+10),random(i+14),random(i+19)],i*4);
  schema.setAttribute('wavePart',new T.InstancedBufferAttribute(points,4));
  const wave=new T.InstancedMesh(schema,particleMaterial(T,`
attribute vec4 wavePart;
uniform float age;
varying vec2 shape;
varying float seed;
void main(){
  shape = position.xy;
  seed = wavePart.y;
  vec3 p=vec3(position.x*1.5+(wavePart.x-.5)*(3.1 + age*1.4),
    position.y*(.66+wavePart.z*.67)*sin(clamp(age*1.27,0.0,1.0)*2.5+.18),
    1.0 + age*8.0 - .4*wavePart.w + sin(wavePart.x*3.14159)*.90);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}`,`
uniform float age;
varying vec2 shape;
varying float seed;
void main(){
  float x=shape.x, y=shape.y;
  float lip=.62+.11*sin(x*15.0-age*9.0+seed*6.28)+.09*sin(x*9.0+seed*14.0);
  float crest=smoothstep(.25,.65,1.0-abs(y-lip)*5.0);
  float glint=step(.81,sin(x*73.0+seed*20.0+age*13.0))*max(0.0,1.0-abs(y-lip-.18)*8.0);
  float body=(1.0-smoothstep(lip-.15,lip+.06,y))*smoothstep(0.0,.16,y);
  float fade=(1.0-smoothstep(.64,1.0,age))*smoothstep(0.0,.11,age)*
    (1.0-smoothstep(.32,.50,abs(x)));
  vec3 water=mix(vec3(.056,.29,.37),vec3(.24,.68,.75),smoothstep(0.0,.68,y));
  vec3 foam=vec3(.90,.99,1.0);
  gl_FragColor=vec4(mix(water,foam,clamp(crest*.88+glint,0.0,1.0)),fade*clamp(body*.76+crest*.32+glint*.48,0.0,.86));
}`,uniforms),count);
  wave.frustumCulled=false; wave.renderOrder=7;
  const backwash=new T.Mesh(new T.RingGeometry(.55,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x44969d,transparent:true,opacity:.27,depthWrite:false}));
  backwash.renderOrder=5;
  group.add(warning,wave,backwash);group.visible=false;scene.add(group);
  return (event,time)=>{
    const dt=event?time-event.at:-1;
    group.visible=dt>=0&&dt<=2.3;
    if(!group.visible)return;
    group.position.set(event.x,0,event.z);group.rotation.y=event.yaw;
    warning.visible=dt<.52;
    warning.scale.set(6.7,1,6.7);
    warning.material.opacity=.3+dt*.7;
    wave.visible=dt>=.52;
    const age=clamp((dt-.52)/1.4,0,1);
    uniforms.age.value=age;
    backwash.visible=dt>=.61;
    backwash.position.set(0,.039,1.6+age*5.3);
    backwash.scale.set(1.1+age*2.9,1,1+age*1.8);
    backwash.material.opacity=Math.max(0,.29*(1-age)*(1-age));
  };
}
