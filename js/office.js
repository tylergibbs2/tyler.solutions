const dialog = document.querySelector("dialog");
const motion = document.querySelector("#motion");
const closeButton = document.querySelector("#close");
const office = document.querySelector("#scene");
const objects = { projects: ".monitor", about: ".journal", stats: ".pass" };
const titles = {
  projects: "tyler — workspace",
  about: "Field notes",
  stats: "CTA • Ride history",
};
let closing = false,
  camera,
  lift;
function reveal(id) {
  document.body.classList.add("reading");
  dialog.dataset.view = id;
  closeButton.textContent = {
    about: "Close",
    projects: "[ exit ]",
    stats: "← Back",
  }[id];
  document.querySelector("#context").textContent = titles[id];
  for (const section of dialog.querySelectorAll("section"))
    section.hidden = section.id !== id;
  dialog.ariaLabel = document.querySelector("#" + id + " h2").textContent;
  dialog.showModal();
  dialog.scrollTop = 0;
  closeButton.focus({ preventScroll: true });
  if (document.body.classList.contains("paused")) return;
  const source = document.querySelector(objects[id]);
  const from = source.getBoundingClientRect();
  const to = dialog.getBoundingClientRect();
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  // Approach the object and bring it into focus on the same timeline.
  const monitor = id === "projects";
  const book = id === "about";
  const scale = Math.min(from.width / to.width, 0.85);
  const zoom = monitor ? Math.min(3, 1 / scale) : 1.22;
  const pan = monitor ? 0.95 : 0.18;
  const options = {
    duration: 860,
    easing: "cubic-bezier(.35,.05,.25,1)",
    fill: "both",
  };
  office.style.transformOrigin = `${from.x + from.width / 2 - office.offsetLeft}px ${from.y + from.height / 2 - office.offsetTop}px`;
  camera = office.animate(
    [
      { transform: "translate(0px,0px) scale(1)" },
      { transform: `translate(${-dx * pan}px,${-dy * pan}px) scale(${zoom})` },
    ],
    options,
  );
  const angle = book ? 54 : id === "stats" ? 34 : 0;
  lift = dialog.animate(
    [
      {
        transform: `translate(${dx}px,${dy}px) perspective(1400px) rotateX(${angle}deg) rotateY(${monitor ? -8 : 0}deg) scale(${scale})`,
        opacity: 0,
      },
      { opacity: 0.15, offset: 0.13 },
      { opacity: 1, offset: 0.58 },
      {
        transform:
          "translate(0px,0px) perspective(1400px) rotateX(0deg) rotateY(0deg) scale(1)",
        opacity: 1,
      },
    ],
    options,
  );
  dialog.classList.add("in-flight");
  lift.onfinish = () => {
    if (!closing) dialog.classList.remove("in-flight");
  };
}
async function dismiss(next) {
  if (!dialog.open || closing) return;
  closing = true;
  document.body.classList.remove("reading");
  if (lift && !document.body.classList.contains("paused")) {
    dialog.classList.add("in-flight");
    // Chromium can show the first frame for much of a negative-rate
    // animation. Play mirrored keyframes forward on the compositor instead.
    const duration = lift.effect.getTiming().duration;
    const position = lift.currentTime ?? 0;
    if (position > 0) {
      const speed = 1.28;
      for (const anim of [lift, camera]) {
        const frames = anim.effect
          .getKeyframes()
          .reverse()
          .map(({ computedOffset, ...frame }) => ({
            ...frame,
            offset: 1 - computedOffset,
          }));
        anim.effect.setKeyframes(frames);
        anim.effect.updateTiming({
          duration: duration / speed,
          easing: "cubic-bezier(.75,0,.65,.95)",
        });
        anim.currentTime = (duration - position) / speed;
        anim.play();
      }
      await Promise.allSettled([lift.finished, camera.finished]);
    }
  }
  // Hide the top layer before clearing its final transparent keyframe.
  dialog.close();
  lift?.cancel();
  camera?.cancel();
  lift = camera = null;
  dialog.classList.remove("in-flight");
  closing = false;
  if (next) reveal(next);
}
function navigate(id) {
  if (dialog.open) dismiss(id);
  else reveal(id);
}
document
  .querySelectorAll("[data-open]")
  .forEach((button) => (button.onclick = () => navigate(button.dataset.open)));
