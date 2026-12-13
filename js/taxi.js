// A pixel-scale orthographic model. Local x runs across the beam, z points
// toward the bow, and h measures height above the waterline.
const waterTaxi = (() => {
  const frames = new Map();
  const { sin, cos, PI, round } = Math;
  const pitch = 0.29;
  const size = 124,
    waterline = 57;
  function frame(angle, night) {
    const index = round((angle * 180) / PI);
    const key = index * 2 + Number(night);
    if (frames.has(key)) return frames.get(key);
    const yaw = (index * PI) / 180;
    const u = cos(yaw),
      v = sin(yaw);
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = 78;
    const c = sprite.getContext("2d");
    const ink = night ? "#0d1023" : "#2b2336";
    const amber = night ? "#915230" : "#dc882d";
    const rim = night ? "#dca258" : "#ffd98b";
    const top = night ? "#666078" : "#d6bda1";
    const point = ([x, z, h]) => [
      round(size / 2 + x * u + z * v),
      round(waterline + pitch * (z * u - x * v) - h),
    ];
    function poly(points, color) {
      c.beginPath();
      for (const p of points) c.lineTo(...point(p));
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    function line(a, b, color, width = 1) {
      c.beginPath();
      c.moveTo(...point(a));
      c.lineTo(...point(b));
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    // Counterclockwise sections in plan view. Draw only faces towards camera.
    function deck(plan, h0, h1, roof, paint, detail) {
      for (let i = 0; i < plan.length; i++) {
        const [x, z] = plan[i],
          [X, Z] = plan[(i + 1) % plan.length];
        const dx = X - x,
          dz = Z - z;
        if (dx * u + dz * v >= 0) continue;
        const at = (t, h) => [x + t * dx, z + t * dz, h];
        const face = (a, b, low, high, color) =>
          poly([at(a, low), at(b, low), at(b, high), at(a, high)], color);
        const light = (dz * u - dx * v) / Math.hypot(dx, dz);
        face(0, 1, h0, h1, paint(light));
        detail?.(face, at, i, light);
      }
      poly(
        plan.map(([x, z]) => [x, z, h1]),
        roof,
      );
    }
    function box(w, a, b) {
      return [
        [-w, a],
        [w, a],
        [w, b],
        [-w, b],
      ];
    }
    const hull = [
      [-16, -46],
      [16, -46],
      [17, 21],
      [13, 37],
      [6, 46],
      [0, 49],
      [-6, 46],
      [-13, 37],
      [-17, 21],
    ];
    deck(
      hull,
      0,
      10,
      ink,
      () => ink,
      (face, at, i, light) => {
        face(0, 1, 3, 8, light > 0 ? "#67404a" : "#38273d");
        face(0, 1, 7, 10, light > 0 ? amber : night ? "#763839" : "#b95d25");
        line(at(0, 10), at(1, 10), rim);
      },
    );
    function cabin(w, a, b, h, windows) {
      deck(
        box(w, a, b),
        h,
        h + 12,
        ink,
        (l) => (l > 0 ? amber : night ? "#57313a" : "#b25826"),
        (face, at, i, l) => {
          const count = i === 2 ? 3 : windows;
          face(0, 1, h + 2, h + 10, ink);
          for (let j = 0; j < count; j++) {
            const x = (j + 0.13) / count,
              y = (j + 0.87) / count;
            const lit = i !== 2 && j % 4 !== 2;
            face(
              x,
              y,
              h + 3,
              h + 9,
              lit
                ? night
                  ? "#e49138"
                  : "#926250"
                : night
                  ? "#28233b"
                  : "#494563",
            );
            face(x, y, h + 7, h + 9, lit ? "#ffdf8d" : "#777087");
            if (lit && j % 2) face(x, (x + y) / 2, h + 3, h + 6, "#553740");
          }
          line(at(0, h + 1), at(1, h + 1), amber);
        },
      );
      deck(
        box(w + 1, a - 1, b + 1),
        h + 12,
        h + 14,
        top,
        () => amber,
        (face, at) => line(at(0, h + 14), at(1, h + 14), rim),
      );
    }
    cabin(14, -38, 27, 10, 9);
    cabin(10, 4, 24, 24, 3);
    deck(box(6, -25, -12), 24, 27, night ? "#484157" : "#9d8070", () => ink);
    for (const x of [-11, 11]) {
      line([x, 29, 10], [x, 29, 15], ink, 2);
      line([x, 29, 15], [x, 29, 17], "#fff4bb", 3);
    }
    line([0, 12, 38], [0, 12, 45], ink, 2);
    line([0, 12, 44], [0, 12, 46], "#ffc46a", 2);
    line([0, -38, 24], [0, -38, 37], ink);
    poly(
      [
        [0, -38, 37],
        [0, -50, 35],
        [0, -38, 32],
      ],
      night ? "#8f3141" : "#cb4131",
    );
    frames.set(key, sprite);
    return sprite;
  }

  function position(channel, p) {
    // Perspective increases the apparent scale and speed as the taxi approaches.
    const d = p / (2.25 - 1.25 * p);
    const x = channel.x - channel.bend * sin(2 * PI * d) + 20 * d;
    const y = channel.bridge + channel.depth * d;
    const dx = 20 - channel.bend * 2 * PI * cos(2 * PI * d);
    return {
      x,
      y,
      angle: Math.atan2(dx * pitch, channel.depth),
      scale: 0.29 + 0.89 * d,
    };
  }
  function draw(c, channel, t, night) {
    const p = t / 12;
    const { x, y, angle, scale } = position(channel, p);
    const sprite = frame(angle, night >= 0.999);
    const width = sprite.width * scale,
      height = sprite.height * scale;
    const bob = 0.55 * sin(t * 2.8) * scale;
    c.save();
    c.beginPath();
    c.rect(0, channel.bridge, 1500, 300);
    c.clip();
    // The foam trails earlier positions of the stern as the boat changes course.
    for (let i = 0; i < 58; i++) {
      const age = (i * 0.618 + t * 0.36) % 1;
      const prev = position(channel, Math.max(0, p - age * 0.22));
      const spread = (i % 2 ? 1 : -1) * (15 + age * 35);
      const xx =
        prev.x + prev.scale * (spread * cos(prev.angle) - 31 * sin(prev.angle));
      const yy =
        prev.y +
        pitch * prev.scale * (-spread * sin(prev.angle) - 31 * cos(prev.angle));
      c.globalAlpha = (1 - age) * (0.57 - 0.29 * night);
      c.fillStyle = i % 3 ? "#cadce2" : "#ffce98";
      c.fillRect(xx, yy + sin(t * 4 + i), 3 + 7 * scale, 1.2);
    }
    c.translate(x, y + bob);
    const edge =
      waterline + pitch * (42 * cos(angle) + 8 * Math.abs(sin(angle)));
    // Sample this exact heading in reverse strips for the broken reflection.
    for (let i = 0; i < height * 0.6; i += 2) {
      const row = edge - (i / scale) * 1.35;
      c.globalAlpha = 0.37 * (1 - i / height);
      c.drawImage(
        sprite,
        0,
        row,
        size,
        2 / scale,
        -width / 2 + sin(i * 5 + t * 3) * (1 + i * 0.14),
        i + (edge - waterline) * scale,
        width,
        1.6,
      );
    }
    c.globalAlpha = 0.46;
    c.fillStyle = "#19162e";
    c.beginPath();
    c.ellipse(
      0,
      2 * scale,
      (15 + 28 * Math.abs(sin(angle))) * scale,
      11 * scale,
      0,
      0,
      2 * PI,
    );
    c.fill();
    c.globalAlpha = 1;
    c.drawImage(sprite, -width / 2, -waterline * scale, width, height);
    if (night > 0 && night < 0.999) {
      c.globalAlpha = night;
      c.drawImage(
        frame(angle, true),
        -width / 2,
        -waterline * scale,
        width,
        height,
      );
      c.globalAlpha = 1;
    }
    for (const side of [-11, 11]) {
      const lx = (side * cos(angle) + 29 * sin(angle)) * scale;
      const ly = (pitch * (29 * cos(angle) - side * sin(angle)) - 16) * scale;
      glow(lx, ly, scale * (5 + night * 10), "#ffc45ca6", c);
      c.fillStyle = "#ffe6aa";
      for (let i = 0; i < 7; i++) {
        c.globalAlpha = (0.32 + night * 0.35) * (1 - i / 7);
        c.fillRect(
          lx + sin(i * 8 + t * 3) * 3,
          (14 + i * 4) * scale,
          4 * scale,
          1,
        );
      }
    }
    c.restore();
  }
  return { draw };
})();
