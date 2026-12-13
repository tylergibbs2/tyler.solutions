// Coordinates are relative to each city plate. Animated details stay behind
// the train, weather and window frame, in the same perspective as the city.
const surprises = (() => {
  const active = new Map();
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const geometry = {
    desktop: {
      tower: {
        antennae: [
          [385, 6],
          [402, 6],
        ],
        floors: [
          [77, 94, 378, 4],
          [122, 182, 366, 6],
          [197, 272, 356, 7],
        ],
      },
      hancock: {
        antennae: [
          [1216, 36],
          [1238, 36],
        ],
        floors: [
          [113, 174, 1212, 6],
          [189, 235, 1207, 8],
          [252, 287, 1202, 10],
        ],
      },
      channel: { x: 838, bridge: 475, depth: 133, bend: 39 },
    },
    mobile: {
      tower: {
        antennae: [
          [191, 62],
          [204, 62],
        ],
        floors: [
          [122, 146, 186, 3],
          [166, 224, 178, 5],
          [238, 323, 170, 6],
        ],
      },
      hancock: {
        antennae: [
          [690, 86],
          [707, 86],
        ],
        floors: [
          [151, 201, 686, 5],
          [217, 265, 681, 6],
          [282, 325, 673, 8],
        ],
      },
      channel: { x: 451, bridge: 504, depth: 188, bend: 29 },
    },
  };
  for (const button of document.querySelectorAll(".secret")) {
    const key = button.dataset.effect;
    button.onclick = () => {
      if (active.has(key) && document.body.classList.contains("paused"))
        active.delete(key);
      else if (!active.has(key)) active.set(key, null);
      document.dispatchEvent(new Event("scenechange"));
    };
  }
  function illuminate(c, building, t, night) {
    // Stagger switches by floor, preserving dark gaps and the steel cross braces.
    for (const [top, bottom, left, count] of building.floors) {
      for (let y = top; y <= bottom; y += 7) {
        const on = clamp((t - (340 - y) * 0.009) * 3);
        const off = clamp((9 - t - y * 0.006) * 2);
        const intensity = Math.min(on, off);
        if (!intensity) continue;
        for (let col = 0; col < count; col++) {
          const x = left + col * 6;
          const sample = Math.sin(x * 97 + y * 13) * 0.5 + 0.5;
          if (sample < 0.33) continue;
          c.globalAlpha = intensity * (0.55 + sample * 0.42);
          c.fillStyle = sample > 0.75 ? "#ffe4a2" : "#ffae53";
          c.fillRect(x, y, 3, 3);
          if (sample > 0.78) glow(x + 1, y + 1, 7, "#ffc14a55", c);
        }
      }
    }
    for (const [x, y] of building.antennae) {
      c.globalAlpha = clamp(t - 2) * clamp(9 - t);
      const power = (0.5 + 0.5 * Math.cos(t * 3.4)) ** 3;
      glow(x, y, 8 + power * (13 + night * 6), "#ff533fad", c);
      c.fillStyle = "#ffe8b9";
      c.fillRect(x - 1, y - 1, 3, 3);
    }
  }
  function draw(c, time, paused, night) {
    if (!active.size) return;
    const {
      size,
      rects: {
        city: [left, top, w, h],
      },
    } = officeLayers.layout;
    const city = size[0] === 910 ? geometry.mobile : geometry.desktop;
    c.save();
    c.translate(left, top);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    for (const [key, start] of active) {
      if (start === null) active.set(key, time);
      const river = key === "river";
      const age = paused ? (river ? 7 : 4) : time - (start ?? time);
      if (age >= (river ? 12 : 9)) {
        active.delete(key);
        continue;
      }
      c.save();
      if (river) waterTaxi.draw(c, city.channel, age, night);
      else illuminate(c, city[key], age, night);
      c.restore();
    }
    c.restore();
  }
  return { draw };
})();
