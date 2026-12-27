const LANE_WIDTH = 3.2;
const LEVEL_1_GOAL_DISTANCE = 600; // Matches finishZ = -1200

const canvas = document.getElementById('game-canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 260);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;

const sound = new SoundManager();
const wizard = new Wizard(scene);
const world = new WinterWorld(scene, LANE_WIDTH);

let state = 'menu';
let speed = 24;
let score = 0;
let distance = 0;
let stars = 0;
let gifts = 0;
let lives = 3;
let invulnTimer = 0;
let magnetTimer = 0;
let lastTime = performance.now();

const menuScreen = document.getElementById('menu-screen');
const controlsScreen = document.getElementById('controls-screen');
const pauseScreen = document.getElementById('pause-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const levelIntroScreen = document.getElementById('level-intro-screen');
const levelCompleteScreen = document.getElementById('level-complete-screen');
const puzzleScreen = document.getElementById('puzzle-screen');
const memoryScreen = document.getElementById('memory-screen');
const timingScreen = document.getElementById('timing-screen');
const finaleScreen = document.getElementById('finale-screen');
const hud = document.getElementById('hud');

function hideAllOverlays() {
  [
    menuScreen, controlsScreen, pauseScreen, gameoverScreen,
    levelIntroScreen, levelCompleteScreen, puzzleScreen, memoryScreen, timingScreen, finaleScreen
  ].forEach((el) => {
    if (el) el.classList.add('hidden');
  });
}

function goHome() {
  starTiming.stop();
  state = 'menu';
  hud.classList.add('hidden');
  hideAllOverlays();
  menuScreen.classList.remove('hidden');
  loadScores();
}

function showLevelIntro(title, desc, controls, btnText, onStart) {
  state = 'intro';
  hud.classList.add('hidden');
  hideAllOverlays();
  document.getElementById('level-intro-title').textContent = title;
  document.getElementById('level-intro-desc').textContent = desc;
  document.getElementById('level-intro-controls').textContent = controls;
  const btn = document.getElementById('start-level-btn');
  btn.textContent = btnText;
  btn.onclick = onStart;
  levelIntroScreen.classList.remove('hidden');
}

function showLevelComplete(title, msg, btnText, onNext) {
  state = 'transition';
  hud.classList.add('hidden');
  hideAllOverlays();
  document.getElementById('level-complete-title').textContent = title;
  document.getElementById('level-complete-msg').textContent = msg;
  const btn = document.getElementById('next-level-btn');
  btn.textContent = btnText;
  btn.onclick = onNext;
  levelCompleteScreen.classList.remove('hidden');
  celebrateBig(`🎉 ${title}`);
}

// Level 2: Enchanted Slip
const zipPuzzle = new ZipPuzzle(() => {
  score += 500;
  sound.powerup();
  showLevelComplete(
    'Level 2 Complete!',
    'You decoded the Enchanted Slip and unlocked the Christmas Baubles & Tinsel!',
    'Start Level 3: Match',
    () => startLevel3()
  );
});

function startLevel2() {
  showLevelIntro(
    'Level 2: The Enchanted Slip',
    'A magic number will briefly flash on a parchment slip before sealing shut. Memorize and enter it correctly across 3 rounds to unlock the Christmas Baubles & Tinsel.',
    'Controls: Tap "Open Slip" to peek • Type the number • Cast Answer',
    'Open the Puzzle',
    () => {
      state = 'puzzle';
      hud.classList.add('hidden');
      hideAllOverlays();
      puzzleScreen.classList.remove('hidden');
      zipPuzzle.reset();
    }
  );
}

// Level 3: Snowflake Match (Memory Pairs)
const candleGame = new CandleMemoryGame(sound, () => {
  score += 600;
  sound.powerup();
  showLevelComplete(
    'Level 3 Complete!',
    'You matched all the Hogwarts pairs and unlocked the Golden Fairy Lights!',
    'Start Level 4: The Star',
    () => startLevel4()
  );
});

function startLevel3() {
  showLevelIntro(
    'Level 3: Snowflake Match',
    'Flip the frosted cards two at a time to find all 6 matching Hogwarts Christmas pairs and unlock the Golden Fairy Lights.',
    'Controls: Click or tap cards to flip and match pairs',
    'Start Matching',
    () => {
      state = 'memory';
      hud.classList.add('hidden');
      hideAllOverlays();
      memoryScreen.classList.remove('hidden');
      candleGame.start();
    }
  );
}

// Level 4: Star Timing
const starTiming = new StarTimingGame(sound, () => {
  score += 800;
  sound.powerup();
  state = 'finale';
  hud.classList.add('hidden');
  hideAllOverlays();
  document.getElementById('finale-score').textContent = Math.floor(score);
  finaleScreen.classList.remove('hidden');
  celebrateBig('🎄 Merry Christmas!');
});

function startLevel4() {
  showLevelIntro(
    'Level 4: Crown the Star',
    'A shrinking magic ring closes in around the Grand Star. Cast your spell when the blue ring overlaps the gold circle 3 times to crown the Hogwarts Christmas Tree.',
    'Controls: Press Space or tap "Cast Spell"',
    'Cast the Final Spell',
    () => {
      state = 'timing';
      hud.classList.add('hidden');
      hideAllOverlays();
      timingScreen.classList.remove('hidden');
      starTiming.start();
    }
  );
}

document.getElementById('finale-replay-btn').onclick = () => startGame();

async function loadScores() {
  const list = document.getElementById('scores-list');
  if (!list) return;
  try {
    const res = await fetch('/api/scores');
    const data = await res.json();
    list.innerHTML = data.length
      ? data.map((s, i) => `<li>${i + 1}. ${s.name} — ${s.score} pts (${s.distance}m)</li>`).join('')
      : '<li>No scores yet. Be the first!</li>';
  } catch {
    list.innerHTML = '<li>Leaderboard offline</li>';
  }
}

async function saveScore() {
  const name = document.getElementById('player-name').value.trim() || 'Wizard';
  try {
    await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, score, distance })
    });
    document.getElementById('save-score-btn').disabled = true;
    loadScores();
  } catch (err) {
    console.error('Could not save score', err);
  }
}

