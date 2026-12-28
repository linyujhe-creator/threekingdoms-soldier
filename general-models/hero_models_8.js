// 三國小兵傳第八批。座標：+Y 上、+Z 前、+X 左。依既有 kit(lod) 繪製。
// 裝備等級、兵器種類和劇情出場由整合端設定。本檔只定義幾何和顏色。
const LINEN = 0xdcd0b5;
const HAIR = 0x292021;
const GREY_HAIR = 0x595251;
const STEEL_EDGE = 0xd8e4e8;
const STEEL_FACE = 0x728490;

const bodyRows = [
  [-.225, .149, .106, 0], [-.147, .161, .118, 0],
  [-.055, .175, .133, .002], [.047, .177, .136, .004],
  [.114, .137, .097, 0],
];
const rowsFar = [bodyRows[0], bodyRows[3], bodyRows[4]];

// 展示用規格取自既有兵器類型，整合時僅在實際種類相符時使用 arm。
export const ART_WEAPON_8 = Object.freeze({
  caoren: 'dadao', yuejin: 'saber', wangping: 'spear',
  liaohua: 'jian', xusheng: 'ji', zhuran: 'spear',
});

export const SKINS_8 = {
  caoren: { name: '曹仁', face: 0xb68160, steel: 0x394757, trim: 0xd4ad67,
    cloth: 0x653635, wood: 0x423027, capeCol: 0x754442, robe: 0x693731,
    base: null, helm: caorenHelm, outer: caorenOuter, arm: caorenArm },
  yuejin: { name: '樂進', face: 0xc89265, steel: 0x54423f, trim: 0xc69358,
    cloth: 0x99382b, wood: 0x522e23, capeCol: 0xa44930, robe: 0x7b342a,
    base: null, helm: yuejinHelm, outer: yuejinOuter, arm: yuejinArm },
  wangping: { name: '王平', face: 0xbb8a66, steel: 0x4a5b55, trim: 0xb2aa82,
    cloth: 0x45634e, wood: 0x55422d, capeCol: 0x577156, robe: 0x4b684a,
    base: null, helm: wangpingHelm, outer: wangpingOuter, arm: wangpingArm },
  liaohua: { name: '廖化', face: 0xb57f5d, steel: 0x645d45, trim: 0xc8aa74,
    cloth: 0x8a7244, wood: 0x54382b, capeCol: 0x6b6446, robe: 0x857043,
    base: null, helm: liaohuaHelm, outer: liaohuaOuter, arm: liaohuaArm },
  xusheng: { name: '徐盛', face: 0xc79270, steel: 0x31515c, trim: 0xa5c6c6,
    cloth: 0x355d78, wood: 0x354846, capeCol: 0x336a80, robe: 0x3f6171,
    base: null, helm: xushengHelm, outer: xushengOuter, arm: xushengArm },
  zhuran: { name: '朱然', face: 0xc18b68, steel: 0x593c43, trim: 0xcfa25f,
    cloth: 0xa44942, wood: 0x4a2b30, capeCol: 0x853740, robe: 0x7a3743,
    base: null, helm: zhuranHelm, outer: zhuranOuter, arm: zhuranArm },
};

function armouredCap(K, S, radius, crownHeight, flapHeight = 0) {
  K.dome(S.steel, radius, crownHeight, .057, -.009, Math.PI / 2);
  K.band(S.trim, radius * 1.045, radius * 1.065, .057, .020, -.009, 1.08);
  if (!K.far && flapHeight > 0) {
    // 後護頸環只到耳旁；前額下方留空。
    K.arc(S.steel, radius * 1.04, radius * 1.18, flapHeight,
      1.36, Math.PI * 2 - 2.72, .011, 0, .048 - flapHeight / 2, -.010, 0, 0, 0, 1.04);
  }
}

function frontPlate(K, color, polygon, depth, z) {
  K.plate(color, polygon, depth).translate(0, 0, z);
}

