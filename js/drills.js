import { C_SEQ, C_LABELS, C_SUBS, BLOCKS } from './challengeData.js';

/* ── Shared helpers ─────────────────────────────────────────────── */

/**
 * Generic set-loop builder. Handles the repetitive
 * "for each set → build reps → add rest" pattern.
 */
const buildSetLoop = (cfg, repBuilder) => {
  const seq = [];
  for (let i = 0; i < cfg.sets; i++) {
    repBuilder(seq, i, cfg);
    if (i < cfg.sets - 1)
      seq.push({ t:'rest', d:cfg.restSec, lbl:'REST', sub:`Set ${i + 1} done`, sn:null });
  }
  return seq;
};

/* ── Drill definitions ──────────────────────────────────────────── */

/**
 * Training drill catalogue.
 * Each drill exposes: id, title, diff (1–3), desc, defaults, fields, build(cfg).
 *
 * Ordered by ascending difficulty so the grid reads naturally.
 */
export const DRILLS = [
  /* ── 1. Tempo Reps ─────────────────────────── diff 1 (Easy) ── */
  {
    id: 'tempo', title: 'Tempo Reps', diff: 1,
    desc: 'Match the real song tempo: 4s down, 2s up. Trains the exact contraction pattern.',
    defaults: { sets: 3, reps: 10, restSec: 45 },
    fields: [
      { key:'sets',    label:'Sets',                   min:2, max:6,  step:1  },
      { key:'reps',    label:'Reps per Set',            min:5, max:20, step:5  },
      { key:'restSec', label:'Rest Between Sets (sec)', min:20, max:90, step:10 }
    ],
    build: (cfg) => buildSetLoop(cfg, (seq, i, c) => {
      for (let r = 0; r < c.reps; r++) {
        seq.push({ t:'up',   d:2.0, lbl:'UP',   sub:`Extend — 2s · Rep ${r + 1}/${c.reps}`, sn:i + 1 });
        seq.push({ t:'down', d:4.0, lbl:'DOWN', sub:`Lower — 4s controlled · Rep ${r + 1}/${c.reps}`, sn:i + 1 });
      }
    })
  },

  /* ── 2. Endurance Sets ─────────────────────── diff 1 (Easy) ── */
  {
    id: 'endure', title: 'Endurance Sets', diff: 1,
    desc: 'High-rep sets at real song tempo with short rest. Trains cumulative fatigue resistance.',
    defaults: { sets: 3, reps: 20, restSec: 45 },
    fields: [
      { key:'sets',    label:'Sets',                   min:2,  max:6,  step:1  },
      { key:'reps',    label:'Reps per Set',            min:10, max:30, step:5  },
      { key:'restSec', label:'Rest Between Sets (sec)', min:20, max:90, step:10 }
    ],
    build: (cfg) => buildSetLoop(cfg, (seq, i, c) => {
      for (let r = 0; r < c.reps; r++) {
        seq.push({ t:'down', d:4.0, lbl:'DOWN', sub:`Rep ${r + 1}/${c.reps} · Set ${i + 1}`, sn:i + 1 });
        seq.push({ t:'up',   d:2.0, lbl:'UP',   sub:'Drive up', sn:i + 1 });
      }
    })
  },

  /* ── 3. Isometric Hold ─────────────────────── diff 2 (Med) ── */
  {
    id: 'iso', title: 'Isometric Hold', diff: 2,
    desc: 'Hold bottom position for set durations. Directly trains the hardest parts of the song.',
    defaults: { sets: 4, holdSec: 6, restSec: 20 },
    fields: [
      { key:'sets',    label:'Sets',                    min:2,  max:10, step:1 },
      { key:'holdSec', label:'Hold Duration (sec)',      min:3,  max:30, step:1 },
      { key:'restSec', label:'Rest Between Sets (sec)',  min:10, max:60, step:5 }
    ],
    build: (cfg) => {
      const seq = [];
      for (let i = 0; i < cfg.sets; i++) {
        seq.push({ t:'hold', d:cfg.holdSec, lbl:'HOLD', sub:`Isometric — stay at bottom · Set ${i + 1}/${cfg.sets}`, sn:i + 1 });
        if (i < cfg.sets - 1)
          seq.push({ t:'rest', d:cfg.restSec, lbl:'REST', sub:'Recover — breathe', sn:null });
      }
      return seq;
    }
  },

  /* ── 4. Dead-Stop Press ────────────────────── diff 2 (Med) ── */
  {
    id: 'dead', title: 'Dead-Stop Press', diff: 2,
    desc: 'Coming to a full stop on pins/floor, release tension, then press. Builds raw concentric power.',
    defaults: { sets: 4, reps: 8, stopSec: 2, restSec: 60 },
    fields: [
      { key:'sets',    label:'Sets',                    min:2,  max:8,   step:1  },
      { key:'reps',    label:'Reps per Set',             min:4,  max:20,  step:2  },
      { key:'stopSec', label:'Dead-Stop (sec)',          min:1,  max:5,   step:1  },
      { key:'restSec', label:'Rest Between Sets (sec)',   min:30, max:120, step:10 }
    ],
    build: (cfg) => buildSetLoop(cfg, (seq, i, c) => {
      for (let r = 0; r < c.reps; r++) {
        seq.push({ t:'dead', d:c.stopSec, lbl:'DEAD-STOP', sub:`Release tension · Rep ${r + 1}/${c.reps}`, sn:i + 1 });
        seq.push({ t:'up',   d:1.2,        lbl:'UP',        sub:'Press from ground zero', sn:i + 1 });
        if (r < c.reps - 1)
          seq.push({ t:'down', d:1.5, lbl:'DOWN', sub:'Lower with control', sn:i + 1 });
      }
    })
  },

  /* ── 5. Fatigue Ladder ─────────────────────── diff 3 (Hard) ── */
  {
    id: 'ladder', title: 'Fatigue Ladder', diff: 3,
    desc: 'Increasing reps followed by a hold — simulates the real block→hold pattern under fatigue.',
    defaults: { rounds: 3, startReps: 4, addPerRound: 2, holdSec: 6 },
    fields: [
      { key:'rounds',      label:'Rounds',                 min:2, max:5,  step:1 },
      { key:'startReps',   label:'Starting Reps',           min:2, max:8,  step:1 },
      { key:'addPerRound', label:'Add Reps / Round',        min:1, max:4,  step:1 },
      { key:'holdSec',     label:'Hold After Block (sec)',   min:3, max:10, step:1 }
    ],
    build: (cfg) => {
      const seq = [];
      for (let rd = 0; rd < cfg.rounds; rd++) {
        const reps = cfg.startReps + rd * cfg.addPerRound;
        for (let r = 0; r < reps; r++) {
          seq.push({ t:'up',   d:2.0, lbl:'UP',   sub:`Rep ${r + 1}/${reps} · Round ${rd + 1}`, sn:rd + 1 });
          seq.push({ t:'down', d:4.0, lbl:'DOWN', sub:'Lower — 4s controlled', sn:rd + 1 });
        }
        seq.push({ t:'hold', d:cfg.holdSec, lbl:'HOLD', sub:`Hold after ${reps} reps · Round ${rd + 1}`, sn:rd + 1 });
        if (rd < cfg.rounds - 1)
          seq.push({ t:'rest', d:15, lbl:'REST', sub:'Segment break', sn:null });
      }
      return seq;
    }
  },

  /* ── 6. Ramp Protocol ──────────────────────── diff 3 (Hard) ── */
  {
    id: 'ramp', title: 'Ramp Protocol', diff: 3,
    desc: 'Practice actual Sally segments. Add one segment per session until you own the full song.',
    defaults: { segment: 1 },
    fields: [
      { key:'segment', label:`Segments (1–${BLOCKS.length})`, min:1, max:BLOCKS.length, step:1 }
    ],
    build: (cfg) => {
      // Derive segment boundaries from BLOCKS so they stay in sync
      // with challengeData.js automatically.
      const boundaries = [];
      let cursor = 0;
      // Skip leading rest/offset entry
      if (C_SEQ[0] && C_SEQ[0].t === 'rest') cursor++;
      for (const reps of BLOCKS) {
        const start = cursor;
        cursor += reps * 2; // each rep = 1 up + 1 down
        if (C_SEQ[cursor] && C_SEQ[cursor].t === 'hold') cursor++;
        boundaries.push({ start, end: cursor });
      }

      const result = [];
      for (let s = 0; s < cfg.segment; s++) {
        const { start, end } = boundaries[s];
        for (let i = start; i < end; i++) {
          const c = C_SEQ[i];
          result.push({
            t: c.t,
            d: c.d,
            lbl: C_LABELS[c.t] || c.t.toUpperCase(),
            sub: (C_SUBS[c.t] || '') + (c.r ? ` · Rep ${c.r}` : ''),
            sn: s + 1
          });
        }
        if (s < cfg.segment - 1)
          result.push({ t:'rest', d:15, lbl:'REST', sub:'Segment break — 15s', sn:null });
      }
      return result;
    }
  }
];