function startGame() {
  sound.init();
  starTiming.stop();
  showLevelIntro(
    'Level 1: The Forest Run',
    'Dash through the snowy Forbidden Forest to reach the finish ribbon at 600m. Dodge logs and branches while collecting golden stars, gifts, shields, and magnets!',
    'Desktop: A/D or ←/→ Move • W/↑/Space Jump • S/↓ Slide  |  Mobile: Swipe ←/→/↑/↓',
    'Begin Run',
    () => beginLevel1()
  );
}

function beginLevel1() {
  state = 'playing';
  speed = 24;
  score = 0;
  distance = 0;
  stars = 0;
  gifts = 0;
  lives = 3;
  invulnTimer = 0;
  magnetTimer = 0;
  wizard.reset();
  world.clearDynamic();
  const saveBtn = document.getElementById('save-score-btn');
  if (saveBtn) saveBtn.disabled = false;

  hideAllOverlays();
  hud.classList.remove('hidden');
  updateHUD();
}

function endGame() {
  state = 'gameover';
  hud.classList.add('hidden');
  hideAllOverlays();
  gameoverScreen.classList.remove('hidden');
  document.getElementById('final-score').textContent = Math.floor(score);
  document.getElementById('final-distance').textContent = Math.floor(distance);
}

function updateHUD() {
  document.getElementById('hud-score').textContent = Math.floor(score);
  document.getElementById('hud-distance').textContent = `${Math.min(LEVEL_1_GOAL_DISTANCE, Math.floor(distance))}/${LEVEL_1_GOAL_DISTANCE}`;
  document.getElementById('hud-stars').textContent = stars;
  const giftsTop = document.getElementById('hud-gifts');
  if (giftsTop) giftsTop.textContent = gifts;
  const giftsBottom = document.getElementById('hud-gifts-bottom');
  if (giftsBottom) giftsBottom.textContent = gifts;
  document.getElementById('hud-lives').textContent = '◆'.repeat(lives);
  document.getElementById('hud-health-bar').style.width = `${(lives / 3) * 100}%`;
  document.getElementById('slot-shield').classList.toggle('active', wizard.shieldActive);
  const magnetSlot = document.getElementById('slot-magnet');
  if (magnetSlot) magnetSlot.classList.toggle('active', magnetTimer > 0);
}

