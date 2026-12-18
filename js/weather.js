// The sky is recolored once per clock update. Precipitation is drawn separately
// so the skyline, window frames and elevated tracks stay registered.
const weather = (() => {
  const surface = document.querySelector("#sky");
  const sky = surface.getContext("2d", { willReadFrequently: true });
  let season, night, mode, day, hour;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  let darkness = 0;
  // Temporary preview overrides are in memory only. Live time remains the default.
  const preview = document.querySelector("#preview");
  preview.hidden =
    !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
    !new URLSearchParams(location.search).has("preview");
  const seasons = preview.querySelector("#season"),
    period = preview.querySelector("#light-time");
  const clock = preview.querySelector("#time-slider"),
    rain = preview.querySelector("#rain-check");
  const daylightFor = (month) =>
    6 + 1.45 * Math.cos(((month - 5) * Math.PI) / 6);
  let manual = false;
  function setPreview() {
    manual = true;
    const span = daylightFor(seasons.selectedIndex * 3);
    if (period.selectedIndex < 4)
      clock.value = Math.round(
        [12.5 - span, 12.5, 12.5 + span, 23][period.selectedIndex] * 60,
      );
    update();
  }
  seasons.onchange = period.onchange = setPreview;
  rain.onchange = setPreview;
  clock.oninput = () => {
    period.selectedIndex = 4;
    setPreview();
  };
  preview.querySelector("#use-clock").onclick = () => {
    manual = false;
    update();
    preview.open = false;
  };
  function update() {
    const now = new Date(),
      month = manual ? seasons.selectedIndex * 3 : now.getMonth();
    hour = manual
      ? Number(clock.value) / 60
      : now.getHours() + now.getMinutes() / 60;
    season = Math.floor(((month + 1) % 12) / 3);
    const daylight = daylightFor(month);
    const sun = daylight - Math.abs(hour - 12.5);
    night = clamp((0.15 - sun) / 1.35);
    day = clamp((sun - 0.25) / 1.85);
    mode = ["Snow", "Rain", "Clear", "Autumn leaves"][season];
    if (
      season === 2 &&
      (manual ? rain.checked : (now.getDate() + Math.floor(hour / 4)) % 5 === 0)
    )
      mode = "Rain";

    if (!manual) {
      seasons.selectedIndex = season;
      period.selectedIndex =
        night > 0.5 ? 3 : day > 0.5 ? 1 : hour < 12 ? 0 : 2;
      clock.value = Math.round(hour * 60);
      rain.checked = season === 2 && mode === "Rain";
    }
    const minutes = Number(clock.value);
    preview.querySelector("#shower").hidden = season !== 2;
    preview.querySelector("#clock-readout").textContent =
      (Math.floor(minutes / 60) % 12 || 12) +
      ":" +
      String(minutes % 60).padStart(2, "0") +
      (minutes < 720 ? " AM" : " PM");
    preview.querySelector("#use-clock").disabled = !manual;
    darkness = night;
    const w = (surface.width = innerWidth),
      h = (surface.height = innerHeight);
    const cold = mode === "Snow" || mode === "Rain";
    function mix(a, b, t) {
      return a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
    }
    function shade(a, b, c) {
      return "rgb(" + mix(mix(a, b, day), c, night) + ")";
    }
    const g = sky.createLinearGradient(0, 0, 0, h * 0.4);
    g.addColorStop(
      0,
      shade(
        hour < 12 ? [82, 79, 156] : [94, 62, 122],
        [42, 113, 171],
        [14, 13, 46],
      ),
    );
    g.addColorStop(
      0.6,
      shade(
        hour < 12 ? [255, 169, 146] : [255, 125, 92],
        [119, 188, 222],
        [65, 58, 116],
      ),
    );
    g.addColorStop(1, shade([255, 214, 139], [252, 237, 203], [193, 115, 142]));
    sky.fillStyle = g;
    sky.fillRect(0, 0, w, h);
    if (cold) {
      sky.fillStyle = "#888da32e";
      sky.fillRect(0, 0, w, h);
    }
    const x =
        w *
        (night > 0.5
          ? 0.56
          : 0.49 + 0.105 * clamp(0.5 + (hour - 12.5) / (2 * daylight))),
      y = h * (night > 0.5 ? 0.177 : 0.228 - 0.12 * clamp(sun / daylight)),
      r = Math.min(w, h) * 0.044;
    sky.save();
    sky.translate(x, y);
    sky.scale(r, r);
    function facet(color, points) {
      sky.fillStyle = color;
      sky.beginPath();
      for (const [x, y] of points) sky.lineTo(x, y);
      sky.closePath();
      sky.fill();
    }
    const rim = Array.from({ length: 14 }, (_, i) => [
      Math.cos((i * Math.PI) / 7),
      Math.sin((i * Math.PI) / 7),
    ]);
    if (night > 0.5) {
      facet("#b4b8da", rim);
      facet("#e3e0eb", [...rim.slice(3), rim[0], [0.78, 0.18], [0.48, 0.55]]);
      facet("#fcf1cd", [
        ...rim.slice(6, 13),
        [0.45, -0.64],
        [0.55, -0.28],
        [0.26, 0.28],
        [-0.29, 0.52],
        [-0.76, 0.39],
      ]);
      facet("#d4cfd0", [
        [-0.68, -0.32],
        [-0.34, -0.59],
        [-0.12, -0.43],
        [-0.25, -0.12],
        [-0.58, -0.09],
      ]);
      facet("#b8b7ce", [
        [0.05, 0.28],
        [0.35, 0.14],
        [0.52, 0.28],
        [0.39, 0.56],
        [0.16, 0.52],
      ]);
      facet("#d4cfd0", [
        [0.26, -0.53],
        [0.48, -0.57],
        [0.51, -0.36],
        [0.32, -0.31],
      ]);
      facet("#c1bfd1", [
        [-0.49, 0.31],
        [-0.31, 0.22],
        [-0.22, 0.33],
        [-0.38, 0.47],
      ]);
    } else {
      facet(day > 0.5 ? "#ffdc75" : "#ff994e", rim);
      facet(day > 0.5 ? "#ffec93" : "#ffc864", [
        ...rim.slice(5),
        rim[0],
        [0.57, 0.36],
        [-0.35, 0.5],
      ]);
      facet("#fff7be", [...rim.slice(7, 14), [0.58, -0.09], [-0.25, 0.11]]);
      facet("#fffde1", [...rim.slice(8, 12), [-0.28, -0.58]]);
    }
    sky.restore();
    for (let i = 0; i < 62; i++) {
      let u = w * (0.5 + 0.54 * Math.sin(i * 31)),
        v = h * (0.17 + 0.14 * Math.sin(i * 71));
      sky.fillStyle = night > 0.5 ? "#aea0f11c" : "#fff4e343";
      sky.beginPath();
      sky.moveTo(u, v);
      sky.lineTo(u + w * 0.14, v);
      sky.lineTo(u + w * 0.05, v - h * 0.008);
      sky.lineTo(u + w * 0.03, v - h * 0.008);
      sky.fill();
    }
    document.dispatchEvent(new Event("scenechange"));
    surface.parentElement.setAttribute(
      "aria-label",
      mode +
        " · " +
        (night > 0.5
          ? "Night"
          : day > 0.5
            ? "Daytime"
            : hour < 12
              ? "Dawn"
              : "Sunset"),
    );
  }
  update();
  window.addEventListener("resize", update);
  setInterval(update, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) update();
  });
  // Independent samples persist between frames. Wrap at the window edges,
  // with a different velocity and phase for each particle.
  const rand = Math.random;
  const tau = 2 * Math.PI;
  const particles = Array.from({ length: 250 }, () => ({
    x: rand(),
    y: rand(),
    depth: 0.35 + 0.65 * rand(),
    speed: 0.8 + 0.4 * rand(),
    wind: rand() - 0.5,
    phase: rand() * tau,
    frequency: 0.45 + rand(),
    tilt: rand() * tau,
    color: ["#ffb746", "#bd4f24", "#d97735"][Math.floor(rand() * 3)],
  }));
  const stars = Array.from({ length: 54 }, () => ({
    x: rand(),
    y: rand(),
    phase: rand() * tau,
    frequency: 0.4 + rand(),
    size: 1 + rand() * 1.5,
  }));
  const wrap = (x, span) => ((x % span) + span) % span;
  function draw(c, t) {
    if (!mode) return;
    const left = 0,
      top = 0,
      width = surface.width,
      height = surface.height * 0.61,
      crossbar = height * 0.55;
    c.save();
    c.beginPath();
    c.rect(left, top, width, height);
    c.clip();
    if (darkness > 0.01 && mode !== "Rain") {
      c.fillStyle = "#f2f3ff";
      for (const star of stars) {
        c.globalAlpha =
          darkness * (0.46 + 0.29 * Math.sin(t * star.frequency + star.phase));
        c.fillRect(
          left + width * star.x,
          top + (crossbar - top) * star.y,
          star.size,
          star.size,
        );
      }
    }
    const rain = mode === "Rain",
      fall = mode === "Autumn leaves";
    const count = { Rain: 250, Snow: 155, Clear: 0, "Autumn leaves": 16 }[mode];
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const speed = (rain ? 500 : fall ? 52 : 38) * p.depth * p.speed;
      const travel = p.y * (height + 24) + speed * t;
      const phase = p.phase + t * p.frequency;
      const drift = rain
        ? -speed * t * (0.18 + 0.04 * p.wind)
        : (17 + 12 * p.wind) * t + (fall ? 42 : 19) * Math.sin(phase);
      const y = top + wrap(travel, height + 24) - 12;
      const x = left + wrap(width * p.x + drift, width);
      c.globalAlpha = p.depth * (rain ? 0.48 : 0.86);
      if (fall) {
        c.fillStyle = p.color;
        c.fillRect(x, y, 9 * Math.sin(phase * 3 + p.tilt), 4);
        c.fillRect(x + 2, y - 2, 3, 3);
      } else if (rain) {
        c.strokeStyle = "#d3eeff";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 2 * p.depth, y + 12 * p.depth);
        c.stroke();
      } else {
        c.fillStyle = "#fff8ef";
        const size = 1 + 2.6 * p.depth;
        c.fillRect(x, y, size, size);
      }
    }
    c.restore();
  }
  function lighting(dt, paused) {
    const target = night || 0;
    darkness = paused
      ? target
      : darkness + (target - darkness) * (1 - Math.exp(-dt * 2.2));
    return darkness;
  }
  return {
    draw,
    update,
    lighting,
    get exterior() {
      return {
        season,
        day,
        night,
        hour,
        clouds: mode === "Rain" ? 0.85 : mode === "Snow" ? 0.62 : 0,
      };
    },
    get day() {
      return day;
    },
  };
})();
