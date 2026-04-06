/**
 * Challenge timing data (81 BPM model, first cue at t=0)
 */
export const UP_CUES = [
  1.0, 6.9, 12.9, 18.8, 24.7, 30.6, 36.6, 42.5,          // Block 1 (8)
  54.0, 59.9, 65.9, 71.8, 77.7,                          // Block 2 (5)
  88.9, 94.8, 100.8, 106.7, 112.6,                       // Block 3 (5)
  124.4, 130.3, 136.3, 142.2, 148.1, 154.0, 160.0,       // Block 4 (12)
  165.9, 171.8, 177.7, 183.7, 192.0
];

export const DOWN_CUES = [
  3.0, 8.9, 14.9, 20.8, 26.7, 32.6, 38.6, 44.5,          // Block 1 (8)
  56.0, 61.9, 67.9, 73.8, 79.7,                          // Block 2 (5)
  90.9, 96.8, 102.8, 108.7, 114.6,                       // Block 3 (5)
  126.4, 132.3, 138.3, 144.2, 150.1, 156.0, 162.0,       // Block 4 (12)
  167.9, 173.8, 179.7, 185.7, 194.0
];

export const BRIDGE_HOLDS = [
  { downTime: 44.5, holdStart: 48.5, end: 54.0, label: 'Bridge 1' },
  { downTime: 79.7, holdStart: 83.7, end: 88.9, label: 'Bridge 2' },
  { downTime: 114.6, holdStart: 118.6, end: 124.4, label: 'Bridge 3' },
  { downTime: 194.0, holdStart: 198.0, end: 205.0, label: 'Final Bridge' }
];

export const SONG_DURATION = 205.0; // seconds (~3:25)

/**
 * Builds the workout sequence from cues.
 */
export const buildChallengeSeq = () => {
  const bridgeMap = new Map(BRIDGE_HOLDS.map(b => [b.downTime, b]));
  const r1 = (n) => +n.toFixed(1);
  const seq = [];
  let repNum = 0;

  for (let i = 0; i < UP_CUES.length; i++) {
    repNum++;
    const upTime = i === 0 ? 0 : UP_CUES[i];
    const downTime = DOWN_CUES[i];
    
    seq.push({ t: 'up', d: r1(downTime - upTime), r: repNum });

    const nextUp = i + 1 < UP_CUES.length ? UP_CUES[i + 1] : SONG_DURATION;
    
    if (bridgeMap.has(downTime)) {
      const b = bridgeMap.get(downTime);
      if (b.holdStart > downTime) {
        seq.push({ t: 'down', d: r1(b.holdStart - downTime), r: repNum });
      }
      seq.push({ t: 'hold', d: r1(b.end - Math.max(b.holdStart, downTime)) });
      
      if (nextUp > b.end) {
        seq.push({ t: 'hold', d: r1(nextUp - b.end) }); 
      }
    } else {
      seq.push({ t: 'down', d: r1(nextUp - downTime), r: repNum });
    }
  }
  return seq;
};

export const C_SEQ      = buildChallengeSeq();
export const C_MAX_REPS = C_SEQ.filter(c => c.t === 'up' && c.r > 0).length;
export const C_TOTAL    = SONG_DURATION;
export const C_LABELS   = { up: 'UP', down: 'DOWN', hold: 'HOLD' };
export const C_SUBS     = { up: 'Arms extended — starting position', down: 'Lower to bottom', hold: 'Stay down — isometric' };
