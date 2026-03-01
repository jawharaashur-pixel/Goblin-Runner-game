/* ===== روابط الصور ===== */

const IMG = {

  player: "https://i.postimg.cc/KYmhK9Lm/1000054531.png",

  goblin: "https://i.postimg.cc/rmmm4yW2/warrior-2D-sprite-2.png",

  ground: "https://i.postimg.cc/TYSrYSzV/1000055070.png",

  bg:     "https://i.postimg.cc/c1k3X2Lq/IMG-20260224-234721.png"

};

/* ===== إعدادات اللعبة ===== */

const CFG = {

  gravity: 2200,

  jumpVel: 820,

  speed: 420,

  speedInc: 10,

  spawnMin: 0.9,

  spawnMax: 1.6,

  playerW: 58,

  playerH: 58,

  goblinW: 54,

  goblinH: 54,

  // أبعاد الأرض سيتم ضبطها ديناميكيًا حسب الشاشة

  groundH: 120,

  groundDrawY: 260,

  groundLineY: 266

};

const canvas = document.getElementById("game");

const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");

const highEl = document.getElementById("highScore");

const overlay = document.getElementById("overlay");

const overText = document.getElementById("overText");

const restartBtn = document.getElementById("restart");

const jumpBtn = document.getElementById("jumpBtn");

const musicBtn = document.getElementById("musicBtn");

const bgm = document.getElementById("bgm");

/* =========================================================

   Fullscreen Canvas Resize

   ========================================================= */

let W = 0, H = 0, DPR = 1;

function resizeCanvas(){

  DPR = Math.min(2, window.devicePixelRatio || 1);

  W = Math.floor(window.innerWidth);

  H = Math.floor(window.innerHeight);

  canvas.width  = Math.floor(W * DPR);

  canvas.height = Math.floor(H * DPR);

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // نرسم بوحدات CSS

  // ضبط الأرض حسب ارتفاع الشاشة

  CFG.groundH = Math.max(90, Math.min(160, Math.floor(H * 0.22)));

  CFG.groundDrawY = Math.floor(H - CFG.groundH);

  CFG.groundLineY = CFG.groundDrawY + 6;

  // ضبط حجم اللاعب/الغوبلين حسب الشاشة (مناسب للموبايل)

  const base = Math.max(42, Math.min(72, Math.floor(H * 0.11)));

  CFG.playerW = base;

  CFG.playerH = base;

  CFG.goblinW = Math.floor(base * 0.92);

  CFG.goblinH = Math.floor(base * 0.92);

}

window.addEventListener("resize", resizeCanvas);

window.addEventListener("orientationchange", resizeCanvas);

resizeCanvas();

/* =========================================================

   High Score

   ========================================================= */

const HIGH_KEY = "dino_high_score_v2";

let highScore = Number(localStorage.getItem(HIGH_KEY) || "0");

highEl.textContent = String(highScore);

function setHighScore(v){

  highScore = v;

  localStorage.setItem(HIGH_KEY, String(highScore));

  highEl.textContent = String(highScore);

}

/* =========================================================

   SFX برمجية

   ========================================================= */

let audioCtx = null;

let masterGain = null;

function initSfx(){

  if (audioCtx) return;

  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  masterGain = audioCtx.createGain();

  masterGain.gain.value = 0.14;

  masterGain.connect(audioCtx.destination);

}

function unlockAudio(){

  initSfx();

  if (audioCtx.state === "suspended") audioCtx.resume();

}

function beep({freq=440, duration=0.08, type="square", vol=0.22, attack=0.004, release=0.06} = {}){

  if (!audioCtx) return;

  const now = audioCtx.currentTime;

  const osc = audioCtx.createOscillator();

  const g = audioCtx.createGain();

  osc.type = type;

  osc.frequency.setValueAtTime(freq, now);

  g.gain.setValueAtTime(0.0001, now);

  g.gain.linearRampToValueAtTime(vol, now + attack);

  g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(duration, attack + release));

  osc.connect(g);

  g.connect(masterGain);

  osc.start(now);

  osc.stop(now + duration);

}

