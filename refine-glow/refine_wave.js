// +10～+20 沿用原本的加持色票。只在原本有發光的裝備材質注入動畫。
const PERIOD = 2.85;
const WAVE_PROGRAM_KEY = 'ghost-refine-wave-lod-v117';
const materialProfiles = new WeakMap();

export function createRefineWaveClock() {
  const phase = { value: 0 };
  const breath = { value: 0 };
  return {
    phase,
    breath,
    update(seconds) {
      const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
      const cycle = (time % PERIOD) / PERIOD;
      phase.value = cycle;
      breath.value = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
    },
  };
}

export function bindRefineWave(material, clock, weapon, lod) {
  const axis = { value: weapon ? 1 : 0 };
  const strength = { value: lod === 0 ? 1 : 0.63 };
  materialProfiles.set(material, { clock, axis, strength });
}

export function refineWaveKey(material) {
  return materialProfiles.has(material) ? WAVE_PROGRAM_KEY : 'ghost-refine-rim-lod-v96';
}

// 在既有隱蔽與 LOD 片段剔除掛鉤之後執行。保留原色、描邊與披風運算。
export function applyRefineWave(shader, material) {
  const profile = materialProfiles.get(material);
  if (!profile) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
#include <emissivemap_fragment>
float gearRim = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
totalEmissiveRadiance += emissive * (6.0 * gearRim * gearRim);
`);
    return;
  }
  shader.uniforms.tksRefinePhase = profile.clock.phase;
  shader.uniforms.tksRefineBreath = profile.clock.breath;
  shader.uniforms.tksRefineAxis = profile.axis;
  shader.uniforms.tksRefineGain = profile.strength;
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `
#include <common>
uniform float tksRefineAxis;
varying float vTksRefineCoord;
`).replace('#include <begin_vertex>', `
#include <begin_vertex>
float armourFlow = position.y * 2.24 + position.x * 0.81 + position.z * 0.30;
float weaponFlow = position.y * 0.76;
vTksRefineCoord = mix(armourFlow, weaponFlow, tksRefineAxis);
`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
#include <common>
uniform float tksRefinePhase;
uniform float tksRefineBreath;
uniform float tksRefineGain;
varying float vTksRefineCoord;
`).replace('#include <emissivemap_fragment>', `
#include <emissivemap_fragment>
float waveDistance = abs(fract(vTksRefineCoord - tksRefinePhase) - 0.5);
float waveBand = 1.0 - smoothstep(0.038, 0.185, waveDistance);
float gearRim = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
float glowBase = mix(1.0, 0.87 + 0.22 * tksRefineBreath + 0.21 * waveBand, tksRefineGain);
float glowRim = mix(1.0, 0.72 + 0.24 * tksRefineBreath + 0.53 * waveBand, tksRefineGain);
totalEmissiveRadiance *= glowBase;
totalEmissiveRadiance += emissive * (6.0 * gearRim * gearRim * glowRim);
`);
}
