const scene = document.querySelector("#scene");
const sound = document.querySelector("#sound");
const lamp = document.querySelector(".lamp");

let audio,
  rumble,
  volume,
  filter,
  elapsed = 0,
  previous = 0;
function enableAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  audio = new Context();
  audio.onstatechange = () => {
    syncSound();
    // Drop whatever was still queued. The next frame picks the sounds up again.
    if (audio.state === "running") document.dispatchEvent(new Event("deskchange"));
    else sounds.hush();
  };
  sounds.connect(audio);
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
  rumble.connect(filter).connect(volume).connect(sounds.outside);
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
// Nothing sounds while the scene is paused, or saves itself up in a hidden tab.
const audible = () => audio && soundRequested && !document.hidden &&
  !document.body.classList.contains("paused");
function clickSound() {
  if (!audible()) return;
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  tone.frequency.setValueAtTime(620, now);
  tone.frequency.exponentialRampToValueAtTime(180, now + 0.05);
  gain.gain.setValueAtTime(0.018, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
  tone.connect(gain).connect(sounds.inside);
  tone.start();
  tone.stop(now + 0.07);
}
document.addEventListener("click", (event) => {
  if (event.target.closest("button:not(.coffee, .lamp)")) clickSound();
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
  sounds.cue("switch", { on: lamp.ariaPressed === "true" });
  document.dispatchEvent(new Event("deskchange"));
};
const coffee = document.querySelector(".coffee");
const message = document.querySelector("#break");
let previousNote;
function ceramicTap() {
  if (!audible()) return;
  const now = audio.currentTime;
  for (const frequency of [1180, 1860, 3160]) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(10 / frequency, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.00001, now + 0.22);
    tone.connect(gain).connect(sounds.inside);
    tone.start();
    tone.stop(now + 0.23);
  }
}
function slideNote(open) {
  document.dispatchEvent(new Event("deskchange"));
  message.classList.toggle("revealed", open);
  ceramicTap();
}
coffee.onclick = () => {
  if (message.classList.contains("revealed")) return;
  coffee.dispatchEvent(new Event("coffeestart"));
  previousNote = coffeeNote(previousNote);
  message.textContent = previousNote;
  slideNote(true);
  setTimeout(() => slideNote(false), 5200);
};
