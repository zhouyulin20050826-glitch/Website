// MUTED RECTANGLES — p5.js + Teachable Machine
// Palette: black background, muted gray / yellow / orange rectangles only.

const PALETTES = [
  ["#6f706c", "#99978f", "#c3bda9", "#c5a33c", "#b96635"],
  ["#5e605f", "#888982", "#b8b6ad", "#d0ad47", "#a95f38"],
  ["#73716b", "#a09d94", "#cbc4b2", "#b9983a", "#c0723f"]
];

const LABELS = {
  FIREWORKS: "Set off Fireworks",
  WISH: "Make a Wish",
  COLOR: "Change Color"
};

const CONFIDENCE_THRESHOLD = 0.90;
const RESET_THRESHOLD = 0.65;
const REQUIRED_FRAMES = 4;
const COOLDOWN_MS = 1000;

let blocks = [];
let particles = [];
let globalT = 0;
let mouseEnergy = 0;
let canvas;

let paletteCurrent = PALETTES[0].map(hexToRgb);
let backgroundTransitionStart = -10000;
let backgroundTintCss = "hsl(30, 25%, 45%)";
let wishDimUntil = -1;

let imageModel;
let webcam;
let cameraRunning = false;
let classifying = false;
let candidateLabel = "";
let candidateFrames = 0;
let armed = true;
let lastTriggerAt = 0;
let lastTriggeredLabel = "";

function setup() {
  ensureInterface();
  canvas = createCanvas(windowWidth, windowHeight);
  const canvasHost = document.getElementById("canvas-host");
  if (canvasHost) canvas.parent(canvasHost);
  canvas.mousePressed(() => triggerFireworks(mouseX, mouseY));
  pixelDensity(1);
  rectMode(CENTER);
  noStroke();
  createComposition();
  wireInterface();
  setTimeout(startCamera, 700);
}

function ensureInterface() {
  if (!document.getElementById("canvas-host")) {
    const host = document.createElement("main");
    host.id = "canvas-host";
    host.setAttribute("aria-label", "Muted rectangle interaction");
    document.body.prepend(host);
  }

  if (!document.getElementById("camera-button")) {
    const panel = document.createElement("aside");
    panel.className = "hud";
    panel.setAttribute("aria-live", "polite");
    panel.innerHTML = `
      <div class="eyebrow">OBJECT / RECTANGLE</div>
      <div class="status-row"><span id="status-dot"></span><span id="status">Camera is off</span></div>
      <div id="prediction">The model is loading automatically.</div>
      <button id="camera-button" type="button">Enable camera</button>
      <div class="preview-wrap" id="preview-wrap" hidden></div>
      <details>
        <summary>Manual test controls</summary>
        <div class="test-grid">
          <button data-action="fireworks">Set off Fireworks</button>
          <button data-action="wish">Make a Wish</button>
          <button data-action="color">Change Color</button>
        </div>
      </details>`;
    document.body.appendChild(panel);
  }
}

function draw() {
  globalT += 0.012;
  drawAnimatedBackground();

  const mouseSpeed = dist(mouseX, mouseY, pmouseX, pmouseY);
  mouseEnergy = lerp(mouseEnergy, constrain(mouseSpeed / 35, 0, 1), 0.09);

  drawQuietGrid();
  blocks.forEach((block) => {
    block.update();
    block.display();
  });

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].display();
    if (particles[i].life <= 0 || particles[i].outside()) particles.splice(i, 1);
  }

  drawCursor();
}

function createComposition() {
  blocks = [];
  const amount = constrain(floor(width * height / 10500), 55, 135);
  for (let i = 0; i < amount; i++) {
    const horizontal = random() < 0.78;
    const w = horizontal ? random(18, 82) : random(5, 14);
    const h = horizontal ? random(4, 14) : random(20, 72);
    blocks.push(new SmallBlock(random(width), random(height), w, h, floor(random(5)), i));
  }
}

function drawQuietGrid() {
  push();
  stroke(135, 133, 125, 18);
  strokeWeight(1);
  const spacing = 80;
  const offsetX = (globalT * 5) % spacing;
  for (let x = -spacing + offsetX; x < width + spacing; x += spacing) line(x, 0, x, height);
  for (let y = 0; y < height; y += spacing) line(0, y, width, y);
  pop();
}

