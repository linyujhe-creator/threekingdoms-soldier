// 樹冠、枝幹和根部合在同一個實例幾何。葉簇以 alphaTest 挖出葉間空隙。
const TILE_SIZE = 128;
const MAP_WIDTH = 512;
const MAP_HEIGHT = 256;
const TILE = Object.freeze({ bark: 0, broad: 1, pine: 2, bamboo: 3, flower: 4, snow: 5, fruit: 6, culm: 7 });
const SNOW = 0xe3eaf0;
const TAU = Math.PI * 2;
const atlases = new WeakMap();

function randomSource(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function paintBlade(ctx, x, y, length, width, angle, shade, spine = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
  ctx.beginPath();
  ctx.moveTo(-length * .48, 0);
  ctx.quadraticCurveTo(-length * .2, -width, length * .54, -width * .08);
  ctx.quadraticCurveTo(length * .04, width * .75, -length * .48, 0);
  ctx.fill();
  if (spine) {
    ctx.strokeStyle = 'rgba(42,42,42,.16)';
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.moveTo(-length * .32, 0);
    ctx.lineTo(length * .33, -width * .02);
    ctx.stroke();
  }
  ctx.restore();
}

function paintBark(ctx, rnd, bamboo = false) {
  const grain = ctx.createLinearGradient(0, 0, 128, 0);
  grain.addColorStop(0, '#919191');
  grain.addColorStop(.31, '#e4e4e4');
  grain.addColorStop(.69, '#b5b5b5');
  grain.addColorStop(1, '#919191');
  ctx.fillStyle = grain;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < (bamboo ? 33 : 105); i++) {
    const x = rnd() * 128, y = rnd() * 128, drift = (rnd() - .5) * 13;
    const height = 14 + rnd() * 128;
    ctx.strokeStyle = i % 3 ? `rgba(37,37,37,${.10 + rnd() * .27})` : 'rgba(248,248,248,.32)';
    ctx.lineWidth = .45 + rnd() * (bamboo ? 1.3 : 3.4);
    ctx.beginPath();
    ctx.moveTo(x, y - 28);
    ctx.bezierCurveTo(x + drift, y - 10, x - drift * .76, y + height * .59, x + drift * .44, y + height);
    ctx.stroke();
  }
  if (bamboo) for (const y of [12, 33, 53, 73, 94, 114]) {
    ctx.fillStyle = 'rgba(34,34,34,.53)';
    ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = 'rgba(254,254,254,.57)';
    ctx.fillRect(0, y - 2, 128, 1.6);
  }
}

function paintBroad(ctx, rnd) {
  const sprays = [[42, 42, -2.46], [82, 34, -.90], [97, 74, .41],
    [51, 90, 1.89], [26, 72, 2.75], [68, 61, -.41]];
  for (let pass = 0; pass < 3; pass++) for (const [cx, cy, aim] of sprays) {
    for (let i = 0; i < 16; i++) {
      const a = rnd() * TAU, r = 21 * Math.sqrt(rnd());
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      paintBlade(ctx, x, y, 9 + rnd() * 19, 4 + rnd() * 11,
        aim + (rnd() - .5) * 2.8, 103 + pass * 29 + Math.floor(rnd() * 65), pass > 0);
    }
  }
}

function paintConifer(ctx, rnd) {
  for (let i = 0; i < 13; i++) {
    const angle = .46 * i + .4;
    const length = 37 + rnd() * 15, sx = Math.cos(angle), sy = Math.sin(angle);
    for (let k = 0; k < 30; k++) {
      const distance = 4 + rnd() * length, hand = k % 2 ? 1 : -1;
      const x = 61 + sx * distance - sy * hand * rnd() * 7;
      const y = 64 + sy * distance + sx * hand * rnd() * 7;
      paintBlade(ctx, x, y, 11 + rnd() * 15, 1.5 + rnd() * 2.2,
        angle + hand * (.24 + rnd() * .76), 113 + Math.floor(rnd() * 117));
    }
  }
}