closeButton.onclick = () => dismiss();
dialog.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
function outsideDialog(point) {
  const rect = dialog.getBoundingClientRect();
  return (
    point.clientX < rect.left ||
    point.clientX > rect.right ||
    point.clientY < rect.top ||
    point.clientY > rect.bottom
  );
}
dialog.onclick = (e) => {
  if (e.target === dialog && outsideDialog(e)) dismiss();
};
let backdropSwipe = false;
dialog.addEventListener(
  "touchstart",
  (event) => {
    backdropSwipe =
      event.touches.length === 1 && outsideDialog(event.touches[0]);
  },
  { passive: true },
);
dialog.addEventListener(
  "touchmove",
  (event) => {
    if (backdropSwipe && event.touches.length === 1 && event.cancelable)
      event.preventDefault();
  },
  { passive: false },
);
function pause(value) {
  document.dispatchEvent(new Event("motionchange"));
  document.body.classList.toggle("paused", value);
  motion.setAttribute(
    "aria-label",
    value ? "Play animation" : "Pause animation",
  );
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
pause(reduced.matches);
reduced.onchange = () => pause(reduced.matches);
motion.onclick = () => pause(!document.body.classList.contains("paused"));

const lineColors = {
  Red: "#ce103b",
  Blue: "#006bb7",
  Brown: "#663f2b",
  Purple: "#5733bb",
  Green: "#007346",
  Orange: "#c34904",
  Yellow: "#f9e300",
  Pink: "#b62678",
};
const tapDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "America/Chicago",
});
async function displayTaps() {
  const list = document.getElementById("taps");
  try {
    const response = await fetch("cta-rail-taps.json");
    const { rail_taps } = await response.json();
    if (!rail_taps?.length) throw new Error("No taps");
    list.replaceChildren(
      ...rail_taps.slice(0, 6).map((tap, i) => {
        const item = document.createElement("li");
        item.style.setProperty("--route", lineColors[tap.line] || "#314569");
        item.style.setProperty("--row", i);
        if (tap.line === "Yellow") item.style.color = "#191926";
        const line = document.createElement("span"),
          station = document.createElement("strong"),
          date = document.createElement("b");
        line.textContent = tap.line + " Line";
        station.textContent = tap.station;
        const when = new Date(tap.date);
        date.textContent = tapDate.format(when);
        date.title = when.toLocaleDateString("en-US", {
          timeZone: "America/Chicago",
        });
        item.append(line, station, date);
        return item;
      }),
    );
  } catch {
    list.textContent = "Tap history is unavailable right now.";
  }
}
displayTaps();
const subtitles = [
  "Software Engineer",
  "Pioneer of writing subtitles",
  "Creator of Coyote/Mouse Simulation",
  "Ex-user of jQuery",
  "<i>is feeling great!</i>",
  "Backend Engineer",
  "Frontend Engineer",
  "Definitely doesn't make floating-point errors",
  "Pythonista",
  "React > Angular",
  "undefined",
  "Stardew Valley modder",
  "Simple is better!",
  "Fintech Enthusiast",
  "The only winning move is not to play",
  "Would you like to play a game?",
  "Can you make a ticket for that?",
  "https://xkcd.com/353",
  "The great thing about standards is that there's so many to choose from",
  "Hacker",
  "Robin Hood of the Laundromat",
  "Bugs are merely a form of artistic expression",
  "Everything is configurable, just modify the source",
  "Try Pydantic!",
  "Red pill or blue pill?",
  "Hello, Friend",
  "Are you a one or a zero?",
  "Good news, everyone!",
  "Shut up and take my money!",
  "Not hot dog",
  "The bear is sticky with honey",
  "AI-driven",
  "VS Code is my preferred editor",
  "https://xkcd.com/1425",
  "If I'm not back in five minutes, just wait longer",
  "'tis but a scratch!",
  "It's just a flesh wound",
  "I'll be back",
  "May the force be with you",
  "Try uv!",
  "Type hints or bust!",
  "FastAPI enthusiast",
  "uv > pip",
  "Bug hunter extraordinaire",
  "One day I'll start a blog... maybe",
];
function coffeeNote(previous) {
  const choices = subtitles
    .map((text) => text.replace(/<\/?i>/g, ""))
    .filter((text) => text !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}
