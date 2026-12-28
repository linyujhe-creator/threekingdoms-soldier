// WebP 圖集 6 欄 × 5 列。順序與技能/特性/狀態各自的引擎 id 對應。
const artwork = Object.freeze({
  ultimate: ['saber','jian','mace','spear','ji','dadao','maul'],
  trait: ['fierce','iron','rider','tact','aura'],
  status: ['stun','broken','down','arm','leg','rally','march','fortify','vigor','rest',
    'first_aid','hide','brisk','heal','recovery','dead'],
});
const tiles = new Map();
for (const [group, items] of Object.entries(artwork)) {
  for (const id of items) tiles.set(group + '/' + id, tiles.size);
}

function tilePosition(index) {
  return `${(index % 6) * 20}% ${Math.floor(index / 6) * 25}%`;
}

export function paintIcon(el, group, id) {
  const key = group + '/' + id, index = tiles.get(key);
  if (index === undefined || el.dataset.combatIcon === key) return;
  el.dataset.combatIcon = key;
  el.classList.add('tks-combat-art');
  el.style.backgroundImage = 'var(--tks-combat-atlas)';
  el.style.backgroundPosition = tilePosition(index);
}

export function iconCard(group, id, locked, equipped = false) {
  const art = document.createElement('span');
  art.className = 'tks-icon-card';
  art.classList.toggle('tks-icon-locked', locked);
  art.classList.toggle('tks-icon-equipped', equipped);
  art.setAttribute('aria-hidden', 'true');
  paintIcon(art, group, id);
  return art;
}

export function statusIcon(id) {
  const index = tiles.get('status/' + id);
  if (index === undefined) return '';
  return `<span class="tks-combat-art tks-status-art" aria-hidden="true" data-combat-icon="status/${id}" style="background-position:${tilePosition(index)}"></span>`;
}

const boons = [
  ['rally', '鼓舞'], ['march', '急行軍'], ['fortify', '固守'], ['vigor', '奮勇'],
  ['rest', '休整'], ['first_aid', '急救'],
];
const seconds = t => Math.ceil(t) + ' 秒';

export function appendCombatEffects(rows, unit, posture, time) {
  if (unit.state === 'dead') return;
  if (unit.stun > 0) rows.push(['stun', '暈眩', true, '暈眩：' + seconds(unit.stun)]);
  if (unit.hidden === 2 || posture === 'hide') rows.push(['hide', '隱蔽', false]);
  else if (posture) rows.push(['recovery', posture === 'stand' ? '站立休息' : '坐下休息', false]);
  if (unit.brisk > 0) rows.push(['brisk', '亢奮', false, '攻速提升：' + seconds(unit.brisk)]);
  if (unit.heal?.left > 0) rows.push(['heal', '用藥中', false, '藥物持續回復']);
  if (unit.buf) for (const [id, label] of boons) {
    const remaining = unit.buf[id] - time;
    if (remaining > 0) rows.push([id, label, false, label + '：' + seconds(remaining)]);
  }
}