function checkCollisions() {
  const px = wizard.group.position.x;
  const pz = wizard.group.position.z;

  for (let i = world.collectibles.length - 1; i >= 0; i--) {
    const c = world.collectibles[i];
    if (Math.hypot(c.position.x - px, c.position.z - pz) < 1.9) {
      if (c.userData.type === 'shield') {
        wizard.shieldActive = true;
        sound.powerup();
      } else if (c.userData.type === 'magnet') {
        magnetTimer = 8;
        sound.powerup();
        celebrateSmall('🧲 Magnet Active!');
      } else if (c.userData.type === 'gift') {
        gifts++;
        stars += 2;
        score += 150;
        sound.powerup();
      } else {
        stars++;
        score += 50;
        sound.star();
      }
      scene.remove(c);
      world.collectibles.splice(i, 1);
    }
  }

  if (invulnTimer > 0) return;

  for (let i = world.obstacles.length - 1; i >= 0; i--) {
    const o = world.obstacles[i];
    if (Math.hypot(o.position.x - px, o.position.z - pz) < 1.55) {
      const dodgedLow = o.userData.type === 'low' && wizard.y > 0.9;
      const dodgedHigh = o.userData.type === 'high' && wizard.isSliding;
      if (dodgedLow || dodgedHigh) continue;

      scene.remove(o);
      world.obstacles.splice(i, 1);

      if (wizard.shieldActive) {
        wizard.shieldActive = false;
        invulnTimer = 0.8;
        sound.playTone(300, 0.25, 'triangle', 0.1);
      } else {
        lives--;
        invulnTimer = 1.2;
        sound.hit();
        if (lives <= 0) {
          endGame();
        } else {
          signalLifeLost(lives);
        }
      }
    }
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state === 'playing') {
    speed = Math.min(46, speed + dt * 0.3);
    distance += speed * dt * 0.5;
    score += speed * dt * 0.8;
    if (invulnTimer > 0) invulnTimer -= dt;

    if (magnetTimer > 0) {
      magnetTimer -= dt;
      world.collectibles.forEach((c) => {
        if (c.userData.type === 'star' || c.userData.type === 'gift') {
          const dx = wizard.group.position.x - c.position.x;
          const dz = wizard.z - c.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 14) {
            c.position.x += dx * Math.min(1, dt * 9);
            c.position.z += dz * Math.min(1, dt * 9);
          }
        }
      });
    }

    wizard.update(dt, speed);
    world.update(dt, speed, wizard.z, false);
    checkCollisions();
    updateHUD();

    if (distance >= LEVEL_1_GOAL_DISTANCE) {
      if (world.finishRibbon) world.finishRibbon.visible = false;
      sound.powerup();
      showLevelComplete(
        'Level 1 Complete!',
        'You broke the Finish Ribbon at 600m and gathered the Pine Tree Base and Gifts!',
        'Start Level 2: Puzzle',
        () => startLevel2()
      );
    }

    const headBob = wizard.isJumping ? 0 : Math.abs(Math.sin(wizard.animTime)) * 0.08;
    camera.position.set(
      wizard.group.position.x * 0.55,
      4.1 + wizard.y * 0.25 + headBob,
      wizard.z + 7.6
    );
    camera.lookAt(
      wizard.group.position.x * 0.35,
      1.6 + wizard.y * 0.15,
      wizard.z - 14
    );
  } else {
    world.update(dt, 0, wizard.z, true);
  }

  renderer.render(scene, camera);
}

/* ===== Keyboard Controls ===== */
window.addEventListener('keydown', (e) => {
  if (state === 'playing') {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') wizard.setLane(wizard.lane - 1, LANE_WIDTH);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') wizard.setLane(wizard.lane + 1, LANE_WIDTH);
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
      wizard.jump();
      sound.jump();
    }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      wizard.slide();
      sound.slide();
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      state = 'paused';
      pauseScreen.classList.remove('hidden');
    }
  } else if (state === 'timing' && e.key === ' ') {
    e.preventDefault();
    starTiming.cast();
  } else if (state === 'paused' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
    state = 'playing';
    pauseScreen.classList.add('hidden');
  }
});

/* ===== Mobile Touch / Swipe Controls (Level 1) ===== */
let touchStartX = 0;
let touchStartY = 0;

window.addEventListener('touchstart', (e) => {
  if (state !== 'playing') return;
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
}, { passive: true });

window.addEventListener('touchend', (e) => {
  if (state !== 'playing') return;
  const dx = e.changedTouches[0].screenX - touchStartX;
  const dy = e.changedTouches[0].screenY - touchStartY;

  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 30) wizard.setLane(wizard.lane + 1, LANE_WIDTH);
    else if (dx < -30) wizard.setLane(wizard.lane - 1, LANE_WIDTH);
  } else {
    if (dy < -30) { wizard.jump(); sound.jump(); }
    else if (dy > 30) { wizard.slide(); sound.slide(); }
  }
}, { passive: true });

document.getElementById('play-btn').onclick = startGame;
document.getElementById('restart-btn').onclick = startGame;
const saveScoreBtn = document.getElementById('save-score-btn');
if (saveScoreBtn) saveScoreBtn.onclick = saveScore;

