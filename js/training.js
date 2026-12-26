import { fmt, vibrate, setBoxState } from './utils.js';
import { triggerFlash, clearFlash } from './flash.js';
import { triggerAudio, resumeAudioCtx } from './audio.js';
import { DRILLS } from './drills.js';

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

let tDOM = {};

export const initTraining = (dom) => {
  tDOM = dom;
  selectDrill('iso');
  tHardReset();
};

const getDrillDef = () => DRILLS.find(d => d.id === t_drill);

const parseSavedConfig = () => {
  try {
    const saved = localStorage.getItem('sallyTrainerConfig');
    if (saved) return JSON.parse(saved);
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

export const selectDrill = (id) => {
  t_drill = id;
  document.querySelectorAll('.dcard').forEach(c => c.classList.remove('sel'));
  const el = document.getElementById('dc-' + id);
  if (el) el.classList.add('sel');
  renderConfig();
};

const renderConfig = () => {
  const def = getDrillDef();
  const savedAll = parseSavedConfig();
  t_config = { ...def.defaults, ...(savedAll[def.id] || {}) };
  
  const titleEl = document.getElementById('cfg-title');
  if (titleEl) titleEl.textContent = def.title + ' · Settings';

  const rows = document.getElementById('cfg-rows');
  if (rows) {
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
      btnM.addEventListener('click', () => stepCfg(f.key, -f.step, f.min, f.max));
      const btnP = document.createElement('button');
      btnP.className = 'step-btn';
      btnP.textContent = '+';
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
  }

  tHardReset();
  tShowPreview();
};

const stepCfg = (key, delta, min, max) => {
  if (t_running && !t_paused) return;
  t_config[key] = Math.min(max, Math.max(min, (t_config[key] || 0) + delta));
  const valEl = document.getElementById('cfgv-' + key);
  if (valEl) valEl.textContent = t_config[key];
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
  if (!track) return;
  track.innerHTML = '';
  seq.forEach((cue, i) => {
    const b = document.createElement('div');
    b.className = 'sblk t-' + cue.t;
    b.id = trackId + '-' + i;
    b.textContent = cue.t === 'down' ? 'DWN' : cue.t === 'hold' ? 'HLD' : cue.t === 'rest' ? 'RST' : cue.t === 'dead' ? 'STP' : 'UP';
    b.style.width = Math.max(24, cue.d * 12) + 'px';
    track.appendChild(b);
  });
};

const buildPips = (n) => {
  const row = document.getElementById('t-pips');
  if (!row) return;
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
  
  const trackEl = document.getElementById('t-seq');
  if (trackEl) {
    tDOM.seqBlocks = trackEl.children;
    Array.from(tDOM.seqBlocks).forEach(b => {
      b.classList.remove('active', 'passed');
      b.style.opacity = '0.45';
    });
  }
};

const tHardReset = () => {
  t_running = false;
  t_paused = false;
  t_countingDown = false;
  if (t_raf) cancelAnimationFrame(t_raf);
  t_idx = -1;
  t_start = null;
  t_seq = [];
  t_total = 0;
  t_elapsedOffset = 0;
  clearFlash();
  document.getElementById('pause-overlay').classList.remove('show');
  
  document.getElementById('t-startBtn').style.display = 'inline-block';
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

export const tReset = () => {
  tHardReset();
  if (Object.keys(t_config).length) tShowPreview();
};

const executeTrainingCountdown = (ts) => {
  if (!t_countingDown) return;
  if (!t_start) t_start = ts;
  const passed = ts - t_start;
  const left = t_countdownMs - passed;
  if (left <= 0) {
    t_countingDown = false;
    t_start = ts - t_elapsedOffset;
    t_raf = requestAnimationFrame(tLoop);
    vibrate([200]);
    return;
  }
  const secLeft = Math.ceil(left / 1000);
  setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', 'count', secLeft.toString(), 'GET READY');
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
    triggerFlash({ up:'var(--up)', down:'var(--down)', hold:'var(--hold)', dead:'var(--dead)', rest:'var(--rest)' }[cue.t] || 'var(--muted)', cue.t);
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

export const tFinish = (completed) => {
  t_running = false;
  cancelAnimationFrame(t_raf);
  t_pauseTime = null;
  t_elapsedOffset = 0;
  clearFlash();
  document.getElementById('pause-overlay').classList.remove('show');
  const sets  = countSets(t_seq);
  if (completed) {
    triggerAudio('done');
    vibrate([200, 100, 200]);
    setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', 'up', 'DRILL DONE', `${sets} sets completed`);
    tDOM.cdown.style.transform = 'scaleX(0)';
  }
  document.getElementById('t-startBtn').style.display = 'inline-block';
  document.getElementById('t-startBtn').disabled = false;
  document.getElementById('t-pauseBtn').style.display = 'none';
  document.getElementById('t-resetBtn').style.display = 'none';
  document.getElementById('t-fin-title').textContent = completed ? 'DRILL DONE' : 'DRILL ABORTED';
  document.getElementById('t-fin-title').style.color = completed ? 'var(--up)' : 'var(--death)';
  document.getElementById('t-fin-sub').textContent   = t_drill.toUpperCase() + ' — ' + (completed ? sets + ' sets' : 'Incomplete');
  document.getElementById('t-fin-sets').textContent  = completed ? sets : (getCurrentSet() || 0);
  document.getElementById('t-fin-time').textContent  = tDOM.elapsed.textContent;
  document.getElementById('t-fin').classList.add('show');
};

export const tStart = () => {
  if (t_running && !t_paused) return;
  if (t_paused) {
    t_paused = false;
    t_start = performance.now() - t_elapsedOffset;
    document.getElementById('t-pauseBtn').textContent = 'Pause';
    document.getElementById('pause-overlay').classList.remove('show');
    resumeAudioCtx();
    
    if (t_idx >= 0 && t_idx < t_seq.length) {
      const cue = t_seq[t_idx];
      setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', cue.t, cue.lbl, cue.sub);
    }
    
    t_raf = requestAnimationFrame(tLoop);
    return;
  }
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
  document.getElementById('t-startBtn').style.display = 'none';
  document.getElementById('t-startBtn').disabled = true;
  document.getElementById('t-pauseBtn').textContent = 'Pause';
  document.getElementById('t-pauseBtn').style.display = 'inline-block';
  document.getElementById('t-resetBtn').style.display = 'inline-block';
  resumeAudioCtx();
  const sets = countSets(t_seq);
  buildSeqTrack(t_seq, 't-seq');
  buildPips(sets);
  tDOM.sets.textContent = '0 / ' + sets;
  t_raf = requestAnimationFrame(executeTrainingCountdown);
};

export const tPause = () => {
  if (!t_running || t_countingDown) return;
  if (t_paused) {
    tStart();
  } else {
    t_paused = true;
    cancelAnimationFrame(t_raf);
    t_elapsedOffset = performance.now() - t_start;
    setBoxState('t-box', 't-lbl', 't-sub', 't-cdown', 'rest', 'PAUSED', 'Take a breath');
    document.getElementById('t-pauseBtn').textContent = 'Resume';
    document.getElementById('pause-overlay').classList.add('show');
    tDOM.cdown.style.transform = 'scaleX(1)';
  }
};