function caorenHelm(K, S) {
  armouredCap(K, S, .111, .093, .077);
  K.box(S.steel, .088, .025, .067, 0, .149, -.009);
  K.box(S.trim, .082, .010, .058, 0, .163, -.007);
  if (!K.far) for (const side of [-1, 1]) {
    K.box(S.cloth, .014, .062, .051, side * .119, .015, -.006, .14, 0, -.14 * side);
    K.box(S.trim, .014, .009, .049, side * .122, -.008, -.003, .14);
  }
}

function yuejinHelm(K, S) {
  armouredCap(K, S, .104, .073, .037);
  K.box(S.cloth, .047, .052, .033, 0, .150, -.026, -.44);
  K.box(S.trim, .052, .013, .038, 0, .129, -.018);
  if (!K.far) K.rope(S.cloth, [
    [0, .167, -.043], [.012, .158, -.078], [.024, .137, -.112],
  ], .020, .008);
}

function wangpingHelm(K, S) {
  armouredCap(K, S, .107, .076, .044);
  K.box(S.cloth, .076, .017, .017, 0, .072, .109);
  K.cyl(S.cloth, .023, .029, .028, 0, .141, -.026, 0, 0, 0, 6);
  if (!K.far) for (const side of [-1, 1]) {
    K.box(S.cloth, .018, .083, .014, side * .053, .011, -.105, .27, 0, .14 * side);
  }
}

function liaohuaHelm(K, S) {
  K.dome(S.cloth, .101, .081, .055, -.010, Math.PI / 2);
  K.band(S.steel, .103, .106, .057, .019, -.010, 1.10);
  K.box(S.trim, .058, .025, .015, 0, .067, .109, 0, 0, -.07);
  K.box(S.cloth, .034, .077, .017, .040, .023, -.112, .15, .08, -.13);
  if (K.near) K.rope(GREY_HAIR, [[0, -.087, .082], [0, -.112, .091], [0, -.137, .070]], .017, .004);
}

function xushengHelm(K, S) {
  armouredCap(K, S, .110, .095, .053);
  K.box(S.trim, .030, .076, .115, 0, .121, -.026, -.30);
  if (!K.far) {
    K.rope(S.cloth, [[0, .185, -.062], [.020, .153, -.098], [.033, .119, -.121]], .013, .004);
    frontPlate(K, S.trim, [[-.043, .064], [0, .095], [.043, .064], [0, .075]], .009, .111);
  }
}

function zhuranHelm(K, S) {
  armouredCap(K, S, .107, .102, .062);
  frontPlate(K, S.trim, [[-.043, .13], [-.045, .181], [-.017, .171],
    [0, .205], [.017, .171], [.045, .181], [.043, .13]], .009, .015);
  if (!K.far) K.box(S.cloth, .032, .046, .035, 0, .171, -.042, -.24);
}

function surfaceAt(x, y) {
  let i = 1;
  while (i < bodyRows.length - 1 && y > bodyRows[i][0]) i++;
  const [ay, ax, az, ao] = bodyRows[i - 1];
  const [by, bx, bz, bo] = bodyRows[i];
  const f = Math.max(0, Math.min(1, (y - ay) / (by - ay)));
  const rx = ax + (bx - ax) * f, rz = az + (bz - az) * f;
  return ao + (bo - ao) * f + rz * Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx)));
}

function coat(K, S, collar = LINEN) {
  K.loft(S.steel, K.far ? rowsFar : bodyRows, K.near ? 18 : K.mid ? 10 : 6);
  const y = -.177;
  K.box(S.cloth, .208, .035, .018, 0, y, surfaceAt(0, y) + .007);
  if (K.far) return;
  const line = (color, a, radius) => K.rope(color,
    a.map(([x, y]) => [x, y, surfaceAt(x, y) + .008]), radius, radius);
  line(S.trim, [[-.084, .106], [-.042, .060], [-.014, .034]], .010);
  line(collar, [[.089, .107], [.035, .059], [-.026, .010], [-.073, -.033]], .012);
}

