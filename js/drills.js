import { C_SEQ, C_LABELS, C_SUBS } from './challengeData.js';

/**
 * Training drill definitions.
 */
export const DRILLS = [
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
      const seg1 = C_SEQ.slice(0,  16); 
      const seg2 = C_SEQ.slice(16, 26); 
      const seg3 = C_SEQ.slice(26, 36); 
      const seg4 = C_SEQ.slice(36);     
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
