/**
 * Mathematically derived Challenge timing data
 * 34 total cycles of 6.0s = 204s. Offset = 2s. Total = 206s (3m26s)
 */

export const OFFSET = 2.0;
export const CYCLE_DUR = 6.0;
export const UP_DUR = 2.0;

// Number of reps per block
export const BLOCKS = [8, 5, 5, 12];
// Cycles of extended hold after each block
export const HOLDS = [1, 1, 1, 1];

export const SONG_DURATION = OFFSET + (34 * CYCLE_DUR); // 206.0

export const buildChallengeSeq = () => {
  const seq = [];
  let repNum = 0;

  if (OFFSET > 0) {
    seq.push({ t: 'rest', d: OFFSET, r: 0 });
  }

  for (let b = 0; b < BLOCKS.length; b++) {
    const reps = BLOCKS[b];
    const holdCycles = HOLDS[b];
    
    for (let r = 0; r < reps; r++) {
      repNum++;
      const isLastRepInBlock = (r === reps - 1);
      
      // UP phase
      seq.push({ t: 'up', d: UP_DUR, r: repNum });
      
      // DOWN phase
      const downDur = CYCLE_DUR - UP_DUR; 
      seq.push({ t: 'down', d: downDur, r: repNum });
      
      // Extended Hold follows the last DOWN in the block
      if (isLastRepInBlock && holdCycles > 0) {
        seq.push({ t: 'hold', d: holdCycles * CYCLE_DUR });
      }
    }
  }
  return seq;
};

export const C_SEQ      = buildChallengeSeq();
export const C_MAX_REPS = C_SEQ.filter(c => c.t === 'up' && c.r > 0).length;
export const C_TOTAL    = SONG_DURATION;
export const C_LABELS   = { up: 'UP', down: 'DOWN', hold: 'HOLD', rest: 'READY', dead: 'DEAD-STOP' };
export const C_SUBS     = { up: 'Arms extended — starting position', down: 'Lower to bottom', hold: 'Stay down — isometric', rest: 'Wait for the beat', dead: 'Release all tension' };
