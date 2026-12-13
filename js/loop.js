const scene = document.querySelector("#scene");
const canvas = scene.querySelector("#motion-layer");
const ctx = canvas.getContext("2d");
const exterior = document.querySelector("#outside");
const street = exterior.getContext("2d");
const car = new Image();
car.src = "img/train.webp";
const sound = document.querySelector("#sound");
const lamp = document.querySelector(".lamp");

let audio,
  rumble,
  volume,
  filter,
  elapsed = 0,
  previous = 0,
  light = 1,
  dirty = true;
function fit() {
  const [width, height] = officeLayers.layout.size;
  canvas.width = exterior.width = width;
  canvas.height = exterior.height = height;
  dirty = true;
}
new ResizeObserver(fit).observe(scene);
fit();
function enableAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  audio = new Context();
  audio.onstatechange = syncSound;
  const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  rumble = audio.createBufferSource();
  rumble.buffer = buffer;
  rumble.loop = true;
  filter = audio.createBiquadFilter();
  filter.frequency.value = 310;
  volume = audio.createGain();
  volume.gain.value = 0;
  rumble.connect(filter).connect(volume).connect(audio.destination);
  rumble.start();
}
let soundRequested = false;
function syncSound() {
  sound.setAttribute(
    "aria-pressed",
    String(soundRequested && audio?.state === "running"),
  );
}
function setSession(type) {
  // Safari can route Web Audio as ambient audio, which follows Silent Mode.
  try {
    if (navigator.audioSession) navigator.audioSession.type = type;
  } catch {
    // Session selection is optional. Web Audio can still run without it.
  }
}
async function startSound() {
  soundRequested = true;
  try {
    setSession("playback");
    if (!audio || audio.state === "closed") enableAudio();
    // Resume directly in the activation handler, before yielding to the browser.
    await audio.resume();
  } catch (error) {
    console.warn("Office audio could not resume", error);
  }
  syncSound();
}
sound.onclick = () => {
  if (audio?.state !== "running" || !soundRequested) {
    startSound();
    return;
  }
  soundRequested = false;
  syncSound();
  audio.suspend().then(() => {
    if (!soundRequested) setSession("auto");
  });
};
document.addEventListener("keydown", (event) => {
  // Most phones keep hardware keys in the OS. Leave native volume handling intact.
  if (
    event.key === "AudioVolumeUp" &&
    !event.repeat &&
    sound.getAttribute("aria-pressed") === "false"
  )
    startSound();
});
document.addEventListener(
  "click",
  (event) => {
    if (
      soundRequested &&
      audio?.state !== "running" &&
      !sound.contains(event.target)
    )
      startSound();
  },
  true,
);
function clickSound() {
  if (!audio || !soundRequested) return;
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  tone.frequency.setValueAtTime(620, now);
  tone.frequency.exponentialRampToValueAtTime(180, now + 0.05);
  gain.gain.setValueAtTime(0.018, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + 0.07);
}
document.addEventListener("click", (event) => {
  if (event.target.closest("button:not(.coffee)")) clickSound();
  dirty = true;
});
document.addEventListener("visibilitychange", () => {
  if (soundRequested && audio) {
    if (document.hidden) audio.suspend();
    else startSound();
  }
  previous = 0;
});
lamp.onclick = () => {
  lamp.ariaPressed = String(lamp.ariaPressed !== "true");
  dirty = true;
};
const coffee = document.querySelector(".coffee");
const message = document.querySelector("#break");
let resetCoffee, previousNote;
function ceramicTap() {
  if (!audio || !soundRequested) return;
  const now = audio.currentTime;
  for (const frequency of [1180, 1860, 3160]) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(10 / frequency, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.00001, now + 0.22);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + 0.23);
  }
}
function slideNote(open) {
  message.classList.toggle("revealed", open);
  ceramicTap();
  if (document.body.classList.contains("paused")) return;
  const mug = scene.querySelector('[data-layer="coffee"]');
  mug.animate(
    [
      { transform: "none" },
      { transform: "translateY(-9%) rotate(-3deg)", offset: 0.32 },
      { transform: "translateY(-8%) rotate(-2deg)", offset: 0.65 },
      { transform: "none" },
    ],
    { duration: 520, easing: "ease-in-out" },
  );
}
coffee.onclick = () => {
  clearTimeout(resetCoffee);
  previousNote = coffeeNote(previousNote);
  message.textContent = previousNote;
  slideNote(true);
  resetCoffee = setTimeout(() => slideNote(false), 5200);
};
function glow(x, y, r, color, ctx = canvas.getContext("2d")) {
  const shine = ctx.createRadialGradient(x, y, 0, x, y, r);
  shine.addColorStop(0, color);
  shine.addColorStop(1, "transparent");
  ctx.fillStyle = shine;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function train(ctx, layout, phase) {
  const { rail, carHeight: h } = layout;
  const width = canvas.width;
  const w = h * 3.72;
  const step = w + 3;
  const count = 6;
  const reverse = phase % 34 >= 17;
  const progress = (phase % 17) / 8.6;
  const head = progress * (width + count * step);
  if (volume && audio.state === "running") {
    const fade = Math.min(1, Math.max(0, Math.min(progress, 1 - progress) * 5));
    const level = document.body.classList.contains("paused")
      ? 0
      : 0.048 * fade * (1 + 0.09 * Math.cos(elapsed * 17));
    volume.gain.setTargetAtTime(level, audio.currentTime, 0.09);
  }
  if (progress > 1 || !car.naturalWidth) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(...officeLayers.layout.rects.city);
  ctx.clip();
  if (reverse) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  for (let i = 0; i < count; i++) {
    const x = head - step * i - w;
    if (x > width || x + w < 0) continue;
    ctx.save();
    ctx.translate(x, rail - h);
    if (i % 2) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(car, 33, 154, 1866, 534, 0, 0, w, h);
    ctx.restore();
  }
  glow(head - 5, rail - h * 0.38, 24, "#ffeba377", ctx);
  ctx.restore();
}
const steam = Array.from({ length: 6 }, () => ({
  offset: Math.random(),
  speed: 0.23 + Math.random() * 0.16,
  angle: Math.random() * Math.PI * 2,
  spread: 5 + Math.random() * 6,
}));
function paint(now) {
  requestAnimationFrame(paint);
  const paused = document.body.classList.contains("paused");
  if (paused && !dirty) return;
  const delta = previous ? Math.min((now - previous) / 1000, 0.08) : 0;
  previous = now;
  dirty = false;
  if (!paused) elapsed += delta;
  const layout = officeLayers.layout;
  const { width, height } = canvas;
  const mug = officeLayers.point("coffee", 0.46, 0.04);
  const bulb = officeLayers.point("lamp", 0.5, 0.27);
  street.clearRect(0, 0, width, height);
  ctx.clearRect(0, 0, width, height);
  const darkness = weather.lighting(delta, paused);
  surprises.draw(street, elapsed, paused, darkness);
  train(street, layout, (elapsed + 1.5) % 68);
  weather.draw(street, elapsed);
  const target = Number(lamp.ariaPressed === "true");
  light = paused
    ? target
    : light + (target - light) * (1 - Math.exp(-delta * 9));
  const shade = ctx.createLinearGradient(0, height * 0.48, 0, height * 0.84);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(
    1,
    "rgba(10,10,38," + (0.56 * (1 - light) + 0.24 * darkness) + ")",
  );
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  glow(
    ...bulb,
    175,
    "rgba(255,179,62," + (0.21 + 0.24 * darkness) * light + ")",
  );
  if (light < 1) glow(...bulb, 145, "rgba(9,14,31," + 0.76 * (1 - light) + ")");
  for (const puff of steam) {
    const t = (elapsed * puff.speed + puff.offset) % 1;
    glow(
      mug[0] + puff.spread * Math.sin(t * 9 + elapsed + puff.angle),
      mug[1] - t * 75,
      8 + t * 11,
      "rgba(255,235,208," + 0.22 * Math.sin(t * Math.PI) + ")",
    );
  }
}
car.onload = () => (dirty = true);
requestAnimationFrame(paint);
document.addEventListener("scenechange", () => (dirty = true));
document.addEventListener("motionchange", () => (dirty = true));
