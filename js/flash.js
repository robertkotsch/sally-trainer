/**
 * Full-screen colour flash for workout cues.
 */
const FLASH_DURATION_MS = 500;
const BODY_FLASH_CLASSES = ['flash-up', 'flash-down', 'flash-hold', 'flash-dead', 'flash-rest'];

export const triggerFlash = (color, type) => {
  const f = document.getElementById('flash');
  const sf = document.getElementById('shift-flash');
  if (!f) return;

  // Clear any inline opacity so the animation forwards fill takes control
  f.style.opacity = '';
  f.style.background = color;
  f.style.animation = 'none';
  f.offsetWidth; // force reflow
  f.style.animation = `flashOut ${FLASH_DURATION_MS}ms forwards`;
  
  if (sf) {
    sf.style.opacity = '';
    sf.style.animation = 'none';
    sf.offsetWidth; // force reflow
    sf.style.animation = `shiftFlashOut 300ms ease-out forwards`;
  }

  // Body background instant change
  document.body.classList.remove(...BODY_FLASH_CLASSES);
  if (type) document.body.classList.add('flash-' + type);
};

export const clearFlash = () => {
  const f = document.getElementById('flash');
  const sf = document.getElementById('shift-flash');
  if (f) {
    f.style.animation = 'none';
    f.style.opacity = '0';
  }
  if (sf) {
    sf.style.animation = 'none';
    sf.style.opacity = '0';
  }
  document.body.classList.remove(...BODY_FLASH_CLASSES);
};
