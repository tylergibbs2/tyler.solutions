// The sky is recolored once per clock update. Precipitation is drawn separately
// so the skyline, window frames and elevated tracks stay registered.
const weather = (() => {
  const surface = document.querySelector("#sky");
  const sky = surface.getContext("2d", { willReadFrequently: true });
  const media = matchMedia("(max-aspect-ratio:13/10)");
  const source = new Image();
  let season, night, mode;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  let darkness = 0;
  function update() {
    if (!source.naturalWidth) return;
    const now = new Date(),
      month = now.getMonth(),
      hour = now.getHours() + now.getMinutes() / 60;
    season = Math.floor(((month + 1) % 12) / 3);
    const daylight = 6 + 1.45 * Math.cos(((month - 5) * Math.PI) / 6);
    const sun = daylight - Math.abs(hour - 12.5);
    night = clamp((0.15 - sun) / 1.35);
    const day = clamp((sun - 0.25) / 1.85);
    mode = ["Snow", "Rain", "Clear", "Autumn leaves"][season];
    if (season === 2 && (now.getDate() + Math.floor(hour / 4)) % 5 === 0)
      mode = "Rain";
    const [w, h] = officeLayers.layout.size;
    surface.width = w;
    surface.height = h;
    sky.drawImage(source, ...officeLayers.layout.rects.city);
    const frame = sky.getImageData(0, 0, w, h),
      pixels = frame.data;
    const {
      rail,
      sun: [cx, cy, radius],
      rects: {
        city: [left, top, cw, ch],
      },
    } = officeLayers.layout;
    const right = left + cw,
      bottom = top + ch;
    const overcast = mode === "Snow" || mode === "Rain";
    const cold = overcast ? 0.38 : 0;
    const blue = day * (1 - cold);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const i = (y * w + x) * 4;
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2];
        // Preserve steelwork and the warm pinpoints of apartment lights.
        if (g < 28) continue;
        const disk = (x - cx) ** 2 + (y - cy) ** 2 < radius ** 2;
        const cloud = clamp((g - 69) / 82) * clamp((r - 90) / 58);
        const bright = clamp((g - 45) / 65);
        const light = night;
        const haze = clamp((g - 24) / 100);
        const windowLight =
          r > 175 &&
          g > 94 &&
          b < 148 &&
          !disk &&
          (pixels[i + 25] < g * 0.6 || pixels[i + w * 24 + 1] < g * 0.6);
        if (windowLight && (y > rail || g > 140)) continue;
        if (disk && g > 194) {
          pixels[i] = r * (1 - night) + 214 * night;
          pixels[i + 1] = g * (1 - night) + 220 * night;
          pixels[i + 2] = b * (1 - night) + 242 * night;
          continue;
        }
        const cool = clamp(day + cold * (1 - night));
        const intensity = 0.54 * g + 0.28 * b + 0.18 * r;
        const red = 0.6 * intensity + cloud * 76 + blue * bright * 13;
        const green = intensity + bright * (16 + blue * 14);
        const ice = 1.04 * intensity + bright * (38 + blue * 22);
        const blend = 1 - cool;
        pixels[i] =
          (r * blend + red * cool) * (1 - light) +
          light * (8 + cloud * 23 + haze * 9);
        pixels[i + 1] =
          (g * blend + green * cool) * (1 - light) +
          light * (10 + g * 0.15 + cloud * 6);
        pixels[i + 2] =
          (b * blend + ice * cool) * (1 - light) +
          light * (20 + b * 0.31 + cloud * 39);
      }
    }
    sky.putImageData(frame, 0, 0);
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
  function load() {
    source.onload = update;
    source.src = officeLayers.path("city");
  }
  load();
  media.addEventListener("change", load);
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
    const {
      crossbar,
      rects: {
        city: [left, top, width, height],
      },
    } = officeLayers.layout;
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
  return { draw, update, lighting };
})();
