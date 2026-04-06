/**
 * Time formatting: seconds to M:SS
 * @param {number} s 
 * @returns {string}
 */
export const fmt = (s) => {
  s = Math.max(0, s);
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
};

/**
 * Device vibration wrapper
 * @param {number[]} pattern 
 */
export const vibrate = (pattern) => {
  if (navigator.vibrate) {
    try { navigator.vibrate(pattern); } catch (e) {}
  }
};

/**
 * Standardised DOM update for command boxes.
 */
export const setBoxState = (boxId, lblId, subId, cdownId, type, labelText, subText) => {
  const box = document.getElementById(boxId);
  const lbl = document.getElementById(lblId);
  const sub = document.getElementById(subId);
  const cdown = document.getElementById(cdownId);
  
  if (!box || !lbl || !sub || !cdown) return;

  box.className = 'cmd-box' + (type ? ' s-' + type : '');
  lbl.textContent = labelText;
  sub.textContent = subText;
  
  const colors = { 
    up: 'var(--up)', 
    down: 'var(--down)', 
    hold: 'var(--hold)', 
    dead: 'var(--dead)', 
    rest: 'var(--rest)',
    count: 'var(--muted2)'
  };
  cdown.style.background = colors[type] || 'var(--muted)';
};
