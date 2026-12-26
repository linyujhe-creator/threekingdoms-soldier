// 第九批武將。kit(0/1/2) 分別為近、中、遠景。
// 人體部件以 +Y 為上、+Z 為正面。兵器尖端朝 +Y，由 heroGear 負責轉軸。
const SILVER = 0xc7d4d6;
const EDGE = 0xeff3eb;
const LINEN = 0xe2d4b5;
const INK = 0x282526;
const LEATHER = 0x372a27;

export const ART_WEAPON_9 = Object.freeze({
  caohong: 'dadao',
  caozhen: 'ji',
  jiangwei: 'spear',
  madai: 'spear',
  lingtong: 'jian',
  dingfeng: 'saber',
});

export const SKINS_9 = Object.freeze({
  caohong: {
    name: '曹洪', face: 0xb88260, steel: 0x41474f, trim: 0xb78752,
    cloth: 0x762d30, wood: 0x4e3328, capeCol: 0x763033, robe: 0x6e3837,
    base: null, helm: caohongHelm, outer: caohongOuter, arm: caohongArm,
  },
  caozhen: {
    name: '曹真', face: 0xc39677, steel: 0x394958, trim: 0xc4a36c,
    cloth: 0x33405d, wood: 0x38312d, capeCol: 0x37435f, robe: 0x40546a,
    base: null, helm: caozhenHelm, outer: caozhenOuter, arm: caozhenArm,
  },
  jiangwei: {
    name: '姜維', face: 0xd8a981, steel: 0x517769, trim: 0xc5d8c4,
    cloth: 0x467561, wood: 0x5d4430, capeCol: 0x476b62, robe: 0x4c7566,
    base: null, helm: jiangweiHelm, outer: jiangweiOuter, arm: jiangweiArm,
  },
  madai: {
    name: '馬岱', face: 0xbc875c, steel: 0x615a43, trim: 0xc89f63,
    cloth: 0x285d5e, wood: 0x503b2b, capeCol: 0x736449, robe: 0x87765b,
    base: null, helm: madaiHelm, outer: madaiOuter, arm: madaiArm,
  },
  lingtong: {
    name: '凌統', face: 0xc89372, steel: 0x415965, trim: 0xcac6a1,
    cloth: 0x38677c, wood: 0x41333a, capeCol: 0x477388, robe: 0x466679,
    base: null, helm: lingtongHelm, outer: lingtongOuter, arm: lingtongArm,
  },
  dingfeng: {
    name: '丁奉', face: 0xad7854, steel: 0x584c49, trim: 0xba925d,
    cloth: 0x8d4938, wood: 0x51382f, capeCol: 0x6e4239, robe: 0x795045,
    base: null, helm: dingfengHelm, outer: dingfengOuter, arm: dingfengArm,
  },
});

function plateAt(K, color, points, thickness, z) {
  K.plate(color, points, thickness).translate(0, 0, z);
}

function cap(K, S, radius, height, neck = .052) {
  K.dome(S.steel, radius, height, .055, -.008, Math.PI / 2);
  K.band(S.trim, radius * 1.02, radius * 1.052, .054, .017, -.008, 1.085);
  K.arc(S.steel, radius * 1.025, radius * 1.18, neck,
    1.36, Math.PI * 2 - 2.72, .011, 0, .048 - neck / 2, -.009, 0, 0, 0, 1.07);
}

function caohongHelm(K, S) {
  cap(K, S, .110, .083, .070);
  K.box(S.cloth, .082, .025, .053, 0, .140, -.020, .11);
  K.box(S.trim, .057, .016, .020, 0, .067, .115);
  if (!K.far) for (const side of [-1, 1]) {
    K.box(S.steel, .013, .068, .059, side * .114, .012, .012, .20, 0, -side * .16);
    if (K.near) K.box(S.trim, .009, .042, .009, side * .119, .017, .039, .20);
  }
}