const instructionsBtn = document.getElementById('instructions-btn');
if (instructionsBtn && controlsScreen) {
  instructionsBtn.onclick = () => {
    menuScreen.classList.add('hidden');
    controlsScreen.classList.remove('hidden');
  };
}
const backBtn = document.getElementById('back-btn');
if (backBtn && controlsScreen) {
  backBtn.onclick = () => {
    controlsScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
  };
}

document.getElementById('pause-btn').onclick = () => {
  if (state === 'playing') {
    state = 'paused';
    pauseScreen.classList.remove('hidden');
  }
};
document.getElementById('resume-btn').onclick = () => {
  state = 'playing';
  pauseScreen.classList.add('hidden');
};
document.getElementById('quit-btn').onclick = goHome;
document.getElementById('menu-btn').onclick = goHome;
document.querySelectorAll('.home-btn').forEach((btn) => {
  btn.onclick = goHome;
});
document.getElementById('mute-btn').onclick = (e) => {
  const isMuted = sound.toggleMute();
  e.target.textContent = isMuted ? '🔇' : '🔊';
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const menuSnowCanvas = document.getElementById('menu-snow');
const msCtx = menuSnowCanvas.getContext('2d');
let menuFlakes = [];

function resizeMenuSnow() {
  menuSnowCanvas.width = window.innerWidth;
  menuSnowCanvas.height = window.innerHeight;
  menuFlakes = Array.from({ length: 140 }, () => ({
    x: Math.random() * menuSnowCanvas.width,
    y: Math.random() * menuSnowCanvas.height,
    r: 1.2 + Math.random() * 2.8,
    speedY: 0.7 + Math.random() * 1.8,
    driftX: (Math.random() - 0.5) * 0.8
  }));
}

function drawMenuSnow() {
  requestAnimationFrame(drawMenuSnow);
  if (state !== 'menu') return;
  msCtx.clearRect(0, 0, menuSnowCanvas.width, menuSnowCanvas.height);
  msCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  menuFlakes.forEach((f) => {
    msCtx.beginPath();
    msCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    msCtx.fill();
    f.y += f.speedY;
    f.x += f.driftX;
    if (f.y > menuSnowCanvas.height) { f.y = -5; f.x = Math.random() * menuSnowCanvas.width; }
    if (f.x < 0) f.x = menuSnowCanvas.width;
    if (f.x > menuSnowCanvas.width) f.x = 0;
  });
}

/* ===== Celebration & Warning Effects ===== */
function celebrateSmall(message, originEl = null) {
  if (message) {
    const toast = document.createElement('div');
    toast.className = 'fx-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 1200);
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (originEl) {
    const r = originEl.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }

  const icons = ['✨', '⭐', '✦', '🌟', '💛'];
  for (let i = 0; i < 14; i++) {
    const p = document.createElement('span');
    p.className = 'fx-particle';
    p.textContent = icons[Math.floor(Math.random() * icons.length)];
    const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
    const dist = 60 + Math.random() * 90;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 20}px`);
    p.style.setProperty('--rot', `${(Math.random() - 0.5) * 240}deg`);
    p.style.setProperty('--dur', `${650 + Math.random() * 300}ms`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }
}

function celebrateBig(message) {
  if (message) celebrateSmall(message);
  const icons = ['🎉', '✨', '⭐', '🎄', '🌟', '🎊', '💛'];
  for (let i = 0; i < 42; i++) {
    setTimeout(() => {
      const p = document.createElement('span');
      p.className = 'fx-particle';
      p.textContent = icons[Math.floor(Math.random() * icons.length)];
      p.style.left = `${Math.random() * window.innerWidth}px`;
      p.style.top = `${window.innerHeight * 0.25 + Math.random() * 80}px`;
      p.style.fontSize = `${1 + Math.random() * 0.9}rem`;
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 260}px`);
      p.style.setProperty('--dy', `${140 + Math.random() * 260}px`);
      p.style.setProperty('--rot', `${(Math.random() - 0.5) * 540}deg`);
      p.style.setProperty('--dur', `${1200 + Math.random() * 700}ms`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 2000);
    }, i * 25);
  }
}

function signalLifeLost(remainingLives) {
  const flash = document.createElement('div');
  flash.className = 'fx-damage-flash';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 600);

  const toast = document.createElement('div');
  toast.className = 'fx-toast fx-danger';
  toast.textContent = remainingLives === 1
    ? '⚠️ 1 life left!'
    : `⚠️ ${remainingLives} lives left!`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 1200);
}

window.addEventListener('resize', resizeMenuSnow);
resizeMenuSnow();
drawMenuSnow();

loadScores();
requestAnimationFrame(animate);