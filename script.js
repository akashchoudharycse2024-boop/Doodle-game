const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const GRAVITY = 0.35, JUMP = -11, SPEED = 5;

let player, platforms, score, state = "ready";
let best = 0;
const keys = { left: false, right: false };

// Create one platform at height y
function makePlatform(y) {
  const roll = Math.random();
  let type = "normal";
  if (score > 500 && roll < 0.2) type = "moving";
  return { x: Math.random() * (W - 70), y, w: 70, h: 12, type, dir: 1, gone: false };
}

function reset() {
  score = 0;
  player = { x: W / 2 - 15, y: H - 80, w: 30, h: 36, vy: JUMP };
  platforms = [{ x: W / 2 - 35, y: H - 30, w: 70, h: 12, type: "normal", dir: 1, gone: false }];
  for (let y = H - 100; y > -80; y -= 70) platforms.push(makePlatform(y));
}

function update() {
  if (keys.left) player.x -= SPEED;
  if (keys.right) player.x += SPEED;
  // Wrap around the screen edges
  if (player.x > W) player.x = -player.w;
  if (player.x < -player.w) player.x = W;

  const oldBottom = player.y + player.h;
  player.vy += GRAVITY;
  player.y += player.vy;
  const bottom = player.y + player.h;

  for (const p of platforms) {
    if (p.type === "moving") {
      p.x += 2 * p.dir;
      if (p.x < 0 || p.x + p.w > W) p.dir *= -1;
    }
    // Bounce only when falling onto the top of a platform
    if (!p.gone && player.vy > 0 && oldBottom <= p.y && bottom >= p.y &&
        player.x + player.w > p.x && player.x < p.x + p.w) {
      player.y = p.y - player.h;
      player.vy = JUMP;
      if (p.type === "fragile") p.gone = true;
    }
  }

  // Scroll the world down when the player climbs
  if (player.y < H / 2) {
    const shift = H / 2 - player.y;
    player.y = H / 2;
    score += Math.round(shift);
    for (const p of platforms) p.y += shift;
  }

  platforms = platforms.filter(p => p.y < H);

  // Add new platforms above the screen
  let top = Math.min(...platforms.map(p => p.y));
  while (top > -80) {
    top -= 70 + Math.min(score / 300, 30);
    platforms.push(makePlatform(top));
    // Extra breakable platform as a trap; the safe path stays solid
    if (Math.random() < 0.25) {
      const trap = makePlatform(top + 35);
      trap.type = "fragile";
      platforms.push(trap);
    }
  }

  if (player.y > H) {
    state = "over";
    best = Math.max(best, score);
    startBtn.textContent = "Play again";
  }
  document.getElementById("score").textContent = score;
  document.getElementById("best").textContent = best;
}

function draw() {
  ctx.fillStyle = "#1f3a5f";
  ctx.fillRect(0, 0, W, H);

  const colors = { normal: "#80ed99", moving: "#4cc9f0", fragile: "#ef476f" };
  for (const p of platforms) {
    if (p.gone) continue;
    ctx.fillStyle = colors[p.type];
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }

  // Player: a little paper lantern
  const { x, y, w, h } = player;
  ctx.fillStyle = "#ffc857";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#14213d";
  ctx.fillRect(x + 7, y, w - 14, 5);
  ctx.fillRect(x + 7, y + h - 5, w - 14, 5);
  ctx.fillRect(x + 8, y + 14, 4, 6);
  ctx.fillRect(x + 18, y + 14, 4, 6);

  if (state !== "play") {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText(state === "over" ? "Game over" : "Press Start", W / 2, H / 3);
  }
}

function startGame() {
  reset();
  state = "play";
  startBtn.textContent = "Restart";
  startBtn.blur();
}

const startBtn = document.getElementById("start");
startBtn.addEventListener("click", startGame);

// Keyboard controls
function setKey(e, down) {
  const k = e.key.toLowerCase();
  if (k === "arrowleft" || k === "a") keys.left = down;
  if (k === "arrowright" || k === "d") keys.right = down;
  if (k.startsWith("arrow")) e.preventDefault();
}
document.addEventListener("keydown", e => setKey(e, true));
document.addEventListener("keyup", e => setKey(e, false));

// Touch and mouse controls
for (const side of ["left", "right"]) {
  const btn = document.getElementById(side);
  btn.addEventListener("pointerdown", () => keys[side] = true);
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) {
    btn.addEventListener(ev, () => keys[side] = false);
  }
}

// Game loop at a steady 60 updates per second
let last = 0, lag = 0;
function loop(time) {
  lag += Math.min(time - last, 100);
  last = time;
  while (lag >= 1000 / 60) {
    if (state === "play") update();
    lag -= 1000 / 60;
  }
  draw();
  requestAnimationFrame(loop);
}

reset();
requestAnimationFrame(loop);
