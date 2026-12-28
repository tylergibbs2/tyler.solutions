// What the holidays bring: a jack-o'-lantern or a small tree in place of the
// desk lamp, and a party hat and fireworks for the new year. Each is built the
// first time its day comes round, and draws nothing on any other.

// Gather flat-shaded pieces into one mesh, with their colors in the vertices.
function gather(T, material) {
  const corners = [], tones = [], tint = new T.Color();
  return {
    add(geometry, color, x = 0, y = 0, z = 0, turn = [0, 0, 0], scale = [1, 1, 1]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      const at = new T.Matrix4().compose(new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(...scale));
      const p = g.attributes.position, v = new T.Vector3();
      tint.set(color);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(at);
        corners.push(v.x, v.y, v.z);
        tones.push(tint.r, tint.g, tint.b);
      }
    },
    mesh() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
      g.computeVertexNormals();
      return new T.Mesh(g, material);
    },
  };
}
const painted = (T) => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// ---------- Halloween
export function buildPumpkin({ T, texture }) {
  const o = new T.Group();
  // The outline from the dimple at the stem down to the desk, and how far
  // along it each ring lies, so that the carving isn't stretched.
  const outline = [
    [0.02, 0.87], [0.15, 0.94], [0.36, 0.955], [0.54, 0.86], [0.65, 0.66],
    [0.67, 0.44], [0.6, 0.22], [0.42, 0.05], [0.02, 0.02],
  ];
  const along = [0];
  for (let i = 1; i < outline.length; i++)
    along.push(along[i - 1] + Math.hypot(outline[i][0] - outline[i - 1][0], outline[i][1] - outline[i - 1][1]));
  const length = along[along.length - 1], ribs = 10, around = ribs * 4;
  const spots = [], uvs = [];
  const corner = (i, j) => {
    const turn = (j / around) * 2 * Math.PI, [r, y] = outline[i];
    const rib = 1 - 0.13 * (1 - Math.abs(Math.sin((turn * ribs) / 2))) ** 1.4;
    // The front, at half way round, faces the room.
    spots.push(-Math.sin(turn) * r * rib, y + (i < 3 ? 0.04 * (rib - 1) : 0), -Math.cos(turn) * r * rib);
    uvs.push(j / around, 1 - along[i] / length);
  };
  for (let i = 1; i < outline.length; i++)
    for (let j = 0; j < around; j++)
      for (const [a, b] of [[i, j], [i, j + 1], [i - 1, j], [i - 1, j], [i, j + 1], [i - 1, j + 1]]) corner(a, b);
  const skin = new T.BufferGeometry();
  skin.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
  skin.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  skin.computeVertexNormals();

  // The face is drawn in the pumpkin's own units, from the middle of it.
  const w = 1536, h = 512;
  const features = [
    [[-0.36, 0.05], [-0.1, 0.03], [-0.19, 0.29]],
    [[0.36, 0.05], [0.1, 0.03], [0.19, 0.29]],
    [[-0.055, -0.06], [0.055, -0.06], [0, 0.05]],
    [
      [-0.46, -0.05], [-0.33, -0.13], [-0.27, -0.14], [-0.25, -0.22], [-0.13, -0.24], [-0.11, -0.17],
      [0.09, -0.17], [0.11, -0.24], [0.25, -0.22], [0.27, -0.14], [0.33, -0.13], [0.46, -0.05],
      [0.36, -0.27], [0.2, -0.38], [0.06, -0.41], [0.04, -0.33], [-0.09, -0.33], [-0.11, -0.4],
      [-0.22, -0.37], [-0.36, -0.27],
    ],
  ];
  function carve(c, fill, dx = 0, dy = 0) {
    c.save();
    c.translate(w / 2, h * 0.5);
    c.scale(w / (2 * Math.PI * 0.66), -h / length);
    c.fillStyle = fill;
    for (const points of features) {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x + dx, y + dy);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  const rind = texture(w, h, (c) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [at, color] of [[0, "#a85a1c"], [0.2, "#e0761f"], [0.55, "#dd6a1a"], [1, "#a44512"]])
      g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // Darker down each groove, and a little uneven between them.
    for (let i = 0; i <= ribs; i++) {
      const x = (i / ribs) * w;
      for (const [wide, alpha] of [[44, 0.13], [18, 0.2]]) {
        c.fillStyle = `rgba(112, 38, 10, ${alpha})`;
        c.fillRect(x - wide / 2, 0, wide, h);
      }
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 2 ? "#f79a3c26" : "#8d380f22";
      c.fillRect((i * 397) % w, (i * 151) % h, 8 + (i % 5) * 5, 22 + (i % 7) * 12);
    }
    // The cut around the lid.
    c.strokeStyle = "#7a300f";
    c.lineWidth = 5;
    c.beginPath();
    for (let i = 0; i <= 28; i++) c.lineTo((i / 28) * w, h * (i % 2 ? 0.185 : 0.225));
    c.stroke();
    // Pale flesh shows on the cut edges, with the hollow behind it.
    carve(c, "#8a3a10", 0, -0.012);
    carve(c, "#f2b05a");
    carve(c, "#2a120a", 0.016, 0.018);
  }, true);
  rind.flatShading = true;
  rind.emissiveMap = texture(w, h, (c) => {
    // The candle warms the rind around the face a little from within.
    const warm = c.createRadialGradient(w / 2, h * 0.56, 20, w / 2, h * 0.56, 330);
    warm.addColorStop(0, "#7a2a05");
    warm.addColorStop(1, "#2a0d02");
    c.fillStyle = warm;
    c.fillRect(0, 0, w, h);
    carve(c, "#d9701c");
    const flame = c.createRadialGradient(w / 2, h * 0.66, 10, w / 2, h * 0.6, 200);
    flame.addColorStop(0, "#fff3b0");
    flame.addColorStop(0.45, "#ffcf52");
    flame.addColorStop(1, "#ff9a26");
    // A gradient is placed in canvas pixels, so clip to the face and flood it.
    c.save();
    c.translate(w / 2, h * 0.5);
    c.scale(w / (2 * Math.PI * 0.66), -h / length);
    c.beginPath();
    for (const points of features) {
      points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x + 0.016, y + 0.018));
      c.closePath();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clip();
    c.fillStyle = flame;
    c.fillRect(0, 0, w, h);
    c.restore();
  }).map;
  rind.emissive.set(0xffffff);
  const body = new T.Mesh(skin, rind);
  const stem = gather(T, painted(T));
  stem.add(new T.CylinderGeometry(0.075, 0.13, 0.12, 6), 0x5f6a30, 0, 0.92, 0);
  stem.add(new T.CylinderGeometry(0.06, 0.077, 0.15, 6), 0x748039, 0.022, 1.035, 0, [0, 0, -0.32]);
  stem.add(new T.CylinderGeometry(0.07, 0.06, 0.05, 6), 0x9a8d55, 0.063, 1.12, 0, [0, 0, -0.55]);
  const top = stem.mesh();
  body.castShadow = top.castShadow = true;
  o.add(body, top);
  o.position.set(0.2, 0, 0.02);
  o.rotation.y = -0.3;
  return {
    object: o, name: "Jack-o’-lantern", glow: 0xff9440, bulb: [0.2, 0.5, 0.02], power: 0.95,
    size: [1.3, 1.1], middle: 0.5,
    // A candle never burns quite evenly.
    light(lit, time) {
      const flame = 0.9 + 0.06 * Math.sin(time * 7.3) + 0.05 * Math.sin(time * 11.9 + 1) +
        0.05 * Math.sin(time * 3.1 + 2);
      rind.emissiveIntensity = lit ? flame : 0;
      return flame;
    },
  };
}

