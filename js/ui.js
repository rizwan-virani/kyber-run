/* Kyber Run — menu, pilot selection, and the flow between screens. */
(() => {
  const sel = { difficulty: 'knight', walls: 'solid', pilot: 'vanguard', sound: true };

  const $ = s => document.querySelector(s);
  const el = {
    menu: $('#menu'), game: $('#game'), result: $('#result'),
    picker: $('#picker'), best: $('#bestLine'),
    board: $('#board'), runLabel: $('#runLabel'),
    controlsHint: $('#controlsHint'), matchControls: $('#matchControls'),
    start: $('#startBtn'), quit: $('#quitBtn'), pause: $('#pauseBtn'),
    soundChk: $('#soundChk'), soundBtn: $('#soundBtn'),
    again: $('#againBtn'), toMenu: $('#menuBtn'),
    endPortrait: $('#endPortrait'), endTitle: $('#endTitle'),
    endSub: $('#endSub'), endStats: $('#endStats'),
  };

  /* ----- portrait helper ----- */
  function portrait(canvas, pilot, dim) {
    canvas.width = dim; canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, dim, dim);
    Portraits.draw(ctx, pilot.face, dim / 2, dim / 2, dim * 0.82, pilot.color);
  }
  function statFrac(v, lo, hi) { return Math.max(0.06, Math.min(1, (v - lo) / (hi - lo))); }

  /* ----- pilot picker ----- */
  function buildPicker() {
    el.picker.innerHTML = `
      <div class="hero">
        <canvas data-role="hero"></canvas>
        <div class="hero-info">
          <div class="hero-name" data-role="name"></div>
          <div class="hero-title" data-role="title"></div>
          <div class="hero-bio" data-role="bio"></div>
          <div class="hero-force" data-role="force"></div>
        </div>
      </div>
      <div class="stats">
        <span>Speed</span><div class="bar"><i data-role="speed"></i></div>
        <span>Agility</span><div class="bar"><i data-role="agility"></i></div>
        <span>Charge</span><div class="bar"><i data-role="charge"></i></div>
        <span>Start</span><div class="bar"><i data-role="start"></i></div>
      </div>
      <div class="chips" data-role="chips"></div>`;
    const chips = el.picker.querySelector('[data-role=chips]');
    PILOTS.forEach(p => {
      const chip = document.createElement('button');
      chip.className = 'chip'; chip.style.color = p.color; chip.title = `${p.name} — ${p.title}`;
      const c = document.createElement('canvas'); portrait(c, p, 56);
      chip.appendChild(c);
      chip.addEventListener('click', () => { sel.pilot = p.id; SFX.ui(); renderPicker(); });
      chips.appendChild(chip);
    });
    renderPicker();
  }

  function renderPicker() {
    const host = el.picker;
    const p = PILOT_BY_ID[sel.pilot];
    portrait(host.querySelector('[data-role=hero]'), p, 104);
    host.querySelector('[data-role=name]').textContent = p.name;
    const t = host.querySelector('[data-role=title]'); t.textContent = p.title; t.style.color = p.color;
    host.querySelector('[data-role=bio]').textContent = p.bio;
    const ab = ABILITY[p.ability];
    host.querySelector('[data-role=force]').innerHTML = `<b style="color:${ab.color}">✦ ${ab.name}</b> — ${ab.blurb}`;
    const setBar = (role, frac, color) => {
      const i = host.querySelector(`[data-role=${role}]`);
      i.style.width = (frac * 100) + '%'; i.style.background = color || p.color;
    };
    setBar('speed', statFrac(p.speed, 0.85, 1.30));
    setBar('agility', statFrac(p.agility, 0.85, 1.30));
    setBar('charge', statFrac(p.charge, 0.85, 1.30));
    setBar('start', statFrac(p.start, 3, 6), '#8a93ad');   // longer start = more risk
    host.querySelectorAll('.chip').forEach((chip, i) =>
      chip.classList.toggle('sel', PILOTS[i].id === sel.pilot));
  }

  /* ----- segmented controls ----- */
  function wireSeg(segId, key, dataKey, cast = v => v) {
    const seg = $('#' + segId);
    seg.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        seg.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        sel[key] = cast(btn.dataset[dataKey]);
        SFX.ui();
      });
    });
  }

  function controlsHTML() {
    return `Steer <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ` +
           `&nbsp;·&nbsp; Ability <kbd>Space</kbd> / <kbd>Shift</kbd> &nbsp;·&nbsp; <kbd>P</kbd> pause ` +
           `&nbsp;·&nbsp; touch: swipe to steer, tap to fire`;
  }

  /* ----- flow ----- */
  function startGame() {
    SFX.init(); SFX.setEnabled(sel.sound);
    el.menu.classList.add('hidden');
    el.game.classList.remove('hidden');
    el.result.classList.add('hidden');
    const p = PILOT_BY_ID[sel.pilot];
    const wallsTxt = sel.walls === 'wrap' ? 'Wrap-around' : 'Solid walls';
    el.runLabel.textContent = `${p.title} · ${sel.difficulty} · ${wallsTxt}`;
    Game.start({ pilot: sel.pilot, difficulty: sel.difficulty, walls: sel.walls }, onEnd);
    el.pause.textContent = 'Pause';
  }

  function onEnd(stats) {
    portrait(el.endPortrait, stats.pilot, 132);
    el.endTitle.textContent = stats.newBest ? 'New Best Run' : 'Run Ended';
    el.endTitle.style.color = stats.pilot.color;
    const cause = {
      wall: 'clipped the wall', rock: 'struck an asteroid',
      self: 'crossed your own ion trail', hunter: 'caught by the seeker',
    }[stats.reason] || 'ended the run';
    el.endSub.textContent = `${stats.pilot.name} — ${cause}.`;
    el.endStats.innerHTML =
      `<div><span>${stats.score}</span><label>Score</label></div>` +
      `<div><span>${stats.len}</span><label>Length</label></div>` +
      `<div><span>${stats.best}</span><label>Best</label></div>`;
    setTimeout(() => el.result.classList.remove('hidden'), 850);
  }

  function toMenu() {
    Game.stop();
    el.result.classList.add('hidden');
    el.game.classList.add('hidden');
    el.menu.classList.remove('hidden');
    refreshBest();
  }

  function refreshBest() {
    const b = Game.getBest();
    el.best.textContent = b > 0 ? `Best run · ${b}` : 'No runs yet · set the first record';
  }

  /* ----- init ----- */
  function init() {
    Game.attach(el.board);
    buildPicker();
    wireSeg('diffSeg', 'difficulty', 'diff');
    wireSeg('wallsSeg', 'walls', 'walls');
    el.controlsHint.innerHTML = controlsHTML();
    el.matchControls.innerHTML = controlsHTML();
    refreshBest();

    el.start.addEventListener('click', startGame);
    el.again.addEventListener('click', startGame);
    el.toMenu.addEventListener('click', toMenu);
    el.quit.addEventListener('click', toMenu);
    el.pause.addEventListener('click', () => {
      Game.togglePause();
      el.pause.textContent = Game.isPaused() ? 'Resume' : 'Pause';
    });
    el.soundChk.addEventListener('change', () => { sel.sound = el.soundChk.checked; SFX.setEnabled(sel.sound); });
    el.soundBtn.addEventListener('click', () => {
      sel.sound = !sel.sound; SFX.setEnabled(sel.sound);
      el.soundBtn.style.opacity = sel.sound ? '1' : '0.4';
      el.soundChk.checked = sel.sound;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