function glide({startFreq=600, endFreq=160, duration=0.28, type="sawtooth", vol=0.22} = {}){

  if (!audioCtx) return;

  const now = audioCtx.currentTime;

  const osc = audioCtx.createOscillator();

  const g = audioCtx.createGain();

  osc.type = type;

  osc.frequency.setValueAtTime(startFreq, now);

  osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  g.gain.setValueAtTime(0.0001, now);

  g.gain.linearRampToValueAtTime(vol, now + 0.01);

  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(g);

  g.connect(masterGain);

  osc.start(now);

  osc.stop(now + duration);

}

function sfxJump(){ unlockAudio(); beep({freq:720,duration:0.07,type:"square",vol:0.20}); beep({freq:980,duration:0.05,type:"triangle",vol:0.12,attack:0.002,release:0.04}); }

function sfxPoint(){ unlockAudio(); beep({freq:880,duration:0.05,type:"triangle",vol:0.16}); beep({freq:1175,duration:0.06,type:"triangle",vol:0.13}); }

function sfxGameOver(){ unlockAudio(); glide({startFreq:520,endFreq:140,duration:0.35,type:"sawtooth",vol:0.20}); setTimeout(()=>beep({freq:120,duration:0.12,type:"square",vol:0.16}),120); }

/* =========================================================

   Music Loop

   ========================================================= */

let musicOn = true;

bgm.loop = true;

bgm.volume = 0.55;

async function tryPlayMusic(){

  if (!musicOn) return;

  try{ await bgm.play(); } catch(e){}

}

function pauseMusic(){ bgm.pause(); }

musicBtn.addEventListener("click", async () => {

  unlockAudio();

  musicOn = !musicOn;

  musicBtn.textContent = musicOn ? "🎵" : "🔇";

  if (musicOn) await tryPlayMusic();

  else pauseMusic();

});

/* =========================================================

   Load images

   ========================================================= */

function loadImage(url){

  return new Promise((resolve,reject)=>{

    const im = new Image();

    im.crossOrigin = "anonymous";

    im.onload = ()=>resolve(im);

    im.onerror = reject;

    im.src = url;

  });

}

let assets = {};

(async function start(){

  try{

    const [player, goblin, ground, bg] = await Promise.all([

      loadImage(IMG.player),

      loadImage(IMG.goblin),

      loadImage(IMG.ground),

      loadImage(IMG.bg),

    ]);

    assets = { player, goblin, ground, bg };

    reset();

    requestAnimationFrame(loop);

  }catch(e){

    console.error(e);

    alert("فشل تحميل الصور. تأكد أن الروابط تعمل.");

  }

})();

/* =========================================================

   Game state

   ========================================================= */

let lastT = 0;

let running = true;

const player = { x: 0, y: 0, vy: 0, onGround: true };

let obstacles = [];

let spawnTimer = 0;

let speed = CFG.speed;

let score = 0;

let groundOffset = 0;

let bgOffset = 0;

let lastPointBeep = 0;

function groundTopY(){ return CFG.groundLineY; }

async function onUserInteract(){

  unlockAudio();

  await tryPlayMusic();

}

function jump(){

  if (!running) return;

  onUserInteract();

  if (player.onGround){

    player.vy = -CFG.jumpVel;

    player.onGround = false;

    sfxJump();

  }

}

window.addEventListener("keydown", (e)=>{

  if (e.code === "Space" || e.code === "ArrowUp") jump();

});

canvas.addEventListener("pointerdown", jump);

jumpBtn.addEventListener("pointerdown", (e)=>{ e.preventDefault(); jump(); });

restartBtn.addEventListener("click", async () => {

  await onUserInteract();

  reset();

});

window.addEventListener("keydown", async (e)=>{

  if (!running && (e.code === "Enter" || e.code === "Space")){

    await onUserInteract();

    reset();

  }

});

function spawnGoblin(){

  obstacles.push({ x: W + 40, w: CFG.goblinW, h: CFG.goblinH });

}

function hit(a,b){

  return a.x < b.x + b.w &&

         a.x + a.w > b.x &&

         a.y < b.y + b.h &&

         a.y + a.h > b.y;

}

