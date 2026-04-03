// ─── Utilities ────────────────────────────────────────────────────────────
const fmt = (s) => {
  s = Math.max(0, s);
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
};

const triggerFlash = (color) => {
  const f = document.getElementById('flash');
  if (!f) return;
  f.style.background = color;
  f.style.animation = 'none';
  f.offsetWidth; // reflow
  f.style.animation = 'flashOut 0.35s forwards';
};

const vibrate = (pattern) => {
  if (navigator.vibrate) {
    try { navigator.vibrate(pattern); } catch (e) {}
  }
};

// ─── Theme Management ─────────────────────────────────────────────────────
const themeToggle = document.getElementById('theme-toggle');
const THEMES = ['auto', 'light', 'dark'];
let currentTheme = localStorage.getItem('sallyTheme') || 'auto';

const THEME_ICONS = {
  auto: '🌗',
  light: '☀️',
  dark: '🌙'
};

const applyTheme = (theme) => {
  if (theme === 'auto') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
  
  if (themeToggle) {
    themeToggle.textContent = THEME_ICONS[theme];
    themeToggle.setAttribute('aria-label', `Theme: ${theme}`);
    themeToggle.setAttribute('title', `Theme: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`);
  }
  
  const darkMeta = document.querySelector('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]');
  const lightMeta = document.querySelector('meta[name="theme-color"][media="(prefers-color-scheme: light)"]');
  
  if (theme === 'dark') {
    if (darkMeta) darkMeta.removeAttribute('media');
    if (lightMeta) lightMeta.setAttribute('media', 'not all');
  } else if (theme === 'light') {
    if (lightMeta) lightMeta.removeAttribute('media');
    if (darkMeta) darkMeta.setAttribute('media', 'not all');
  } else {
    if (darkMeta) darkMeta.setAttribute('media', '(prefers-color-scheme: dark)');
    if (lightMeta) lightMeta.setAttribute('media', '(prefers-color-scheme: light)');
  }
};

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    let idx = THEMES.indexOf(currentTheme);
    idx = (idx + 1) % THEMES.length;
    currentTheme = THEMES[idx];
    localStorage.setItem('sallyTheme', currentTheme);
    applyTheme(currentTheme);
  });
}

applyTheme(currentTheme);

// ─── Audio Engine ─────────────────────────────────────────────────────────
let audioEnabled = localStorage.getItem('sallyAudioEnabled') === 'false' ? false : true;
let audioMode = localStorage.getItem('sallyAudioMode') || 'beep'; // 'beep' | 'voice'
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

const triggerAudio = (type) => {
  if (!audioEnabled) return;
  if (audioMode === 'voice' && type !== 'count') {
    speakWord(type === 'dead' ? 'pause' : type);
  } else {
    playBeep(BEEP_FREQS[type] || 440, 0.15);
  }
};

