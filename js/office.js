const dialog = document.querySelector("dialog");
const motion = document.querySelector("#motion");
const closeButton = document.querySelector("#close");

function inspect(id) {
  if (!document.body.classList.contains("ready")) {
    if (!id) dialog.close();
    return;
  }
  document.dispatchEvent(new CustomEvent("inspect", { detail: id }));
}
// The address names the open view, so Back returns to the desk and a link
// can point at a section. Moving between views reuses one history entry.
const views = [...dialog.querySelectorAll("section")].map(({ id }) => id);
const route = () => views.find((id) => location.hash === "#" + id) || "";
let closing = false,
  returning = false;
function navigate(id) {
  const method = route() ? "replaceState" : "pushState";
  const state = route() ? history.state : { fromDesk: true };
  history[method](state, "", "#" + id);
  show(id);
}
function dismiss() {
  if (returning || !route()) return;
  if (history.state?.fromDesk) {
    returning = true;
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    hide();
  }
}
addEventListener("popstate", () => {
  returning = false;
  if (route()) show(route());
  else hide();
});
dialog.addEventListener("close", () => {
  // The event is queued, so it can arrive after the next view has opened.
  if (dialog.open) return;
  const expected = closing;
  closing = false;
  if (!route()) return;
  // Either another view is waiting, or the browser closed this one itself.
  if (expected) show(route());
  else dismiss();
});
// Open a linked view once the room is up, or as a plain page without it.
document.addEventListener("sceneready", () => {
  if (dialog.open) inspect(dialog.dataset.view);
  else if (route()) show(route());
});
setTimeout(() => {
  if (route() && !document.body.classList.contains("ready")) show(route());
}, 8000);
function show(id) {
  if (dialog.open && document.body.classList.contains("ready")) {
    // Go straight from one object to another, unless it is already closing.
    if (closing) hide();
    else if (dialog.dataset.view !== id)
      document.dispatchEvent(new CustomEvent("switchview", { detail: id }));
    return;
  }
  closing = false;
  fillView(id);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  closeButton.focus({ preventScroll: true });
  inspect(id);
}
function fillView(id) {
  dialog.dataset.view = id;
  for (const section of dialog.querySelectorAll("section"))
    section.hidden = section.id !== id;
  dialog.ariaLabel = document.querySelector("#" + id + " h2").textContent;
  dialog.scrollTop = 0;
}
function hide() {
  closing = dialog.open;
  inspect("");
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
let tapsAt = 0;
async function displayTaps() {
  const first = !tapsAt;
  tapsAt = Date.now();
  const list = document.getElementById("taps");
  try {
    const response = await fetch("cta-rail-taps.json", first ? {} : { cache: "no-cache" });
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
    // Keep what is already there if a later look doesn't work.
    if (first) list.textContent = "Tap history is unavailable right now.";
  }
}
displayTaps();
// Look again every few hours, for a page that is left open.
function refreshTaps() {
  if (!document.hidden && Date.now() - tapsAt > 3 * 3600000) displayTaps();
}
setInterval(refreshTaps, 600000);
document.addEventListener("visibilitychange", refreshTaps);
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
