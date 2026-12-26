import { fmt, vibrate, setBoxState } from './utils.js';
import { triggerFlash, clearFlash } from './flash.js';
import { triggerAudio, resumeAudioCtx } from './audio.js';
import { acquireWakeLock } from './wakeLock.js';
import { C_SEQ, C_MAX_REPS, C_TOTAL, C_LABELS } from './challengeData.js';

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

let cDOM = {};

export const initChallenge = (dom) => {
  cDOM = dom;
  updateHighscoreDisplay();
  cReset();
};

export const updateHighscoreDisplay = () => {
  const el = document.getElementById('c-highscore');
  if (el) el.textContent = 'BEST: ' + Math.floor(c_highscore) + '%';
};

export const resetHighscore = () => {
  if (confirm('Are you sure you want to reset your high score?')) {
    c_highscore = 0;
    localStorage.removeItem('sallyHighscorePct');
    updateHighscoreDisplay();
  }
};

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
    c_countingDown = false;
    c_start = ts - c_elapsedOffset;
    c_raf = requestAnimationFrame(cLoop);
    vibrate([200]);
    return;
  }
  
  const secLeft = Math.ceil(left / 1000);
  setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'count', secLeft.toString(), 'GET READY');
  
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
    triggerFlash({ up:'var(--up)', down:'var(--down)', hold:'var(--hold)' }[cue.t], cue.t);
    triggerAudio(cue.t);
    vibrate(cue.t === 'up' ? [50] : cue.t === 'down' ? [50, 50] : [100]);
    
    const curr = cGetReps();
    cDOM.reps.textContent = curr + ' / ' + C_MAX_REPS;
    cUpdateDots(curr - 1);
    
    const next = C_SEQ[idx + 1];
    cDOM.next.textContent = next
      ? 'NEXT → ' + C_LABELS[next.t] + (next.d >= 8 ? ' (hold)' : '')
      : 'NEXT → FINISH';
      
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

export const cFinish = (survived) => {
  c_running = false;
  cancelAnimationFrame(c_raf);
  c_pauseTime = null;
  c_elapsedOffset = 0;
  clearFlash();
  document.getElementById('pause-overlay').classList.remove('show');
  if (survived) {
    triggerAudio('done');
    vibrate([200, 100, 200]);
    setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'up', 'DONE', `${C_MAX_REPS} Reps · Survived`);
    cDOM.cdown.style.transform = 'scaleX(0)';
  }
  
  const curr = cGetReps();
  const doneReps = survived ? C_MAX_REPS : (curr > 0 ? curr - 1 : 0);
  if (survived) c_currentPct = 100;
  
  if (c_currentPct > c_highscore) {
    c_highscore = c_currentPct;
    localStorage.setItem('sallyHighscorePct', c_highscore);
    updateHighscoreDisplay();
  }
  
  cUpdateDots(survived ? C_MAX_REPS : doneReps);
  
  document.getElementById('c-startBtn').style.display = 'inline-block';
  document.getElementById('c-startBtn').disabled = false;
  document.getElementById('c-pauseBtn').style.display = 'none';
  document.getElementById('c-deathBtn').style.display = 'none';
  document.getElementById('c-resetBtn').style.display = 'inline-block';
  
  document.getElementById('c-fin-title').textContent = survived ? 'DONE!' : 'TAPPED OUT';
  document.getElementById('c-fin-title').style.color = survived ? 'var(--up)' : 'var(--death)';
  document.getElementById('c-fin-sub').textContent = survived ? `${C_MAX_REPS} Reps · Survived` : `${doneReps} Reps · Failed`;
  
  cDOM.reps.textContent = (survived ? C_MAX_REPS : doneReps) + ' / ' + C_MAX_REPS;
  document.getElementById('c-fin-time').textContent = cDOM.elapsed.textContent;
  
  const finScore = document.getElementById('c-fin-score');
  if (finScore) finScore.textContent = survived ? C_MAX_REPS : doneReps;
  
  document.getElementById('c-fin').classList.add('show');
};