function drawTiledBG(img, dx){

  // تكرار الخلفية على العرض

  const scale = H / img.height;

  const tw = img.width * scale;

  bgOffset = (bgOffset + dx) % tw;

  let x = -bgOffset;

  while (x < W){

    ctx.drawImage(img, 0,0,img.width,img.height, x,0, tw,H);

    x += tw;

  }

}

function drawTiledGround(img, dx){

  const scale = CFG.groundH / img.height;

  const tw = img.width * scale;

  groundOffset = (groundOffset + dx) % tw;

  let x = -groundOffset;

  while (x < W){

    ctx.drawImage(img, 0,0,img.width,img.height, x,CFG.groundDrawY, tw,CFG.groundH);

    x += tw;

  }

}

function gameOver(){

  if (!running) return;

  running = false;

  const finalScore = Math.floor(score);

  if (finalScore > highScore) setHighScore(finalScore);

  overText.textContent = `Game Over — Score ${finalScore}`;

  overlay.classList.remove("hidden");

  sfxGameOver();

  // الموسيقى Loop وتبقى شغالة

}

function reset(){

  lastT = 0;

  running = true;

  overlay.classList.add("hidden");

  // مكان اللاعب ثابت نسبيًا من اليسار

  player.x = Math.floor(W * 0.13);

  player.y = groundTopY() - CFG.playerH;

  player.vy = 0;

  player.onGround = true;

  obstacles = [];

  spawnTimer = 0;

  speed = CFG.speed;

  score = 0;

  scoreEl.textContent = "0";

  lastPointBeep = 0;

  groundOffset = 0;

  bgOffset = 0;

  if (musicOn) bgm.play().catch(()=>{});

}

function update(dt){

  // فيزياء اللاعب

  player.vy += CFG.gravity * dt;

  player.y += player.vy * dt;

  const floorY = groundTopY() - CFG.playerH;

  if (player.y >= floorY){

    player.y = floorY;

    player.vy = 0;

    player.onGround = true;

  }

  // سباون

  spawnTimer -= dt;

  if (spawnTimer <= 0){

    spawnGoblin();

    spawnTimer = CFG.spawnMin + Math.random()*(CFG.spawnMax - CFG.spawnMin);

  }

  // تحريك العوائق

  for (const o of obstacles) o.x -= speed * dt;

  obstacles = obstacles.filter(o => o.x + o.w > -60);

  // تصادم

  const pRect = { x: player.x, y: player.y, w: CFG.playerW, h: CFG.playerH };

  for (const o of obstacles){

    const oRect = { x: o.x, y: groundTopY() - o.h, w: o.w, h: o.h };

    if (hit(pRect, oRect)){

      gameOver();

      break;

    }

  }

  // سكور + سرعة

  score += dt * 10;

  const intScore = Math.floor(score);

  scoreEl.textContent = String(intScore);

  speed += CFG.speedInc * dt;

  // صوت نقطة كل 100

  if (intScore >= lastPointBeep + 100){

    lastPointBeep = intScore - (intScore % 100);

    sfxPoint();

  }

}

function draw(dt){

  ctx.clearRect(0,0,W,H);

  drawTiledBG(assets.bg, speed * dt * 0.10);

  drawTiledGround(assets.ground, speed * dt);

  // خط الوقوف (اختياري)

  ctx.strokeStyle = "rgba(255,255,255,0.18)";

  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.moveTo(0, CFG.groundLineY);

  ctx.lineTo(W, CFG.groundLineY);

  ctx.stroke();

  // اللاعب

  ctx.drawImage(assets.player, player.x, player.y, CFG.playerW, CFG.playerH);

  // الغوبلين كعوائق

  for (const o of obstacles){

    const oy = groundTopY() - o.h;

    ctx.drawImage(assets.goblin, o.x, oy, o.w, o.h);

  }

}

function loop(t){

  if (!lastT) lastT = t;

  const dt = Math.min(0.033, (t - lastT)/1000);

  lastT = t;

  if (running) update(dt);

  draw(dt);

  requestAnimationFrame(loop);

}