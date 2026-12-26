// 特效讀取戰鬥既有的施放狀態、位置、角度和半徑。
const SUPPLY_TINT = 0x96eeb4;
const RIPPLE_COLORS = {
  saber: [0xff6726, 0xffd687],
  jian: [0x387de9, 0xc4faff],
  mace: [0xf6a22d, 0xffde88],
  spear: [0x248ada, 0xcdfbff],
  ji: [0xef5329, 0xffcb7e],
  dadao: [0x26bc7d, 0xc8ffb0],
  maul: [0xde682d, 0xffd789],
};
const FALLBACK_COLORS = [0x89baff, 0xe0f3ff];
const ENEMY_COLORS = [0xed3828, 0xffbd88];
const DOME_LIMIT = 24;
const CAST_LIMIT = 6;
const clamp01 = x => Math.max(0, Math.min(1, x));

const domeVertex = /* glsl */ `
  varying vec3 localSurface;
  varying vec3 viewNormal;
  varying vec3 viewDirection;
  varying vec3 auraColor;
  varying float originPhase;
  void main() {
    vec4 point = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    viewNormal = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal;
    viewDirection = -point.xyz;
    localSurface = position;
    auraColor = instanceColor;
    originPhase = dot(instanceMatrix[3].xz, vec2(0.21, 0.37));
    gl_Position = projectionMatrix * point;
  }
`;

