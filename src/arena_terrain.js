// 三國小兵傳 — 演武場專用地形 R1
// 整合：import { buildArenaTerrain } from './arena_terrain.js';
// buildArenaTerrain(T, scene, {season, seed}); T = 現有 import * as T from 'three'
// 不載入外部圖片或新函式庫，不改動其他戰場，不建立物理 body。
// x,z 為世界公尺、y 為高度；演武範圍 [-15,15] x [-15,15]，地高永遠 0。
export const ARENA_SIZE = 30;
export const ARENA_HALF = ARENA_SIZE / 2;
export const ARENA_BOUNDS = Object.freeze({minX:-15,maxX:15,minZ:-15,maxZ:15});
export const ARENA_BUDGET = Object.freeze({triangles:12000,drawCalls:8,textures:1,texSize:512});
export const ARENA_SPAWNS = Object.freeze({
  player:Object.freeze([0,0,6]), foe:Object.freeze([0,0,-6]),
  friendlyLine:Object.freeze({z:8,minX:-10,maxX:10}),
  enemyLine:Object.freeze({z:-8,minX:-10,maxX:10})
});
export const ARENA_WALLS = Object.freeze([
  {id:'arena_w',center:Object.freeze([-15.3,1.5,0]),half:Object.freeze([.3,1.5,15.6])},
  {id:'arena_e',center:Object.freeze([15.3,1.5,0]),half:Object.freeze([.3,1.5,15.6])},
  {id:'arena_n',center:Object.freeze([0,1.5,-15.3]),half:Object.freeze([15.6,1.5,.3])},
  {id:'arena_s',center:Object.freeze([0,1.5,15.3]),half:Object.freeze([15.6,1.5,.3])}
].map(Object.freeze));
export function arenaHeightAt(_x,_z){return 0;}
export function insideArena(x,z,radius=0){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0||radius>15)return false;
  return Math.abs(x)<=15-radius && Math.abs(z)<=15-radius;
}
// 給原有 movement boundary 使用的純函數，並非逐幀自行修改人物骨架。
// radius 需由呼叫端提供（步兵與馬不同）；出界速度應由引擎消除法向分量。
export function clampArenaXZ(x,z,radius=0){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0||radius>15)throw new RangeError('Invalid arena position/radius');
  const l=15-radius;
  return {x:Math.max(-l,Math.min(l,x)),z:Math.max(-l,Math.min(l,z))};
}
const COLORS={
  post:0x754b32,postLight:0xa37750,wood:0x95633c,woodDark:0x4d3427,iron:0x403d3a,
  brass:0xbca06c,brassLight:0xd7ba83,stone:0x958d79,stoneDark:0x655e53,stoneLight:0xb6ac93,
  tile:0x424c51,tileLight:0x596267,tileDark:0x313b40,red:0x8f2927,redLight:0xba3e30,
  straw:0xb49a61,strawLight:0xcbb17a
};
const SEASONS={
  spring:{land:0x839450,landDark:0x687b43,dirt:[160,125,84],accent:0x789455,sky:['#82acce','#e0ede6','#d2dec6'],fog:0xd7e2d4,sun:0xfff1d7,up:0xe9f4ff,down:0x988363},
  summer:{land:0x818646,landDark:0x65763d,dirt:[164,126,81],accent:0x758344,sky:['#779fbd','#dce9ea','#d4ddc3'],fog:0xd8e1d2,sun:0xffedcd,up:0xe6f2ff,down:0x887451},
  autumn:{land:0xa18d51,landDark:0x857247,dirt:[172,130,85],accent:0xb49050,sky:['#8da6be','#eee0ca','#ddd0b2'],fog:0xe3d8bd,sun:0xffe3bd,up:0xf4eddd,down:0x927958},
  winter:{land:0xb1b6ac,landDark:0x939a91,dirt:[150,133,112],accent:0xa7aba2,sky:['#a5b9cb','#dde6eb','#e5eaec'],fog:0xe1e6e7,sun:0xf4f7ff,up:0xedf4ff,down:0x9c9890}
};
function rng(seed){let n=(Number.isFinite(seed)?Math.trunc(seed):7)>>>0;return()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l);};
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const scale=(a,s)=>a.map(x=>x*s);
function batch(T){
  const vs=[],cs=[],ns=[],c=new T.Color();
  function tri(a,b,d,color,shade=1){
    const n=norm(cross(sub(b,a),sub(d,a)));
    c.set(color);
    for(const p of [a,b,d]){vs.push(...p);ns.push(...n);cs.push(c.r*shade,c.g*shade,c.b*shade);}
  }
  function quad(a,b,c,d,color,shade=1){tri(a,b,c,color,shade);tri(a,c,d,color,shade);}
  function box(x,y,z,w,h,d,color,yaw=0){
    const co=Math.cos(yaw),si=Math.sin(yaw),pts=[];
    for(const p of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]){
      const a=p[0]*w/2,b=p[1]*h/2,e=p[2]*d/2;
      pts.push([x+a*co+e*si,y+b,z-a*si+e*co]);
    }
    for(const [a,b,c,d,k] of [[0,3,2,1,.93],[4,5,6,7,1],[0,4,7,3,.98],[1,2,6,5,1],[3,7,6,2,1.06],[0,1,5,4,.86]])quad(pts[a],pts[b],pts[c],pts[d],color,k);
  }
  // 八至十二邊的圓桿，任意方向；使用單一頂點色批次。
  function rod(a,b,r1,r2,color,sides=8){
    const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])),v=cross(axis,u);
    let p=[],q=[];
    for(let i=0;i<sides;i++){
      const f=i*2*Math.PI/sides,off=add(scale(u,Math.cos(f)),scale(v,Math.sin(f)));
      p.push(add(a,scale(off,r1)));q.push(add(b,scale(off,r2)));
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      quad(p[i],p[j],q[j],q[i],color,.96+.04*Math.cos(i*2*Math.PI/sides));
      tri(a,p[j],p[i],color,.9);tri(b,q[i],q[j],color,1.04);
    }
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vs,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));
    g.setAttribute('color',new T.Float32BufferAttribute(cs,3));
    g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  return {tri,quad,box,rod,geometry};
}
function soilCanvas(T,S,seed){
  if(typeof document==='undefined' && typeof OffscreenCanvas==='undefined')return null;
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(512,512);
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'); if(!ctx)return null;
  const r=rng(seed^0x51D3A411),im=ctx.createImageData(512,512),d=im.data;
  // 一張固定 512px 土紋，低頻壓實區＋高頻砂粒；不在運行期重畫。
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const fx=x/512*30-15,fz=y/512*30-15;
    const edge=Math.min(15-Math.abs(fx),15-Math.abs(fz));
    const center=Math.exp(-(fx*fx+fz*fz)/110);
    const lane=Math.exp(-fx*fx/7)*.65+Math.exp(-fz*fz/20)*.25;
    const grain=(r()-.5)*21;
    const patch=4*Math.sin(fx*.88+Math.sin(fz*.6)*1.8)+3*Math.cos(fz*1.27+Math.sin(fx*.52)*1.4);
    const val=grain+patch+center*9+lane*5-Math.max(0,1.7-edge)*6;
    let i=(y*512+x)*4;
    for(let c=0;c<3;c++)d[i+c]=Math.max(0,Math.min(255,S.dirt[c]+val*(c===0?1:c===1?.89:.68)));
    d[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  // 細碎砂石、極淡磨痕與自然腳印，避免現代球場線條。
  for(let i=0;i<2200;i++){
    const x=r()*512,y=r()*512,size=.3+r()*1.35;
    ctx.fillStyle=i%3===0?'rgba(231,200,150,.24)':'rgba(76,54,34,.16)';
    ctx.beginPath();ctx.ellipse(x,y,size,size*(.35+.45*r()),r()*Math.PI,0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<145;i++){
    const x=50+r()*412,y=50+r()*412,rot=r()*Math.PI;
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);
    ctx.fillStyle='rgba(67,45,27,.10)';ctx.beginPath();ctx.ellipse(0,-.9,1.1,2.0,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(0,1.8,.82,1.0,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=2;return t;
}
function fence(B,side,hole=0){
  const at=(t,offset=0)=>side===0?[t,-15.43-offset]:side===1?[15.43+offset,t]:side===2?[t,15.43+offset]:[-15.43-offset,t];
  const yaw=side%2?Math.PI/2:0;
  const spans=hole?[[-15.12,-hole],[hole,15.12]]:[[-15.12,15.12]];
  for(const [lo,hi] of spans){
    const n=Math.ceil((hi-lo)/2.80),step=(hi-lo)/n;
    for(let i=0;i<=n;i++){
      const [x,z]=at(lo+i*step);
      B.box(x,.105,z,.46,.21,.46,COLORS.stoneDark,yaw);
      B.box(x,.23,z,.37,.11,.37,COLORS.stoneLight,yaw);
      B.box(x,.75,z,.21,1.13,.21,COLORS.post,yaw);
      B.box(x,1.36,z,.28,.1,.28,COLORS.woodDark,yaw);
      B.box(x,1.43,z,.235,.07,.235,COLORS.brass,yaw);
    }
    for(let i=0;i<n;i++){
      const [x,z]=at(lo+(i+.5)*step);
      for(const y of [.54,1.23])B.box(x,y,z,step-.04,.11,.115,y>1.2?COLORS.postLight:COLORS.wood,yaw);
      for(const t of [0]){
        const [xx,zz]=at(lo+(i+.5+t)*step);
        B.box(xx,.73,zz,.075,.67,.075,COLORS.woodDark,yaw);
      }
    }
  }
}
function pole(B,F,x,z,dir,large=false){
  const h=large?4.25:3.38,w=large?1.20:.92;
  // 足座及木／銅箍，旗面是固定曲面的雙面布料，沒有每幀 CPU 風模擬。
  B.box(x,.13,z,.49,.26,.49,COLORS.stoneDark);
  B.box(x,.30,z,.37,.08,.37,COLORS.stoneLight);
  B.rod([x,.30,z],[x,h,z],.073,.049,COLORS.post,10);
  B.rod([x,h-.18,z],[x,h-.04,z],.086,.074,COLORS.brass,10);
  B.rod([x,h,z],[x,h+.25,z],.071,.005,COLORS.brassLight,10);
  const dx=Math.cos(dir),dz=Math.sin(dir),nx=-dz,nz=dx;
  B.rod([x-.12*dx,h-.24,z-.12*dz],[x+(w+.16)*dx,h-.24,z+(w+.16)*dz],.036,.036,COLORS.woodDark,8);
  const point=(u,v)=>{
    const wave=.085*Math.sin(u*5.6+v*2.0)*u;
    const yy=h-.29-v*(large?1.95:1.6)-.07*Math.sin(u*Math.PI)*v;
    return [x+(.055+u*w)*dx+nx*wave,yy,z+(.055+u*w)*dz+nz*wave];
  };
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    const u=i/6,v=j/7,u2=(i+1)/6,v2=(j+1)/7;
    F.quad(point(u,v),point(u,v2),point(u2,v2),point(u2,v),
      i===0||i===5||j===0||j===6?COLORS.brass:((i+j)%3===0?COLORS.redLight:COLORS.red));
  }
  // 象徵性菱形徽記：不冒用任何特定軍團的正式旗號。
  const emblem=(u,v)=>{const a=point(u,v);return [a[0]+nx*.008,a[1],a[2]+nz*.008];};
  F.quad(emblem(.5,.27),emblem(.77,.49),emblem(.5,.71),emblem(.23,.49),COLORS.brassLight);
  F.quad(emblem(.5,.39),emblem(.62,.49),emblem(.5,.59),emblem(.38,.49),COLORS.red);
}
function roof(B,cx,cz,halfW,halfD,edgeY,ridgeY){
  // 漢風雙坡挑簷：簷端微升，連續折面；屋瓦細條以頂點色繪製。
  const p=(u,v,sign,lift=0)=>{
    const end=Math.pow(Math.abs(u),5)*.19;
    return [cx+u*halfW,edgeY+(ridgeY-edgeY)*Math.pow(1-v,1.3)+end+lift,cz+sign*v*halfD];
  };
  const cols=18,rows=4;
  for(const s of [-1,1])for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=-1+2*i/cols,u2=-1+2*(i+1)/cols,v=j/rows,v2=(j+1)/rows;
    let q=[p(u,v,s),p(u2,v,s),p(u2,v2,s),p(u,v2,s)];
    if(s>0)q=q.reverse();
    const tint=i%3===0?COLORS.tileLight:i%3===1?COLORS.tile:0x485357;
    B.quad(...q,tint);
    // 瓦縫沿坡，每一條以很窄的上層線條形成細緻輪廓。
    const e2=Math.min(1,u+.012);
    q=[p(u,v,s,.016),p(e2,v,s,.016),p(e2,v2,s,.016),p(u,v2,s,.016)];
    if(s>0)q=q.reverse();B.quad(...q,COLORS.tileDark);
  }
  for(const s of [-1,1]){
    for(let i=0;i<cols;i++){
      const a=p(-1+2*i/cols,1,s),b=p(-1+2*(i+1)/cols,1,s);
      const eave=[[a[0],a[1]-.10,a[2]],[b[0],b[1]-.10,b[2]],[b[0],b[1]+.02,b[2]],[a[0],a[1]+.02,a[2]]]; if(s<0)eave.reverse(); B.quad(...eave,COLORS.woodDark);
    }
  }
  B.rod([cx-halfW-.12,ridgeY+.17,cz],[cx+halfW+.12,ridgeY+.17,cz],.10,.10,COLORS.tileDark,8);
  for(const s of [-1,1]){
    B.rod([cx+s*halfW,ridgeY+.17,cz],[cx+s*(halfW+.24),ridgeY+.47,cz],.11,.035,COLORS.tileDark,8);
  }
}
function gate(B,F){
  const z=15.78;
  for(const x of [-2.45,2.45]){
    B.box(x,.19,z,.66,.38,.65,COLORS.stoneDark);
    B.box(x,1.74,z,.39,2.9,.39,COLORS.post);
    for(const y of [.48,2.70,3.08])B.box(x,y,z,.46,.12,.46,COLORS.brass);
  }
  B.box(0,2.91,z,5.32,.26,.28,COLORS.woodDark); B.box(0,3.22,z,5.78,.21,.44,COLORS.postLight);
  roof(B,0,z,3.2,.68,3.33,3.91);
  // 牌匾用抽象銅鍔線條，不放現代字體。與屋頂分開的可辨識木色。
  B.box(0,2.69,z-.21,1.91,.43,.13,COLORS.woodDark);
  B.box(0,2.69,z-.287,1.78,.34,.025,COLORS.red);
  for(const x of [-.76,.76])B.box(x,2.69,z-.305,.054,.29,.025,COLORS.brassLight);
  B.box(0,2.84,z-.305,1.57,.044,.025,COLORS.brass);
  B.box(0,2.54,z-.305,1.57,.044,.025,COLORS.brass);
  // 門側兩支小旗，開口 4m 供視覺辨識；碰撞邊界依引擎另行設定。
  // 入口不再增加額外旗桿，降低面數並保持中央視野。
}
function pavilion(B,F){
  const z=-18.05;
  B.box(0,.23,z,7.50,.46,3.98,COLORS.stoneDark);
  B.box(0,.49,z,7.18,.12,3.76,COLORS.stoneLight);
  B.box(0,.58,z,6.96,.12,3.55,COLORS.woodDark);
  for(let i=0;i<21;i++)B.box(-3.30+i*.33,.655,z,.313,.05,3.42,i%3===0?COLORS.wood:COLORS.postLight);
  for(const x of [-3.1,0,3.1])for(const zz of [z-1.47,z+1.47]){
    B.box(x,.78,zz,.37,.22,.37,COLORS.stone);
    B.rod([x,.89,zz],[x,3.17,zz],.14,.12,COLORS.post,10);
    for(const y of [1.02,2.83,3.05])B.box(x,y,zz,.32,.09,.32,COLORS.brass);
    B.box(x,3.23,zz,.53,.16,.53,COLORS.woodDark);
  }
  for(const zz of [z-1.47,z+1.47]){
    B.box(0,3.30,zz,6.8,.23,.26,COLORS.woodDark);
    B.box(0,3.06,zz,6.52,.1,.2,COLORS.postLight);
  }
  B.box(0,3.36,z,6.95,.16,3.15,COLORS.wood);
  roof(B,0,z,3.96,2.1,3.47,4.62);
  // 側欄、後欄、中央案桌，前方視野開放。
  for(const x of [-3.10,3.10])for(const y of [1.0,1.4]) B.box(x,y,z,.11,.11,2.87,COLORS.post);
  for(const y of [1.0,1.4])B.box(0,y,z-1.49,6.15,.11,.11,COLORS.post);
  B.box(0,1.34,z+.22,1.84,.14,.72,COLORS.woodDark);
  for(const x of [-.69,.69])B.box(x,.99,z+.22,.12,.58,.52,COLORS.wood);
  B.box(0,1.435,z+.22,.96,.04,.46,0xb49a69);
  for(let i=0;i<3;i++)B.box(0,.09*(i+1),z+2.63-i*.27,2.16,.18*(i+1),.39,COLORS.stone);
  pole(B,F,-5.1,z,0,true);pole(B,F,5.1,z,Math.PI,true);
}
function rack(B,x,z,yaw){
  const pt=(a,b,c)=>[x+a*Math.cos(yaw)+c*Math.sin(yaw),b,z-a*Math.sin(yaw)+c*Math.cos(yaw)];
  for(const a of [-.93,.93]){
    B.box(...pt(a,.12,0),.15,.24,.66,COLORS.stone,yaw);
    B.box(...pt(a,.91,0),.16,1.64,.18,COLORS.woodDark,yaw);
  }
  for(const y of [.35,1.1,1.58])B.box(...pt(0,y,0),2.02,.12,.17,COLORS.wood,yaw);
  for(let i=0;i<4;i++){
    const a=-.63+i*.42;
    B.rod(pt(a,.24,.10),pt(a+.11,2.09,-.04),.027,.024,COLORS.postLight,6);
    B.rod(pt(a+.10,1.97,-.035),pt(a+.13,2.38,-.05),.063,.007,0xb9c0bb,6);
    B.rod(pt(a+.08,1.92,-.035),pt(a+.10,2.02,-.035),.047,.047,COLORS.red,6);
  }
}
function targets(B,x,z,yaw){
  const pt=(a,b,c)=>[x+a*Math.cos(yaw)+c*Math.sin(yaw),b,z-a*Math.sin(yaw)+c*Math.cos(yaw)];
  B.rod(pt(-.38,.03,.24),pt(0,1.47,0),.06,.05,COLORS.woodDark,8);
  B.rod(pt(.38,.03,.24),pt(0,1.47,0),.06,.05,COLORS.woodDark,8);
  B.rod(pt(0,1.37,-.13),pt(0,1.37,.13),.47,.47,COLORS.straw,16);
  B.rod(pt(0,1.37,-.143),pt(0,1.37,-.13),.285,.285,COLORS.woodDark,16);
  B.rod(pt(0,1.37,-.155),pt(0,1.37,-.143),.145,.145,COLORS.red,12);
}
function outerLand(B,S,seed){
  const r=rng(seed^0xBD342E),n=16,extent=40;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=-extent+i*2*extent/n,z=-extent+j*2*extent/n,w=2*extent/n;
    B.quad([x,-.035,z],[x,-.035,z+w],[x+w,-.035,z+w],[x+w,-.035,z],(i+j)%4===0?S.landDark:S.land,.93+.13*r());
  }
  // 外圍四棵低模松樹作遠景輪廓；不進入校場與側方設施區。
  // 分層冠幅保留不規則線條，冬季用灰綠色；同一批次，不新增材質。
  const pine=S===SEASONS.winter?0x61756c:S===SEASONS.autumn?0x617445:0x405e39;
  for(const [x,z,h] of [[-24,-24,5.2],[25,-25,5.8],[-27,20,5.0],[27,21,5.5]]){
    B.rod([x,-.035,z],[x,h*.79,z],.15,.07,0x674b35,6);
    for(let k=0;k<3;k++){
      const y=h*(.30+k*.205),rad=h*(.29-k*.065),rise=h*.43,ring=[],mid=[];
      for(let a=0;a<8;a++){
        const f=a*Math.PI/4+k*.34,rr=rad*(.91+.12*r());
        ring.push([x+Math.cos(f)*rr,y+.10*r(),z+Math.sin(f)*rr]);
        mid.push([x+Math.cos(f)*rr*.61,y+rise*.43,z+Math.sin(f)*rr*.61]);
      }
      for(let a=0;a<8;a++){
        const b=(a+1)%8;
        B.quad(ring[a],mid[a],mid[b],ring[b],pine,.82+.14*r());
        B.tri(mid[a],[x,y+rise,z],mid[b],pine,1.02+.13*r());
        B.tri([x,y,z],ring[a],ring[b],pine,.68);
      }
    }
  }
  // 2m 外圍硬地，庭院像真正校場，不讓草地穿過柵欄。
  for(const [x,z,w,d] of [[0,-16.2,34,2.4],[0,16.2,34,2.4],[-16.2,0,2.4,30],[16.2,0,2.4,30]]){
    B.quad([x-w/2,-.012,z-d/2],[x-w/2,-.012,z+d/2],[x+w/2,-.012,z+d/2],[x+w/2,-.012,z-d/2],0x938161);
  }
  // 場外步道與植草，刻意避開演武範圍和中央南門通道。
  for(let i=0;i<240;i++){
    const x=(r()-.5)*76,z=(r()-.5)*76;
    if(Math.max(Math.abs(x),Math.abs(z))<20.9 || (Math.abs(x)<3&&z>0))continue;
    for(let k=0;k<2;k++){
      const a=r()*Math.PI*2,w=.038+r()*.03,h=.11+r()*.22,dx=Math.cos(a),dz=Math.sin(a);
      B.tri([x-w*dx,-.034,z-w*dz],[x+w*dx,-.034,z+w*dz],[x+dx*.11,h,z+dz*.11],S.accent);
    }
  }
}
export function buildArenaTerrain(T,scene,{season='summer',seed=7}={}){
  if(!T||!scene?.add)throw new TypeError('buildArenaTerrain requires Three.js namespace and scene');
  season=Object.hasOwn(SEASONS,season)?season:'summer';
  const S=SEASONS[season],root=new T.Group();
  root.name='training_arena_30m';
  const owned=[],stats={triangles:0,drawCalls:0,textures:0},geometries=[];
  let disposed=false;
  function addMesh(g,m,name){
    owned.push(g,m);geometries.push(g);
    const mesh=new T.Mesh(g,m);mesh.name=name;root.add(mesh);
    stats.triangles+=(g.index?g.index.count:g.attributes.position.count)/3;
    stats.drawCalls++;
    return mesh;
  }
  function batchMesh(B,name,double=false){
    const g=B.geometry();
    return addMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:double?T.DoubleSide:T.FrontSide}),name);
  }
  try{
    const dirt=soilCanvas(T,S,seed);
    if(dirt){owned.push(dirt);stats.textures++;}
    const g=new T.PlaneGeometry(30,30,1,1);g.rotateX(-Math.PI/2);
    const ground=addMesh(g,new T.MeshLambertMaterial({color:dirt?0xffffff:0xa48257,map:dirt}),'arena_floor_30x30');
    ground.receiveShadow=true;
    const B=batch(T),F=batch(T),L=batch(T);
    outerLand(L,S,seed);
    // 界線外石條，內緣為 ±15m，地面淨寬確切是 30m。
    for(const s of [-1,1]){
      B.box(s*15.10,.045,0,.20,.09,30.4,COLORS.stone);
      B.box(0,.045,s*15.10,30,.09,.20,COLORS.stone);
    }
    for(let i=0;i<4;i++)fence(B,i,i===2?2.35:0);
    for(const x of [-15.8,15.8])for(const z of [-15.8,15.8])pole(B,F,x,z,x>0?Math.PI:0,true);
    gate(B,F);pavilion(B,F);
    for(const x of [-17.4,17.4])rack(B,x,0,Math.PI/2);
    for(const x of [-17.55,17.55]) for(const z of [-9,9])targets(B,x,z,x>0?Math.PI/2:-Math.PI/2);
    batchMesh(L,'arena_surroundings',true);
    batchMesh(B,'arena_static_structures');
    batchMesh(F,'arena_silk_flags',true);
    root.userData.arena={size:ARENA_SIZE,bounds:ARENA_BOUNDS};
    if(stats.triangles>ARENA_BUDGET.triangles||stats.drawCalls>ARENA_BUDGET.drawCalls||stats.textures>ARENA_BUDGET.textures)throw new Error('Arena budget exceeded: '+JSON.stringify(stats));
    scene.add(root);
  }catch(err){for(const x of owned)x.dispose();throw err;}
  return {
    theme:'arena',season,seed,root,stats:Object.freeze({...stats}),
    ambient:{sky:[...S.sky],fog:[S.fog,36,84],sun:[S.sun,1.35],hemi:[S.up,S.down,1.12]},
    arena:{size:ARENA_SIZE,bounds:ARENA_BOUNDS,spawns:ARENA_SPAWNS,walls:ARENA_WALLS},
    heightAt:arenaHeightAt,walkables:[],relief:false,
    dispose(){
      if(disposed)return;disposed=true;scene.remove(root);
      for(const x of owned)x.dispose();
      root.clear();owned.length=geometries.length=0;
    }
  };
}

// 若原移動引擎已具邊界判定，可用此函數替換場域 clamp：只移除向外分量，
// 保留沿欄奔跑與向內返回；不寫入 unit、ragdoll、horse 或戰鬥數值。
export function resolveArenaMotion(x,z,vx,vz,radius=0){
  if(!Number.isFinite(vx)||!Number.isFinite(vz))throw new RangeError('Invalid arena velocity');
  const p=clampArenaXZ(x,z,radius),l=15-radius;
  if((p.x>=l&&vx>0)||(p.x<=-l&&vx<0))vx=0;
  if((p.z>=l&&vz>0)||(p.z<=-l&&vz<0))vz=0;
  return {...p,vx,vz};
}
