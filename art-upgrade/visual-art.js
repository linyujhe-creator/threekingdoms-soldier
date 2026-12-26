/* 三國小兵傳：戰場美術。可作 ES module 匯入，單檔發行工具會將它嵌入渲染模組。
   固定預算：著色在建模/建圖時完成；符紋共用一張 256² 貼圖。 */
export const battlefieldArt = (() => {
  const TAU = Math.PI * 2;
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const rand = seed => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const bell = (x, center, width) => Math.exp(-(((x - center) / width) ** 2));
  const glazes = (g, x, y, rx, ry, angle, rgb, strength) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(rx, ry);
    const ink = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    ink.addColorStop(0, `rgba(${rgb},${strength})`);
    ink.addColorStop(.55, `rgba(${rgb},${strength * .46})`);
    ink.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = ink;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };

  function paintGround(g, width, height, style, season) {
    const random = rand(431 + style.length * 17 + season.length * 113);
    const snow = season === 'winter';
    const sand = /sand|desert/.test(style);
    for (let i = 0; i < 28; i++) {
      const x = random() * width, y = random() * height;
      const rx = width * (.10 + random() * .26), ry = height * (.018 + random() * .079);
      const angle = (random() - .5) * (sand ? .28 : 1.45);
      const rgb = i % 2 ? (snow ? '72,105,124' : '63,58,40') : (snow ? '253,252,245' : '252,216,141');
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const px = x + ox * width, py = y + oy * height;
        if (px + rx < 0 || py + rx < 0 || px - rx > width || py - rx > height) continue;
        glazes(g, px, py, rx, ry, angle, rgb, i % 2 ? .16 : .18);
      }
    }
    // Tiny stones/snow specks on top of broad contour-like washes.
    for (let i = 0; i < 350; i++) {
      const x = random() * width, y = random() * height, size = .6 + random() * 2.5;
      g.fillStyle = snow ? '#607e8c30' : '#40372b43';
      g.fillRect(x, y, size, size * .65);
      g.fillStyle = snow ? '#fffffa95' : '#f5d8a45c';
      g.fillRect(x - .35, y - .55, size * .72, .7);
    }
  }

  function paintSky(g, width, height, season, theme) {
    const random = rand(683 + season.length * 67 + theme.length * 13);
    const clear = theme === 'desert';
    const warm = season === 'autumn' || clear;
    // Low horizontal banks leave a calm horizon and preserve the existing fog colour.
    for (let band = 0; band < 4; band++) {
      const y = height * (.21 + band * .095);
      for (let i = 0; i < 12; i++) {
        const x = (i / 9 - .2 + random() * .13) * width;
        const cx = width * (.075 + random() * .16);
        const cy = height * (.018 + random() * .047);
        const py = y + (random() - .5) * height * .09;
        glazes(g, x, py + cy * .38, cx, cy * .86, -.06, warm ? '110,100,116' : '86,118,143', clear ? .07 : .12);
        glazes(g, x, py, cx, cy, -.06, warm ? '255,230,177' : '249,251,238', clear ? .22 : .30);
      }
    }
    glazes(g, width * .76, height * .48, width * .51, height * .13, 0, '255,224,164', warm ? .22 : .11);
  }

  function paintSceneryAtlas(g) {
    const random = rand(12047);
    for (const [tile, light, shade] of [
      [0, '255,230,173', '48,32,23'], [1, '236,244,188', '44,60,46'],
      [2, '253,241,197', '62,49,36'], [3, '247,238,211', '59,57,57'],
      [4, '229,230,219', '49,58,66'], [5, '224,240,248', '63,67,73'],
      [6, '255,236,167', '63,49,31'],
    ]) {
      g.save();
      g.translate((tile % 4) * 128, (tile >> 2) * 128);
      g.beginPath();
      g.rect(0, 0, 128, 128);
      g.clip();
      for (let i = 0; i < 38; i++) {
        glazes(g, random() * 128, random() * 128, 4 + random() * 26, 3 + random() * 9,
          tile === 0 || tile === 6 ? 1.42 : -.32, i % 2 ? light : shade, i % 2 ? .23 : .23);
      }
      g.restore();
    }
  }

  function paintModel(geometry, part, kind) {
    const { position, normal, color } = geometry.attributes;
    if (!normal || !position) return geometry;
    const face = part === 'head' && kind === 'skin' && color && position.count > 150;
    if (!face && kind !== 'cloth' && kind !== 'metal' && kind !== 'leather') return geometry;
    const tones = color || new position.constructor(new Float32Array(position.count * 3).fill(1), 3);
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i), x = Math.abs(position.getX(i)), z = position.getZ(i);
      if (face) {
        const front = clamp(z / .085);
        const cheek = front * bell(x, .049, .022) * bell(y, -.034, .025);
        const brow = front * bell(x, .037, .032) * bell(y, .035, .027);
        const bounce = .028 * Math.max(0, -normal.getY(i));
        tones.setXYZ(i, clamp(tones.getX(i) * (1 + .12 * cheek + .065 * brow)),
          clamp(tones.getY(i) * (1 - .075 * cheek + .04 * brow + bounce)),
          clamp(tones.getZ(i) * (1 - .11 * cheek + .035 * brow + bounce)));
      } else if (kind === 'metal') {
        const rim = Math.max(0, normal.getY(i));
        const hammering = .5 + .5 * Math.sin(x * 238 + y * 113 + z * 67);
        const shine = .75 + .19 * rim + .12 * Math.abs(normal.getZ(i)) + .11 * hammering;
        tones.setXYZ(i, clamp(tones.getX(i) * shine),
          clamp(tones.getY(i) * (shine + .027 * rim)), clamp(tones.getZ(i) * (shine + .075 * rim)));
      } else {
        // Broad fold lighting in opposing directions. Symmetric to preserve mirrored batches.
        const fold = .91 + .10 * Math.max(0, normal.getY(i)) + .055 * Math.abs(normal.getZ(i));
        tones.setXYZ(i, clamp(tones.getX(i) * fold * 1.028), clamp(tones.getY(i) * fold), clamp(tones.getZ(i) * fold * .985));
      }
    }
    geometry.setAttribute('color', tones);
    return geometry;
  }

  function paintArmour(geometry, lod, named) {
    const { color, normal, position, uv } = geometry.attributes;
    if (lod !== 0 || !color || !normal || !position) return geometry;
    for (let i = 0; i < color.count; i++) {
      const channel = named || !uv ? -1 : Math.floor(uv.getX(i) * 4);
      const edge = Math.max(0, normal.getY(i));
      const side = Math.abs(normal.getX(i));
      const wear = .5 + .5 * Math.sin(Math.abs(position.getX(i)) * 89 + position.getY(i) * 63 + position.getZ(i) * 41);
      const metal = channel === 0 || channel === 1;
      const tone = metal ? .85 + edge * .24 + side * .035 + wear * .085 : .93 + edge * .115 + wear * .035;
      const cold = channel === 0 ? 1.045 : 1;
      const copper = channel === 1 ? 1.065 : 1;
      color.setXYZ(i, clamp(color.getX(i) * tone * copper), clamp(color.getY(i) * tone), clamp(color.getZ(i) * tone * cold));
    }
    color.needsUpdate = true;
    return geometry;
  }

  let texture;
  function sealTexture(createTexture) {
    if (texture) return texture;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d');
    g.translate(128, 128);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const ring = (radius, width, alpha) => {
      g.strokeStyle = `rgba(255,255,255,${alpha})`;
      g.lineWidth = width;
      g.beginPath();
      g.arc(0, 0, radius, 0, TAU);
      g.stroke();
    };
    ring(125, 3.4, .97);
    ring(121, 1, .32);
    ring(109.5, 1.15, .52);
    // Cloud-meander corners between the inner witness line and the outer range line.
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate(i * TAU / 24);
      g.strokeStyle = 'rgba(255,255,255,.82)';
      g.lineWidth = i % 3 ? 1.7 : 2.15;
      const points = i % 3 ? [[-8, -120], [-3, -120], [-3, -114], [4, -114], [4, -118], [8, -118]]
        : [[0, -123], [7, -116], [0, -109], [-7, -116], [0, -123]];
      g.beginPath();
      g.moveTo(...points[0]);
      for (const p of points.slice(1)) g.lineTo(...p);
      g.stroke();
      g.restore();
    }
    texture = createTexture(canvas);
    return texture;
  }

  function glowGeometry(geometry, rows, style) {
    const colors = geometry.attributes.color;
    if (!colors || colors.count % rows) return geometry;
    for (let i = 0; i < colors.count; i++) {
      const column = i % rows;
      const u = Math.floor(i / rows) / (colors.count / rows - 1);
      const base = colors.getX(i);
      const wave = .82 + .18 * Math.sin(u * Math.PI * (style === 'shock' ? 8 : 4)) ** 2;
      const edge = column === rows - 1;
      const core = style === 'shock' ? column === 1 : edge;
      const intensity = base * wave * (core ? 1.09 : .68);
      colors.setXYZ(i, clamp(intensity * (core ? 1 : .86)), clamp(intensity), clamp(intensity * (core ? 1 : .77)));
    }
    colors.needsUpdate = true;
    return geometry;
  }

  function effectOpacity(mesh, alpha) {
    if (mesh.renderOrder === 1 || mesh.renderOrder === 2) return alpha * .65;
    if (mesh.renderOrder === 5) return alpha * .84;
    return alpha;
  }

  return Object.freeze({ paintGround, paintSky, paintSceneryAtlas, paintModel,
    paintArmour, sealTexture, glowGeometry, effectOpacity });
})();