const domeFragment = /* glsl */ `
  uniform float clock;
  varying vec3 localSurface;
  varying vec3 viewNormal;
  varying vec3 viewDirection;
  varying vec3 auraColor;
  varying float originPhase;
  void main() {
    vec3 p = normalize(localSurface);
    float edge = 1.0 - abs(dot(normalize(viewNormal), normalize(viewDirection)));
    edge *= edge;
    float sweep = fract(p.y * 1.75 - clock * 0.62 + 0.11 * p.x * p.z + originPhase);
    float band = 1.0 - smoothstep(0.007, 0.047, abs(sweep - 0.49));
    float haze = 1.0 - smoothstep(0.035, 0.21, abs(sweep - 0.56));
    float seam = 1.0 - smoothstep(0.015, 0.071, p.y);
    float crown = 1.0 - smoothstep(0.85, 1.0, p.y);
    float ripple = band * crown * (0.83 + 0.17 * sin(p.x * 14.0 + p.z * 11.0 + clock * 1.7));
    float alpha = clamp(0.029 + 0.14 * edge + 0.16 * ripple + 0.058 * haze + 0.19 * seam, 0.0, 0.38);
    vec3 color = mix(auraColor, vec3(0.92, 1.0, 0.96), 0.10 + 0.55 * ripple + 0.35 * seam);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

// 糧車和軍師共用一個實例網格。每罩 360 三角面，支援從罩內看出去。
export function createAreaAuras(T, scene, cartSpec, sageSpec, skills) {
  const geometry = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: domeVertex,
    fragmentShader: domeFragment,
    side: T.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
  });
  const dome = new T.InstancedMesh(geometry, material, DOME_LIMIT);
  dome.name = 'skill-aura-domes';
  dome.count = 0;
  dome.frustumCulled = false;
  dome.renderOrder = 1;
  dome.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const color = new T.Color();
  dome.setColorAt(0, color);
  dome.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(dome);

  const body = new T.Object3D(), bounds = new T.Sphere();
  const frustum = new T.Frustum(), clip = new T.Matrix4();
  const visible = [];
  const nearestFirst = (a, b) => a.distance - b.distance;
  let count = 0;

  function queue(x, y, z, radius, hex, camera) {
    bounds.center.set(x, y, z);
    bounds.radius = radius;
    if (!frustum.intersectsSphere(bounds)) return;
    const row = visible[count] ??= {};
    row.x = x;
    row.y = y;
    row.z = z;
    row.radius = radius;
    row.hex = hex;
    row.distance = bounds.center.distanceToSquared(camera.position);
    count++;
  }

  return (battle, camera) => {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    count = 0;
    for (const u of battle.supply?.carts || []) {
      if (!u.supply?.casting || u.unseen || u.gone || u.state === 'dead') continue;
      const y = battle.groundY?.(u.x, u.z, u.gy ?? 0) ?? u.gy ?? 0;
      queue(u.x, y, u.z, cartSpec.radius, SUPPLY_TINT, camera);
    }
    for (const u of battle.sages?.list || []) {
      const cast = u.sage?.cast;
      if (!cast || u.unseen || u.gone || u.state === 'dead') continue;
      const skill = skills[cast.k];
      if (!skill || !u.tf) continue;
      const x = u.tf[0], z = u.tf[2];
      const y = u.gy ?? battle.groundY?.(x, z, 0) ?? 0;
      queue(x, y, z, skill.aura ?? sageSpec.aura, skill.color, camera);
    }
    // 先取最近的 24 個以控制重疊面積，繪製順序則由遠到近。
    if (visible.length > count) visible.length = count;
    if (count > 1) visible.sort(nearestFirst);
    dome.count = Math.min(count, DOME_LIMIT);
    if (!dome.count) return;
    for (let i = 0; i < dome.count; i++) {
      const aura = visible[dome.count - 1 - i];
      body.position.set(aura.x, aura.y + .025, aura.z);
      body.scale.setScalar(aura.radius);
      body.updateMatrix();
      dome.setMatrixAt(i, body.matrix);
      dome.setColorAt(i, color.setHex(aura.hex));
    }
    dome.instanceMatrix.clearUpdateRanges();
    dome.instanceMatrix.addUpdateRange(0, dome.count * 16);
    dome.instanceMatrix.needsUpdate = true;
    dome.instanceColor.clearUpdateRanges();
    dome.instanceColor.addUpdateRange(0, dome.count * 3);
    dome.instanceColor.needsUpdate = true;
    material.uniforms.clock.value = battle.time || 0;
  };
}

const waveVertex = /* glsl */ `
  varying vec2 ground;
  void main() {
    ground = position.xz;
    float radius = length(ground);
    vec3 raised = position;
    raised.y += 0.21 * (1.0 - smoothstep(0.00, 0.21, abs(radius - 0.83)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(raised, 1.0);
  }
`;

const waveFragment = /* glsl */ `
  uniform vec3 coreColor;
  uniform vec3 edgeColor;
  uniform float time;
  uniform float intensity;
  uniform float sideCos;
  varying vec2 ground;
  void main() {
    float r = length(ground);
    float angleCos = ground.y / max(r, 0.001);
    float trimArc = sideCos < -0.999 ? 1.0 : smoothstep(sideCos, min(1.0, sideCos + 0.12), angleCos);
    float spokes = 0.5 + 0.5 * sin(ground.x * 27.0 + sin(ground.y * 16.0 - time * 5.0) * 2.1);
    float lift = 0.011 * sin(ground.x * 20.0 + ground.y * 18.0 - 7.0 * time);
    float crest = 1.0 - smoothstep(0.006, 0.035, abs(r - 0.878 - lift));
    float shoulder = 1.0 - smoothstep(0.025, 0.115, abs(r - 0.839 - lift));
    float echo = 1.0 - smoothstep(0.007, 0.036, abs(r - 0.682 + 0.012 * spokes));
    float glints = pow(spokes, 4.0) * crest;
    float alpha = trimArc * intensity * (0.24 * shoulder + 0.49 * crest + 0.24 * echo + 0.11 * glints);
    vec3 tint = mix(coreColor, edgeColor, max(crest, 0.8 * echo));
    tint = mix(tint, vec3(1.0, 0.97, 0.87), glints * 0.6);
    gl_FragColor = vec4(tint, alpha);
    #include <colorspace_fragment>
  }
`;

export function createUltimateRipples(T, scene) {
  // 外沿依引擎的 range 擴散，環形內側直接留空避免整片全螢幕 overdraw。
  const geometry = new T.RingGeometry(.55, 1, 48, 4).rotateX(-Math.PI / 2);
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += .22;
  const pool = Array.from({ length: CAST_LIMIT }, () => {
    const material = new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 }, intensity: { value: 0 }, sideCos: { value: -1 },
        coreColor: { value: new T.Color() }, edgeColor: { value: new T.Color() },
      },
      vertexShader: waveVertex, fragmentShader: waveFragment,
      side: T.DoubleSide, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, forceSinglePass: true,
    });
    const wave = new T.Mesh(geometry, material);
    wave.name = 'ultimate-ripples';
    wave.visible = false;
    wave.renderOrder = 5;
    scene.add(wave);
    return wave;
  });

  return (battle, casts, camera) => {
    let i = 0;
    // 和原必殺特效使用同一組可見施法者與六個顯示槽。
    for (let j = 0; j < Math.min(casts.length, CAST_LIMIT); j++) {
      const cast = casts[j];
      const elapsed = cast.t - cast.wind;
      const dur = Math.max(.05, cast.dur);
      if (elapsed < 0 || elapsed >= dur + .6) continue;
      const range = cast.range || 4;
      if (Math.hypot(camera.position.x - cast.x, camera.position.z - cast.z) > 52 + range) continue;
      const wave = pool[i++];
      const uniforms = wave.material.uniforms;
      const p = clamp01(elapsed / Math.max(.23, dur * .87));
      const travel = 1 - (1 - p) ** 2;
      const tail = clamp01(1 - (elapsed - dur) / .60);
      const brightness = clamp01(elapsed / .035) * tail * tail;
      // 只取施放點地高，騎乘附加高度屬於原本的兵器光效。
      const y = battle.groundY?.(cast.x, cast.z, cast.u?.gy ?? 0) ?? cast.u?.gy ?? 0;
      const extent = range * (.18 + .82 * travel);
      const [core, edge] = cast.foe ? ENEMY_COLORS : RIPPLE_COLORS[cast.k] ?? FALLBACK_COLORS;
      wave.visible = brightness > .008;
      wave.position.set(cast.x, y + .067, cast.z);
      wave.scale.set(extent, .80 + .34 * travel, extent);
      wave.rotation.y = cast.yaw || 0;
      uniforms.time.value = elapsed;
      uniforms.intensity.value = brightness * (.94 - .24 * p);
      uniforms.sideCos.value = Math.cos(Math.min(360, cast.arc || 360) * Math.PI / 360);
      uniforms.coreColor.value.setHex(core);
      uniforms.edgeColor.value.setHex(edge);
    }
    for (; i < pool.length; i++) pool[i].visible = false;
  };
}