class SmallBlock {
  constructor(x, y, w, h, colorIndex, index) {
    this.x = this.homeX = x;
    this.y = this.homeY = y;
    this.baseW = this.w = w;
    this.baseH = this.h = h;
    this.colorIndex = colorIndex;
    this.index = index;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.rotVel = 0;
    this.phase = random(TWO_PI);
    this.noiseX = random(1000);
    this.noiseY = random(1000);
    this.speed = random(0.65, 1.25);
  }

  update() {
    const driftX = map(noise(this.noiseX, globalT * 0.07), 0, 1, -17, 17);
    const driftY = map(noise(this.noiseY, globalT * 0.07), 0, 1, -14, 14);
    const wave = sin(globalT * 1.8 * this.speed + this.phase) * 8;
    const targetX = this.homeX + driftX + wave;
    const targetY = this.homeY + driftY;
    const pulse = sin(globalT * 2 + this.phase);

    if (this.baseW > this.baseH) {
      this.w = this.baseW * (1 + pulse * 0.16);
      this.h = this.baseH;
    } else {
      this.h = this.baseH * (1 + pulse * 0.16);
      this.w = this.baseW;
    }

    const dx = this.x - mouseX;
    const dy = this.y - mouseY;
    const mouseDistance = sqrt(dx * dx + dy * dy);
    const radius = mouseIsPressed ? 250 : 165;
    if (mouseDistance < radius) {
      const force = map(mouseDistance, 0, radius, mouseIsPressed ? 6 : 3, 0);
      const angle = atan2(dy, dx);
      this.vx += cos(angle) * force;
      this.vy += sin(angle) * force;
      this.rotVel += random(-0.012, 0.012) * (1 + mouseEnergy * 5);
    }

    this.vx += (targetX - this.x) * 0.02;
    this.vy += (targetY - this.y) * 0.02;
    this.vx *= 0.9;
    this.vy *= 0.9;
    this.x += this.vx;
    this.y += this.vy;
    this.rotVel *= 0.89;
    this.rotation += this.rotVel;
    this.rotation = lerp(this.rotation, 0, 0.03);
  }

  display() {
    const rgb = paletteCurrent[this.colorIndex];
    const alpha = millis() < wishDimUntil ? 25.5 : 255;
    push();
    translate(this.x, this.y);
    rotate(this.rotation);
    fill(rgb.r, rgb.g, rgb.b, alpha);
    rect(0, 0, this.w, this.h, 1);
    pop();
  }

  rebuild() {
    const horizontal = random() < 0.78;
    this.baseW = horizontal ? random(18, 82) : random(5, 14);
    this.baseH = horizontal ? random(4, 14) : random(20, 72);
    const grid = 32;
    this.homeX = round(random(width) / grid) * grid;
    this.homeY = round(random(height) / grid) * grid;
    this.colorIndex = floor(random(5));
    this.vx += random(-14, 14);
    this.vy += random(-14, 14);
  }

  explode() {
    const angle = atan2(this.y - height / 2, this.x - width / 2);
    const force = random(7, 20);
    this.vx += cos(angle) * force;
    this.vy += sin(angle) * force;
    this.rotVel += random(-0.12, 0.12);
  }
}

class FireworkFragment {
  constructor(x, y, angle, speed) {
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed;
    this.life = 255;
    this.w = random(7, 28);
    this.h = random(3, 8);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.975;
    this.vy *= 0.975;
    this.life -= 4.2;
  }

  display() {
    const radius = dist(this.x, this.y, this.originX, this.originY);
    const t = constrain(radius / 270, 0, 1);
    const rgb = mixRgb(
      { r: 211, g: 177, b: 62 },
      { r: 132, g: 61, b: 31 },
      smoothStep(t)
    );
    push();
    translate(this.x, this.y);
    rotate(atan2(this.vy, this.vx));
    fill(rgb.r, rgb.g, rgb.b, this.life);
    rect(0, 0, this.w, this.h, 1);
    pop();
  }

  outside() {
    return this.x < -180 || this.x > width + 180 || this.y < -180 || this.y > height + 180;
  }
}

class MeteorFragment {
  constructor(headX, headY, angle, speed, trailT) {
    const trailLength = 300;
    const jitter = random(-5, 5);
    this.x = headX - cos(angle) * trailLength * trailT + cos(angle + HALF_PI) * jitter;
    this.y = headY - sin(angle) * trailLength * trailT + sin(angle + HALF_PI) * jitter;
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed;
    this.life = 255;
    this.trailT = trailT;
    this.w = lerp(44, 6, trailT);
    this.h = lerp(9, 3, trailT);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= 1.4;
  }