function caozhenHelm(K, S) {
  cap(K, S, .111, .110, .054);
  plateAt(K, S.trim, [[-.034, .065], [-.023, .136], [0, .174],
    [.023, .136], [.034, .065], [0, .087]], .013, .110);
  if (!K.far) {
    K.box(S.cloth, .031, .065, .037, 0, .156, -.066, -.37);
    if (K.near) for (const s of [-1, 1]) {
      K.cyl(S.trim, .008, .008, .008, s * .067, .058, .094, Math.PI / 2, 0, 0, 6);
    }
  }
}

function jiangweiHelm(K, S) {
  cap(K, S, .102, .089, .036);
  plateAt(K, S.trim, [[-.041, .067], [-.019, .071], [0, .117],
    [.019, .071], [.041, .067], [0, .057]], .011, .115);
  K.box(LINEN, .022, .045, .025, 0, .153, -.033, -.48);
  if (!K.far) K.rope(LINEN, [[0, .163, -.042], [-.013, .155, -.071],
    [-.025, .132, -.105]], .013, .004);
}

function madaiHelm(K, S) {
  K.dome(S.cloth, .102, .077, .054, -.009, Math.PI / 2);
  K.band(S.trim, .103, .108, .054, .016, -.009, 1.09);
  K.box(S.cloth, .046, .028, .037, .068, .087, -.076, 0, .39, -.28);
  K.box(S.cloth, .031, .112, .013, .071, .008, -.103, .18, .16, .35);
  if (!K.far) {
    K.box(S.cloth, .027, .080, .012, .103, .037, -.079, .26, .49, .38);
    K.box(S.trim, .025, .021, .012, .024, .062, .108, 0, 0, -.38);
  }
}

function lingtongHelm(K, S) {
  cap(K, S, .103, .071, .041);
  K.box(S.trim, .106, .016, .023, 0, .071, .107, -.18, 0, -.095);
  K.box(S.cloth, .037, .067, .026, -.019, .119, -.074, -.74, .15, -.23);
  if (!K.far) K.rope(S.cloth, [[-.026, .146, -.096], [-.043, .125, -.108],
    [-.061, .108, -.125]], .013, .003);
}

function dingfengHelm(K, S) {
  K.dome(INK, .102, .071, .056, -.010, Math.PI / 2);
  K.band(S.cloth, .102, .107, .056, .018, -.010, 1.09);
  K.cyl(S.cloth, .026, .030, .038, 0, .131, -.025, -.13, 0, 0, K.near ? 10 : 6);
  K.box(S.cloth, .039, .082, .013, -.026, .004, -.110, .23, -.14, -.23);
  if (!K.far) {
    K.box(LINEN, .074, .016, .012, 0, .060, .109);
    K.box(S.trim, .024, .019, .017, 0, .057, .118, 0, 0, Math.PI / 4);
  }
}

// 札甲列沿軀幹曲線排放。遠景去除綁繩與單片札甲，保留同一外輪廓。
const BODY_ROWS = [
  [-.225, .150, .106, -.002], [-.158, .156, .112, 0],
  [-.048, .168, .126, .002], [.039, .173, .133, .003], [.114, .129, .100, 0],
];
const FAR_ROWS = [BODY_ROWS[0], BODY_ROWS[3], BODY_ROWS[4]];

function surfaceZ(x, y) {
  let i = 1;
  while (i < BODY_ROWS.length - 1 && y > BODY_ROWS[i][0]) i++;
  const [y0, w0, d0, z0] = BODY_ROWS[i - 1];
  const [y1, w1, d1, z1] = BODY_ROWS[i];
  const f = (y - y0) / (y1 - y0);
  const width = w0 + (w1 - w0) * f;
  return z0 + (z1 - z0) * f + (d0 + (d1 - d0) * f) * Math.sqrt(1 - (x / width) ** 2);
}

function jacket(K, S, color = S.steel) {
  K.loft(color, K.far ? FAR_ROWS : BODY_ROWS, K.near ? 18 : K.mid ? 10 : 6);
  K.band(S.cloth, .152, .151, -.178, .032, .002, .78);
  K.box(S.trim, .047, .030, .014, 0, -.178, .125);
}