function paintBamboo(ctx, rnd) {
  for (const [x, y, angle] of [[20, 69, -1.04], [25, 70, -.44], [22, 78, .28], [35, 79, -.78], [35, 83, .41]]) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    ctx.strokeStyle = '#858585';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * 75, y + dy * 75);
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const u = 8 + i * 4.4, hand = i % 2 ? 1 : -1;
      paintBlade(ctx, x + dx * u - dy * hand * 5, y + dy * u + dx * hand * 5,
        14 + rnd() * 17 - i * .37, 3.9 - i * .125, angle + hand * (.43 + rnd() * .65),
        123 + Math.floor(rnd() * 113), true);
    }
  }
}

function paintBlooms(ctx, rnd) {
  for (let i = 0; i < 20; i++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * 45;
    const x = 63 + d * Math.cos(a), y = 62 + d * Math.sin(a), size = 4.1 + rnd() * 4.4;
    for (let j = 0; j < 5; j++) {
      const turn = TAU * j / 5;
      const tone = 175 + Math.floor(rnd() * 80);
      ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      ctx.beginPath();
      ctx.ellipse(x + size * Math.cos(turn), y + size * Math.sin(turn), size * .77, size * .61, turn, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#818181';
    ctx.beginPath();
    ctx.arc(x, y, size * .33, 0, TAU);
    ctx.fill();
  }
}

function paintSnow(ctx, rnd) {
  const shades = ['#b9c1c7', '#d9dee0', '#f4f5f2'];
  for (let i = 0; i < 26; i++) {
    const angle = rnd() * TAU, r = Math.sqrt(rnd()) * 42;
    ctx.fillStyle = shades[i % shades.length];
    ctx.beginPath();
    ctx.ellipse(64 + Math.cos(angle) * r, 63 + Math.sin(angle) * r * .88,
      9 + rnd() * 13, 4 + rnd() * 11, (rnd() - .5) * 1.8, 0, TAU);
    ctx.fill();
  }
}

function paintFruit(ctx) {
  for (const [x, y, size] of [[39, 48, 19], [85, 42, 18], [66, 87, 20]]) {
    const shine = ctx.createRadialGradient(x - 5, y - 7, 2, x, y, size * 1.09);
    shine.addColorStop(0, '#fffbeb');
    shine.addColorStop(.55, '#e1dbd2');
    shine.addColorStop(1, '#77716b');
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * .92, -.14, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a877f';
    ctx.fillRect(x - 1, y - size - 4, 2.6, 8);
  }
}

export function treeAtlas(T) {
  const cached = atlases.get(T);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const ctx = canvas.getContext('2d');
  const painters = [paintBark, paintBroad, paintConifer, paintBamboo, paintBlooms, paintSnow, paintFruit,
    (c, r) => paintBark(c, r, true)];
  painters.forEach((paint, i) => {
    ctx.save();
    ctx.translate(i % 4 * TILE_SIZE, (i >> 2) * TILE_SIZE);
    ctx.beginPath();
    ctx.rect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.clip();
    paint(ctx, randomSource(357 + i * 617));
    ctx.restore();
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 2;
  atlases.set(T, texture);
  return texture;
}

export function treeMaterialOptions(T) {
  return { vertexColors: true, map: treeAtlas(T), side: T.DoubleSide, alphaTest: .41, flatShading: false };
}

function treeKit(T, kind) {
  const positions = [], normals = [], uv = [], colors = [], indices = [];
  const color = new T.Color();
  function v(point, normal, tile, u, w, tint) {
    positions.push(point.x, point.y, point.z);
    normals.push(normal.x, normal.y, normal.z);
    const margin = 2, span = TILE_SIZE - margin * 2;
    uv.push((tile % 4 * TILE_SIZE + margin + u * span) / MAP_WIDTH,
      1 - ((tile >> 2) * TILE_SIZE + TILE_SIZE - margin - w * span) / MAP_HEIGHT);
    colors.push(color.r * tint, color.g * tint, color.b * tint);
  }

  function branch(rows, sides, hex, tile = TILE.bark) {
    color.setHex(hex);
    const start = positions.length / 3;
    const previous = new T.Vector3(), tangent = new T.Vector3();
    const right = new T.Vector3(), across = new T.Vector3();
    const axis = new T.Vector3(0, 0, 1);
    const point = new T.Vector3(), normal = new T.Vector3();
    for (let j = 0; j < rows.length; j++) {
      const [x, y, z, radius] = rows[j];
      previous.fromArray(rows[Math.max(0, j - 1)]);
      tangent.fromArray(rows[Math.min(j + 1, rows.length - 1)]).sub(previous).normalize();
      right.crossVectors(tangent, axis).normalize();
      across.crossVectors(right, tangent).normalize();
      for (let i = 0; i <= sides; i++) {
        const angle = (i % sides) * TAU / sides;
        const edge = radius * (1 + .10 * Math.sin(angle * 3 + .41));
        normal.copy(right).multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle));
        point.set(x, y, z).addScaledVector(normal, edge);
        v(point, normal, tile, i / sides, j / (rows.length - 1), .77 + j * .18 / (rows.length - 1));
        if (i < sides && j < rows.length - 1) {
          const a = start + j * (sides + 1) + i, b = a + sides + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
  }

  function patch(x, y, z, width, depth, angle, pitch, hex, tile, tint = 1) {
    color.setHex(hex);
    const start = positions.length / 3;
    const direction = new T.Vector3(Math.cos(angle), Math.sin(pitch), Math.sin(angle)).normalize();
    const across = new T.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const normal = new T.Vector3().crossVectors(across, direction).normalize();
    const origin = new T.Vector3(x, y, z), point = new T.Vector3();
    // 光照法線略偏向樹梢，葉片間仍保留明暗層次。
    normal.y += .35;
    normal.normalize();
    for (const [u, w] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      point.copy(origin).addScaledVector(direction, (u - .5) * width).addScaledVector(across, (w - .5) * depth);
      v(point, normal, tile, u, w, tint * (w ? .97 : .85));
    }
    indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
  }

  function canopy(x, y, z, width, depth, angle, tint, primary, tile) {
    patch(x, y - .05, z, width, depth, angle, .47, primary, tile, tint * .82);
    patch(x + .05, y + .10, z, width * .93, depth * .93, angle + 1.02, -.64, primary, tile, tint);
    patch(x, y + .21, z + .04, width * .82, depth * .90, angle - .40, .9, primary, tile, tint * 1.07);
  }

  return {
    branch, patch, canopy,
    finish() {
      const g = new T.BufferGeometry();
      for (const [name, values, span] of [
        ['position', positions, 3], ['normal', normals, 3], ['uv', uv, 2], ['color', colors, 3],
      ]) g.setAttribute(name, new T.Float32BufferAttribute(values, span));
      g.setIndex(indices);
      g.computeBoundingSphere();
      g.userData.treeArt = kind;
      return g;
    },
  };
}

function branchCrown(k, season, palette, fruit) {
  const winter = season === 'winter';
  const bark = winter ? 0x796652 : 0x80644a;
  const sc = fruit ? .76 : 1;
  const stem = [[0, -.20, 0, .38], [.10, .42, -.04, .24], [-.14, 1.98, .06, .19],
    [.04, 3.12, .02, .13], [-.24, 4.25, -.28, .019]];
  const rows = a => a.map(row => row.map(v => v * sc));
  k.branch(rows(stem), 5, bark);
  const arms = [
    { from: [-.10, 1.97, .06, .145], bend: [-.85, 2.84, .20, .107], tip: [-1.52, 3.94, .58, .021], width: 2.51 },
    { from: [-.05, 2.55, .01, .125], bend: [.71, 3.18, -.31, .090], tip: [1.53, 4.13, -.70, .018], width: 2.51 },
    { from: [.03, 2.98, .03, .102], bend: [.43, 3.48, .64, .062], tip: [.47, 4.24, 1.25, .018], width: 2.22 },
    { from: [-.09, 3.13, -.08, .089], bend: [-.46, 3.74, -.64, .060], tip: [-.96, 4.37, -1.08, .016], width: 2.11 },
  ];
  arms.forEach(({from, bend, tip, width}, i) => {
    k.branch(rows([from, bend, tip]), 3, bark);
    const [x, y, z] = tip;
    if (winter) {
      const [bx, by, bz] = bend;
      k.branch(rows([[bx, by, bz, .047], [x * .87 + (i % 2 ? -.22 : .32), y + .50, z * .54, .008]]), 3, bark);
      k.patch((bx+x)*.5*sc, ((by+y)*.5+.063)*sc, (bz+z)*.5*sc, .76*sc, .25*sc,
        Math.atan2(z-bz,x-bx), .62, SNOW, TILE.snow);
      return;
    }
    k.canopy(x*sc, (y+.03)*sc, z*sc, width*sc, width*.82*sc,
      i * 1.29 - .65, 1.05 + .08 * (i % 2), palette.leaf[i % 2], TILE.broad);
    if (fruit || season === 'spring') {
      const accent = season === 'spring' ? palette.blossom[i % 2] : season === 'autumn' ? 0xed8a30 : 0xe67855;
      const tile = season === 'spring' ? TILE.flower : TILE.fruit;
      k.patch((x+.16)*sc, (y+.15)*sc, (z+.22)*sc, (fruit?.85:.61)*sc, .64*sc,
        i*1.37, .68, accent, tile);
      k.patch(x*sc, (y-.12)*sc, (z-.29)*sc, .59*sc, .57*sc, i*1.52+.46, -.83, accent, tile);
    }
  });
  if (!winter) {
    k.canopy(-.26*sc, 4.73*sc, -.22*sc, 3.28*sc, 2.79*sc, .43, 1.17, palette.leaf[1], TILE.broad);
    k.canopy(.77*sc, 3.72*sc, -.43*sc, 1.64*sc, 1.36*sc, -1.7, .79, palette.leaf[0], TILE.broad);
  }
  for (const a of [.23, 2.55]) {
    k.branch(rows([[.04, .28, -.02, .117], [.61*Math.cos(a), -.07, .61*Math.sin(a), .012]]), 3, bark);
  }
}

function pineCrown(k, season, withered) {
  const snow = season === 'winter';
  const bark = withered ? 0x80684c : 0x755a42;
  const needles = snow ? [0x596f57,0x647d62] : season === 'autumn' ? [0x5a7142,0x758652] : [0x486748,0x597c51];
  const stem = withered
    ? [[0,-.22,0,.32],[.21,1.2,.04,.235],[-.31,2.72,.08,.164],[-.67,4.47,-.16,.11],[.35,5.70,.10,.022]]
    : [[0,-.22,0,.32],[-.15,1.38,.09,.245],[.24,2.93,-.14,.19],[.08,4.66,.14,.127],[-.39,6.63,.25,.018]];
  k.branch(stem, withered ? 5 : 6, bark);
  const fans = withered
    ? [[1.38,3.78,.6,.08],[-1.51,5.18,-.34,.11],[.96,5.58,-.55,.09],[.14,5.96,.21,.055]]
    : [[1.35,3.31,.54,.105],[-1.36,3.58,-.62,.105],[.53,4.17,-1.11,.077],
       [-.82,4.82,.79,.077],[.67,5.18,.28,.066],[-.67,5.61,-.32,.055],[-.39,6.3,.25,.032]];
  fans.forEach(([x,y,z,r],i)=>{
    const a = Math.atan2(z,x);
    const trunk = y < 4 ? stem[2] : y < 5.5 ? stem[3] : stem[4];
    if (i < 5) k.branch([[trunk[0]*.97, Math.min(trunk[1],y-.31), trunk[2], r],
      [x*.62,y-.14,z*.64,r*.61],[x,y,z,.013]], 3, bark);
    const width = withered ? (i===0?1.35:2.24) : i<3?2.48:i<6?2.03:1.49;
    if (withered && i===0) {
      k.branch([[x*.66,y-.10,z*.68,.040],[x*.93,y+.24,z*.83,.021],[x*.99,y+.59,z*.75,.006]], 3, bark);
      return;
    }
    k.canopy(x,y,z,width,width*.87,a,1,needles[i%2],TILE.pine);
    if (snow) k.patch(x,y+.22,z,width*.84,width*.61,a,.30,SNOW,TILE.snow);
  });
}

function bambooClump(k, season) {
  const culm = season === 'winter' ? 0x8c986b : season === 'autumn' ? 0xa9a953 : 0x8bac5b;
  const leaf = season === 'winter' ? 0x6c835c : season === 'autumn' ? 0x889951 : 0x6f8c51;
  for (const [x,z,lean,turn,h] of [[-.34,-.26,-.39,-.21,5.66],[.24,-.19,.56,-.24,6.54],
    [-.20,.28,-.25,.65,6.09],[.20,.25,.22,.34,5.21]]) {
    k.branch([[x,-.12,z,.065],[x+lean*.19,h*.51,z+turn*.25,.043],[x+lean,h,z+turn,.014]],3,culm,TILE.culm);
    const a = Math.atan2(turn,lean);
    k.patch(x+lean*.58,h*.78,z+turn*.55,1.75,1.13,a,.64,leaf,TILE.bamboo);
    k.patch(x+lean*.71,h*.87,z+turn*.86,1.62,1.08,a+.91,-.44,leaf,TILE.bamboo,.90);
    k.patch(x+lean,h*.97,z+turn,1.32,.82,a+.34,.37,leaf,TILE.bamboo,1.1);
    if (season==='winter') k.patch(x+lean*.78,h*.86+.18,z+turn*.61,.66,.49,a+.6,.28,SNOW,TILE.snow);
  }
}

function deadTree(k, season) {
  const bark = 0x8d7c65;
  k.branch([[0,-.18,0,.35],[-.13,.22,.05,.27],[-.08,1.67,.04,.19],[-.49,3.34,.20,.119],
    [-.78,5.17,-.38,.014]],4,bark);
  const arms = [
    [[-.16,1.57,.07,.115],[.64,2.31,-.34,.063],[1.39,3.40,-.56,.019],[1.24,3.76,-.48,.011]],
    [[-.44,3.14,.13,.11],[-1.14,3.91,.42,.067],[-1.64,4.80,.62,.014]],
    [[-.64,3.90,.09,.073],[-.08,4.49,.07,.036],[.29,5.19,.56,.010]],
    [[-.25,2.31,.12,.083],[.10,3.24,.72,.053],[.37,3.59,1.36,.011]],
  ];
  for (const [i, arm] of arms.entries()) {
    k.branch(arm,3,bark);
    const [x,y,z] = arm[1];
    if (i<3) k.branch([[x,y,z,.043],[x*1.1+.24,y+.68,z*.88,.008]],3,bark);
    if (season==='winter') k.patch(x,y+.068,z,.75,.27,.27,.53,SNOW,TILE.snow);
  }
}

function scrub(k, season, palette) {
  const winter = season === 'winter';
  const bark = 0x776a51;
  for (const [x,y,z,a,s] of [[-.38,.51,.13,.58,1.12],[.29,.70,-.15,1.9,1.31],[.28,.38,.40,-.80,1.0]]) {
    k.branch([[x*.27,-.07,z*.3,.06],[x,y,z,.010]],3,bark);
    if (winter) {
      k.patch(x,y,z,s*.67,s*.65,a,.37,0x998d70,TILE.bamboo);
      k.patch(x,y+.13,z,s*.68,s*.53,a-.43,.22,SNOW,TILE.snow);
    } else {
      k.canopy(x,y,z,s,s*.9,a,1,palette.leaf[1],TILE.broad);
      if (season === 'spring' && y > .6) k.patch(x,y+.12,z,s*.57,s*.60,a,.60,palette.blossom[0],TILE.flower);
    }
  }
}

export function makeTreeGeometry(T, kind, season, palette) {
  const k = treeKit(T, kind);
  if (kind === 'broadleaf' || kind === 'fruit') branchCrown(k, season, palette, kind === 'fruit');
  else if (kind === 'pine' || kind === 'withered-pine') pineCrown(k, season, kind === 'withered-pine');
  else if (kind === 'bamboo') bambooClump(k, season);
  else if (kind === 'dead') deadTree(k, season);
  else if (kind === 'bush') scrub(k, season, palette);
  else throw new RangeError(`未知樹種 ${kind}`);
  return k.finish();
}
