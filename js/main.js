import { toggleTheme } from './theme.js';
import { updateAudioBtns, cycleAudio } from './audio.js';
import { C_SEQ, C_MAX_REPS } from './challengeData.js';
import { initChallenge, cStart, cPause, cDeath, cReset, resetHighscore } from './challenge.js';
import { initTraining, tStart, tPause, tReset, selectDrill } from './training.js';
import { DRILLS } from './drills.js';

document.addEventListener("DOMContentLoaded", () => {
  const cDOM = {
    elapsed: document.getElementById('c-elapsed'),
    remain: document.getElementById('c-remain'),
    prog: document.getElementById('c-prog'),
    progPct: document.getElementById('c-prog-pct'),
    reps: document.getElementById('c-reps'),
    next: document.getElementById('c-next'),
    cdown: document.getElementById('c-cdown')
  };
  
  const tDOM = {
    elapsed: document.getElementById('t-elapsed'),
    remain: document.getElementById('t-remain'),
    prog: document.getElementById('t-prog'),
    progPct: document.getElementById('t-prog-pct'),
    sets: document.getElementById('t-sets'),
    next: document.getElementById('t-next'),
    cdown: document.getElementById('t-cdown')
  };

  // Build Challenge seq track and rep dots once
  const cDotsRow = document.getElementById('c-dots');
  if (cDotsRow) {
    for (let i = 1; i <= C_MAX_REPS; i++) {
      const d = document.createElement('div');
      d.className = 'rdot';
      d.id = 'rdot-' + i;
      cDotsRow.appendChild(d);
    }
  }

  const cTrack = document.getElementById('c-seq');
  if (cTrack) {
    C_SEQ.forEach((cue, i) => {
      const b = document.createElement('div');
      b.className = 'sblk t-' + cue.t;
      b.id = 'cs-' + i;
      b.textContent = cue.t === 'down' ? 'DWN' : cue.t === 'hold' ? 'HLD' : cue.t === 'rest' ? 'RST' : cue.t === 'dead' ? 'STP' : 'UP';
      b.style.width = Math.max(24, cue.d * 12) + 'px';
      cTrack.appendChild(b);
    });
  }

  // Build drill cards
  const grid = document.getElementById('drillGrid');
  if (grid) {
    DRILLS.forEach((dr) => {
      const card = document.createElement('div');
      card.className = 'dcard' + (dr.id === 'iso' ? ' sel' : '');
      card.id = 'dc-' + dr.id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      
      const colors = {
        tempo:'var(--up)', endure:'var(--up)',
        iso:'var(--hold)', dead:'var(--dead)',
        ladder:'var(--down)', ramp:'var(--hold)'
      };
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
  }

  // Theme support
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Wiring audio
  document.getElementById('c-audioBtn').addEventListener('click', cycleAudio);
  document.getElementById('t-audioBtn').addEventListener('click', cycleAudio);

  // Challenge Control wiring
  document.getElementById('c-startBtn').addEventListener('click', cStart);
  document.getElementById('c-pauseBtn').addEventListener('click', cPause);
  document.getElementById('c-deathBtn').addEventListener('click', cDeath);
  document.getElementById('c-resetBtn').addEventListener('click', cReset);
  
  const hsBtn = document.getElementById('hs-reset-btn');
  if (hsBtn) hsBtn.addEventListener('click', resetHighscore);

  // Training Control wiring
  document.getElementById('t-startBtn').addEventListener('click', tStart);
  document.getElementById('t-pauseBtn').addEventListener('click', tPause);
  document.getElementById('t-resetBtn').addEventListener('click', tReset);

  // Finish overlay closes
  document.getElementById('c-fin-again').addEventListener('click', () => { cReset(); document.getElementById('c-fin').classList.remove('show'); });
  document.getElementById('c-fin-close').addEventListener('click', () => document.getElementById('c-fin').classList.remove('show'));
  document.getElementById('t-fin-again').addEventListener('click', () => { tReset(); document.getElementById('t-fin').classList.remove('show'); });
  document.getElementById('t-fin-close').addEventListener('click', () => document.getElementById('t-fin').classList.remove('show'));

  // Info overlay
  document.getElementById('info-btn').addEventListener('click', () => {
    fetch('sw.js').then(r => r.text()).then(txt => {
      const m = txt.match(/CACHE_NAME\s*=\s*'sally-v([\d.]+)'/);
      document.getElementById('info-version').textContent = m ? 'v' + m[1] : '';
    }).catch(() => {});
    document.getElementById('info-modal').classList.add('show');
  });
  document.getElementById('info-close').addEventListener('click', () => document.getElementById('info-modal').classList.remove('show'));

  // Manual update check from info modal
  document.getElementById('info-update-btn').addEventListener('click', () => {
    const btn = document.getElementById('info-update-btn');
    btn.disabled = true;
    btn.textContent = 'Checking…';

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) {
        btn.textContent = 'No Service Worker';
        setTimeout(() => { btn.textContent = 'Check for Updates'; btn.disabled = false; }, 2000);
        return;
      }

      // If there's already a waiting worker, activate it immediately
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        return; // controllerchange listener will reload the page
      }

      // Listen for a new worker arriving from this update() call
      const onUpdate = () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed') {
            newWorker.postMessage({ type: 'SKIP_WAITING' });
            // controllerchange listener will reload the page
          }
        });
      };
      reg.addEventListener('updatefound', onUpdate, { once: true });

      reg.update().then(() => {
        // If no new worker was found, let the user know
        setTimeout(() => {
          if (!reg.installing && !reg.waiting) {
            btn.textContent = 'Already up to date';
            setTimeout(() => { btn.textContent = 'Check for Updates'; btn.disabled = false; }, 2000);
          }
        }, 1500);
      }).catch(() => {
        btn.textContent = 'Update failed';
        setTimeout(() => { btn.textContent = 'Check for Updates'; btn.disabled = false; }, 2000);
      });
    });
  });

  // Tab switching
  const tabs = document.querySelectorAll('[role="tab"]');
  const panels = document.querySelectorAll('[role="tabpanel"]');
  
  const switchTab = (idToActivate) => {
    tabs.forEach(t => t.setAttribute('aria-selected', 'false'));
    panels.forEach(p => p.classList.remove('active'));
    
    document.getElementById(`tb-${idToActivate}`).setAttribute('aria-selected', 'true');
    document.getElementById(`panel-${idToActivate}`).classList.add('active');
    
    // Ensure any running full-screen flash effects are cleared when switching modes
    import('./flash.js').then(module => module.clearFlash());
  };

  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const mode = e.currentTarget.id.replace('tb-', '');
      switchTab(mode);
    });
  });

  // initial load
  initChallenge(cDOM);
  initTraining(tDOM);
  updateAudioBtns();

  // Service Worker Registration with Update Notification
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          console.log('[Service Worker] Registered', reg.scope);

          // Proactively check for SW updates on every visit
          reg.update().catch(() => {});

          // Also check for a waiting worker that arrived before this page load
          if (reg.waiting && navigator.serviceWorker.controller) {
            const toast = document.getElementById('update-toast');
            const btn = document.getElementById('update-toast-btn');
            if (toast && btn) {
              toast.style.display = 'flex';
              btn.onclick = () => {
                toast.style.display = 'none';
                reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              };
            }
          }

          // Listen for new service worker waiting to install
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            newWorker.addEventListener('statechange', () => {
              // Only show update notification if there's already a service worker controlling the page
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                const toast = document.getElementById('update-toast');
                const btn = document.getElementById('update-toast-btn');
                if (toast && btn) {
                  toast.style.display = 'flex';
                  btn.onclick = () => {
                    toast.style.display = 'none';
                    newWorker.postMessage({ type: 'SKIP_WAITING' });
                  };
                }
              }
            });
          });
        })
        .catch((err) => console.log('[Service Worker] Registration failed', err));
        
      // Reload once when the new worker takes over
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    });
  }
});
