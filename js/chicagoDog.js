// A full train's worth of Chicago-style hot dog. The gaps consume part of
// the illustration so that diagonal strokes line up across the couplers.
export function chicagoDog(count, pitch) {
  const canvas = document.createElement("canvas");
  const W = (canvas.width = Math.round((count - 1) * pitch) + 1024);
  canvas.height = 192;
  const c = canvas.getContext("2d");
  c.lineCap = c.lineJoin = "round";
  let seed = 1949;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const path = (p, fill, line, width = 3) => {
    if (typeof p === "string") p = new Path2D(p);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(p);
    }
  };
  const pill = (x, y, w, h, rad, fill, stroke, l) => {
    let p = new Path2D();
    p.roundRect(x, y, w, h, rad);
    path(p, fill, stroke, l);
  };
  const dot = (x, y, a, b, fill, t = 0) => {
    c.beginPath();
    c.ellipse(x, y, a, b, t, 0, 7);
    c.fillStyle = fill;
    c.fill();
  };
  const place = (x, y, angle, fn) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    fn();
    c.restore();
  };
  const gradient = (y, h, ...cols) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    return g;
  };
  // Deli paper and Chicago flag stars.
  c.fillStyle = "#fff5d6";
  c.fillRect(0, 0, W, 192);
  for (let x = 0; x < W; x += 48) {
    c.fillStyle = "#df383d55";
    c.fillRect(x, 0, 24, 192);
  }
  for (let y = 0; y < 192; y += 48) {
    c.fillStyle = "#df383d55";
    c.fillRect(0, y, W, 24);
  }
  for (const x of [43, W - 43])
    for (const y of [30, 163]) {
      let star = new Path2D();
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6,
          b = j % 2 ? 10 : 23;
        star.lineTo(x + b * Math.sin(a), y + b * Math.cos(a));
      }
      star.closePath();
      path(star, "#ed2538", "#fff8e3", 3);
    }
  const crust = "#773312",
    toast = gradient(21, 148, "#ce681f", "#ffbd52", "#ffe091", "#e78b29");
  pill(120, 22, W - 240, 157, 72, toast, crust, 6);
  pill(133, 37, W - 266, 120, 58, "#ffe9a2");
  pill(152, 53, W - 304, 96, 45, "#9d4517");
  // Long dill spear along the back edge.
  pill(173, 34, W - 346, 67, 33, "#43872c", "#205729", 5);
  pill(183, 40, W - 366, 49, 24, "#bbd848");
  for (let x = 209; x < W - 195; x += 13 + random() * 15) dot(x, 48 + random() * 18, 6, 2.5, "#f3f389", random() - 0.5);
  function tomato(x, y, a) {
    place(x, y, a, () => {
      path("M-95 26 Q-88 -38 -3 -41 Q78 -44 95 26Z", "#fa3926", "#982b18", 4);
      path("M-84 19 Q-65 -36 -6 -30 Q56 -38 84 19Z", "#ff9971");
      for (let side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path("M8 17L17 -23Q56 -21 73 14Z", "#dc281c");
        for (let i = 0; i < 5; i++) dot(21 + 9 * i, 4 - Math.sin(i * 0.9) * 11, 2.6, 5, "#ffd37b", i * 0.4 - 0.3);
        c.restore();
      }
    });
  }
  for (let x = 263; x < W - 159; x += 239 + random() * 115) tomato(x, 55 + random() * 10, random() * 0.24 - 0.12);
  // One frank, including the crimp at each end.
  pill(22, 61, W - 44, 83, 42, gradient(61, 83, "#b53518", "#fc6835", "#eb441c", "#912020"), "#692213", 6);
  for (const x of [63, W - 63])
    place(x, 100, 0, () => {
      path("M-9 -10L-3 -3L-5 9L2 3L11 5L5 -2L9 -10L0 -6Z", "#8d291c");
      dot(-5, -20, 13, 4, "#ffa05b", -0.3);
    });
  for (let x = 136; x < W - 126; x += 96 + random() * 76) {
    place(x, 86, -0.28, () => {
      pill(-25, -5, 53, 8, 4, "#ffaf6f");
      pill(-20, 7, 24, 4, 2, "#f88e53");
    });
  }
  // Mustard ribbon travels all the way from the first car to the last.
  const sauce = new Path2D();
  sauce.moveTo(106, 97);
  for (let x = 106; x < W - 105; x += 3)
    sauce.lineTo(x, 97 + 19 * Math.sin(((x - 106) * Math.PI * 2) / 151) + 3 * Math.sin(x * 0.026));
  path(sauce, null, "#ab4111", 20);
  path(sauce, null, "#ffce00", 16);
  c.save();
  c.translate(0, -4);
  path(sauce, null, "#fff371", 4);
  c.restore();
  // Neon relish and chopped onion.
  for (let i = 0; i < 1400; i++) {
    let x = 155 + random() * (W - 310),
      y = 124 + random() * 14 + 4 * Math.sin(x / 36);
    place(x, y, random() - 0.5, () =>
      pill(
        -8,
        -6,
        11 + random() * 13,
        9 + random() * 7,
        3,
        ["#006c2c", "#16c642", "#86e92e", "#08a948"][i % 4],
        "#165526",
        1.5
      )
    );
  }
  for (let i = 0; i < 240; i++) {
    const x = 170 + random() * (W - 340);
    place(x, 64 + random() * 12, random() * 1.9, () =>
      pill(-7, -5, 12 + random() * 9, 11, 2, "#fff8dc", "#dfc8a3", 1.5)
    );
  }
  // Toasted front lip of the bun.
  pill(115, 132, W - 230, 47, 24, gradient(132, 47, "#fff1af", "#ffcb65", "#ed9034", "#c06021"), crust, 4);
  for (let i = 0; i < 1180; i++)
    dot(149 + random() * (W - 298), 140 + random() * 28, 1.9 + random() * 2, 1.8, "#452922", random() * 3);
  for (let i = 0; i < 550; i++) dot(167 + random() * (W - 334), 84 + random() * 42, 1.1, 1.4, "#65271399");
  // Whole sport peppers among the tomatoes.
  for (let x = 435; x < W - 182; x += 417 + random() * 159) {
    place(x, 50 + random() * 12, random() * 0.3 - 0.1, () => {
      if (random() > 0.5) c.scale(-1, 1);
      path("M-56 8Q-78 3 -82 -12", null, "#324613", 6);
      path("M-60 8C-59 -22 -13 -14 14 -3Q54 9 83 -11Q58 25 6 16C-19 10 -49 34 -60 8Z", "#659521", "#244819", 4);
      path("M-48 2Q-39 -10 -10 -3L24 7", null, "#c6ee48", 5);
      path("M-55 0L-38 7 -55 14Z", "#365518");
    });
  }
  return (ctx, index) => ctx.drawImage(canvas, Math.round(index * pitch), 0, 1024, 192, 0, 0, 1024, 192);
}
