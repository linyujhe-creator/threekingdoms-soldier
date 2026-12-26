// 三國小兵傳披風：沿用胸骨與實例批次。動畫狀態只在渲染器內存放。
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const unit = value => clamp(value, 0, 1);
const smooth = value => {
  const t = unit(value);
  return t * t * (3 - 2 * t);
};

export function capeSwayModel({x, y, z}, {anchor, span, bend, side, flutter, phase}, time) {
  // 同一組運算也供離線驗證。座標 +Y 上、+Z 前。
  const depth = Math.max(0, anchor - y);
  const u = unit(depth / span);
  const heading = 7.2 * u + x * 11 - time * (4.2 + 2.5 * flutter) + phase;
  const angle = clamp((bend + flutter * Math.sin(heading)) * u * (1.65 - .65 * u), 0, .98);
  return {x: x + side * depth * u, y: y + depth * (1 - Math.cos(angle)), z: z - depth * Math.sin(angle)};
}

export function createCapeAnimator(InstancedAttribute, VertexAttribute, usage, preview = false) {
  const actors = new WeakMap();
  const cache = new WeakMap();
  const timeUniform = {value: 0};
  let time = 0, fade = 0, actor = null;
  const idle = {bend: 0, side: 0, flutter: 0, phase: 0};
  let current = idle;

  function begin(clock) {
    time = Number.isFinite(clock) ? clock : 0;
    timeUniform.value = time;
  }

  function prepare(u, distance) {
    actor = u;
    fade = preview ? 0 : 1 - smooth((distance - 19) / 24);
    current = idle;
    if (fade <= 0 || (!u.own && !u.worn?.cape)) return;
    let state = actors.get(u);
    const yaw = Number.isFinite(u.yaw) ? u.yaw : 0;
    if (!state) {
      const seed = ((Math.imul(u.id || 7, 1664525) >>> 0) % 6419) / 6419;
      state = {stamp: time, yaw, bend: .10, side: 0, flutter: .06, phase: seed * 2 * Math.PI};
      actors.set(u, state);
    }
    current = state;
    const elapsed = time - state.stamp;
    if (!elapsed) return;
    const stable = elapsed > 0 && elapsed < .27;
    const dt = stable ? elapsed : .20;
    const delta = Math.atan2(Math.sin(yaw - state.yaw), Math.cos(yaw - state.yaw));
    const turn = stable ? clamp(delta / dt, -6, 6) : 0;
    const vx = Number.isFinite(u.vx) ? u.vx : 0;
    const vz = Number.isFinite(u.vz) ? u.vz : 0;
    const forward = vx * Math.sin(yaw) + vz * Math.cos(yaw);
    const lateral = vx * Math.cos(yaw) - vz * Math.sin(yaw);
    const pace = unit(Math.hypot(vx, vz) / (u.horse ? 5.2 : 4.0));
    const gust = .5 + .5 * Math.sin(time * 1.9 + state.phase * .40);
    const grounded = u.state === 'dead' || u.state === 'down' || u.state === 'rise';
    const bend = grounded ? .018 : clamp(.045 + .12 * gust + .72 * Math.pow(pace, .82)
      + (u.horse ? .095 * pace : 0) + .07 * Math.max(0, forward / 4.2), .04, .93);
    const side = grounded ? 0 : clamp(turn * .083 - lateral * .115 + .055 * Math.sin(time * 2.3 + state.phase), -.44, .44);
    const flutter = grounded ? 0 : .033 + .045 * gust + .14 * pace;
    const lag = 1 - Math.exp(-dt * (grounded ? 9 : 6.2));
    state.bend += (bend - state.bend) * lag;
    state.side += (side - state.side) * lag;
    state.flutter += (flutter - state.flutter) * lag;
    state.stamp = time;
    state.yaw = yaw;
  }

  function attach(mesh, span) {
    const { geometry } = mesh;
    const attr = new InstancedAttribute(new Float32Array(mesh.instanceMatrix.count * 4), 4);
    attr.setUsage(usage);
    geometry.setAttribute('tksCape', attr);
    geometry.setAttribute('tksCapeSpan', new VertexAttribute(
      new Float32Array(geometry.attributes.position.count).fill(span), 1));
    return mesh;
  }

  function write(mesh, index) {
    mesh.geometry.attributes.tksCape.setXYZW(index, current.bend * fade, current.side * fade,
      current.flutter * fade, (current.phase + 1) * (actor?.own ? 1 : -1));
  }

  function flush(mesh, count) {
    if (!count) return;
    const data = mesh.geometry.attributes.tksCape;
    data.clearUpdateRanges();
    data.addUpdateRange(0, count * 4);
    data.needsUpdate = true;
  }

  function material(base, ghostable, badge = null, outline = false) {
    // One clone per pre-existing variant, no material per unit or gear tier.
    if (cache.has(base)) return cache.get(base);
    ghostable(base);
    const m = base.clone();
    m.userData.ghost = true;
    const key = base.customProgramCacheKey();
    m.customProgramCacheKey = () => key + (outline ? ':cape-ink' : badge ? ':cape-badge' : ':cape-cloth');
    m.onBeforeCompile = function (shader, renderer) {
      base.onBeforeCompile.call(this, shader, renderer);
      shader.uniforms.tksCapeTime = timeUniform;
      const shape = `
attribute vec4 tksCape;
uniform float tksCapeTime;
attribute float tksCapeSpan;
${badge ? 'varying vec3 vCapePrint;' : ''}
vec3 capeShape(vec3 point, out vec2 slope) {
  slope = vec2(0.0, 1.0);
  float depth = max(0.0, 0.12 - point.y);
  if (depth <= 0.0 || dot(abs(tksCape.xyz), vec3(1.0)) < 0.00001) return point;
  float t = clamp(depth / tksCapeSpan, 0.0, 1.0);
  float phase = abs(tksCape.w) - 1.0;
  float waveAt = 7.2*t + point.x*11.0 - tksCapeTime*(4.2 + 2.5*tksCape.z) + phase;
  float lift = tksCape.x + tksCape.z*sin(waveAt);
  float spanEase = t*(1.65 - 0.65*t);
  float angle = clamp(lift*spanEase, 0.0, 0.98);
  // Derivative in the vertical direction, used for cloth shading.
  float rate = (lift*(1.65 - 1.3*t) + tksCape.z*cos(waveAt)*7.2*spanEase) / tksCapeSpan;
  if (angle <= 0.0 || angle >= 0.98 || t >= 1.0) rate = 0.0;
  float s = sin(angle), c = cos(angle);
  slope = vec2(s + depth*c*rate, max(0.25, c - depth*s*rate));
  return point + vec3(tksCape.y*depth*t, depth*(1.0-c), -depth*s);
}
`;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + shape);
      if (outline) {
        // Apply the movement after the built-in near-range outline shrink.
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
          'vec2 inkSlope; transformed = capeShape(transformed, inkSlope);\n#include <project_vertex>');
      } else {
        shader.vertexShader = shader.vertexShader
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vec2 capeSlope;
vec3 capeMoved = capeShape(position, capeSlope);
objectNormal.y = (objectNormal.y - objectNormal.z*capeSlope.x
  + objectNormal.x * 2.0*tksCape.y*clamp((0.12-position.y)/tksCapeSpan,0.0,1.0)) / capeSlope.y;`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed = capeMoved;
${badge ? 'vCapePrint = vec3(vec2(-position.x, position.y + 0.085) / 0.196 + 0.5, step(0.0, tksCape.w));' : ''}`);
      }
      if (badge) {
        shader.uniforms.tksCapeBadge = {value: badge};
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D tksCapeBadge;\nvarying vec3 vCapePrint;')
          .replace('#include <map_fragment>', `#include <map_fragment>
if (vCapePrint.z > 0.5 && all(greaterThanEqual(vCapePrint.xy, vec2(0.0))) &&
    all(lessThanEqual(vCapePrint.xy, vec2(1.0)))) {
  vec4 badgeInk = texture2D(tksCapeBadge, vCapePrint.xy);
  diffuseColor.rgb = mix(diffuseColor.rgb, badgeInk.rgb, smoothstep(0.38,0.62,badgeInk.a));
}`);
      }
    };
    cache.set(base, m);
    return m;
  }

  return {begin, prepare, attach, write, flush, material};
}