function lamellae(K, S, rows, columns, stagger) {
  if (K.far) return;
  const numRows = K.near ? rows : Math.min(rows, 2);
  for (let j = 0; j < numRows; j++) {
    const y = -.060 - j * .079 / Math.max(1, numRows - 1);
    for (let i = 0; i < columns; i++) {
      const x = (i / (columns - 1) - .5) * .226 + (j % 2 ? stagger : 0);
      const z = surfaceAt(x, y);
      K.box(j % 2 ? S.trim : S.steel, .037, .025, .017, x, y, z + .008, .17, x * 3.5);
      if (K.near) K.box(S.cloth, .005, .016, .008, x, y + .005, z + .019, .15, x * 3.5);
    }
  }
}

function shoulder(K, S, side, bulk) {
  if (K.far) {
    K.box(S.steel, bulk * 1.4, .043, .095, side * .161, .034, .005, 0, 0, -side * .26);
    return;
  }
  K.arc(S.steel, bulk * .75, bulk, .048, -1.42, 4.35, .013,
    side * .153, .034, 0, .09, side * .16, -side * .27, 1.28);
  K.arc(S.trim, bulk, bulk * 1.025, .012, -1.42, 4.35, .010,
    side * .161, .011, 0, .09, side * .16, -side * .27, 1.28);
}

function caorenOuter(K, S) {
  coat(K, S);
  lamellae(K, S, 4, 5, .006);
  for (const s of [-1, 1]) shoulder(K, S, s, .078);
  K.cyl(S.trim, .040, .044, .016, 0, -.044, surfaceAt(0, -.044) + .010, Math.PI / 2, 0, 0, 8);
  if (!K.far) K.cyl(S.steel, .031, .034, .009, 0, -.044, surfaceAt(0, -.044) + .021, Math.PI / 2, 0, 0, 8);
}

function yuejinOuter(K, S) {
  coat(K, S, S.trim);
  shoulder(K, S, -1, .063);
  lamellae(K, S, 3, 4, .004);
  if (!K.far) K.box(S.cloth, .030, .142, .015, .093, -.032, .135, 0, .24, -.54);
}

function wangpingOuter(K, S) {
  coat(K, S);
  lamellae(K, S, 3, 5, -.006);
  for (const s of [-1, 1]) {
    K.box(S.cloth, .074, .068, .020, s * .144, .019, .070, -.08, s * .48, -s * .39);
  }
  if (!K.far) K.box(S.trim, .028, .023, .013, 0, -.175, .142);
}

function liaohuaOuter(K, S) {
  coat(K, S);
  lamellae(K, S, 3, 4, .009);
  shoulder(K, S, 1, .070);
  K.box(S.cloth, .054, .104, .020, -.126, .041, .082, .30, -.58, .32);
  if (!K.far) {
    for (const s of [-1, 1]) K.box(S.trim, .013, .037, .010, s * .098, -.173, .113, 0, s * .37, 0);
  }
}

function xushengOuter(K, S) {
  coat(K, S, S.trim);
  for (const s of [-1, 1]) shoulder(K, S, s, .067);
  if (K.far) return;
  for (const [i, y] of [-.057, -.095, -.133].entries()) {
    K.arc(i === 1 ? S.cloth : S.trim, .175, .183, .015, -1.02, 2.04, .008,
      0, y, .004, 0, 0, 0, .77);
  }
}

function zhuranOuter(K, S) {
  coat(K, S);
  lamellae(K, S, 4, 4, .005);
  for (const s of [-1, 1]) shoulder(K, S, s, .068);
  const y = -.041, z = surfaceAt(0, y) + .019;
  frontPlate(K, S.trim, [[-.050, y], [0, y + .039], [.050, y], [0, y - .039]], .013, z);
  if (!K.far) frontPlate(K, S.steel, [[-.026, y], [0, y + .022], [.026, y], [0, y - .022]], .008, z + .008);
}