export const cStart = () => {
  if (c_running && !c_paused) return;
  
  if (c_paused) {
    c_paused = false;
    c_start = performance.now() - c_elapsedOffset;
    document.getElementById('c-pauseBtn').textContent = 'Pause';
    document.getElementById('pause-overlay').classList.remove('show');
    resumeAudioCtx();
    
    if (c_idx >= 0 && c_idx < C_SEQ.length) {
      const cue = C_SEQ[c_idx];
      const sub = (cue.t === 'up' && cue.r === 0) ? 'Get into position — arms extended' 
                : (cue.t === 'up' ? 'Push up · Rep ' + cue.r 
                : cue.t === 'down' ? 'Lower to bottom · Rep ' + cue.r 
                : 'Stay down — isometric hold');
      setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', cue.t, C_LABELS[cue.t], sub);
    }
    
    c_raf = requestAnimationFrame(cLoop);
    return;
  }
  
  c_running = true; 
  c_paused = false;
  c_elapsedOffset = 0;
  c_start = null;
  c_idx = -1;
  c_countingDown = true;
  c_countdownMs = 3000;
  
  document.getElementById('c-startBtn').style.display = 'none';
  document.getElementById('c-startBtn').disabled = true;
  document.getElementById('c-pauseBtn').textContent = 'Pause';
  document.getElementById('c-pauseBtn').style.display = 'inline-block';
  document.getElementById('c-deathBtn').style.display = 'inline-block';
  document.getElementById('c-resetBtn').style.display = 'inline-block';
  
  resumeAudioCtx();
  acquireWakeLock();
  
  c_raf = requestAnimationFrame(executeChallengeCountdown);
};

export const cPause = () => {
  if (!c_running || c_countingDown) return;
  
  if (c_paused) {
    cStart();
  } else {
    c_paused = true;
    cancelAnimationFrame(c_raf);
    c_elapsedOffset = performance.now() - c_start;
    
    setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', 'rest', 'PAUSED', 'Take a breath');
    document.getElementById('c-pauseBtn').textContent = 'Resume';
    document.getElementById('pause-overlay').classList.add('show');
    cDOM.cdown.style.transform = 'scaleX(1)';
  }
};

export const cDeath = () => {
  if (c_running && !c_countingDown) {
    cFinish(false);
  }
};

export const cReset = () => {

  c_running = false;
  clearFlash();
  c_paused = false;
  c_countingDown = false;
  if (c_raf) cancelAnimationFrame(c_raf);
  c_idx = -1;
  c_start = null;
  c_elapsedOffset = 0;
  document.getElementById('pause-overlay').classList.remove('show');
  c_currentPct = 0;

  document.getElementById('c-startBtn').style.display = 'inline-block';
  document.getElementById('c-startBtn').disabled = false;
  document.getElementById('c-pauseBtn').style.display = 'none';
  document.getElementById('c-deathBtn').style.display = 'none';
  document.getElementById('c-resetBtn').style.display = 'none';
  document.getElementById('c-fin').classList.remove('show');

  setBoxState('c-box', 'c-lbl', 'c-sub', 'c-cdown', '', 'READY', 'Press Start to begin');
  cDOM.elapsed.textContent   = '0:00';
  cDOM.remain.textContent    = fmt(C_TOTAL);
  cDOM.reps.textContent      = '0 / ' + C_MAX_REPS;
  cDOM.prog.style.width      = '0%';
  cDOM.progPct.textContent   = '0%';
  cDOM.cdown.style.transform = 'scaleX(1)';
  cDOM.next.textContent      = '\u00a0';

  cUpdateDots(-1);

  if (cDOM.seqBlocks) {
    Array.from(cDOM.seqBlocks).forEach((b) => {
      b.classList.remove('active', 'passed');
      b.style.opacity = '0.45';
    });
  }
};
