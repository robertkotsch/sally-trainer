/**
 * Audio cue engine.
 */
let audioEnabled = localStorage.getItem('sallyAudioEnabled') === 'false' ? false : true;
let audioMode = localStorage.getItem('sallyAudioMode') || 'beep'; 
let audioCtx = null;

const getAudioCtx = () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
};

// Close AudioContext when page unloads
window.addEventListener('pagehide', () => {
  if (audioCtx) {
    audioCtx.close();
  }
});

const playBeep = (freq, duration, vol) => {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol || 0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch(e) {}
};

let _lastSpoken = '';
let _speakTimer = null;

const speakWord = (word) => {
  if (!window.speechSynthesis) return;
  try {
    // Debounce: ignore duplicate calls within 300ms
    if (word === _lastSpoken) return;
    _lastSpoken = word;
    clearTimeout(_speakTimer);
    _speakTimer = setTimeout(() => { _lastSpoken = ''; }, 300);
    
    const utt = new SpeechSynthesisUtterance(word);
    utt.rate  = 1.2;
    utt.pitch = word === 'up' ? 1.5 : word === 'down' ? 0.6 : 1.0;
    utt.volume = 1.0;
    window.speechSynthesis.speak(utt);
  } catch(e) {}
};

const BEEP_FREQS = { up: 880, down: 220, hold: 440, dead: 330, rest: 200, count: 660 };

export const triggerAudio = (type) => {
  if (!audioEnabled) return;
  if (audioMode === 'voice' && type !== 'count') {
    speakWord(type === 'dead' ? 'pause' : type);
  } else {
    playBeep(BEEP_FREQS[type] || 440, 0.15);
  }
};

export const updateAudioBtns = () => {
  const icon = audioEnabled ? (audioMode === 'voice' ? '🗣️' : '🔊') : '🔇';
  const label = audioEnabled ? (audioMode === 'voice' ? 'Voice mode on' : 'Beep mode on') : 'Audio off';
  
  const ca = document.getElementById('c-audioBtn');
  const ta = document.getElementById('t-audioBtn');
  
  if (ca) {
    ca.textContent = icon;
    ca.setAttribute('aria-label', label);
  }
  if (ta) {
    ta.textContent = icon;
    ta.setAttribute('aria-label', label);
  }
};

export const cycleAudio = () => {
  if (!audioEnabled) {
    audioEnabled = true;
    audioMode = 'beep';
    try { getAudioCtx().resume(); } catch(e) {}
  } else if (audioMode === 'beep') {
    audioMode = 'voice';
  } else {
    audioEnabled = false;
  }
  updateAudioBtns();
  localStorage.setItem('sallyAudioEnabled', audioEnabled);
  localStorage.setItem('sallyAudioMode', audioMode);
};

export const resumeAudioCtx = () => {
  try { getAudioCtx().resume(); } catch(e) {}
};
