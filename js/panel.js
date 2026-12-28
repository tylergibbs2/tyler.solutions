// The control panel behind the Konami code. It sits over the desk like a window
// from the computer there, and can be dragged, resized, rolled up and closed.
// Whatever it changes lasts until Reset or the next visit.
const seasons = ["Winter", "Spring", "Summer", "Autumn"];
const skies = { Clear: "Clear", Rain: "Rain", Snow: "Snow", Leaves: "Autumn leaves" };
const names = {
  stardew: "Stardew Valley", risk: "Risk of Rain 2", league: "League of Legends", hotdog: "Chicago hot dog",
  ice: "Club Penguin", castle: "Castle Crashers", spiral: "Wizard101", windows: "Solitaire", missing: "404",
};
const el = (tag, props = {}, ...children) => {
  const o = Object.assign(document.createElement(tag), props);
  o.append(...children);
  return o;
};
let panel;

export function toggle(cues, liveries) {
  if (!panel) build(cues, liveries);
  else if (panel.hidden) open();
  else close();
}
let place, before;
function open() {
  before = document.activeElement;
  panel.hidden = false;
  place();
  panel.focus({ preventScroll: true });
}
function close() {
  const inside = panel.contains(document.activeElement);
  panel.hidden = true;
  if (inside) before?.focus?.({ preventScroll: true });
}