function collar(K, color, width = .010, end = -.026) {
  const crosses = [
    [[-.084, .102], [-.049, .064], [-.016, .037]],
    [[.087, .101], [.044, .057], [-.011, .015], [-.052, end]],
  ];
  for (const points of crosses) {
    const profile = points.map(([x, y]) => [x, y, surfaceZ(x, y) + .009]);
    if (K.far) {
      const [from, to] = [profile[0], profile.at(-1)];
      const dx = to[0] - from[0], dy = to[1] - from[1];
      K.box(color, width * 1.35, Math.hypot(dx, dy), .014,
        (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2,
        0, 0, Math.atan2(-dx, dy));
    } else {
      K.rope(color, profile, width, width * .85);
    }
  }
}

function plates(K, S, { rows, cols, y, span, height, stagger = .006 }) {
  if (K.far) return;
  const rowCount = K.near ? rows : Math.min(2, rows);
  for (let j = 0; j < rowCount; j++) {
    const cy = y - j * (.087 / Math.max(1, rowCount - 1));
    for (let i = 0; i < cols; i++) {
      const cx = (i / (cols - 1) - .5) * span + (j % 2) * stagger;
      const z = surfaceZ(cx, cy);
      const turn = cx * 4.5;
      K.box(j % 2 ? S.steel : S.trim, span / cols, height, .017, cx, cy, z + .007, -.11, turn);
      if (K.near) K.box(S.cloth, .006, height * .53, .010, cx, cy + .006, z + .018, -.11, turn);
    }
  }
}

function shoulder(K, S, side, size, levels = 2) {
  if (K.far) {
    K.box(S.steel, size * 1.32, .047, .099, side * .159, .035, .001, .10, 0, -side * .40);
    return;
  }
  for (let i = 0; i < levels; i++) {
    const r = size + i * .008;
    K.arc(i ? S.trim : S.steel, r * .83, r, i ? .027 : .038, -1.84, 3.69, .010,
      side * (.158 + i * .012), .050 - i * .028, .001, .05, side * .36, -side * .34, 1.28);
  }
}

function badge(K, color, points, thickness = .010, standOff = .012) {
  const geometry = K.plate(color, points, thickness);
  const position = geometry.attributes.position;
  // 甲牌外緣貼合胸甲曲率，避免側視出現懸空。
  for (let i = 0; i < position.count; i++) {
    const z = surfaceZ(position.getX(i), position.getY(i)) + standOff;
    position.setZ(i, position.getZ(i) + z);
  }
  geometry.computeVertexNormals();
}

function caohongOuter(K, S) {
  jacket(K, S);
  collar(K, S.trim, .011);
  for (const side of [-1, 1]) shoulder(K, S, side, .081);
  plates(K, S, { rows: 4, cols: 5, y: -.044, span: .236, height: .026 });
  badge(K, S.cloth, [[-.073, .039], [.073, .039], [.051, -.013], [-.051, -.013]]);
  if (K.near) for (const x of [-.041, 0, .041]) {
    K.cyl(S.trim, .007, .007, .008, x, .013, .148, Math.PI / 2, 0, 0, 6);
  }
}

function caozhenOuter(K, S) {
  jacket(K, S);
  collar(K, LINEN, .011);
  for (const side of [-1, 1]) {
    shoulder(K, S, side, .075, 3);
    if (!K.far) K.box(S.cloth, .028, .103, .015, side * .095, -.030, .117, .02, side * .43, -side * .10);
  }
  plates(K, S, { rows: 3, cols: 5, y: -.048, span: .222, height: .032, stagger: -.006 });
  badge(K, S.trim, [[-.038, -.022], [-.031, .026], [0, .041],
    [.031, .026], [.038, -.022], [0, -.048]], .014);
  if (!K.far) {
    badge(K, S.cloth, [[-.020, -.015], [0, .025], [.020, -.015], [0, -.031]], .006, .020);
  }
}

function jiangweiOuter(K, S) {
  jacket(K, S);
  for (const side of [-1, 1]) {
    shoulder(K, S, side, .062, 1);
    badge(K, S.trim, [[side * .056, .058], [side * .111, .047],
      [side * .113, -.022], [side * .042, .008]]);
  }
  collar(K, LINEN, .012);
  if (!K.far) for (const y of [-.066, -.101, -.136]) {
    K.arc(S.trim, .172, .173, .013, -.91, 1.82, .007,
      0, y, .006, 0, 0, 0, .73);
  }
}

function madaiOuter(K, S) {
  jacket(K, S, S.robe);
  shoulder(K, S, 1, .077);
  collar(K, S.cloth, .013);
  const diagonal = [[-.084, .082], [-.032, .039], [.021, -.014], [.078, -.074], [.105, -.108]];
  if (K.far) {
    K.box(S.cloth, .045, .227, .022, .012, -.013, .136, 0, 0, .68);
  } else {
    K.rope(S.steel, diagonal.map(([x, y]) => [x, y, surfaceZ(x, y) + .012]), .030, .023);
    K.rope(S.trim, diagonal.map(([x, y]) => [x, y + .006, surfaceZ(x, y) + .032]), .006, .004);
  }
  badge(K, S.trim, [[.023, -.041], [.058, -.010], [.085, -.037], [.050, -.067]]);
  if (!K.far) for (const x of [-.106, -.062, -.018]) {
    K.box(S.steel, .031, .080, .018, x, -.102, surfaceZ(x, -.102) + .007, 0, x * 4.1);
  }
}

function lingtongOuter(K, S) {
  jacket(K, S);
  shoulder(K, S, -1, .065);
  collar(K, S.trim, .010);
  for (const s of [-1, 1]) {
    badge(K, S.cloth, [[s * .103, .032], [s * .035, -.010],
      [s * .041, -.061], [s * .110, -.025]]);
  }
  if (!K.far) {
    for (const y of [-.074, -.107, -.137]) {
      K.arc(S.trim, .172, .173, .013, -.78, 1.56, .008,
        0, y, .004, 0, 0, .05, .73);
    }
    K.box(LINEN, .029, .115, .018, .127, -.017, .080, .17, .56, -.28);
  }
}

function dingfengOuter(K, S) {
  jacket(K, S);
  collar(K, LINEN, .014);
  plates(K, S, { rows: 3, cols: 4, y: -.050, span: .193, height: .032, stagger: .008 });
  for (const s of [-1, 1]) {
    K.box(S.cloth, .060, .092, .024, s * .135, .028, .047, .22, s * .47, -s * .55);
    if (!K.far) K.box(S.trim, .048, .013, .014, s * .151, .013, .060, .22, s * .47, -s * .55);
  }
  K.box(LEATHER, .176, .020, .012, 0, -.158, .123);
}

function haft(K, W, S) {
  const tip = W.len / 2, tail = -tip;
  const head = W.parts[0], neck = tip - head.len;
  const grip = tail + W.grip;
  const endCap = W.parts.find(part => part.part === 'butt')?.len ?? .024;
  const r = W.hands === 2 ? .017 : .013;
  const seg = K.near ? 10 : K.mid ? 8 : 6;
  const pommelTop = tail + endCap;
  K.cyl(S.trim, r * 1.21, r * 1.33, endCap, 0, tail + endCap / 2, 0, 0, 0, 0, 6);
  K.cyl(S.wood, r, r, neck - pommelTop, 0, (neck + pommelTop) / 2, 0, 0, 0, 0, seg);
  const wrapBottom = Math.max(pommelTop, grip - .064);
  const wrapTop = Math.min(neck, grip + .064);
  if (!K.far && wrapTop > wrapBottom) {
    K.cyl(LEATHER, r * 1.21, r * 1.21, wrapTop - wrapBottom, 0, (wrapBottom + wrapTop) / 2, 0, 0, 0, 0, 6);
  }
  return { tip, neck, length: head.len, radius: head.radius };
}

function guard(K, S, neck, width) {
  K.box(S.trim, width, .020, .023, 0, neck - .010, 0);
}

function caohongArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  guard(K, S, neck, r * 1.12);
  const outline = [[-.71 * r, neck], [.22 * r, neck], [.67 * r, neck + .44 * length],
    [.80 * r, tip - .22 * length], [.32 * r, tip], [-.72 * r, tip - .15 * length]];
  plateAt(K, SILVER, outline, .011, 0);
  if (!K.far) plateAt(K, EDGE, [[.22 * r, neck], [.67 * r, neck + .44 * length],
    [.80 * r, tip - .22 * length], [.32 * r, tip], [.31 * r, tip - .24 * length]], .003, .006);
}

function caozhenArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  guard(K, S, neck, r * .62);
  K.diamond(SILVER, [[0, neck, r * .24, .009], [0, tip - length * .34, r * .38, .011],
    [0, tip, .0005, .0005]]);
  plateAt(K, EDGE, [[r * .06, neck + length * .17], [r * .84, neck + length * .31],
    [r * .77, neck + length * .72], [r * .48, neck + length * .58],
    [r * .40, neck + length * .39], [r * .09, neck + length * .28]], .012, 0);
}

function jiangweiArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  guard(K, S, neck, r * .95);
  K.diamond(EDGE, [[0, neck, r * .32, .007], [0, neck + length * .28, r * .86, .011],
    [0, neck + length * .68, r * .58, .008], [0, tip, .0005, .0005]]);
  if (!K.far) K.cyl(S.cloth, .023, .019, .038, 0, neck - .042, 0, 0, 0, 0, 6);
}

function madaiArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  K.cyl(S.trim, .021, .019, .034, 0, neck - .026, 0, 0, 0, 0, 6);
  K.diamond(SILVER, [[0, neck, r * .39, .006], [r * .06, neck + length * .20, r * .69, .009],
    [r * .11, tip - length * .21, r * .25, .006], [r * .08, tip, .0005, .0005]]);
}

function lingtongArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  guard(K, S, neck, r * 1.63);
  K.diamond(EDGE, [[0, neck, r * .75, .008], [0, tip - length * .18, r * .54, .006],
    [0, tip, .0005, .0005]]);
}

function dingfengArm(K, W, S) {
  const { tip, neck, length, radius: r } = haft(K, W, S);
  guard(K, S, neck, r * 1.53);
  plateAt(K, SILVER, [[-.59 * r, neck], [.49 * r, neck], [.80 * r, tip - length * .22],
    [.38 * r, tip], [-.52 * r, tip - length * .17]], .013, 0);
  if (!K.far) plateAt(K, EDGE, [[.30 * r, neck], [.49 * r, neck],
    [.80 * r, tip - length * .22], [.38 * r, tip], [.52 * r, tip - length * .19]], .003, .007);
}

// 供裝備查找使用。其他類型（含副武器）由 heroGear 的一般造型路徑上色。
export function namedSkin9(id, slot, W = null) {
  if (!Object.hasOwn(SKINS_9, id)) return undefined;
  const S = SKINS_9[id];
  return W && slot !== ART_WEAPON_9[id] ? { ...S, arm: null } : S;
}

export function previewPart(kit, id, slot, lod = 0, W = null) {
  if (!Object.hasOwn(SKINS_9, id) || !['helm', 'outer', 'arm'].includes(slot)) {
    throw new RangeError(`未知武將或部位：${id}/${slot}`);
  }
  if (![0, 1, 2].includes(lod)) throw new RangeError(`未知 LOD：${lod}`);
  if (slot === 'arm' && (!W || !Number.isFinite(W.len) || !Number.isFinite(W.grip)
    || !(W.grip > 0 && W.grip < W.len) || !(W.parts?.[0]?.len > 0 && W.parts[0].len < W.len)
    || !(W.parts[0].radius > 0))) {
    throw new TypeError('兵器預覽需要既有道具引擎的 W 規格');
  }
  const K = kit(lod);
  const S = SKINS_9[id];
  if (slot === 'arm') S.arm(K, W, S);
  else S[slot](K, S);
  return K.L;
}