const updateAudioBtns = () => {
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

const cycleAudio = () => {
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

// ─── DOM Helpers ──────────────────────────────────────────────────────────
const setBoxState = (boxId, lblId, subId, cdownId, type, labelText, subText) => {
  const box = document.getElementById(boxId);
  const lbl = document.getElementById(lblId);
  const sub = document.getElementById(subId);
  const cdown = document.getElementById(cdownId);
  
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

// ─── Challenge cue timing data (81 BPM model, first cue at t=0) ──────────
const UP_CUES = [
  0.0, 5.9, 11.9, 17.8, 23.7, 29.6, 35.6, 41.5,       // Block 1 (8)
  53.3, 59.3, 65.2, 71.1, 77.0,                          // Block 2 (5)
  88.9, 94.8, 100.7, 106.7, 112.6,                       // Block 3 (5)
  124.4, 130.4, 136.3, 142.2, 148.1, 154.1, 160.0,       // Block 4 (12)
  165.9, 171.9, 177.8, 183.7, 189.6
];

const DOWN_CUES = [
  1.5, 7.4, 13.3, 19.3, 25.2, 31.1, 37.0, 43.0,         // Block 1 (8)
  54.8, 60.7, 66.7, 72.6, 78.5,                           // Block 2 (5)
  90.4, 96.3, 102.2, 108.1, 114.1,                        // Block 3 (5)
  125.9, 131.8, 137.8, 143.7, 149.6, 155.6, 161.5,        // Block 4 (12)
  167.4, 173.3, 179.3, 185.2, 191.1
];

const BRIDGE_HOLDS = [
  { start: 43.0,  end: 53.3,  duration: 10.3, label: 'Bridge 1'      },
  { start: 78.5,  end: 88.9,  duration: 10.4, label: 'Bridge 2'      },
  { start: 114.1, end: 124.4, duration: 10.3, label: 'Bridge 3'      },
  { start: 191.1, end: 207.4, duration: 16.3, label: 'Final Bridge'  }
];

const SONG_DURATION = 207.4; // seconds (~3:27)

// ─── Challenge sequence (derived from timing data above) ─────────────────
// Bridges replace the normal "down" phase — person goes down and holds at
// the bottom.  Coming back up after a bridge completes that rep.
// Segments: Block 1 = [0,16), Block 2 = [16,26), Block 3 = [26,36), Block 4 = [36,60)
const _buildChallengeSeq = () => {
  const bridgeStarts = new Set(BRIDGE_HOLDS.map(b => b.start));
  const bridgeDurMap = new Map(BRIDGE_HOLDS.map(b => [b.start, b.duration]));
  const r1 = (n) => +n.toFixed(1);
  const seq = [];
  let repNum = 0;
  let upIdx = 1; // up[0] consumed by initial entry below

  seq.push({ t: 'up', d: r1(DOWN_CUES[0] - UP_CUES[0]), r: 0 });

  for (let di = 0; di < DOWN_CUES.length; di++) {
    const downTime = DOWN_CUES[di];
    if (bridgeStarts.has(downTime)) {
      seq.push({ t: 'hold', d: bridgeDurMap.get(downTime) });
      if (upIdx < UP_CUES.length) {
        repNum++;
        const nextDown = di + 1 < DOWN_CUES.length ? DOWN_CUES[di + 1] : null;
        if (nextDown !== null) {
          seq.push({ t: 'up', d: r1(nextDown - UP_CUES[upIdx]), r: repNum });
        }
        upIdx++;
      }
    } else {
      repNum++;
      seq.push({ t: 'down', d: r1(UP_CUES[upIdx] - downTime), r: repNum });
      upIdx++;
      const nextDown = di + 1 < DOWN_CUES.length ? DOWN_CUES[di + 1] : null;
      if (nextDown !== null) {
        seq.push({ t: 'up', d: r1(nextDown - UP_CUES[upIdx - 1]), r: repNum });
      }
    }
  }
  return seq;
};
const C_SEQ = _buildChallengeSeq();
const C_MAX_REPS = C_SEQ.filter(c => c.t === 'up' && c.r > 0).length;
const C_TOTAL = SONG_DURATION;
const C_LABELS = { up: 'UP', down: 'DOWN', hold: 'HOLD' };
const C_SUBS   = { up: 'Arms extended — starting position', down: 'Lower to bottom', hold: 'Stay down — isometric' };

let c_running = false;
let c_paused = false;
let c_start = null;
let c_pauseTime = null;
let c_elapsedOffset = 0;
let c_raf = null;
let c_idx = -1;
let c_countdownMs = 0;
let c_countingDown = false;

let c_currentPct = 0;
let c_highscore = parseFloat(localStorage.getItem('sallyHighscorePct') || '0');
const updateHighscoreDisplay = () => {
  const el = document.getElementById('c-highscore');
  if (el) el.textContent = 'BEST: ' + Math.floor(c_highscore) + '%';
};

// DOM Cache for Challenge
const cDOM = {};

const cUpdateDots = (done) => {
  for (let i = 1; i <= C_MAX_REPS; i++) {
    const d = document.getElementById('rdot-' + i);
    if (!d) continue;
    d.className = 'rdot' + (i <= done ? ' done' : (i === done + 1 ? ' current' : ''));
  }
};

const cGetReps = () => {
  let n = 0;
  for (let i = 0; i <= c_idx; i++) { 
    if (C_SEQ[i] && C_SEQ[i].t === 'up' && C_SEQ[i].r > 0) n++; 
  }
  return n;
};

const executeChallengeCountdown = (ts) => {
  if (!c_countingDown) return;
  
  if (!c_start) c_start = ts;
  const passed = ts - c_start;
  const left = c_countdownMs - passed;
  
  if (left <= 0) {
    // End countdown, start run
    c_countingDown = false;
    c_start = ts - c_elapsedOffset;
    c_raf = requestAnimationFrame(cLoop);
    vibrate([200]);
    return;
  }
  
  const secLeft = Math.ceil(left / 1000);
  setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'count', secLeft.toString(), 'GET READY');
  
  // Audio beep per second
  const curSIdx = Math.floor(passed / 1000);
  if (curSIdx !== c_idx) {
    c_idx = curSIdx;
    triggerAudio('count');
  }
  
  const prog = 1 - ((left % 1000) / 1000);
  cDOM.cdown.style.transform = `scaleX(${prog})`;
  
  c_raf = requestAnimationFrame(executeChallengeCountdown);
};

const cLoop = (ts) => {
  if (!c_running || c_paused) return;
  
  if (c_countingDown) {
    executeChallengeCountdown(ts);
    return;
  }
  
  const elapsed = ((ts - c_start) / 1000);
  c_currentPct = Math.min(100, (elapsed / C_TOTAL) * 100);
  cDOM.elapsed.textContent = fmt(elapsed);
  cDOM.remain.textContent  = fmt(C_TOTAL - elapsed);
  cDOM.prog.style.width    = c_currentPct + '%';
  cDOM.progPct.textContent = Math.round(c_currentPct) + '%';

  let acc = 0, idx = -1, cueStart = 0;
  for (let i = 0; i < C_SEQ.length; i++) {
    if (elapsed < acc + C_SEQ[i].d) { idx = i; cueStart = acc; break; }
    acc += C_SEQ[i].d;
  }
  
  if (idx === -1) { cFinish(true); return; }

  if (idx !== c_idx) {
    c_idx = idx;
    const cue = C_SEQ[idx];
    const sub = (cue.t === 'up' && cue.r === 0) ? 'Get into position — arms extended' 
              : (cue.t === 'up' ? 'Push up · Rep ' + cue.r 
              : cue.t === 'down' ? 'Lower to bottom · Rep ' + cue.r 
              : 'Stay down — isometric hold');
              
    setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', cue.t, C_LABELS[cue.t], sub);
    triggerFlash({ up:'var(--up)', down:'var(--down)', hold:'var(--hold)' }[cue.t]);
    triggerAudio(cue.t);
    vibrate(cue.t === 'up' ? [50] : cue.t === 'down' ? [50, 50] : [100]);
    
    const done = cGetReps();
    cDOM.reps.textContent = done + ' / ' + C_MAX_REPS;
    cUpdateDots(done);
    
    const next = C_SEQ[idx + 1];
    cDOM.next.textContent = next
      ? 'NEXT → ' + C_LABELS[next.t] + (next.d >= 8 ? ' (hold)' : '')
      : 'NEXT → FINISH';
      
    // Cache the children collection
    if (!cDOM.seqBlocks) cDOM.seqBlocks = document.getElementById('c-seq').children;
    
    Array.from(cDOM.seqBlocks).forEach((b, i) => {
      b.classList.remove('active', 'passed');
      if (i < idx) b.classList.add('passed');
      if (i === idx) { 
        b.classList.add('active'); 
        b.scrollIntoView({ block:'nearest', inline:'center', behavior:'smooth' }); 
      }
    });
  }

  const prog = (elapsed - cueStart) / C_SEQ[idx].d;
  cDOM.cdown.style.transform = `scaleX(${1 - prog})`;
  c_raf = requestAnimationFrame(cLoop);
};

const cFinish = (survived) => {
  c_running = false; 
  cancelAnimationFrame(c_raf);
  c_pauseTime = null;
  c_elapsedOffset = 0;
  
  const doneReps = survived ? C_MAX_REPS : cGetReps();
  if (survived) c_currentPct = 100;
  
  if (c_currentPct > c_highscore) {
    c_highscore = c_currentPct;
    localStorage.setItem('sallyHighscorePct', c_highscore);
    updateHighscoreDisplay();
  }
  
  cUpdateDots(survived ? C_MAX_REPS : doneReps);
  
  document.getElementById('c-startBtn').disabled = false;
  document.getElementById('c-pauseBtn').style.display = 'none';
  document.getElementById('c-deathBtn').style.display = 'none';
  document.getElementById('c-resetBtn').style.display = 'inline-block';
  
  document.getElementById('c-fin-title').textContent = survived ? 'DONE!' : 'TAPPED OUT';
  document.getElementById('c-fin-title').style.color = survived ? 'var(--up)' : 'var(--down)';
  document.getElementById('c-fin-sub').textContent = survived ? `${C_MAX_REPS} Reps · Survived` : `${doneReps} Reps · Failed`;
  
  cDOM.reps.textContent = (survived ? C_MAX_REPS : doneReps) + ' / ' + C_MAX_REPS;
  document.getElementById('c-fin-time').textContent = cDOM.elapsed.textContent;
  
  const finScore = document.getElementById('c-fin-score');
  if (finScore) finScore.textContent = survived ? C_MAX_REPS : doneReps;
  
  document.getElementById('c-fin').classList.add('show');
};

const cStart = () => {
  if (c_running && !c_paused) return;
  
  if (c_paused) {
    // Resuming
    c_paused = false;
    c_start = performance.now() - c_elapsedOffset;
    document.getElementById('c-pauseBtn').textContent = 'Pause';
    try { getAudioCtx().resume(); } catch(e) {}
    c_raf = requestAnimationFrame(cLoop);
    return;
  }
  
  // New start
  c_running = true; 
  c_paused = false;
  c_elapsedOffset = 0;
  c_start = null;
  c_idx = -1;
  c_countingDown = true;
  c_countdownMs = 3000; // 3 sec prep
  
  document.getElementById('c-startBtn').disabled = true;
  document.getElementById('c-pauseBtn').textContent = 'Pause';
  document.getElementById('c-pauseBtn').style.display = 'inline-block';
  document.getElementById('c-deathBtn').style.display = 'inline-block';
  document.getElementById('c-resetBtn').style.display = 'inline-block';
  
  try { getAudioCtx().resume(); } catch(e) {}
  
  c_raf = requestAnimationFrame(executeChallengeCountdown);
};

const cPause = () => {
  if (!c_running || c_countingDown) return;
  
  if (c_paused) {
    cStart(); // Assume resume
  } else {
    c_paused = true;
    cancelAnimationFrame(c_raf);
    c_elapsedOffset = performance.now() - c_start;
    
    setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'rest', 'PAUSED', 'Take a breath');
    document.getElementById('c-pauseBtn').textContent = 'Resume';
    cDOM.cdown.style.transform = 'scaleX(1)';
  }
};

const cDeath = () => {
  if (c_running && !c_countingDown) {
    cFinish(false);
  }
};

const cReset = () => {
  if (c_running && !c_paused && confirm("Are you sure you want to stop? (No best progress will be saved)")) {
    c_running = false; 
    c_paused = false;
    c_countingDown = false;
    cancelAnimationFrame(c_raf); 
    c_idx = -1; 
    c_start = null;
    document.getElementById('c-startBtn').disabled = false;
    document.getElementById('c-pauseBtn').style.display = 'none';
    document.getElementById('c-deathBtn').style.display = 'none';
    document.getElementById('c-resetBtn').style.display = 'none';
    cUpdateDots(0);
    setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'rest', 'READY', 'Bring Sally Up');
    cDOM.reps.textContent = '0 / ' + C_MAX_REPS;
    cDOM.elapsed.textContent = '0:00';
    cDOM.remain.textContent = fmt(C_TOTAL);
    cDOM.prog.style.width = '0%';
    cDOM.progPct.textContent = '0%';
    c_currentPct = 0;
    return;
  }
  
  if (c_running && !c_paused) return; // cancelled confirm
  
  c_running = false; 
  c_paused = false;
  c_countingDown = false;
  cancelAnimationFrame(c_raf); 
  c_idx = -1; 
  c_start = null;
  c_elapsedOffset = 0;
  
  document.getElementById('c-startBtn').disabled = false;
  document.getElementById('c-pauseBtn').style.display = 'none';
  document.getElementById('c-resetBtn').style.display = 'none';
  
  setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', '', 'READY', 'Press Start to begin');
  cDOM.elapsed.textContent = '0:00';
  cDOM.remain.textContent  = fmt(C_TOTAL);
  cDOM.reps.textContent    = '0 / ' + C_MAX_REPS;
  cDOM.prog.style.width    = '0%';
  cDOM.progPct.textContent = '0%';
  cDOM.cdown.style.transform = 'scaleX(1)';
  cDOM.next.textContent    = '\u00a0';
  
  cUpdateDots(0);
  
  if (cDOM.seqBlocks) {
    Array.from(cDOM.seqBlocks).forEach((b) => {
      b.classList.remove('active', 'passed');
      b.style.opacity = '0.45';
    });
  }
};


