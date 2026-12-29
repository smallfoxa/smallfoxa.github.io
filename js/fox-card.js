// 🎴 Отрисовка одной лисьей карточки — общая для страницы OBS (/cards) и вкладки «Картки» в панели
window.FoxCard = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Украшение на верхней кромке: сапфир, аметист, корона (assets/cards/orn-*.svg).
  // У міфічної и божественної его нет: там за край карточки выходит сама лисичка
  const POPS = ['mythic', 'divine'];
  // Вторая божественная — богиня смерти: серебро и призрачный огонь вместо золота
  const SKINS = { 162: 'death' };
  const skin = card => SKINS[card && card.id] || '';
  const extras = r => r === 'common' ? '' : `<div class="fc-aura"></div>${POPS.includes(r) ? '' : `<img class="fc-orn" src="/assets/cards/orn-${esc(r)}.svg?v=1" alt="">`}`;
  function front(card, { count = 1 } = {}) {
    return `
      <div class="fox-card ${esc(card.rarity)} ${skin(card)}">
        ${extras(card.rarity)}
        <div class="fc-art"><img src="${esc(card.image)}" alt="" onerror="this.classList.add('fc-missing')"><div class="fc-shine"></div></div>
        <div class="fc-num">№${esc(card.id)}</div>
        <div class="fc-stars">${'★'.repeat(card.stars)}</div>
        <div class="fc-plate">
          <div class="fc-name ${card.name.length > 20 ? 'long xlong xxlong' : card.name.length > 17 ? 'long xlong' : card.name.length > 14 ? 'long' : ''}">${esc(card.name)}</div>
          <div class="fc-rarity">${esc(card.rarityName)}</div>
        </div>
        ${count > 1 ? `<div class="fc-count">×${count}</div>` : ''}
      </div>`;
  }

  function locked(card) {
    return `
      <div class="fox-card locked${POPS.includes(card.rarity) ? ` ${card.rarity} ${skin(card)}` : ''}">
        <div class="fc-art"><div class="fc-q">?</div></div>
        <div class="fc-num">№${esc(card.id)}</div>
      </div>`;
  }

  // Рубашка — тоже арт с картой глубины; если картинки нет, видна запасная рисованная лисичка
  const BACK = { image: '/assets/cards/back.jpg', rarity: 'back' };

  function back() {
    return `
      <div class="fox-back">
        <svg viewBox="0 0 200 180" stroke="#5A1747" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
          <path d="M34 92 L28 14 L84 46 Z" fill="#FFB3D6"/><path d="M166 92 L172 14 L116 46 Z" fill="#FFB3D6"/>
          <path d="M44 70 L40 34 L66 50 Z" fill="#fff" stroke="none"/><path d="M156 70 L160 34 L134 50 Z" fill="#fff" stroke="none"/>
          <path d="M100 38 C150 38 178 72 178 104 C178 140 140 168 100 168 C60 168 22 140 22 104 C22 72 50 38 100 38 Z" fill="#FFC6E0"/>
          <path d="M22 108 C50 100 78 116 100 142 C122 116 150 100 178 108 C174 142 138 168 100 168 C62 168 26 142 22 108 Z" fill="#fff" stroke="none"/>
          <path d="M58 100 Q70 88 82 100 M118 100 Q130 88 142 100" fill="none"/>
          <path d="M100 146 C88 137 91 127 100 132 C109 127 112 137 100 146 Z" fill="#E0218A" stroke-width="4"/>
        </svg>
        <img src="${BACK.image}" alt="" onerror="this.remove()">
        <b>SMALLFOXA</b>
      </div>`;
  }

  return { front, locked, back, BACK, esc, skin };
})();
