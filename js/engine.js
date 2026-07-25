/* Kyber Run — the run engine.
 *
 * Classic Snake at the core: the ship steps cell-by-cell across a fixed grid,
 * grabbing kyber crystals that each extend the ion trail behind it. Clip your
 * own trail, a wall (solid mode), or an asteroid and the run ends.
 *
 * The grid ticks on a fixed timestep, but the ship and every trail segment are
 * interpolated between ticks so the motion reads smooth and modern rather than
 * choppy. Everything — starfield, asteroids, crystals, ship, trail, HUD — is
 * drawn with canvas primitives; there are no image or audio assets. */
const Game = (() => {
  const { cell } = CONFIG;
  let cols = CONFIG.cols, rows = CONFIG.rows, W = CONFIG.W, H = CONFIG.H;

  const DIFF = {
    padawan: { label: 'Padawan', tickMul: 1.18, rocks0: 3, rockEvery: 6, rockCap: 20, hunter: null,   hunterAt: 99 },
    knight:  { label: 'Knight',  tickMul: 1.00, rocks0: 5, rockEvery: 5, rockCap: 34, hunter: 'slow', hunterAt: 10 },
    master:  { label: 'Master',  tickMul: 0.86, rocks0: 8, rockEvery: 4, rockCap: 46, hunter: 'fast', hunterAt: 7 },
  };

  let canvas, ctx, raf = null, last = 0;
  let state = 'idle';                 // idle | playing | paused | over
  let opts = null, onEnd = null;
  let stars = [], particles = [], floats = [], nebula = [];

  let pilot, hsl, diff;
  let segs, prevSegs, dir, queue, growBy, eaten, len;
  let crystal, powerCell, rocks, hunter;
  let score, best = 0, combo, comboTimer;
  let meter, ability, shield, grace;
  let acc, tickInterval, baseInterval, hacc, hunterInterval;
  let countdown, shake, alive, runTime, hue;
  const keys = {};
  let touch = null;

  /* ---------- setup ---------- */

  function attach(cv) {
    canvas = cv; ctx = cv.getContext('2d');
    canvas.width = W; canvas.height = H;
    best = loadBest();
    buildSpace();
    last = 0;
    loop(0);
  }

  function loadBest() {
    try { return parseInt(localStorage.getItem('kyberrun.best') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function saveBest(v) { try { localStorage.setItem('kyberrun.best', String(v)); } catch (e) {} }
  function getBest() { return best; }

  function buildSpace() {
    stars = [];
    for (let i = 0; i < 190; i++) {
      const layer = Math.random();
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.4 + layer * 1.9, sp: 10 + layer * 60,       // drift speed (parallax)
        tw: Math.random() * Math.PI * 2, tws: 0.6 + Math.random() * 2,
      });
    }
    nebula = [
      { x: W * 0.22, y: H * 0.30, r: 380, c: '60,110,220' },
      { x: W * 0.82, y: H * 0.70, r: 440, c: '150,60,180' },
      { x: W * 0.58, y: H * 0.12, r: 320, c: '40,150,190' },
    ];
  }

  /* ---------- lifecycle ---------- */

  function start(o, endCb) {
    opts = o; onEnd = endCb;
    pilot = PILOT_BY_ID[o.pilot] || PILOTS[0];
    hsl = hexToHsl(pilot.color);
    diff = DIFF[o.difficulty] || DIFF.knight;

    // lay the ship out horizontally, heading right, near left-centre
    const hx = Math.floor(cols * 0.32), hy = Math.floor(rows / 2);
    segs = [];
    for (let i = 0; i < pilot.start; i++) segs.push({ x: hx - i, y: hy });
    prevSegs = segs.map(s => ({ x: s.x, y: s.y }));
    dir = { x: 1, y: 0 }; queue = [];
    growBy = 0; eaten = 0; len = segs.length;

    rocks = [];
    for (let i = 0; i < diff.rocks0; i++) addRock(true);
    crystal = spawnCrystal();
    powerCell = null; hunter = null;

    score = 0; combo = 0; comboTimer = 0;
    meter = 0; ability = null; shield = false; grace = 0;
    acc = 0; hacc = 0; countdown = 2.6; shake = 0; alive = true; runTime = 0; hue = 0;
    particles = []; floats = [];
    baseInterval = computeInterval(false);
    tickInterval = computeInterval(true);

    state = 'playing';
    SFX.init();
    if (SFX.isEnabled()) { SFX.resume(); SFX.startEngine(); }
    bindInput();
  }

  function stop() { state = 'idle'; SFX.stopEngine(); unbindInput(); }

  function togglePause() {
    if (state === 'playing') { state = 'paused'; SFX.stopEngine(); }
    else if (state === 'paused') { state = 'playing'; if (SFX.isEnabled()) SFX.startEngine(); }
  }

  /* ---------- input ---------- */

  function bindInput() {
    unbindInput();                               // idempotent — never stack listeners on "Fly Again"
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
  }
  function unbindInput() {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKeyUp);
    if (canvas) {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
    }
  }

  function onKey(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys[k] = true;
    if (k === 'p' || k === 'escape') { togglePause(); return; }
    if (state !== 'playing') return;
    if (k === 'arrowup' || k === 'w') setDir(0, -1);
    else if (k === 'arrowdown' || k === 's') setDir(0, 1);
    else if (k === 'arrowleft' || k === 'a') setDir(-1, 0);
    else if (k === 'arrowright' || k === 'd') setDir(1, 0);
    else if (k === ' ' || k === 'shift') triggerAbility();
  }
  function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }

  function onTouchStart(e) {
    e.preventDefault();
    const t = e.changedTouches[0];
    touch = { x: t.clientX, y: t.clientY };
  }
  function onTouchMove(e) { e.preventDefault(); }
  function onTouchEnd(e) {
    e.preventDefault();
    if (!touch || state !== 'playing') { touch = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (Math.hypot(dx, dy) < 18) { triggerAbility(); touch = null; return; }
    if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
    else setDir(0, dy > 0 ? 1 : -1);
    touch = null;
  }

  function setDir(x, y) {
    const ref = queue.length ? queue[queue.length - 1] : dir;
    if (x === -ref.x && y === -ref.y) return;   // no 180° reversal
    if (x === ref.x && y === ref.y) return;      // already heading that way
    const buf = pilot.agility >= 1.12 ? 3 : 2;
    if (queue.length < buf) { queue.push({ x, y }); SFX.turn(); }
  }

  function triggerAbility() {
    if (state !== 'playing' || countdown > 0 || meter < 100) return;
    if (ability) return;                         // one timed ability at a time
    if (pilot.ability === 'DEFLECTOR' && shield) return;
    meter = 0;
    SFX.ability(hsl.h / 360);
    shake = Math.max(shake, 8);
    const hp = cellCenter(segs[0]);
    burst(hp.x, hp.y, ABILITY[pilot.ability].color, 22, 260);
    if (pilot.ability === 'DEFLECTOR') shield = true;
    else ability = { type: pilot.ability, until: ABILITY[pilot.ability].dur };
  }

  const phasing = () => ability && ability.type === 'PHASE';
  const overdrive = () => ability && ability.type === 'OVERDRIVE';
  const foresight = () => ability && ability.type === 'FORESIGHT';
  const tractor = () => ability && ability.type === 'TRACTOR';

  /* ---------- update ---------- */

  function computeInterval(withAbility) {
    let t = CONFIG.baseTick * diff.tickMul / pilot.speed;
    const level = Math.floor(eaten / CONFIG.stepsPerLevel);
    t *= Math.pow(CONFIG.growthRamp, level);
    t = Math.max(CONFIG.minTick, Math.min(0.3, t));
    if (withAbility) {
      if (overdrive()) t *= 0.55;
      if (foresight()) t *= 2.1;
      t = Math.max(CONFIG.minTick, Math.min(CONFIG.maxTick, t));
    }
    return t;
  }

  function update(dt) {
    runTime += dt;
    hue = (hue + dt * 26) % 360;

    if (countdown > 0) {
      countdown -= dt;
      driftSpace(dt); updateParticles(dt); updateFloats(dt); shake *= 0.86;
      return;
    }

    // ability meter + timers (real time, so slowed time never shortens them)
    meter = Math.min(100, meter + CONFIG.chargePassive * dt);
    if (ability) { ability.until -= dt; if (ability.until <= 0) ability = null; }
    if (grace > 0) grace = Math.max(0, grace - dt);
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }

    // fixed-step grid ticks
    baseInterval = computeInterval(false);
    tickInterval = computeInterval(true);
    acc += dt;
    let steps = 0;
    while (alive && acc >= tickInterval && steps < 4) {
      tick();
      acc -= tickInterval;
      baseInterval = computeInterval(false);
      tickInterval = computeInterval(true);
      steps++;
    }

    // hunter chases on its own, slower clock (also slowed by Foresight)
    if (hunter && alive) {
      hunterInterval = baseInterval * (diff.hunter === 'fast' ? 1.35 : 1.75) * (foresight() ? 2.1 : 1);
      hacc += dt;
      let hs = 0;
      while (alive && hacc >= hunterInterval && hs < 3) { hunterStep(); hacc -= hunterInterval; hs++; }
    }

    if (tractor()) magnetize();
    driftSpace(dt); updateParticles(dt); updateFloats(dt);
    shake *= 0.86;
    SFX.setThrottle(Math.min(1, Math.floor(eaten / CONFIG.stepsPerLevel) / 12));
  }

  function tick() {
    if (queue.length) dir = queue.shift();
    prevSegs = segs.map(s => ({ x: s.x, y: s.y }));

    let nx = segs[0].x + dir.x, ny = segs[0].y + dir.y;
    let wallHit = false;
    if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) {
      if (opts.walls === 'wrap') { nx = (nx + cols) % cols; ny = (ny + rows) % rows; }
      else wallHit = true;
    }

    const willGrow = growBy > 0 || (crystal && crystal.x === nx && crystal.y === ny)
                                || (powerCell && powerCell.x === nx && powerCell.y === ny);

    let deadly = false, reason = null;
    if (wallHit) { deadly = true; reason = 'wall'; }
    else if (rockAt(nx, ny)) { deadly = true; reason = 'rock'; }
    else if (hunter && hunter.x === nx && hunter.y === ny) { deadly = true; reason = 'hunter'; }
    else if (!phasing() && selfHit(nx, ny, willGrow)) { deadly = true; reason = 'self'; }

    const invuln = grace > 0;
    if (deadly && !invuln) {
      if (shield) {
        shield = false; grace = CONFIG.graceTime;
        SFX.shield(); shake = Math.max(shake, 14);
        const c = cellCenter(segs[0]); burst(c.x, c.y, ABILITY.DEFLECTOR.color, 26, 300);
        if (wallHit) return;                     // saved, but can't cross a solid wall
      } else { die(reason); return; }
    }
    if (wallHit) return;                         // in grace but still can't leave the board

    // commit the step
    segs.unshift({ x: nx, y: ny });
    if (crystal && crystal.x === nx && crystal.y === ny) eatCrystal(nx, ny);
    else if (powerCell && powerCell.x === nx && powerCell.y === ny) eatPower(nx, ny);
    if (growBy > 0) growBy--; else segs.pop();
    len = segs.length;
  }

  function eatCrystal(x, y) {
    eaten++;
    combo = comboTimer > 0 ? Math.min(CONFIG.comboMax, combo + 1) : 1;
    comboTimer = CONFIG.comboWindow;
    const gained = CONFIG.crystalScore * combo;
    score += gained;
    meter = Math.min(100, meter + CONFIG.chargePerCrystal * pilot.charge);
    growBy += 1;
    SFX.crystal(combo);
    const c = cellCenter({ x, y });
    burst(c.x, c.y, '#9ff0ff', 14, 200);
    addFloat(c.x, c.y, '+' + gained + (combo > 1 ? ' x' + combo : ''), combo > 1 ? '#ffd24a' : '#bff2ff');
    // grow the field
    if (eaten % diff.rockEvery === 0) addRock(false);
    if (diff.hunter && !hunter && eaten >= diff.hunterAt) spawnHunter();
    // next spawns
    crystal = spawnCrystal();
    if (!powerCell && Math.random() < CONFIG.powerChance) powerCell = spawnPower();
  }

  function eatPower(x, y) {
    const gained = CONFIG.powerScore * Math.max(1, combo);
    score += gained;
    meter = Math.min(100, meter + 42);
    growBy += CONFIG.powerGrow;
    SFX.power();
    const c = cellCenter({ x, y });
    burst(c.x, c.y, '#ffb03c', 30, 320, true);
    addFloat(c.x, c.y, '+' + gained, '#ffce6a');
    powerCell = null;
  }

  function die(reason) {
    alive = false; state = 'over';
    SFX.crash(); SFX.stopEngine();
    shake = 30;
    const c = cellCenter(segs[0]);
    burst(c.x, c.y, '#ffffff', 40, 420, true);
    burst(c.x, c.y, pilot.color, 34, 360, true);
    const newBest = score > best;
    if (newBest) { best = score; saveBest(best); }
    onEnd && onEnd({ score, len: segs.length, best, newBest, pilot, reason });
  }

  /* ---------- hunter ---------- */

  function spawnHunter() {
    // drop it in whichever corner is farthest from the ship's head
    const h = segs[0];
    const corners = [{ x: 1, y: 1 }, { x: cols - 2, y: 1 }, { x: 1, y: rows - 2 }, { x: cols - 2, y: rows - 2 }];
    corners.sort((a, b) => (Math.abs(b.x - h.x) + Math.abs(b.y - h.y)) - (Math.abs(a.x - h.x) + Math.abs(a.y - h.y)));
    const s = corners[0];
    hunter = { x: s.x, y: s.y, px: s.x, py: s.y };
  }

  function hunterStep() {
    hunter.px = hunter.x; hunter.py = hunter.y;
    const h = segs[0];
    const dx = Math.sign(h.x - hunter.x), dy = Math.sign(h.y - hunter.y);
    const tryX = { x: hunter.x + dx, y: hunter.y };
    const tryY = { x: hunter.x, y: hunter.y + dy };
    const primary = Math.abs(h.x - hunter.x) >= Math.abs(h.y - hunter.y) ? tryX : tryY;
    const secondary = primary === tryX ? tryY : tryX;
    const ok = c => c.x >= 0 && c.x < cols && c.y >= 0 && c.y < rows && !rockAt(c.x, c.y);
    let mv = null;
    if (dx !== 0 && ok(primary) && primary !== tryY) mv = primary;
    else if (ok(primary)) mv = primary;
    else if (ok(secondary)) mv = secondary;
    if (mv) { hunter.x = mv.x; hunter.y = mv.y; }
    if (hunter.x === h.x && hunter.y === h.y && grace <= 0 && !phasing()) {
      if (shield) { shield = false; grace = CONFIG.graceTime; SFX.shield(); }
      else die('hunter');
    }
  }

  /* ---------- spawning ---------- */

  function occupied(x, y) {
    for (const s of segs) if (s.x === x && s.y === y) return true;
    if (rockAt(x, y)) return true;
    if (crystal && crystal.x === x && crystal.y === y) return true;
    if (powerCell && powerCell.x === x && powerCell.y === y) return true;
    if (hunter && hunter.x === x && hunter.y === y) return true;
    return false;
  }

  function freeCell(extra) {
    for (let i = 0; i < 400; i++) {
      const x = Math.floor(Math.random() * cols), y = Math.floor(Math.random() * rows);
      if (occupied(x, y)) continue;
      if (extra && !extra(x, y)) continue;
      return { x, y };
    }
    return null;
  }

  function spawnCrystal() { return freeCell() || { x: 0, y: 0 }; }
  function spawnPower() {
    const c = freeCell();
    return c ? { x: c.x, y: c.y, life: CONFIG.powerLife } : null;
  }

  function addRock(initial) {
    if (rocks.length >= diff.rockCap) return;
    const head = segs && segs[0] ? segs[0] : { x: cols / 2, y: rows / 2 };
    const c = freeCell((x, y) => {
      const d = Math.abs(x - head.x) + Math.abs(y - head.y);
      if (initial) return d >= 4;
      // don't drop a rock right in front of a moving ship
      const ahead = { x: head.x + dir.x * 2, y: head.y + dir.y * 2 };
      return d >= 5 && Math.abs(x - ahead.x) + Math.abs(y - ahead.y) >= 2;
    });
    if (!c) return;
    const verts = [];
    const n = 8 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) verts.push(0.62 + Math.random() * 0.34);
    rocks.push({ x: c.x, y: c.y, verts, rot: Math.random() * Math.PI, shade: 0.5 + Math.random() * 0.3 });
  }

  function rockAt(x, y) { for (const r of rocks) if (r.x === x && r.y === y) return true; return false; }

  function selfHit(x, y, willGrow) {
    const limit = willGrow ? segs.length - 1 : segs.length - 2;   // tail moves away unless growing
    for (let i = 0; i <= limit; i++) if (segs[i].x === x && segs[i].y === y) return true;
    return false;
  }

  function magnetize() {
    const h = segs[0], reach = 8;
    const pull = (obj) => {
      if (!obj) return;
      const dx = h.x - obj.x, dy = h.y - obj.y;
      if (Math.abs(dx) + Math.abs(dy) > reach) return;
      const step = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
      const nx = obj.x + step.x, ny = obj.y + step.y;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return;
      // don't magnetize onto the trail, a rock, or the head
      for (const s of segs) if (s.x === nx && s.y === ny) return;
      if (rockAt(nx, ny)) return;
      obj.x = nx; obj.y = ny;
    };
    if (Math.random() < 0.5) pull(crystal);       // ~half speed so it drifts, not snaps
    pull(powerCell);
  }

  /* ---------- particles + floating text ---------- */

  function burst(x, y, color, n, spd, big) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random() * 0.7);
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: (big ? 0.75 : 0.5) + Math.random() * 0.35,
        size: (big ? 2.6 : 1.7) + Math.random() * 2.2, color,
      });
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.93; q.vy *= 0.93;
      q.life -= dt; if (q.life <= 0) particles.splice(i, 1);
    }
  }
  function addFloat(x, y, text, color) { floats.push({ x, y, text, color, life: 1.0 }); }
  function updateFloats(dt) {
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.y -= dt * 42; f.life -= dt * 1.2;
      if (f.life <= 0) floats.splice(i, 1);
    }
    if (powerCell) { powerCell.life -= dt; if (powerCell.life <= 0) powerCell = null; }
  }

  function driftSpace(dt) {
    for (const s of stars) {
      s.x -= s.sp * dt; if (s.x < -2) { s.x = W + 2; s.y = Math.random() * H; }
      s.tw += s.tws * dt;
    }
  }

  /* ---------- render ---------- */

  function render() {
    const sx = (Math.random() * 2 - 1) * shake, sy = (Math.random() * 2 - 1) * shake;
    ctx.clearRect(0, 0, W, H);
    drawSpace();
    ctx.save();
    ctx.translate(sx, sy);
    if (state !== 'idle') {
      drawGrid();
      drawRocks();
      if (crystal) drawCrystal();
      if (powerCell) drawPowerCell();
      drawTrail();
      if (hunter) drawHunter();
      drawParticles();
      drawFloats();
      drawHUD();
      if (foresight()) drawSlowTint();
      if (countdown > 0 && alive) drawCountdown();
      if (state === 'paused') drawBanner('PAUSED', 'press  P  to resume');
    } else {
      drawParticles();
    }
    ctx.restore();
  }

  function drawSpace() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05060f'); g.addColorStop(0.5, '#080a18'); g.addColorStop(1, '#04040c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const n of nebula) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, `rgba(${n.c},0.15)`); rg.addColorStop(1, `rgba(${n.c},0)`);
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(s.tw));
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGrid() {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,150,230,0.05)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= cols; x++) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, H); }
    for (let y = 0; y <= rows; y++) { ctx.moveTo(0, y * cell); ctx.lineTo(W, y * cell); }
    ctx.stroke();
    if (opts.walls === 'solid') {
      ctx.strokeStyle = 'rgba(120,150,230,0.28)'; ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    }
    ctx.restore();
  }

  function drawRocks() {
    for (const r of rocks) {
      const c = cellCenter(r);
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(r.rot);
      const rad = cell * 0.46;
      ctx.beginPath();
      for (let i = 0; i < r.verts.length; i++) {
        const a = (i / r.verts.length) * Math.PI * 2, rr = rad * r.verts[i];
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.1, 0, 0, rad);
      const b = Math.floor(70 * r.shade);
      g.addColorStop(0, `rgb(${b + 40},${b + 44},${b + 54})`);
      g.addColorStop(1, `rgb(${b - 20},${b - 18},${b - 8})`);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(20,24,34,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';         // a couple of craters
      ctx.beginPath(); ctx.arc(rad * 0.2, rad * 0.1, rad * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-rad * 0.25, rad * 0.28, rad * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawCrystal() {
    const c = cellCenter(crystal);
    const pulse = 1 + 0.12 * Math.sin(runTime * 6);
    const r = cell * 0.3 * pulse;
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(runTime * 0.9);
    ctx.shadowBlur = 20; ctx.shadowColor = '#7fe8ff';
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#eaffff'); g.addColorStop(0.5, '#8ff0ff'); g.addColorStop(1, '#39b7e8');
    ctx.fillStyle = g;
    ctx.beginPath();                              // faceted kyber shard
    ctx.moveTo(0, -r * 1.5); ctx.lineTo(r, -r * 0.2); ctx.lineTo(r * 0.6, r * 1.4);
    ctx.lineTo(-r * 0.6, r * 1.4); ctx.lineTo(-r, -r * 0.2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.lineTo(0, r * 1.4); ctx.stroke();
    ctx.restore();
  }

  function drawPowerCell() {
    const c = cellCenter(powerCell);
    const pulse = 1 + 0.14 * Math.sin(runTime * 9);
    const r = cell * 0.34 * pulse;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.shadowBlur = 22; ctx.shadowColor = '#ffb03c';
    ctx.rotate(runTime * 1.4);
    ctx.fillStyle = '#ffce6a';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {                 // hexagonal power cell
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.rotate(-runTime * 1.4);
    ctx.fillStyle = '#7a3d00'; ctx.font = '700 ' + (cell * 0.4) + 'px Orbitron, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', 0, cell * 0.02);
    // life ring
    ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (powerCell.life / CONFIG.powerLife)); ctx.stroke();
    ctx.restore();
  }

  function drawTrail() {
    const a = alive ? Math.min(1, acc / tickInterval) : 0;
    const pts = [];
    for (let i = 0; i < segs.length; i++) {
      const from = i < prevSegs.length ? prevSegs[i] : segs[i];
      pts.push(lerpCell(from, segs[i], a));
    }
    const ghost = phasing() || grace > 0;

    // halo pass — one soft glowing stroke down the whole trail
    ctx.save();
    ctx.globalAlpha = ghost ? 0.18 : 0.32;
    ctx.strokeStyle = pilot.color; ctx.lineWidth = cell * 0.86;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowBlur = 16; ctx.shadowColor = pilot.color;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].jump) { started = false; continue; }
      if (!started) { ctx.moveTo(pts[i].x, pts[i].y); started = true; }
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();

    // body pass — bright cores, colour-shifting along the length
    for (let i = pts.length - 1; i >= 1; i--) {
      const t = i / pts.length;
      const light = 42 + 26 * (1 - t);
      ctx.globalAlpha = ghost ? 0.4 : (0.55 + 0.45 * (1 - t));
      ctx.fillStyle = `hsl(${(hsl.h + hue * 0.25 + i * 5) % 360}, ${hsl.s}%, ${light}%)`;
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, cell * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawShip(pts[0], a);
  }

  function drawShip(p, a) {
    const ang = Math.atan2(dir.y, dir.x);
    const r = cell * 0.5;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(ang);
    const ghost = phasing();
    // engine flare (longer under Overdrive)
    const flare = overdrive() ? 1.9 : 1;
    ctx.save();
    ctx.globalAlpha = 0.8; ctx.shadowBlur = 18; ctx.shadowColor = pilot.color; ctx.fillStyle = pilot.color;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.28); ctx.lineTo(-r * (0.9 + flare), 0); ctx.lineTo(-r * 0.4, r * 0.28);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // hull
    ctx.globalAlpha = ghost ? 0.55 : 1;
    ctx.fillStyle = '#eef3ff';
    ctx.strokeStyle = pilot.color; ctx.lineWidth = 2;
    ctx.shadowBlur = ghost ? 16 : 8; ctx.shadowColor = pilot.color;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.5, -r * 0.7);
    ctx.lineTo(-r * 0.85, -r * 0.42);
    ctx.lineTo(-r * 0.42, 0);
    ctx.lineTo(-r * 0.85, r * 0.42);
    ctx.lineTo(-r * 0.5, r * 0.7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // cockpit
    ctx.shadowBlur = 0; ctx.globalAlpha = ghost ? 0.6 : 1;
    ctx.fillStyle = pilot.color;
    ctx.beginPath(); ctx.arc(r * 0.16, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // shield bubble
    if (shield || grace > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * Math.abs(Math.sin(runTime * 8));
      ctx.strokeStyle = ABILITY.DEFLECTOR.color; ctx.lineWidth = 2.5;
      ctx.shadowBlur = 14; ctx.shadowColor = ABILITY.DEFLECTOR.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, cell * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawHunter() {
    const a = Math.min(1, hacc / hunterInterval);
    const p = lerpCell({ x: hunter.px, y: hunter.py }, { x: hunter.x, y: hunter.y }, a);
    const x = p.jump ? cellCenter(hunter).x : p.x, y = p.jump ? cellCenter(hunter).y : p.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(runTime * 2);
    ctx.shadowBlur = 16; ctx.shadowColor = '#ff3b3b'; ctx.fillStyle = '#c62828';
    const r = cell * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {                 // spiked seeker mine
      const a2 = (i / 8) * Math.PI * 2, rr = i % 2 ? r : r * 0.62;
      const px = Math.cos(a2) * rr, py = Math.sin(a2) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.rotate(-runTime * 2);
    ctx.shadowBlur = 0; ctx.fillStyle = '#ffce6a';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b0a0a';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (const q of particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, q.life));
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats() {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 20px Orbitron, system-ui, sans-serif';
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color; ctx.shadowBlur = 8; ctx.shadowColor = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawSlowTint() {
    ctx.save();
    ctx.globalAlpha = 0.10; ctx.fillStyle = ABILITY.FORESIGHT.color;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------- HUD ---------- */

  function drawHUD() {
    ctx.save();
    // top scrim for readability
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, 'rgba(4,6,14,0.66)'); g.addColorStop(1, 'rgba(4,6,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 96);

    // score + best (centre)
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.font = '800 46px Orbitron, system-ui, sans-serif';
    ctx.fillStyle = '#eaf2ff'; ctx.shadowBlur = 16; ctx.shadowColor = pilot.color;
    ctx.fillText(score, W / 2, 12);
    ctx.shadowBlur = 0; ctx.font = '600 14px Orbitron, system-ui, sans-serif'; ctx.fillStyle = '#8fa0c8';
    ctx.fillText('BEST ' + best, W / 2, 62);

    // pilot + length (left)
    Portraits.draw(ctx, pilot.face, 40, 40, 40, pilot.color);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '700 16px Orbitron, system-ui, sans-serif'; ctx.fillStyle = '#e7edff';
    ctx.fillText(pilot.title.toUpperCase(), 66, 28);
    ctx.font = '600 13px Orbitron, system-ui, sans-serif'; ctx.fillStyle = '#8fa0c8';
    ctx.fillText('LENGTH ' + len, 66, 50);

    // combo flourish under the score
    if (combo > 1) {
      ctx.textAlign = 'center';
      ctx.font = '800 18px Orbitron, system-ui, sans-serif';
      ctx.globalAlpha = 0.7 + 0.3 * Math.abs(Math.sin(runTime * 8));
      ctx.fillStyle = '#ffd24a'; ctx.shadowBlur = 10; ctx.shadowColor = '#ffd24a';
      ctx.fillText('COMBO x' + combo, W / 2, 84);
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }

    // ability meter (right)
    const ab = ABILITY[pilot.ability];
    const mw = 168, mh = 9, mx = W - 40 - mw, my = 30;
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.font = '700 13px Orbitron, system-ui, sans-serif'; ctx.fillStyle = '#c9d4f2';
    ctx.fillText(ab.name.toUpperCase(), W - 40, my - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(mx, my, mw, mh, 4); ctx.fill();
    const ready = meter >= 100 && !(pilot.ability === 'DEFLECTOR' && shield) && !ability;
    ctx.fillStyle = ready ? ab.color : pilot.color;
    ctx.globalAlpha = ready ? (0.6 + 0.4 * Math.abs(Math.sin(runTime * 5))) : 0.85;
    roundRect(mx, my, mw * (meter / 100), mh, 4); ctx.fill();
    ctx.globalAlpha = 1;
    if (ready) {
      ctx.textAlign = 'right'; ctx.font = '700 11px Orbitron, system-ui, sans-serif';
      ctx.fillStyle = ab.color; ctx.fillText('READY — SPACE', W - 40, my + 26);
    } else if (ability) {
      ctx.textAlign = 'right'; ctx.font = '700 11px Orbitron, system-ui, sans-serif';
      ctx.fillStyle = ab.color; ctx.fillText('ACTIVE', W - 40, my + 26);
    } else if (pilot.ability === 'DEFLECTOR' && shield) {
      ctx.textAlign = 'right'; ctx.font = '700 11px Orbitron, system-ui, sans-serif';
      ctx.fillStyle = ab.color; ctx.fillText('SHIELD UP', W - 40, my + 26);
    }
    ctx.restore();
  }

  function drawCountdown() {
    const n = Math.ceil(countdown);
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.75 * Math.min(1, (countdown % 1) + 0.25);
    ctx.font = '800 130px Orbitron, system-ui, sans-serif';
    ctx.fillStyle = '#cfe0ff'; ctx.shadowBlur = 30; ctx.shadowColor = pilot.color;
    ctx.fillText(n > 0 ? n : 'GO', W / 2, H / 2 - 10);
    ctx.globalAlpha = 0.9; ctx.shadowBlur = 0;
    ctx.font = '600 18px Orbitron, system-ui, sans-serif'; ctx.fillStyle = '#9fb0d8';
    ctx.fillText('THREAD THE FIELD', W / 2, H / 2 + 70);
    ctx.restore();
  }

  function drawBanner(t, sub) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,6,14,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 72px Orbitron, system-ui, sans-serif';
    ctx.fillStyle = '#eaf2ff'; ctx.shadowBlur = 24; ctx.shadowColor = '#6aa9ff';
    ctx.fillText(t, W / 2, H / 2 - 20);
    ctx.shadowBlur = 0; ctx.font = '400 20px system-ui, sans-serif'; ctx.fillStyle = '#9fb0d8';
    ctx.fillText(sub, W / 2, H / 2 + 40);
    ctx.restore();
  }

  /* ---------- helpers ---------- */

  function cellCenter(c) { return { x: c.x * cell + cell / 2, y: c.y * cell + cell / 2 }; }

  function lerpCell(from, to, a) {
    if (Math.abs(from.x - to.x) > 1 || Math.abs(from.y - to.y) > 1) {
      const c = cellCenter(to); return { x: c.x, y: c.y, jump: true };   // wrapped — snap
    }
    const f = cellCenter(from), t = cellCenter(to);
    return { x: f.x + (t.x - f.x) * a, y: f.y + (t.y - f.y) * a, jump: false };
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function hexToHsl(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hh, ss, ll = (max + min) / 2;
    if (max === min) { hh = ss = 0; }
    else {
      const d = max - min;
      ss = ll > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: hh = (g - b) / d + (g < b ? 6 : 0); break;
        case g: hh = (b - r) / d + 2; break;
        default: hh = (r - g) / d + 4;
      }
      hh /= 6;
    }
    return { h: hh * 360, s: Math.round(ss * 100), l: Math.round(ll * 100) };
  }

  /* ---------- loop ---------- */

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (now - last) / 1000) || 0;
    last = now;
    if (state === 'playing') update(dt);
    else if (state === 'over') { updateParticles(dt); updateFloats(dt); driftSpace(dt); shake *= 0.86; }
    else if (state === 'idle') { driftSpace(dt); updateParticles(dt); }
    render();
  }

  // A small read-only status snapshot — handy for an external HUD or a test rig.
  function getSnapshot() {
    return {
      state, alive, score, len, eaten, meter, best, countdown,
      head: segs && segs[0] ? { x: segs[0].x, y: segs[0].y } : null,
      crystal: crystal ? { x: crystal.x, y: crystal.y } : null,
      dir: dir ? { x: dir.x, y: dir.y } : null,
      shield, ability: ability ? ability.type : null,
    };
  }

  return {
    attach, start, stop, togglePause, getBest, getSnapshot,
    getState: () => state,
    isPaused: () => state === 'paused',
  };
})();