// ─── Training drills ──────────────────────────────────────────────────────
const DRILLS = [
  {
    id: 'iso', title: 'Isometric Hold', diff: 2,
    desc: 'Hold bottom position for set durations. Directly trains the hardest parts of the song.',
    defaults: { sets: 4, holdSec: 10, restSec: 20 },
    fields: [
      { key:'sets',    label:'Sets',                 min:2,  max:10, step:1 },
      { key:'holdSec', label:'Hold Duration (sec)',   min:5,  max:30, step:5 },
      { key:'restSec', label:'Rest Between Sets (sec)', min:10, max:60, step:5 }
    ],
    build: (cfg) => {
      const seq = [];
      for (let i = 0; i < cfg.sets; i++) {
        seq.push({ t:'hold', d:cfg.holdSec, lbl:'HOLD', sub:`Isometric — stay at bottom · Set ${i+1}/${cfg.sets}`, sn:i+1 });
        if (i < cfg.sets - 1)
          seq.push({ t:'rest', d:cfg.restSec, lbl:'REST', sub:'Recover — breathe', sn:null });
      }
      return seq;
    }
  },
  {
    id: 'dead', title: 'Dead-Stop', diff: 2,
    desc: 'Full pause at bottom, release tension, press from zero. Builds raw strength.',
    defaults: { sets: 4, reps: 8, pauseSec: 2, restSec: 60 },
    fields: [
      { key:'sets',     label:'Sets',                   min:2,  max:8,   step:1 },
      { key:'reps',     label:'Reps per Set',            min:4,  max:20,  step:2 },
      { key:'pauseSec', label:'Bottom Pause (sec)',       min:1,  max:5,   step:1 },
      { key:'restSec',  label:'Rest Between Sets (sec)',  min:30, max:120, step:10 }
    ],
    build: (cfg) => {
      const seq = [];
      for (let i = 0; i < cfg.sets; i++) {
        for (let r = 0; r < cfg.reps; r++) {
          seq.push({ t:'dead', d:cfg.pauseSec, lbl:'PAUSE', sub:`Release tension · Rep ${r+1}/${cfg.reps}`, sn:i+1 });
          seq.push({ t:'up',   d:1.2,          lbl:'UP',    sub:'Press from dead stop', sn:i+1 });
          if (r < cfg.reps - 1)
            seq.push({ t:'down', d:1.5, lbl:'DOWN', sub:'Lower with control', sn:i+1 });
        }
        if (i < cfg.sets - 1)
          seq.push({ t:'rest', d:cfg.restSec, lbl:'REST', sub:`Set ${i+1} done — recover`, sn:null });
      }
      return seq;
    }
  },
  {
    id: 'endure', title: 'Endurance Sets', diff: 1,
    desc: 'High-rep sets with short rest. Trains cumulative fatigue resistance.',
    defaults: { sets: 3, reps: 20, restSec: 45 },
    fields: [
      { key:'sets',   label:'Sets',                  min:2,  max:6,  step:1  },
      { key:'reps',   label:'Reps per Set',           min:10, max:30, step:5  },
      { key:'restSec',label:'Rest Between Sets (sec)', min:20, max:90, step:10 }
    ],
    build: (cfg) => {
      const seq = [];
      for (let i = 0; i < cfg.sets; i++) {
        for (let r = 0; r < cfg.reps; r++) {
          seq.push({ t:'down', d:1.5, lbl:'DOWN', sub:`Rep ${r+1}/${cfg.reps} · Set ${i+1}`, sn:i+1 });
          seq.push({ t:'up',   d:1.2, lbl:'UP',   sub:'Drive up', sn:i+1 });
        }
        if (i < cfg.sets - 1)
          seq.push({ t:'rest', d:cfg.restSec, lbl:'REST', sub:`Set ${i+1} done`, sn:null });
      }
      return seq;
    }
  },
  {
    id: 'ramp', title: 'Ramp Protocol', diff: 3,
    desc: 'Practice actual Sally segments. Add one segment per session until you own the full song.',
    defaults: { segment: 1 },
    fields: [
      { key:'segment', label:'Segments (1–4)', min:1, max:4, step:1 }
    ],
    build: (cfg) => {
      const seg1 = C_SEQ.slice(0,  16); // Block 1: 8 pairs + bridge hold (16 entries)
      const seg2 = C_SEQ.slice(16, 26); // Block 2: 5 pairs + bridge hold (10 entries)
      const seg3 = C_SEQ.slice(26, 36); // Block 3: 5 pairs + bridge hold (10 entries)
      const seg4 = C_SEQ.slice(36);     // Block 4: 12 pairs + final bridge (24 entries)
      const segs = [seg1, seg2, seg3, seg4];
      const result = [];
      
      for (let s = 0; s < cfg.segment; s++) {
        segs[s].forEach((c) => {
          result.push({ 
            t: c.t, 
            d: c.d, 
            lbl: C_LABELS[c.t] || c.t.toUpperCase(), 
            sub: (C_SUBS[c.t] || '') + (c.r ? ` · Rep ${c.r}` : ''), 
            sn: s + 1 
          });
        });
        if (s < cfg.segment - 1)
          result.push({ t:'rest', d:15, lbl:'REST', sub:'Segment break — 15s', sn:null });
      }
      return result;
    }
  }
];