function build(cues, liveries) {
  const note = el("output", { className: "said" });
  const say = (text) => (note.textContent = text);
  const press = (label, act, title = "") => el("button", {
    type: "button", textContent: label, title,
    onclick() {
      say(act() || "");
      show();
    },
  });
  // Something that moves needs the scene to be moving.
  const run = (cue, said) => () => {
    pause(false);
    cue();
    return said;
  };
  const hidden = (effect, said) =>
    run(() => document.querySelector(`[data-effect=${effect}]`).click(), said);

  // ---------- Time and weather
  function setHour(hour) {
    const then = weather.now;
    then.setHours(0, Math.round(hour * 60), 0, 0);
    // Stay on the same day, so that the calendar's own weather holds.
    weather.ask({ shift: then - Date.now() });
  }
  // Night or day, and dry, for whatever only happens then.
  function dry() {
    if (weather.exterior.rain) weather.ask({ mode: "Clear" });
  }
  function night() {
    if (weather.exterior.night < 0.7) setHour(21);
    // The evening can have weather of its own, so look again after the jump.
    dry();
  }
  // Go to that day at this time of day, unless it has a better one. That one
  // isn't carried over to the next day picked.
  let borrowed = false;
  function celebrate(name) {
    const day = days.find(([, key]) => key === name);
    const now = borrowed ? new Date() : weather.now, year = new Date().getFullYear();
    borrowed = day?.[2] !== undefined;
    let to = null;
    if (day) {
      to = day[3] ? new Date(year, ...day[3]) : almanac.find(name, year, day[2] ?? 12);
      // The last candle but one or two is worth waiting for.
      while (name === "hanukkah" && almanac.hanukkahNight(to) < 7) {
        const next = new Date(to);
        next.setDate(to.getDate() + 1);
        if (almanac.holidayOn(next) !== name) break;
        to = next;
      }
      to.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
    }
    weather.ask({ shift: to ? to - Date.now() : 0, season: null, mode: null });
    if (borrowed) setHour(day[2]);
  }
  function daytime() {
    if (weather.exterior.night > 0.1) setHour(13);
    dry();
  }
  const slider = (label, max, step, act) => {
    const value = el("b");
    const input = el("input", { type: "range", min: 0, max, step });
    // Repainting the sky is heavy, so do it once a frame at most.
    let waiting = false;
    input.oninput = () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => {
        waiting = false;
        act(Number(input.value));
      });
    };
    return { input, value, row: el("label", {}, el("span", {}, label, value), input) };
  };
  const time = slider("Time", 1435, 5, (minutes) => {
    borrowed = false;
    setHour(minutes / 60);
  });
  const moon = slider("Moon", 0.99, 0.01, (phase) => weather.ask({ phase }));
  const seasonKeys = seasons.map((name, season) =>
    press(name, () => weather.ask({ season, mode: null, ice: null })));
  const skyKeys = Object.entries(skies).map(([name, mode]) =>
    press(name, () => weather.ask({ mode })));
  // Ice needs the snow around it, so putting it out brings winter too.
  const iceKey = press("River ice", () => {
    const { frozen, snow } = weather.exterior;
    weather.ask(frozen || snow ? { ice: !frozen } : { ice: true, season: 0, mode: null });
  });
  const cloudKey = press("New clouds", () => clouds.renew());
  const phases = ["New", "Waxing crescent", "First quarter", "Waxing gibbous",
    "Full", "Waning gibbous", "Last quarter", "Waning crescent"];

  // ---------- The train
  const wraps = el("select", { ariaLabel: "Train livery" },
    el("option", { value: "", textContent: "Any livery" }),
    ...liveries.map((value) => el("option", {
      value, textContent: names[value] ?? value[0].toUpperCase() + value.slice(1),
    })));
  const coming = "Next train is on its way";

  // Name, the hour to go to where that matters, and the date (the month from 0)
  // where the first one the almanac finds in a year isn't the one to show.
  const days = [
    ["New Year’s", "newyear", 0.01], ["Lunar New Year", "lunar", 20.5], ["Valentine’s Day", "valentine"],
    ["Leap Day", "leap"], ["Pi Day", "pi"],
    ["St. Patrick’s Day", "patrick", undefined, [2, 17]], ["April Fools’ Day", "fools"],
    ["May the 4th", "may4", 21.5], ["Pride", "pride"], ["Fourth of July", "july4", 21],
    ["Birthday", "birthday"], ["Friday the 13th", "friday13"], ["Programmer’s Day", "code", 20], ["Marathon", "marathon", 10],
    ["Halloween", "halloween"], ["Thanksgiving", "thanksgiving"], ["Hanukkah", "hanukkah", 19], ["Christmas", "christmas", undefined, [11, 25]],
  ];
  const special = el("select", { ariaLabel: "Special day" },
    el("option", { value: "", textContent: "Today" }),
    ...days.map(([textContent, value]) => el("option", { value, textContent })));
  special.onchange = () => {
    pause(false);
    celebrate(special.value);
  };

  // ---------- The desk
  const windowKey = press("Window view", () => cues.window(), "Or scroll up over the window");
  const lampKey = press("Lamp", () => lamp.click());
  const soundKey = press("Sound", () => sound.click());
  const motionKey = press("Motion", () => motion.click());

  const set = (title, ...rows) =>
    el("fieldset", {}, el("legend", { textContent: title }), ...rows);
  const row = (...keys) => el("div", { className: "keys" }, ...keys);
  const body = el("div", { className: "body" },
    set("Time and weather", time.row, row(...seasonKeys), row(...skyKeys), moon.row, row(iceKey, cloudKey)),
    set("City", row(
      windowKey,
      press("Gust of wind", run(cues.gust, "Here it comes")),
      press("Dog walker", run(cues.dog, "On the right-hand path")),
      press("Window washers", run(() => { daytime(); cues.washer(); }, "On a tall building")),
      press("Airplane", run(() => { night(); cues.plane(); }, "Coming in from the left")),
      press("Street lamps", run(() => { dry(); setHour(weather.sunset - 0.2); cues.lamps(); },
        "One by one, along the river")),
      press("Bridge operator", run(() => { night(); cues.operator(); }, "In the right-hand bridge house")),
      press("Lights going out", run(() => { night(); setHour(2.09); cues.closing(); },
        "7 pm to 2 am in a minute")),
      press("Water taxi", hidden("river", "Leaving the bridge")),
      press("Stay safe Lolla", hidden("tower", "On the Willis Tower")),
      press("Block game", hidden("hancock", "On the Hancock")),
      press("Fireworks", run(() => { night(); cues.fireworks(); }, "Behind the skyline")),
      press("Star Destroyer", run(() => { night(); cues.ship(); }, "Dropping in beside the moon")),
    )),
    el("div", { className: "stack" }, set("Train", wraps, row(
      press("Send a train", run(() => cues.train(wraps.value), coming)),
      press("With a dark car", run(() => { cues.darkCar(); cues.train(wraps.value); }, coming)),
    )), set("Special days", special)),
    set("Desk", row(
      press("Pigeon", run(cues.pigeon), "Press again to shoo it"),
      press("Sparkle", run(cues.sparkle)),
      press("Cold coffee", run(cues.coffee, "Tap the mug to top it up")),
      press("Coffee", () => document.querySelector(".coffee").click()),
      lampKey, soundKey, motionKey,
      ...[["Computer", "projects"], ["Notebook", "about"], ["Ventra card", "stats"]]
        .map(([label, id]) => press(label, () => { navigate(id); })),
    )),
  );

  const roll = el("button", { type: "button", className: "roll", ariaLabel: "Roll up" });
  const shut = el("button", {
    type: "button", className: "shut", ariaLabel: "Close the control panel", onclick: close,
  });
  const bar = el("header", {}, el("h2", { textContent: "Control panel" }), note,
    press("Reset", () => {
      weather.ask();
      wraps.value = "";
      return "Back to the real time and weather";
    }), roll, shut);
  panel = el("section", {
    className: "panel", hidden: true, tabIndex: -1, ariaLabel: "Control panel",
  }, bar, body);

  // Keep every control in step with the scene, whoever changed it.
  function show() {
    const { mode, season, hour, phase, holiday } = weather.sky;
    const minutes = Math.round(hour * 60);
    if (document.activeElement !== time.input || Math.abs(time.input.value - minutes) > 5)
      time.input.value = minutes;
    time.value.textContent = weather.now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    moon.input.value = phase;
    moon.value.textContent = phases[Math.round(phase * 8) % 8];
    seasonKeys.forEach((key, i) => (key.ariaPressed = i === season));
    skyKeys.forEach((key, i) => (key.ariaPressed = Object.values(skies)[i] === mode));
    special.value = holiday === "lanterns" ? "lunar" : holiday;
    iceKey.ariaPressed = weather.exterior.frozen;
    windowKey.ariaPressed = document.body.classList.contains("leaning");
    lampKey.ariaPressed = lamp.ariaPressed;
    soundKey.ariaPressed = sound.ariaPressed;
    motionKey.ariaPressed = !document.body.classList.contains("paused");
  }
  for (const event of ["scenechange", "deskchange"]) document.addEventListener(event, show);
  new MutationObserver(show).observe(sound, { attributeFilter: ["aria-pressed"] });
  new MutationObserver(show).observe(document.body, { attributeFilter: ["class"] });

  // ---------- The window itself
  // Until it is moved, it lies along the bottom quarter of the screen.
  let docked = true, x = 0, y = 0;
  const margin = 10;
  place = () => {
    if (docked) {
      const w = Math.min(innerWidth - 2 * margin, 1180);
      panel.style.width = w + "px";
      panel.style.height = Math.max(innerHeight * 0.25, 250) + "px";
      x = (innerWidth - w) / 2;
      y = innerHeight - panel.offsetHeight - margin;
    }
    // The title bar always stays in reach.
    x = Math.max(90 - panel.offsetWidth, Math.min(innerWidth - 90, x));
    y = Math.max(0, Math.min(innerHeight - bar.offsetHeight, y));
    panel.style.left = x + "px";
    panel.style.top = y + "px";
  };
  addEventListener("resize", () => panel.hidden || place());
  let grip = null;
  bar.onpointerdown = (event) => {
    if (event.button || event.target.closest("button")) return;
    grip = { x: event.clientX - x, y: event.clientY - y };
    bar.setPointerCapture(event.pointerId);
  };
  bar.onpointermove = (event) => {
    if (!grip) return;
    docked = false;
    x = event.clientX - grip.x;
    y = event.clientY - grip.y;
    place();
  };
  bar.onlostpointercapture = () => (grip = null);
  // Back to the bottom of the screen.
  bar.ondblclick = (event) => {
    if (event.target.closest("button")) return;
    docked = true;
    place();
  };
  roll.onclick = () => {
    const up = panel.classList.toggle("rolled");
    roll.ariaLabel = up ? "Unroll" : "Roll up";
    // Unrolled near the bottom, it would hang off the screen.
    if (!up) y = Math.min(y, innerHeight - panel.offsetHeight - margin);
    place();
  };
  panel.onkeydown = (event) => {
    if (event.key === "Escape") close();
  };

  show();
  const style = el("link", { rel: "stylesheet", href: "css/panel.css?v=2" });
  style.onload = style.onerror = open;
  document.head.append(style);
  document.body.append(panel);
}
