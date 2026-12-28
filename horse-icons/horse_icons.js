// 圖集為 4 欄 × 2 列，依 1 至 7 階排列。
const HORSE_NAMES = Object.freeze(['平民馬', '新兵馬', '老兵馬', '軍官馬', '初階戰馬', '中階戰馬', '高階神駒']);

export function horseTierLabel(tier) {
  const name = HORSE_NAMES[tier - 1];
  return name ? `${tier} 階・${name}` : '';
}

export function horseTierIcon(tier, place) {
  if (!Number.isInteger(tier) || tier < 1 || tier > HORSE_NAMES.length) return null;
  const tile = tier - 1;
  const icon = document.createElement('span');
  icon.className = `tks-horse-icon tks-horse-icon--${place}`;
  icon.dataset.horseTier = String(tier);
  icon.setAttribute('aria-hidden', 'true');
  icon.style.backgroundPosition = `${(tile % 4 * 100 / 3).toFixed(6)}% ${Math.floor(tile / 4) * 100}%`;
  return icon;
}

export function decorateHorseTierTabs(container, selected) {
  container.classList.add('tks-horse-tiers');
  for (const [index, button] of Array.from(container.children).entries()) {
    const tier = index + 1;
    const icon = horseTierIcon(tier, 'tab');
    if (!icon) break;
    const label = horseTierLabel(tier);
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(tier === selected));
    button.prepend(icon);
  }
  return container;
}

export function horseHerdIcon(tier) {
  const cell = document.createElement('span');
  cell.className = 'tks-horse-herd';
  cell.title = horseTierLabel(tier);
  const icon = horseTierIcon(tier, 'herd');
  if (icon) cell.append(icon);
  const label = document.createElement('b');
  label.textContent = `${tier} 階`;
  cell.append(label);
  return cell;
}