  display() {
    const orange = { r: 184, g: 91, b: 43 };
    const yellow = { r: 207, g: 171, b: 62 };
    const gray = { r: 126, g: 126, b: 120 };
    const rgb = this.trailT < 0.5
      ? mixRgb(orange, yellow, this.trailT * 2)
      : mixRgb(yellow, gray, (this.trailT - 0.5) * 2);
    push();
    translate(this.x, this.y);
    rotate(atan2(this.vy, this.vx));
    fill(rgb.r, rgb.g, rgb.b, this.life);
    rect(0, 0, this.w, this.h, 1);
    pop();
  }

  outside() {
    return this.x < -420 || this.x > width + 420 || this.y < -420 || this.y > height + 420;
  }
}

class NeutralFragment {
  constructor(x, y, angle, speed) {
    this.x = x;
    this.y = y;
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed;
    this.life = 255;
    this.w = random(6, 25);
    this.h = random(3, 8);
    this.colorIndex = floor(random(5));
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.life -= 6;
  }

  display() {
    const rgb = paletteCurrent[this.colorIndex];
    push();
    translate(this.x, this.y);
    rotate(atan2(this.vy, this.vx));
    fill(rgb.r, rgb.g, rgb.b, this.life);
    rect(0, 0, this.w, this.h, 1);
    pop();
  }

  outside() {
    return this.x < -180 || this.x > width + 180 || this.y < -180 || this.y > height + 180;
  }
}

function triggerFireworks(x = random(width * 0.25, width * 0.75), y = random(height * 0.25, height * 0.75)) {
  blocks.forEach((block) => block.rebuild());
  for (let i = 0; i < 64; i++) {
    particles.push(new FireworkFragment(x, y, random(TWO_PI), random(5, 14)));
  }
}

function triggerWish() {
  particles = [];
  wishDimUntil = millis() + 3600;
  const angle = random(TWO_PI);
  const headX = random(width * 0.3, width * 0.7);
  const headY = random(height * 0.3, height * 0.7);
  const speed = 12;
  const count = 56;
  for (let i = 0; i < count; i++) {
    const trailT = i / (count - 1);
    particles.push(new MeteorFragment(headX, headY, angle, speed, trailT));
  }
}

function changeColor() {
  backgroundTransitionStart = millis();
  const hue = floor(random(0, 360));
  const saturation = floor(random(18, 33));
  const lightness = floor(random(38, 53));
  backgroundTintCss = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function drawAnimatedBackground() {
  background("#050505");
  const elapsed = millis() - backgroundTransitionStart;
  let amount = 0;

  if (elapsed >= 0 && elapsed < 5000) {
    amount = smoothStep(elapsed / 5000);
  } else if (elapsed >= 5000 && elapsed < 10000) {
    amount = 1 - smoothStep((elapsed - 5000) / 5000);
  }

  if (amount > 0) {
    const overlay = color(backgroundTintCss);
    overlay.setAlpha(255 * 0.35 * amount);
    push();
    rectMode(CORNER);
    fill(overlay);
    rect(0, 0, width, height);
    pop();
  }
}

function smoothStep(value) {
  const t = constrain(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function mixRgb(from, to, amount) {
  return {
    r: lerp(from.r, to.r, amount),
    g: lerp(from.g, to.g, amount),
    b: lerp(from.b, to.b, amount)
  };
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbCss(rgb) {
  return `rgb(${round(rgb.r)}, ${round(rgb.g)}, ${round(rgb.b)})`;
}

function drawCursor() {
  noCursor();
  push();
  translate(mouseX, mouseY);
  rotate(atan2(mouseY - pmouseY, mouseX - pmouseX));
  fill(rgbCss(paletteCurrent[3]));
  rect(10, 0, 25 + mouseEnergy * 30, 4, 1);
  fill(rgbCss(paletteCurrent[1]));
  rect(0, 0, 4, 16, 1);
  pop();
}

function keyPressed() {
  if (key === " ") {
    blocks.forEach((block) => block.explode());
    for (let i = 0; i < 85; i++) {
      particles.push(new NeutralFragment(width / 2, height / 2, random(TWO_PI), random(4, 18)));
    }
    return false;
  }
  if (key === "r" || key === "R") createComposition();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  createComposition();
}

function wireInterface() {
  document.getElementById("camera-button").addEventListener("click", startCamera);
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const action = button.dataset.action;
      if (action === "fireworks") triggerFireworks();
      if (action === "wish") triggerWish();
      if (action === "color") changeColor();
    });
  });
}