// Training state
let t_drill  = 'iso';
let t_config = {};
let t_seq    = [];
let t_total  = 0;

let t_running = false;
let t_paused = false;
let t_start = null;
let t_pauseTime = null;
let t_elapsedOffset = 0;
let t_raf = null;
let t_idx = -1;
let t_countdownMs = 0;
let t_countingDown = false;

// DOM Cache for Training
const tDOM = {};

const getDrillDef = () => DRILLS.find(d => d.id === t_drill);

const parseSavedConfig = () => {
  try {
    const saved = localStorage.getItem('sallyTrainerConfig');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {}
  return {};
};

const saveConfig = () => {
  try {
    const saved = parseSavedConfig();
    saved[t_drill] = t_config;
    localStorage.setItem('sallyTrainerConfig', JSON.stringify(saved));
  } catch(e) {}
};

const selectDrill = (id) => {
  t_drill = id;
  document.querySelectorAll('.dcard').forEach(c => c.classList.remove('sel'));
  document.getElementById('dc-' + id).classList.add('sel');
  renderConfig();
};

const renderConfig = () => {
  const def = getDrillDef();
  
  // Load from options or defaults
  const savedAll = parseSavedConfig();
  t_config = { ...def.defaults, ...(savedAll[def.id] || {}) };
  
  document.getElementById('cfg-title').textContent = def.title + ' · Settings';

  const rows = document.getElementById('cfg-rows');
  rows.innerHTML = '';

  def.fields.forEach((f) => {
    const row = document.createElement('div');
    row.className = 'cfg-row';

    const lbl = document.createElement('span');
    lbl.className = 'cfg-lbl';
    lbl.textContent = f.label;

    const val = document.createElement('span');
    val.className = 'cfg-val';
    val.id = 'cfgv-' + f.key;
    val.textContent = t_config[f.key];

    const btnM = document.createElement('button');
    btnM.className = 'step-btn';
    btnM.textContent = '−';
    btnM.setAttribute('aria-label', `Decrease ${f.label}`);
    btnM.addEventListener('click', () => stepCfg(f.key, -f.step, f.min, f.max));

    const btnP = document.createElement('button');
    btnP.className = 'step-btn';
    btnP.textContent = '+';
    btnP.setAttribute('aria-label', `Increase ${f.label}`);
    btnP.addEventListener('click', () => stepCfg(f.key, f.step, f.min, f.max));

    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    stepper.appendChild(btnM);
    stepper.appendChild(val);
    stepper.appendChild(btnP);

    row.appendChild(lbl);
    row.appendChild(stepper);
    rows.appendChild(row);
  });

  tHardReset();
  tShowPreview();
};

const stepCfg = (key, delta, min, max) => {
  if (t_running && !t_paused) return;
  t_config[key] = Math.min(max, Math.max(min, (t_config[key] || 0) + delta));
  document.getElementById('cfgv-' + key).textContent = t_config[key];
  saveConfig();
  tHardReset();
  tShowPreview();
};

const countSets = (seq) => {
  const s = new Set();
  seq.forEach(c => { if (c.sn) s.add(c.sn); });
  return s.size;
};

const buildSeqTrack = (seq, trackId) => {
  const track = document.getElementById(trackId);
  track.innerHTML = '';
  seq.forEach((cue, i) => {
    const b = document.createElement('div');
    b.className = 'sblk t-' + cue.t;
    b.id = trackId + '-' + i;
    b.textContent = cue.t.substring(0, 3).toUpperCase();
    b.style.width = Math.max(26, cue.d * 6) + 'px';
    track.appendChild(b);
  });
};

const buildPips = (n) => {
  const row = document.getElementById('t-pips');
  row.innerHTML = '';
  for (let i = 1; i <= n; i++) {
    const p = document.createElement('div');
    p.className = 'pip';
    p.id = 'pip-' + i;
    row.appendChild(p);
  }
};

const updatePips = (cur, total) => {
  for (let i = 1; i <= total; i++) {
    const p = document.getElementById('pip-' + i);
    if (!p) continue;
    p.className = 'pip' + (i < cur ? ' done' : (i === cur ? ' active' : ''));
  }
};

const getCurrentSet = () => {
  for (let i = t_idx; i >= 0; i--) { 
    if (t_seq[i] && t_seq[i].sn) return t_seq[i].sn; 
  }
  return 0;
};

const tShowPreview = () => {
  const seq = getDrillDef().build(t_config);
  buildSeqTrack(seq, 't-seq');
  t_total = seq.reduce((s, c) => s + c.d, 0);
  const sets  = countSets(seq);
  
  buildPips(sets);
  tDOM.sets.textContent   = '0 / ' + sets;
  tDOM.remain.textContent = fmt(t_total);
  
  tDOM.seqBlocks = document.getElementById('t-seq').children;
  Array.from(tDOM.seqBlocks).forEach(b => {
    b.classList.remove('active', 'passed');
    b.style.opacity = '0.45';
  });
};

const tHardReset = () => {
  t_running = false; 
  t_paused = false;
  t_countingDown = false;
  cancelAnimationFrame(t_raf); 
  t_idx = -1; 
  t_start = null; 
  t_seq = [];
  t_total = 0;
  t_elapsedOffset = 0;
  
  document.getElementById('t-startBtn').disabled = false;
  document.getElementById('t-pauseBtn').style.display = 'none';
  document.getElementById('t-resetBtn').style.display = 'none';
  
  setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', '', 'READY', 'Configure and press Start');
  tDOM.elapsed.textContent  = '0:00';
  tDOM.prog.style.width     = '0%';
  tDOM.progPct.textContent  = '0%';
  tDOM.cdown.style.transform = 'scaleX(1)';
  tDOM.next.textContent     = '\u00a0';
};

const tReset = () => {
  if (t_running && !t_paused && confirm("Are you sure you want to end this drill?")) {
    tFinish(false);
    return;
  }
  tHardReset();
  if (Object.keys(t_config).length) tShowPreview();
};

const executeTrainingCountdown = (ts) => {
  if (!t_countingDown) return;
  
  if (!t_start) t_start = ts;
  const passed = ts - t_start;
  const left = t_countdownMs - passed;
  
  if (left <= 0) {
    // End countdown, start run
    t_countingDown = false;
    t_start = ts - t_elapsedOffset;
    t_raf = requestAnimationFrame(tLoop);
    vibrate([200]);
    return;
  }
  
  const secLeft = Math.ceil(left / 1000);
  setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', 'count', secLeft.toString(), 'GET READY');
  
  // Audio beep per second
  const curSIdx = Math.floor(passed / 1000);
  if (curSIdx !== t_idx) {
    t_idx = curSIdx;
    triggerAudio('count');
  }
  
  const prog = 1 - ((left % 1000) / 1000);
  tDOM.cdown.style.transform = `scaleX(${prog})`;
  
  t_raf = requestAnimationFrame(executeTrainingCountdown);
};

const tLoop = (ts) => {
  if (!t_running || t_paused) return;
  
  if (t_countingDown) {
    executeTrainingCountdown(ts);
    return;
  }
  
  const elapsed = (ts - t_start) / 1000;
  const progPct = Math.min(100, (elapsed / t_total) * 100);

  tDOM.elapsed.textContent  = fmt(elapsed);
  tDOM.remain.textContent   = fmt(t_total - elapsed);
  tDOM.prog.style.width     = progPct + '%';
  tDOM.progPct.textContent  = Math.round(progPct) + '%';

  let acc = 0, idx = -1, cueStart = 0;
  for (let i = 0; i < t_seq.length; i++) {
    if (elapsed < acc + t_seq[i].d) { idx = i; cueStart = acc; break; }
    acc += t_seq[i].d;
  }
  
  if (idx === -1) { tFinish(true); return; }

  if (idx !== t_idx) {
    t_idx = idx;
    const cue = t_seq[idx];
    setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', cue.t, cue.lbl, cue.sub);
    triggerFlash({ up:'var(--up)', down:'var(--down)', hold:'var(--hold)', dead:'var(--dead)', rest:'var(--rest)' }[cue.t] || 'var(--muted)');
    triggerAudio(cue.t);
    vibrate(cue.t === 'up' ? [50] : cue.t === 'down' ? [50, 50] : [100]);
    
    const curSet   = getCurrentSet();
    const totalSets = countSets(t_seq);
    tDOM.sets.textContent = (curSet || '-') + ' / ' + totalSets;
    updatePips(curSet, totalSets);
    
    const next = t_seq[idx + 1];
    tDOM.next.textContent = next ? 'NEXT → ' + next.lbl : 'NEXT → FINISH';
    
    if (!tDOM.seqBlocks) tDOM.seqBlocks = document.getElementById('t-seq').children;
    Array.from(tDOM.seqBlocks).forEach((b, i) => {
      b.classList.remove('active', 'passed');
      if (i < idx) b.classList.add('passed');
      if (i === idx) { 
        b.classList.add('active'); 
        b.scrollIntoView({ block:'nearest', inline:'center', behavior:'smooth' }); 
      }
    });
  }

  const prog = (elapsed - cueStart) / t_seq[idx].d;
  tDOM.cdown.style.transform = `scaleX(${1 - prog})`;
  t_raf = requestAnimationFrame(tLoop);
};

const tFinish = (completed) => {
  t_running = false; 
  cancelAnimationFrame(t_raf);
  t_pauseTime = null;
  t_elapsedOffset = 0;
  
  const sets  = countSets(t_seq);
  document.getElementById('t-startBtn').disabled = false;
  document.getElementById('t-pauseBtn').style.display = 'none';
  document.getElementById('t-resetBtn').style.display = 'none';
  
  document.getElementById('t-fin-title').textContent = completed ? 'DRILL DONE' : 'DRILL ABORTED';
  document.getElementById('t-fin-title').style.color = completed ? 'var(--hold)' : 'var(--down)';
  
  document.getElementById('t-fin-sub').textContent   = t_drill.toUpperCase() + ' — ' + (completed ? sets + ' sets' : 'Incomplete');
  document.getElementById('t-fin-sets').textContent  = completed ? sets : (getCurrentSet() || 0);
  document.getElementById('t-fin-time').textContent  = tDOM.elapsed.textContent;
  
  document.getElementById('t-fin').classList.add('show');
};

const tStart = () => {
  if (t_running && !t_paused) return;
  
  if (t_paused) {
    // Resuming
    t_paused = false;
    t_start = performance.now() - t_elapsedOffset;
    document.getElementById('t-pauseBtn').textContent = 'Pause';
    try { getAudioCtx().resume(); } catch(e) {}
    t_raf = requestAnimationFrame(tLoop);
    return;
  }
  
  // New start
  t_seq = getDrillDef().build(t_config);
  t_total = t_seq.reduce((s, c) => s + c.d, 0);
  if (!t_seq.length) return;
  
  t_running = true; 
  t_paused = false;
  t_start = null; 
  t_idx = -1;
  t_elapsedOffset = 0;
  t_countingDown = true;
  t_countdownMs = 3000;
  
  document.getElementById('t-startBtn').disabled = true;
  document.getElementById('t-pauseBtn').textContent = 'Pause';
  document.getElementById('t-pauseBtn').style.display = 'inline-block';
  document.getElementById('t-resetBtn').style.display = 'inline-block';
  
  try { getAudioCtx().resume(); } catch(e) {}
  
  const sets = countSets(t_seq);
  buildSeqTrack(t_seq, 't-seq');
  buildPips(sets);
  tDOM.sets.textContent = '0 / ' + sets;
  t_raf = requestAnimationFrame(executeTrainingCountdown);
};

const tPause = () => {
  if (!t_running || t_countingDown) return;
  
  if (t_paused) {
    tStart(); // Assume resume
  } else {
    t_paused = true;
    cancelAnimationFrame(t_raf);
    t_elapsedOffset = performance.now() - t_start;
    
    setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', 'rest', 'PAUSED', 'Take a breath');
    document.getElementById('t-pauseBtn').textContent = 'Resume';
    tDOM.cdown.style.transform = 'scaleX(1)';
  }
};


// ─── Init ─────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Setup cache
  cDOM.elapsed = document.getElementById('c-elapsed');
  cDOM.remain = document.getElementById('c-remain');
  cDOM.prog = document.getElementById('c-prog');
  cDOM.progPct = document.getElementById('c-prog-pct');
  cDOM.reps = document.getElementById('c-reps');
  cDOM.next = document.getElementById('c-next');
  cDOM.cdown = document.getElementById('c-cdown');
  
  tDOM.elapsed = document.getElementById('t-elapsed');
  tDOM.remain = document.getElementById('t-remain');
  tDOM.prog = document.getElementById('t-prog');
  tDOM.progPct = document.getElementById('t-prog-pct');
  tDOM.sets = document.getElementById('t-sets');
  tDOM.next = document.getElementById('t-next');
  tDOM.cdown = document.getElementById('t-cdown');

  // Build Challenge seq track and rep dots once
  const cDotsRow = document.getElementById('c-dots');
  for (let i = 1; i <= C_MAX_REPS; i++) {
    const d = document.createElement('div');
    d.className = 'rdot';
    d.id = 'rdot-' + i;
    cDotsRow.appendChild(d);
  }

  const cTrack = document.getElementById('c-seq');
  C_SEQ.forEach((cue, i) => {
    const b = document.createElement('div');
    b.className = 'sblk t-' + cue.t;
    b.id = 'cs-' + i;
    b.textContent = cue.t.substring(0, 3).toUpperCase();
    b.style.width = Math.max(26, cue.d * 8) + 'px';
    cTrack.appendChild(b);
  });

  // Build drill cards
  const grid = document.getElementById('drillGrid');
  DRILLS.forEach((dr) => {
    const card = document.createElement('div');
    card.className = 'dcard' + (dr.id === 'iso' ? ' sel' : '');
    card.id = 'dc-' + dr.id;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    
    const colors = { iso:'var(--hold)', dead:'var(--dead)', endure:'var(--up)', ramp:'var(--hold)' };
    card.innerHTML =
      `<div class="dcard-title" style="color:${colors[dr.id]||'var(--text)'}">${dr.title}</div>
       <div class="dcard-desc">${dr.desc}</div>
       <span class="diff diff-${dr.diff}">${['','Easy','Medium','Hard'][dr.diff]}</span>`;
       
    card.addEventListener('click', () => selectDrill(dr.id));
    card.addEventListener('keydown', (e) => { 
      if (e.key === 'Enter' || e.key === ' ') selectDrill(dr.id); 
    });
    grid.appendChild(card);
  });

  // Wiring audio
  document.getElementById('c-audioBtn').addEventListener('click', cycleAudio);
  document.getElementById('t-audioBtn').addEventListener('click', cycleAudio);

  // Challenge Control wiring
  document.getElementById('c-startBtn').addEventListener('click', cStart);
  document.getElementById('c-pauseBtn').addEventListener('click', cPause);
  document.getElementById('c-deathBtn').addEventListener('click', cDeath);
  document.getElementById('c-resetBtn').addEventListener('click', cReset);

  // Training Control wiring
  document.getElementById('t-startBtn').addEventListener('click', tStart);
  document.getElementById('t-pauseBtn').addEventListener('click', tPause);
  document.getElementById('t-resetBtn').addEventListener('click', tReset);

  // Finish overlay closes
  document.getElementById('c-fin-again').addEventListener('click', () => { cReset(); document.getElementById('c-fin').classList.remove('show'); });
  document.getElementById('c-fin-close').addEventListener('click', () => document.getElementById('c-fin').classList.remove('show'));
  document.getElementById('t-fin-again').addEventListener('click', () => { tReset(); document.getElementById('t-fin').classList.remove('show'); });
  document.getElementById('t-fin-close').addEventListener('click', () => document.getElementById('t-fin').classList.remove('show'));

  // Tab switching ARIA implementation
  const tabs = document.querySelectorAll('[role="tab"]');
  const panels = document.querySelectorAll('[role="tabpanel"]');
  
  updateHighscoreDisplay();

  const switchTab = (idToActivate) => {
    tabs.forEach(t => t.setAttribute('aria-selected', 'false'));
    panels.forEach(p => p.classList.remove('active'));
    
    document.getElementById(`tb-${idToActivate}`).setAttribute('aria-selected', 'true');
    document.getElementById(`panel-${idToActivate}`).classList.add('active');
  };

  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const mode = e.currentTarget.id.replace('tb-', '');
      switchTab(mode);
    });
  });

  // initial load
  updateAudioBtns();
  cReset();
  selectDrill('iso');
  // Service Worker Registration
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => console.log('[Service Worker] Registered', reg.scope))
        .catch((err) => console.log('[Service Worker] Registration failed', err));
    });
  }
});