function shaft(K, W, S, ferrule) {
  if (!W || !(W.len > 0 && W.grip > 0 && W.grip < W.len && W.parts?.[0]?.len > 0)) {
    throw new TypeError('以道具引擎既有的 W 規格建模');
  }
  const top = W.len / 2, bottom = -top, neck = top - W.parts[0].len;
  const butt = W.parts.find(p => p.part === 'butt')?.len || Math.min(.025, (neck - bottom) * .22);
  const foot = bottom + butt;
  const radius = W.hands === 2 ? .018 : .014;
  K.cyl(S.trim, radius * 1.19, radius * 1.13, butt, 0, bottom + butt / 2, 0, 0, 0, 0, 6);
  const barrelSegments = K.near ? 10 : K.mid ? 8 : 5;
  K.cyl(S.wood, radius, radius, neck - foot, 0, (neck + foot) / 2, 0, 0, 0, 0, barrelSegments);
  if (!K.far) {
    const center = Math.min(neck - .018, Math.max(foot + .018, bottom + W.grip));
    K.cyl(S.cloth, radius * 1.18, radius * 1.18, Math.min(.070, 2 * (neck - center), 2 * (center - foot)), 0, center, 0, 0, 0, 0, 6);
  }
  if (ferrule) {
    const height = Math.min(.037, (neck - foot) * .32);
    K.cyl(S.trim, radius * 1.36, radius * 1.26, height, 0, neck - height / 2, 0, 0, 0, 0, 6);
  }
  return { top, neck, length: top - neck, radius: W.parts[0].radius };
}

function caorenArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, true);
  frontPlate(K, STEEL_FACE, [[-radius * .86, neck], [radius * .26, neck],
    [radius * .77, neck + length * .66], [0, top], [-radius * .83, top - length * .17]], .012, 0);
  if (!K.far) frontPlate(K, STEEL_EDGE, [[radius * .19, neck], [radius * .36, neck],
    [radius * .80, neck + length * .66], [0, top], [radius * .62, neck + length * .65]], .014, 0);
}

function yuejinArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, true);
  frontPlate(K, STEEL_EDGE, [[-radius * .56, neck], [radius * .55, neck],
    [radius * .83, neck + length * .71], [.002, top], [-radius * .49, top - length * .12]], .012, 0);
  K.box(S.trim, radius * 1.69, .013, .020, 0, neck - .006, 0);
}

function wangpingArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, true);
  K.diamond(STEEL_EDGE, [[0, neck, radius * .43, .008],
    [0, neck + length * .38, radius * .78, .011], [0, top, .0005, .0005]]);
}

function liaohuaArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, false);
  K.box(S.trim, radius * 1.8, .014, .024, 0, neck - .006, 0);
  K.diamond(STEEL_EDGE, [[0, neck, radius * .70, .007],
    [0, neck + length * .76, radius * .52, .005], [0, top, .0005, .0005]]);
}

function xushengArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, true);
  K.diamond(STEEL_EDGE, [[0, neck, radius * .25, .006],
    [0, neck + length * .54, radius * .38, .011], [0, top, .0005, .0005]]);
  frontPlate(K, STEEL_FACE, [[.007, neck + .020], [radius * .91, neck + length * .2],
    [radius * .78, neck + length * .70], [radius * .48, neck + length * .58],
    [radius * .38, neck + length * .31], [.008, neck + length * .32]], .012, 0);
}

function zhuranArm(K, W, S) {
  const {top, neck, length, radius} = shaft(K, W, S, true);
  K.diamond(STEEL_EDGE, [[0, neck, radius * .34, .006],
    [0, neck + length * .24, radius * .89, .010], [0, neck + length * .60, radius * .55, .007],
    [0, top, .0005, .0005]]);
  if (!K.far) K.cyl(S.cloth, .026, .023, .026, 0, neck - .044, 0, 0, 0, 0, 6);
}

// 交接測試/檢視器與前批相容：回傳 [[BufferGeometry, hex], …]。
export function previewPart(kit, id, slot, lod = 0, W = null) {
  const S = SKINS_8[id];
  if (!Object.hasOwn(SKINS_8, id) || !['helm', 'outer', 'arm'].includes(slot)) {
    throw new RangeError(`未知武將或部位：${id}/${slot}`);
  }
  if (![0, 1, 2].includes(lod)) throw new RangeError(`未知 LOD：${lod}`);
  const K = kit(lod);
  if (slot === 'arm') S.arm(K, W, S);
  else S[slot](K, S);
  return K.L;
}