async function startCamera() {
  if (cameraRunning) return;
  const button = document.getElementById("camera-button");
  button.disabled = true;
  setStatus("Loading machine-learning libraries…", "");

  try {
    await ensureMlLibraries();
    setStatus("Loading local model…", "");
    const tmLibrary = window.tmImage;
    imageModel = await tmLibrary.load("./model/model.json", "./model/metadata.json");
    setStatus("Model ready; requesting camera…", "");
    webcam = new tmLibrary.Webcam(224, 224, true);
    await webcam.setup();
    await webcam.play();
    document.getElementById("preview-wrap").appendChild(webcam.canvas);
    document.getElementById("preview-wrap").hidden = false;
    cameraRunning = true;
    classifying = true;
    button.textContent = "Camera active";
    setStatus("Camera and model ready", "live");
    classifyLoop();
  } catch (error) {
    console.error(error);
    button.disabled = false;
    button.textContent = "Try camera again";
    setStatus("Could not start camera or model", "error");
    document.getElementById("prediction").textContent = `${error.name || "Error"}: ${error.message || error}`;
  }
}

async function ensureMlLibraries() {
  if (!window.tf) {
    await loadFirstAvailableScript([
      "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.7.4/dist/tf.min.js",
      "https://unpkg.com/@tensorflow/tfjs@1.7.4/dist/tf.min.js"
    ], "TensorFlow.js");
  }

  if (!window.tmImage) {
    await loadFirstAvailableScript([
      "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.4/dist/teachablemachine-image.min.js",
      "https://unpkg.com/@teachablemachine/image@0.8.4/dist/teachablemachine-image.min.js"
    ], "Teachable Machine");
  }
}

async function loadFirstAvailableScript(urls, libraryName) {
  let lastError;
  for (const url of urls) {
    try {
      await appendExternalScript(url);
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`${libraryName} could not be loaded. Check the internet connection. ${lastError?.message || ""}`);
}

function appendExternalScript(url) {
  return new Promise((resolve, reject) => {
    const scriptElement = document.createElement("script");
    scriptElement.src = url;
    scriptElement.async = true;
    scriptElement.onload = () => resolve();
    scriptElement.onerror = () => reject(new Error(`Failed to load ${url}`));
    document.head.appendChild(scriptElement);
  });
}

async function classifyLoop() {
  if (!classifying || !webcam || !imageModel) return;
  webcam.update();
  try {
    const predictions = await imageModel.predict(webcam.canvas);
    predictions.sort((a, b) => b.probability - a.probability);
    processPrediction(predictions[0]);
  } catch (error) {
    console.error(error);
    setStatus("Prediction paused", "error");
    classifying = false;
    return;
  }
  requestAnimationFrame(classifyLoop);
}

function processPrediction(top) {
  if (!top) return;
  const percent = Math.round(top.probability * 100);
  document.getElementById("prediction").textContent = `${top.className} · ${percent}%`;

  if (top.probability < RESET_THRESHOLD) {
    armed = true;
    candidateLabel = "";
    candidateFrames = 0;
    return;
  }
  if (top.probability < CONFIDENCE_THRESHOLD) return;

  if (top.className === candidateLabel) candidateFrames++;
  else {
    candidateLabel = top.className;
    candidateFrames = 1;
  }

  const differentAction = top.className !== lastTriggeredLabel;
  if ((armed || differentAction) && millis() - lastTriggerAt > COOLDOWN_MS && candidateFrames >= REQUIRED_FRAMES) {
    runLabelAction(top.className);
    armed = false;
    lastTriggerAt = millis();
    lastTriggeredLabel = top.className;
    candidateFrames = 0;
  }
}

function runLabelAction(label) {
  if (label === LABELS.FIREWORKS) triggerFireworks();
  else if (label === LABELS.WISH) triggerWish();
  else if (label === LABELS.COLOR) changeColor();
}

function setStatus(message, state) {
  document.getElementById("status").textContent = message;
  document.getElementById("status-dot").className = state;
}