// ---------- Christmas
export function buildTree({ T }) {
  const o = new T.Group();
  const parts = gather(T, painted(T));
  // A red tin with a cream band, and a short trunk.
  parts.add(new T.CylinderGeometry(0.27, 0.21, 0.3, 9), 0xb5352c, 0, 0.15, 0);
  parts.add(new T.CylinderGeometry(0.262, 0.248, 0.07, 9), 0xf0e2c4, 0, 0.16, 0);
  parts.add(new T.CylinderGeometry(0.29, 0.28, 0.05, 9), 0xcf4a3c, 0, 0.3, 0);
  parts.add(new T.CylinderGeometry(0.25, 0.25, 0.01, 9), 0x3a2420, 0, 0.328, 0);
  parts.add(new T.CylinderGeometry(0.05, 0.065, 0.2, 6), 0x6a4128, 0, 0.42, 0);
  // Boughs: a skirt of points, long and short in turn, under each tier.
  const tiers = [
    [0.42, 0.58, 0.62], [0.7, 0.48, 0.55], [0.97, 0.37, 0.48], [1.22, 0.25, 0.44],
  ];
  const greens = [0x2c6640, 0x35754a, 0x3f8453, 0x4a9160];
  tiers.forEach(([y, r, h], tier) => {
    const points = 14, corners = [];
    const tip = (i) => {
      const a = (i / points) * 2 * Math.PI + tier * 0.5, long = i % 2 ? 0.78 : 1;
      return [Math.cos(a) * r * long, i % 2 ? 0.07 : 0, Math.sin(a) * r * long];
    };
    for (let i = 0; i < points; i++) {
      corners.push([0, h, 0], tip(i + 1), tip(i));
      corners.push([0, 0.12, 0], tip(i), tip(i + 1));
    }
    const bough = new T.BufferGeometry();
    bough.setAttribute("position", new T.Float32BufferAttribute(corners.flat(), 3));
    parts.add(bough, greens[tier], 0, y, 0);
  });
  // How far out the boughs reach at a height, for hanging things on them.
  const reach = (y) => {
    let out = 0;
    for (const [from, r, h] of tiers)
      if (y >= from && y < from + h) out = Math.max(out, r * 0.9 * (1 - (y - from) / h));
    return out;
  };
  const ball = new T.IcosahedronGeometry(0.045, 0);
  for (const [y, a, color] of [
    [0.5, 1.1, 0xd9a13a], [0.55, 2.2, 0xc23b34], [0.79, 1.7, 0xc23b34], [0.77, 0.55, 0xe6ddcb],
    [0.8, 2.75, 0xd9a13a], [1.05, 1.15, 0xe6ddcb], [1.04, 2.2, 0xd9a13a], [1.3, 1.6, 0xc23b34],
  ]) {
    const r = reach(y) + 0.02;
    parts.add(ball, color, Math.cos(a) * r, y, Math.sin(a) * r, [a, y, 0]);
  }
  // One present, for the top of the desk.
  parts.add(new T.BoxGeometry(0.3, 0.2, 0.24), 0x2f5f86, 0.42, 0.1, 0.24, [0, -0.35, 0]);
  parts.add(new T.BoxGeometry(0.31, 0.206, 0.05), 0xf0e2c4, 0.42, 0.101, 0.24, [0, -0.35, 0]);
  parts.add(new T.BoxGeometry(0.05, 0.206, 0.25), 0xf0e2c4, 0.42, 0.101, 0.24, [0, -0.35, 0]);
  for (const side of [-1, 1])
    parts.add(new T.OctahedronGeometry(0.05, 0), 0xf0e2c4, 0.42 + side * 0.047, 0.225, 0.24 + side * 0.017,
      [0, -0.35, side * 0.5], [1.1, 0.5, 0.6]);
  const tree = parts.mesh();
  tree.castShadow = true;
  o.add(tree);
  // Two strings of lights that trade brightness, wound up to a star.
  const strings = [0, 1].map(() => gather(T, new T.MeshBasicMaterial({ vertexColors: true })));
  const colors = [0xffd77a, 0xff6a55, 0x7fe08a, 0x7cc4ff, 0xffa24a];
  const bulb = new T.OctahedronGeometry(0.034, 0);
  for (let i = 0; i < 46; i++) {
    const y = 0.47 + 0.96 * (i / 46) ** 0.9, a = i * 0.83;
    const r = reach(y) + 0.015;
    strings[i % 2].add(bulb, colors[i % colors.length], Math.cos(a) * r, y, Math.sin(a) * r, [i, i * 2, 0]);
  }
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.055 : 0.125;
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  strings[0].add(new T.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), 0xffdf80, 0, 1.72, -0.015);
  const lights = strings.map((string) => string.mesh());
  o.add(...lights);
  o.position.set(0.02, 0, 0.02);
  o.rotation.y = -0.2;
  return {
    object: o, name: "Christmas tree", glow: 0xffc27a, bulb: [0.02, 0.62, 1], power: 0.5,
    size: [1.15, 1.8], middle: 0.9,
    light(lit, time) {
      const swap = 0.5 + 0.5 * Math.sin(time * 1.5);
      lights.forEach(({ material }, i) =>
        material.color.setScalar(lit ? 0.72 + 0.4 * (i ? swap : 1 - swap) : 0.24));
      return 1;
    },
  };
}

// ---------- New Year's Day
export function buildHat({ T }) {
  const parts = gather(T, painted(T));
  const tall = 0.52, wide = 0.2, bands = 6;
  // Stripes, one ring of the cone at a time.
  for (let i = 0; i < bands; i++) {
    const at = (n) => wide * (1 - n / bands) + 0.012;
    parts.add(new T.CylinderGeometry(at(i + 1), at(i), tall / bands, 9, 1, true),
      [0x2f6f9e, 0xf2c14e][i % 2], 0, (i + 0.5) * (tall / bands), 0);
  }
  parts.add(new T.CylinderGeometry(wide + 0.035, wide + 0.035, 0.03, 9), 0xe9e0cc, 0, 0.015, 0);
  for (const turn of [0, 0.8, 1.6])
    parts.add(new T.OctahedronGeometry(0.075, 0), 0xe0584a, 0, tall + 0.03, 0, [turn, turn * 2, turn]);
  const hat = parts.mesh();
  hat.castShadow = true;
  return hat;
}

// Shells burst beyond the skyline, so the buildings stand in front of them.
// Every spark is a small square with two more trailing behind it.
export function buildFireworks({ T, city, chance }) {
  const sparks = 44, trail = 3, most = 7;
  const o = new T.InstancedMesh(new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ fog: false }), most * sparks * trail);
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.setColorAt(0, new T.Color());
  o.instanceColor.setUsage(T.DynamicDrawUsage);
  o.frustumCulled = o.visible = false;
  city.add(o);
  const far = -78, rise = 1.15;
  const palettes = [
    [0xffd77a, 0xfff3cf], [0xff6a5e, 0xffc27a], [0x7cc8ff, 0xe8f6ff],
    [0x8fe88f, 0xfff0b0], [0xd99aff, 0xffd0ee], [0xffb547, 0xff7a4a],
  ].map((pair) => pair.map((color) => new T.Color(color)));
  const at = new T.Matrix4(), tint = new T.Color();
  let shells = [], wait = 1, left = 0;
  function launch() {
    // Some hang and droop like a willow, and the rest open round.
    const willow = chance() < 0.25;
    shells.push({
      age: 0, willow, x: chance() * 2 - 1, high: chance(), size: (willow ? 7.5 : 6) * (0.75 + 0.5 * chance()),
      palette: willow ? palettes[0] : palettes[Math.floor(chance() * palettes.length)],
      last: willow ? 3.2 : 2.3, turn: chance() * 6,
    });
  }
  return {
    // Send up a good few right now.
    show() {
      left = 12;
      wait = 0;
    },
    update(dt, still, on, hour, half) {
      if (!still) {
        wait -= dt;
        if (wait < 0 && (on || left > 0)) {
          // The first half hour of the year hardly stops. Later on, a few go
          // up together now and then.
          const midnight = on && hour < 0.5;
          if (left <= 0) left = 3 + Math.floor(chance() * 4);
          left--;
          if (shells.length < most) launch();
          wait = left > 0 || midnight ? 0.3 + 0.8 * chance() : 14 + 26 * chance();
        }
        for (const shell of shells) shell.age += dt;
        shells = shells.filter((shell) => shell.age < rise + shell.last);
      }
      o.visible = shells.length > 0;
      if (!o.visible) return;
      const s = city.scale.x;
      const px = 0.85 * (27 - far * s) / innerHeight / s * Math.max(1, innerHeight / 760);
      let count = 0;
      const put = (x, y, size, color, bright) => {
        if (size <= 0) return;
        at.makeScale(size, size, 1).setPosition(x, y, far);
        o.setMatrixAt(count, at);
        o.setColorAt(count++, tint.copy(color).multiplyScalar(bright));
      };
      for (const shell of shells) {
        const x = shell.x * Math.min(half * 0.8, 62), y = 13.5 + 7.5 * shell.high;
        const t = shell.age - rise;
        if (t < 0) {
          for (let i = 0; i < 4; i++) {
            const up = Math.max(0, shell.age - i * 0.05) / rise;
            put(x + 0.15 * Math.sin(up * 20), -2 + (y + 2) * (1 - (1 - up) ** 2), (2.2 - i * 0.45) * px,
              shell.palette[1], 0.8 - 0.15 * i);
          }
          continue;
        }
        for (let i = 0; i < sparks; i++) {
          // Spread evenly over a ball, seen from the side.
          const up = 1 - (2 * (i + 0.5)) / sparks, a = i * 2.39996 + shell.turn;
          const out = Math.sqrt(1 - up * up) * Math.cos(a);
          for (let j = 0; j < trail; j++) {
            const then = t - j * (shell.willow ? 0.11 : 0.06);
            if (then < 0) continue;
            const spread = shell.size * (1 - Math.exp(-(shell.willow ? 1.7 : 2.9) * then));
            const drop = (shell.willow ? 0.75 : 0.45) * then * then;
            const fade = 1 - t / shell.last;
            // The last of them twinkle out.
            const twinkle = fade < 0.35 && Math.sin(t * 34 + i * 2.1) < -0.2 ? 0.25 : 1;
            put(x + out * spread, y + up * spread - drop,
              (3.1 - j * 0.75) * px * Math.min(1, fade * 2.2) * twinkle,
              shell.palette[i % 3 ? 0 : 1], 1 - 0.28 * j);
          }
        }
      }
      o.count = count;
      o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
    },
  };
}
