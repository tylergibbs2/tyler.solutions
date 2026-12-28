// What the holidays bring: a jack-o'-lantern or a small tree in place of the
// desk lamp, something small beside the coffee or in its place, a party hat, and fireworks.
// Each is built the first time its day comes round, and draws nothing on any
// other.

// Gather flat-shaded pieces into one mesh, with their colors in the vertices.
export function gather(T, material) {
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
    [0.02, 0.86], [0.34, 0.95], [0.64, 0.64], [0.62, 0.26], [0.36, 0.02],
  ];
  const along = [0];
  for (let i = 1; i < outline.length; i++)
    along.push(along[i - 1] + Math.hypot(outline[i][0] - outline[i - 1][0], outline[i][1] - outline[i - 1][1]));
  const length = along[along.length - 1], ribs = 8, around = ribs * 2;
  const spots = [], uvs = [];
  const corner = (i, j) => {
    const turn = (j / around) * 2 * Math.PI, [r, y] = outline[i];
    // Out on the crest of each rib and in at the groove.
    const rib = j % 2 ? 1 : 0.88;
    // The front, at half way round, faces the room.
    spots.push(-Math.sin(turn) * r * rib, y, -Math.cos(turn) * r * rib);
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
    [[-0.38, 0.04], [-0.1, 0.04], [-0.22, 0.28]],
    [[0.38, 0.04], [0.1, 0.04], [0.22, 0.28]],
    [
      [-0.44, -0.08], [-0.16, -0.16], [-0.16, -0.25], [0, -0.25], [0, -0.17], [0.16, -0.16],
      [0.44, -0.08], [0.24, -0.34], [-0.24, -0.34],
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
    for (const [at, color] of [[0, "#c9681d"], [0.3, "#e0731e"], [1, "#b34f14"]])
      g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // Pale flesh shows on the cut edges, with the hollow behind it.
    carve(c, "#f2b05a");
    carve(c, "#2a120a", 0.016, 0.018);
  }, true);
  rind.flatShading = true;
  rind.emissiveMap = texture(w, h, (c) => {
    // The candle warms the rind around the face a little from within.
    const warm = c.createRadialGradient(w / 2, h * 0.56, 20, w / 2, h * 0.56, 330);
    warm.addColorStop(0, "#5c2004");
    warm.addColorStop(1, "#1a0801");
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
  stem.add(new T.CylinderGeometry(0.065, 0.12, 0.24, 5), 0x6b7636, 0.02, 0.98, 0, [0, 0, -0.18]);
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
  // The bulbs light the boughs they hang on, which a light inside the tree
  // can't do, as they all face away from it.
  // Each piece keeps its own color, brighter on the facets turned to the room.
  tree.material.emissive.set(0xffd9a0);
  tree.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>",
      `totalEmissiveRadiance *= vColor.rgb * (0.35 + 0.9 * max(0.0, dot(normal, vec3(0.42, 0.42, 0.8))));`);
  };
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
    object: o, name: "Christmas tree", glow: 0xffc27a, bulb: [0.02, 0.72, 0.02], power: 0.85,
    size: [1.15, 1.8], middle: 0.9,
    light(lit, time) {
      tree.material.emissiveIntensity = lit ? 0.75 : 0;
      const swap = 0.5 + 0.5 * Math.sin(time * 1.5);
      lights.forEach(({ material }, i) =>
        material.color.setScalar(lit ? 0.72 + 0.4 * (i ? swap : 1 - swap) : 0.24));
      return 1;
    },
  };
}

// ---------- New Year's Eve and Day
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
  const redGold = [[0xff4a3a, 0xffc27a], [0xffd36a, 0xfff3cf], [0xff6a3a, 0xffe08a]]
    .map((pair) => pair.map((color) => new T.Color(color)));
  const flag = [[0xff5a50, 0xffb0a0], [0xf4f4ff, 0xffffff], [0x5f8dff, 0xc4d8ff]]
    .map((pair) => pair.map((color) => new T.Color(color)));
  const at = new T.Matrix4(), tint = new T.Color();
  let shells = [], wait = 1, left = 0;
  function launch(style) {
    const own = { july: flag, lunar: redGold }[style];
    // Some hang and droop like a willow, and the rest open round.
    const willow = chance() < 0.25;
    shells.push({
      age: 0, willow, x: chance() * 2 - 1, high: chance(), size: (willow ? 7.5 : 6) * (0.75 + 0.5 * chance()),
      palette: own ? own[Math.floor(chance() * 3)]
        : willow ? palettes[0] : palettes[Math.floor(chance() * palettes.length)],
      last: willow ? 3.2 : 2.3, turn: chance() * 6,
    });
  }
  return {
    // Send up a good few right now.
    show() {
      left = 12;
      wait = 0;
    },
    // on after dark, and midnight for the half hour that hardly stops. They
    // are red, white and blue in July, and red and gold for the lunar new year.
    update(dt, still, on, midnight, half, style) {
      if (!still) {
        wait -= dt;
        if (wait < 0 && (on || left > 0)) {
          // A few go up together, then a short breath before the next.
          if (left <= 0) left = 3 + Math.floor(chance() * 4);
          left--;
          if (shells.length < most) launch(style);
          wait = midnight ? 0.25 + 0.5 * chance() : left > 0 ? 0.4 + 0.9 * chance() : 2 + 4 * chance();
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

// ---------- Small things that sit on the desk for a day
// The Fourth of July: two flags on sticks in a striped tin cup.
export function buildFlags({ T, texture }) {
  const o = new T.Group();
  const parts = gather(T, painted(T));
  [0x2b3f73, 0xf0e8d8, 0xb8383a].forEach((color, i) =>
    parts.add(new T.CylinderGeometry(0.15 + 0.008 * i, 0.142 + 0.008 * i, 0.1, 9), color, 0, 0.05 + i * 0.1, 0));
  parts.add(new T.CylinderGeometry(0.14, 0.14, 0.01, 9), 0x2a2430, 0, 0.301, 0);
  const cloth = texture(130, 78, (c) => {
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? "#f4ecdf" : "#c23a3e";
      c.fillRect(0, i * 6, 130, 6);
    }
    c.fillStyle = "#2b3f73";
    c.fillRect(0, 0, 54, 42);
    c.fillStyle = "#f4ecdf";
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 6 - (y % 2); x++) c.fillRect(5 + x * 8.4 + (y % 2) * 4.2, 5 + y * 7.4, 3, 3);
  }, true);
  cloth.side = T.DoubleSide;
  cloth.flatShading = true;
  for (const [lean, turn, tall, z] of [[0.24, 0.12, 1.02, 0.02], [-0.2, -0.3, 0.82, -0.04]]) {
    const stick = new T.Group();
    stick.position.set(0, 0.06, z);
    stick.rotation.set(0, turn, -lean);
    // The sticks go in with the cup, turned to match.
    parts.add(new T.CylinderGeometry(0.012, 0.012, tall, 5), 0xd2a766,
      Math.sin(lean) * (tall / 2) * Math.cos(turn), 0.06 + (tall / 2) * Math.cos(lean), z - Math.sin(lean) * (tall / 2) * Math.sin(turn),
      [0, turn, -lean]);
    const w = 0.47, h = 0.29, geometry = new T.PlaneGeometry(w, h, 5, 1);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const along = p.getX(i) / w + 0.5;
      p.setXYZ(i, along * w, p.getY(i) - 0.05 * along * along, 0.045 * Math.sin(along * 6));
    }
    const flag = new T.Mesh(geometry, cloth);
    flag.position.y = tall - h / 2 - 0.02;
    flag.castShadow = true;
    // The second one flies the other way, clear of the first.
    if (lean < 0) flag.rotation.y = Math.PI - 0.25;
    stick.add(flag);
    o.add(stick);
  }
  const cup = parts.mesh();
  cup.castShadow = true;
  o.add(cup);
  return { object: o, wide: 0.7 };
}

// Valentine's Day: a heart-shaped box of chocolates with its lid beside it.
export function buildChocolates({ T }) {
  const parts = gather(T, painted(T));
  const outline = [
    [0, -0.5], [0.42, -0.08], [0.5, 0.18], [0.38, 0.4], [0.18, 0.42], [0, 0.26],
    [-0.18, 0.42], [-0.38, 0.4], [-0.5, 0.18], [-0.42, -0.08],
  ];
  // Lying flat, with its point toward the room, and open inside if hollow.
  const heart = (size, height, hollow = 0) => {
    const trace = (path, size) => {
      outline.forEach(([x, y], i) => path[i ? "lineTo" : "moveTo"](x * size, y * size));
      path.closePath();
      return path;
    };
    const shape = trace(new T.Shape(), size);
    if (hollow) shape.holes.push(trace(new T.Path(), hollow));
    return new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
  };
  // A floor, and walls that stand a little higher than the chocolates.
  const turn = [0, 0.12, 0];
  parts.add(heart(0.8, 0.165, 0.71), 0xb8283c, 0, 0, 0, turn);
  parts.add(heart(0.73, 0.085), 0xf3c9c6, 0, 0, 0, turn);
  for (const [x, z, color, kind] of [
    [-0.18, -0.15, 0x4a2a20, 0], [0.02, -0.06, 0x7a4a30, 1], [0.2, -0.13, 0xe9d3b4, 0],
    [-0.13, 0.05, 0x7a4a30, 1], [0.13, 0.07, 0x4a2a20, 0], [0.0, 0.2, 0xe9d3b4, 1],
  ]) {
    if (kind) parts.add(new T.CylinderGeometry(0.045, 0.062, 0.075, 7), color, x, 0.117, z);
    else parts.add(new T.BoxGeometry(0.105, 0.075, 0.105), color, x, 0.117, z, [0, x * 4, 0]);
    parts.add(new T.BoxGeometry(0.06, 0.012, 0.018), kind ? 0x3a2018 : 0xd98a92, x, 0.158, z, [0, 0.7, 0]);
  }
  // The lid rests with one side on the rim and its point down on the desk.
  const slope = 0.26;
  parts.add(heart(0.84, 0.05).rotateX(slope).rotateY(-2.1), 0xcf3a4c, -0.6, 0.42 * Math.sin(slope) + 0.002, -0.34);
  const box = parts.mesh();
  box.castShadow = true;
  const o = new T.Group();
  o.add(box);
  return { object: o, wide: 1.15, food: true };
}

// New Year's: a flute of champagne, still fizzing.
export function buildFlute({ T }) {
  const o = new T.Group();
  const glass = gather(T, new T.MeshLambertMaterial({
    vertexColors: true, flatShading: true, transparent: true, opacity: 0.26, depthWrite: false,
  }));
  const pale = 0xe6f1f7, sides = 9;
  glass.add(new T.CylinderGeometry(0.05, 0.2, 0.03, sides), pale, 0, 0.015, 0);
  glass.add(new T.CylinderGeometry(0.018, 0.026, 0.34, 6), pale, 0, 0.19, 0);
  glass.add(new T.CylinderGeometry(0.115, 0.02, 0.13, sides, 1, true), pale, 0, 0.42, 0);
  glass.add(new T.CylinderGeometry(0.13, 0.115, 0.5, sides, 1, true), pale, 0, 0.735, 0);
  glass.add(new T.TorusGeometry(0.13, 0.008, 4, sides), 0xffffff, 0, 0.985, 0, [Math.PI / 2, 0, 0]);
  const wine = gather(T, new T.MeshLambertMaterial({
    vertexColors: true, flatShading: true, emissive: 0xb87a14, emissiveIntensity: 0.55,
  }));
  wine.add(new T.CylinderGeometry(0.1, 0.012, 0.115, sides), 0xe8a62c, 0, 0.425, 0);
  wine.add(new T.CylinderGeometry(0.11, 0.1, 0.36, sides), 0xf5b93c, 0, 0.6625, 0);
  wine.add(new T.CylinderGeometry(0.111, 0.111, 0.018, sides), 0xfff0c4, 0, 0.8515, 0);
  const bowl = glass.mesh(), drink = wine.mesh();
  drink.castShadow = true;
  bowl.renderOrder = 1;
  o.add(drink, bowl);
  // Bubbles climb the near side of the glass in a few threads.
  const bubbles = new T.InstancedMesh(new T.OctahedronGeometry(0.0085, 0),
    new T.MeshBasicMaterial({ color: 0xfff8dc }), 14);
  bubbles.frustumCulled = false;
  o.add(bubbles);
  const at = new T.Matrix4();
  return {
    object: o, wide: 0.55, food: true,
    update(time) {
      for (let i = 0; i < bubbles.count; i++) {
        const thread = i % 4, t = (time * (0.2 + 0.03 * thread) + i * 0.137) % 1;
        const y = 0.42 + 0.42 * t, a = -0.75 + thread * 0.5 + 0.05 * Math.sin(time * 3 + i);
        const r = y < 0.4825 ? 0.012 + (y - 0.3675) * 0.77 : 0.1 + (y - 0.4825) * 0.028;
        const size = (0.6 + 0.8 * t) * Math.min(1, t * 8);
        at.makeScale(size, size, size).setPosition(Math.sin(a) * r, y, Math.cos(a) * r);
        bubbles.setMatrixAt(i, at);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}

// Thanksgiving: a slice of pumpkin pie with a little whipped cream.
export function buildPie({ T }) {
  const parts = gather(T, painted(T));
  parts.add(new T.CylinderGeometry(0.4, 0.26, 0.05, 11), 0xe8dcc6, 0, 0.025, 0);
  parts.add(new T.CylinderGeometry(0.29, 0.29, 0.012, 11), 0xd5c6ab, 0, 0.05, 0);
  // A wedge between two heights, wider and further out at the top.
  const wedge = (low, high, near, far, spread) => {
    const steps = 3, at = (i, r, y) => {
      const a = (i / steps - 0.5) * spread;
      return [Math.sin(a) * r, y, -Math.cos(a) * r];
    };
    const tip = 0.3, points = [];
    const move = ([x, y, z]) => [x, y, z + tip];
    for (let i = 0; i < steps; i++) {
      const [a, b, c, d] = [at(i, near, low), at(i + 1, near, low), at(i, far, high), at(i + 1, far, high)].map(move);
      points.push([0, high, tip], d, c, a, c, d, a, d, b);
    }
    for (const [i, flip] of [[0, false], [steps, true]]) {
      const bottom = move(at(i, near, low)), top = move(at(i, far, high));
      const side = [[0, low, tip], bottom, top, [0, low, tip], top, [0, high, tip]];
      points.push(...(flip ? side : [side[0], side[2], side[1], side[3], side[5], side[4]]).map((p) => p));
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    return g;
  };
  const turn = [0, 0.75, 0];
  parts.add(wedge(0.055, 0.085, 0.5, 0.52, 0.95), 0xc98f4e, 0, 0, 0, turn);
  parts.add(wedge(0.085, 0.215, 0.51, 0.53, 0.93), 0xc2651f, 0, 0, 0, turn);
  // The crimped edge of the crust, in chunks around the back.
  for (let i = 0; i < 5; i++) {
    const a = (i / 4 - 0.5) * 0.86, x = Math.sin(a) * 0.55, z = 0.3 - Math.cos(a) * 0.55;
    const c = Math.cos(0.75), s = Math.sin(0.75);
    parts.add(new T.BoxGeometry(0.115, 0.2, 0.075), i % 2 ? 0xd9a561 : 0xe2b271,
      x * c + z * s, 0.16, -x * s + z * c, [0, 0.75 - a, 0]);
  }
  const cream = new T.IcosahedronGeometry(0.09, 0);
  parts.add(cream, 0xfaf3e6, 0.02, 0.25, 0.0, [0.3, 0.2, 0], [1.15, 0.75, 1.15]);
  parts.add(cream, 0xffffff, 0.025, 0.315, 0.0, [0.8, 1, 0.3], [0.7, 0.6, 0.7]);
  const slice = parts.mesh();
  slice.castShadow = true;
  const o = new T.Group();
  o.add(slice);
  return { object: o, wide: 1.0, food: true };
}

// A birthday: a small cake, with candles to blow out and light again.
export function buildCake({ T }) {
  const o = new T.Group();
  const parts = gather(T, painted(T));
  parts.add(new T.CylinderGeometry(0.42, 0.3, 0.05, 11), 0xe8dcc6, 0, 0.025, 0);
  parts.add(new T.CylinderGeometry(0.29, 0.29, 0.24, 12), 0x8a5636, 0, 0.17, 0);
  parts.add(new T.CylinderGeometry(0.293, 0.293, 0.035, 12), 0xf4e6d0, 0, 0.16, 0);
  parts.add(new T.CylinderGeometry(0.3, 0.31, 0.07, 12), 0x69b3c4, 0, 0.3, 0);
  // Icing runs down the side, further in some places.
  for (let i = 0; i < 6; i++) {
    const a = ((i * 2 + 0.5) / 12) * 2 * Math.PI, long = [0.09, 0.13, 0.07][i % 3];
    parts.add(new T.BoxGeometry(0.1, long, 0.04), 0x69b3c4,
      Math.sin(a) * 0.283, 0.29 - long / 2, Math.cos(a) * 0.283, [0, a, 0]);
  }
  const candles = [[-0.13, 0.05, 0xf2c14e], [0.02, -0.1, 0xe0584a], [0.14, 0.07, 0xf4e6d0]];
  for (const [x, z, color] of candles) parts.add(new T.CylinderGeometry(0.018, 0.018, 0.2, 6), color, x, 0.43, z);
  const cake = parts.mesh();
  cake.castShadow = true;
  o.add(cake);
  const flames = candles.map(([x, z]) => {
    const flame = gather(T, new T.MeshBasicMaterial({ vertexColors: true }));
    flame.add(new T.OctahedronGeometry(0.032, 0), 0xffb03a, 0, 0.035, 0, [0, 0, 0], [0.85, 1.7, 0.85]);
    flame.add(new T.OctahedronGeometry(0.018, 0), 0xfff3b8, 0, 0.026, 0.017, [0, 0, 0], [0.8, 1.6, 0.8]);
    const mesh = flame.mesh();
    mesh.position.set(x, 0.535, z);
    o.add(mesh);
    return mesh;
  });
  const smoke = candles.map(([x, z]) => {
    const puff = new T.Mesh(new T.OctahedronGeometry(0.035, 0),
      new T.MeshBasicMaterial({ color: 0xcfd0dc, transparent: true, opacity: 0, depthWrite: false }));
    puff.userData.at = [x, z];
    puff.visible = false;
    o.add(puff);
    return puff;
  });
  let lit = true, out = null;
  return {
    object: o, wide: 1.05, food: true, size: [0.95, 0.75], middle: 0.32,
    get name() {
      return lit ? "Blow out the candles" : "Light the candles";
    },
    press() {
      lit = !lit;
      out = null;
    },
    update(time, still) {
      flames.forEach((flame, i) => {
        flame.visible = lit;
        flame.scale.set(1, 1 + 0.14 * Math.sin(time * 9 + i * 2) + 0.08 * Math.sin(time * 14.3 + i), 1);
        flame.rotation.z = 0.1 * Math.sin(time * 5.1 + i * 1.7);
      });
      if (!lit && out === null) out = still ? -9 : time;
      const age = lit ? 9 : time - out;
      smoke.forEach((puff, i) => {
        const t = age / 1.9 - i * 0.07;
        puff.visible = t > 0 && t < 1;
        if (!puff.visible) return;
        const [x, z] = puff.userData.at;
        puff.position.set(x + 0.05 * Math.sin(t * 7 + i), 0.55 + 0.45 * t, z);
        puff.scale.setScalar(0.7 + t);
        puff.material.opacity = 0.5 * (1 - t);
      });
    },
  };
}

// ---------- May the 4th
// A sword of light on a stand in place of the lamp. It comes on in a different
// color each time.
export function buildSword({ T }) {
  const o = new T.Group();
  const parts = gather(T, painted(T));
  parts.add(new T.CylinderGeometry(0.3, 0.36, 0.08, 8), 0x2c2a38, 0, 0.04, 0);
  parts.add(new T.CylinderGeometry(0.16, 0.24, 0.07, 8), 0x3b3949, 0, 0.115, 0);
  parts.add(new T.CylinderGeometry(0.075, 0.075, 0.1, 8), 0x1d1b26, 0, 0.19, 0);
  parts.add(new T.CylinderGeometry(0.058, 0.058, 0.5, 8), 0xa9aebb, 0, 0.47, 0);
  for (let i = 0; i < 4; i++) parts.add(new T.CylinderGeometry(0.067, 0.067, 0.03, 8), 0x24222d, 0, 0.29 + i * 0.05, 0);
  parts.add(new T.CylinderGeometry(0.072, 0.06, 0.05, 8), 0xd0a34a, 0, 0.53, 0);
  parts.add(new T.BoxGeometry(0.035, 0.06, 0.03), 0xc23b34, 0, 0.61, 0.062);
  parts.add(new T.CylinderGeometry(0.075, 0.062, 0.07, 8), 0x7d8292, 0, 0.7, 0);
  parts.add(new T.CylinderGeometry(0.045, 0.045, 0.012, 8), 0x15131c, 0, 0.738, 0);
  const hilt = parts.mesh();
  hilt.castShadow = true;
  o.add(hilt);
  const long = 1.28, tip = 0.08;
  // The blade grows from the hilt, so it is drawn from its foot up.
  const blade = (r, cap) => {
    const g = gather(T, new T.MeshBasicMaterial({ color: 0xffffff }));
    g.add(new T.CylinderGeometry(r, r, long, 8, 1, true), 0xffffff, 0, long / 2, 0);
    g.add(new T.ConeGeometry(r, cap, 8, 1, true), 0xffffff, 0, long + cap / 2, 0);
    const mesh = g.mesh();
    mesh.position.y = 0.735;
    o.add(mesh);
    return mesh;
  };
  const core = blade(0.03, tip);
  const halos = [[0.056, 0.42], [0.098, 0.16]].map(([r, opacity]) => {
    const halo = blade(r, tip + r);
    Object.assign(halo.material, { transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending });
    return halo;
  });
  const colors = [[0x4aa3ff, 0xdff0ff], [0x4be06a, 0xe6ffe6], [0xb06bff, 0xf3e6ff], [0xff4a4a, 0xffe6e0]];
  let turn = -1, was = false, since = -9;
  const sword = {
    object: o, name: "Laser sword", glow: colors[0][0], bulb: [0, 1.3, 0.1], power: 1,
    size: [0.75, 2], middle: 1.05,
    light(lit, time, still) {
      if (lit !== was) {
        was = lit;
        since = time;
        if (lit) {
          turn = (turn + 1) % colors.length;
          const [glow, white] = colors[turn];
          sword.glow = glow;
          core.material.color.set(white);
          for (const { material } of halos) material.color.set(glow);
        }
      }
      const t = still ? 1 : Math.min(1, Math.max(0, (time - since) / (lit ? 0.32 : 0.24)));
      const out = lit ? 1 - (1 - t) ** 2 : 1 - t * t;
      for (const mesh of [core, ...halos]) {
        mesh.visible = out > 0.01;
        mesh.scale.y = Math.max(0.01, out);
      }
      const hum = 1 + 0.05 * Math.sin(time * 31) + 0.04 * Math.sin(time * 17);
      halos[1].material.opacity = 0.16 * hum;
      return out * hum;
    },
  };
  return sword;
}

// Something large and wedge-shaped drops out of light speed beside the moon now
// and then, crosses in front of it, and is gone again.
export function buildShip({ T, city, chance, moonAt }) {
  // Flat facets in pixels, near enough, with the bow to the left.
  const facets = [
    [0x5d5b83, [14, 5], [30, 8], [30, 15], [17, 15]],
    [0x7a789f, [13, 15], [33, 15], [33, 19], [15, 19]],
    [0x716f98, [-46, 0], [34, 9], [38, 3], [38, 1]],
    [0x474569, [-46, 0], [38, 1], [36, -6], [8, -6]],
    ...[[-14, 1.6], [-2, 2.6], [6, 1.8], [15, 3.6], [24, 2.4], [20, 11], [25, 12]]
      .map(([x, y]) => [0xffdf9a, [x, y], [x + 1.6, y], [x + 1.6, y + 1.2], [x, y + 1.2]]),
    ...[-4, -0.5, 3].map((y) => [0x8fd0ff, [36.5, y], [40.5, y], [40.5, y + 2.4], [36.5, y + 2.4]]),
  ];
  const corners = [], tones = [], tint = new T.Color();
  for (const [color, first, ...rest] of facets)
    for (let i = 1; i < rest.length; i++)
      for (const [x, y] of [first, rest[i - 1], rest[i]]) {
        corners.push(x, y, 0);
        tint.set(color);
        tones.push(tint.r, tint.g, tint.b);
      }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  const o = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }));
  o.frustumCulled = o.visible = false;
  city.add(o);
  const lit = (corners, shades) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(shades, 4));
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide,
    }));
    mesh.frustumCulled = mesh.visible = false;
    city.add(mesh);
    return mesh;
  };
  // The trail that a jump leaves, one unit long. A white core in two layers of
  // blue glow, with thinner threads of light alongside.
  const threads = [
    // From, to, offset, half its height, color, brightness at each end.
    [0, 1, 0, 9, [0.25, 0.5, 1], 0.2, 0.1], [0, 1, 0, 4, [0.45, 0.72, 1], 0.5, 0.3],
    [0, 1, 0, 1.5, [0.95, 0.98, 1], 1, 0.75],
    [0.06, 0.62, 7, 0.6, [0.7, 0.88, 1], 0.7, 0], [0.22, 0.95, -6, 0.6, [0.7, 0.88, 1], 0.6, 0],
    [0.02, 0.4, -10, 0.5, [0.6, 0.8, 1], 0.5, 0], [0.35, 0.9, 11, 0.5, [0.6, 0.8, 1], 0.45, 0],
  ];
  const corners2 = [], shades = [];
  for (const [a, b, y, tall, color, near, end] of threads)
    for (const [x, up] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) {
      corners2.push(x, y + up * tall, 0);
      shades.push(...color, x === a ? near : end);
    }
  const trail = lit(corners2, shades);
  // A glint where it stops and where it goes, like the ones on the desk.
  const star = [], starShades = [];
  for (const [size, turn, alpha] of [[1, 0, 1], [0.5, Math.PI / 4, 0.8]])
    for (let i = 0; i < 8; i++) {
      const point = (n) => {
        const a = (n / 8) * 2 * Math.PI + turn, r = size * (n % 2 ? 0.13 : 1);
        return [Math.cos(a) * r, Math.sin(a) * r, 0];
      };
      star.push(0, 0, 0, ...point(i), ...point(i + 1));
      for (let j = 0; j < 3; j++) starShades.push(0.88, 0.95, 1, alpha);
    }
  const glint = lit(star, starShades);

  const far = -78.5, bolt = 0.24, settle = 0.5, charge = 0.45, linger = 1.7, pace = 15;
  const ease = (t) => T.MathUtils.smoothstep(t, 0, 1);
  let age = -1, wait = 4;
  return {
    pass() {
      if (age < 0) age = 0;
    },
    update(dt, still, on, half) {
      if (!still) {
        wait -= dt;
        if (on && wait < 0 && age < 0) age = 0;
        if (age >= 0) age += dt;
      }
      o.visible = trail.visible = glint.visible = false;
      if (age < 0) return;
      const s = city.scale.x;
      const pixel = 0.85 * (27 - far * s) / innerHeight / s, px = pixel * Math.max(1, innerHeight / 760);
      const moon = moonAt(far), edge = half + 60 * px;
      const stop = { x: moon.x + 64 * px, y: moon.y + 27 * px }, go = { x: moon.x - 100 * px, y: moon.y + 6 * px };
      // It dives in from high on the right, clear of the roofs, and climbs out
      // to the left.
      const climb = (run) => Math.min(0.145 * innerHeight * pixel, 0.32 * run);
      const enter = { x: edge, y: stop.y + climb(edge - stop.x) };
      const leave = { x: -edge, y: go.y + climb(go.x + edge) };
      const dive = Math.atan2(enter.y - stop.y, enter.x - stop.x), rise = Math.atan2(leave.y - go.y, go.x - leave.x);
      // Lay the trail from the bright end to the far one.
      const lay = (from, to, glow) => {
        trail.visible = glow > 0.01;
        trail.position.set(from.x, from.y, far + 0.01);
        trail.rotation.z = Math.atan2(to.y - from.y, to.x - from.x);
        trail.scale.set(Math.hypot(to.x - from.x, to.y - from.y) || 0.01, px * (0.25 + 0.75 * glow), 1);
        trail.material.opacity = glow ** 1.4;
      };
      const flash = ({ x, y }, t) => {
        glint.visible = t > 0 && t < 1;
        if (!glint.visible) return;
        glint.position.set(x, y, far + 0.02);
        glint.scale.setScalar(px * 46 * Math.sin(Math.PI * Math.sqrt(t)));
        glint.rotation.z = 0.5 * t;
      };
      const along = (from, to, t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });

      const cruise = (stop.x - go.x) / (pace * px), jump = bolt + cruise, gone = jump + charge;
      flash(age < jump ? stop : go, age < jump ? (age - bolt * 0.8) / 0.5 : (age - gone + 0.12) / 0.55);
      if (age < bolt) lay(along(enter, stop, age / bolt), enter, 1);
      else if (age < jump) lay(stop, enter, Math.max(0, 1 - (age - bolt) / linger));
      else if (age > gone) lay(along(go, leave, Math.min(1, (age - gone) / (bolt * 0.8))), go,
        Math.max(0, 1 - Math.max(0, age - gone - bolt) / linger));
      if (age >= bolt && age < gone) {
        // Out of the bolt it is still long and sliding, and settles level. Before
        // it goes it tips its nose up, draws out and strains forward.
        const landed = Math.min(1, (age - bolt) / settle), left = (1 - landed) ** 3;
        const wound = Math.max(0, (age - jump) / charge);
        const spot = along(stop, go, Math.min(1, (age - bolt) / cruise));
        const tilt = dive * (1 - ease(Math.min(1, (age - bolt) / 1.3))) - rise * ease(Math.max(0, 1 - Math.max(0, jump - age) / 1.6));
        const slip = 34 * px * left - 30 * px * wound ** 3;
        o.visible = true;
        o.position.set(spot.x + Math.cos(tilt) * slip, spot.y + Math.sin(tilt) * slip, far);
        o.rotation.z = tilt;
        const long = 1 + 2.4 * left + 1.7 * wound ** 3;
        o.scale.set(px * long, px / Math.sqrt(long), px);
      }
      if (age > gone + bolt + linger) {
        age = -1;
        wait = 22 + 35 * chance();
      }
    },
  };
}

// ---------- Lunar New Year
// Red lanterns hung along the upper deck of the bridge, in one draw.
export function buildLanterns({ T, city }) {
  const parts = gather(T, painted(T));
  const red = 0xd8261f, bright = 0xf0402a, gold = 0xe9b445;
  parts.add(new T.CylinderGeometry(0.008, 0.008, 0.12, 4), 0x3a2420, 0, -0.06, 0);
  parts.add(new T.CylinderGeometry(0.075, 0.075, 0.03, 8), gold, 0, -0.125, 0);
  parts.add(new T.CylinderGeometry(0.09, 0.165, 0.075, 8), red, 0, -0.177, 0);
  parts.add(new T.CylinderGeometry(0.165, 0.165, 0.09, 8), bright, 0, -0.26, 0);
  parts.add(new T.CylinderGeometry(0.165, 0.09, 0.075, 8), red, 0, -0.342, 0);
  parts.add(new T.CylinderGeometry(0.075, 0.075, 0.03, 8), gold, 0, -0.394, 0);
  parts.add(new T.CylinderGeometry(0.012, 0.03, 0.12, 5), gold, 0, -0.465, 0);
  const { geometry, material } = parts.mesh();
  // They shine with their own color.
  material.emissive.set(0xffffff);
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>",
      "totalEmissiveRadiance *= vColor.rgb;");
  };
  const count = 33, spacing = 1.16;
  const o = new T.InstancedMesh(geometry, material, count);
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  city.add(o);
  const at = new T.Object3D();
  return {
    object: o,
    update(time, night, wind) {
      material.emissiveIntensity = 0.3 + 0.85 * night;
      const { side } = wind.direction;
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * spacing;
        at.position.set(x, 3.43, 1.2);
        at.rotation.z = 0.035 * Math.sin(time * 1.4 + i * 1.9) +
          0.5 * side * wind.at(time, x) * (1 + 0.25 * Math.sin(time * 6 + i));
        at.updateMatrix();
        o.setMatrixAt(i, at.matrix);
      }
      o.instanceMatrix.needsUpdate = true;
    },
  };
}
// Tangerines for luck, and a red envelope.
export function buildTangerines({ T }) {
  const parts = gather(T, painted(T));
  const fruit = new T.IcosahedronGeometry(0.125, 1);
  [[-0.12, 0.105, -0.05], [0.12, 0.105, -0.09], [0.01, 0.105, 0.12], [0.005, 0.285, -0.01]].forEach(([x, y, z], i) => {
    parts.add(fruit, [0xe87a1e, 0xf08a28, 0xec8222, 0xf39230][i], x, y, z, [i, i * 2, 0], [1, 0.86, 1]);
    if (i > 1) {
      parts.add(new T.CylinderGeometry(0.01, 0.012, 0.04, 5), 0x6b5a30, x, y + 0.115, z);
      parts.add(new T.OctahedronGeometry(0.06, 0), 0x3f8a45, x + 0.055, y + 0.12, z + 0.01, [0, 0.4 + i, 0.25], [1, 0.12, 0.45]);
    }
  });
  const lie = [0, 0.5, 0];
  parts.add(new T.BoxGeometry(0.26, 0.014, 0.4), 0xc9241f, 0.36, 0.009, 0.2, lie);
  parts.add(new T.BoxGeometry(0.262, 0.004, 0.1), 0xa81a1a, 0.36 - 0.15 * Math.sin(0.5), 0.017, 0.2 - 0.15 * Math.cos(0.5), lie);
  parts.add(new T.CylinderGeometry(0.06, 0.06, 0.005, 4), 0xe9b445, 0.37, 0.018, 0.225, [0, 0.5, 0]);
  const o = new T.Group(), pile = parts.mesh();
  pile.castShadow = true;
  o.add(pile);
  return { object: o, wide: 0.95 };
}

// ---------- April Fools' Day
// Googly eyes for anything on the desk. Each spot gives what they are stuck to,
// the middle of the pair, how far apart they are, their size and their turn.
// The whites share one draw and the pupils another.
export function buildEyes({ T, world, cam, spots }) {
  const eyes = spots.flatMap(([host, x, y, z, apart, r, rx = 0, ry = 0]) => {
    const pair = new T.Group();
    pair.position.set(x, y, z);
    pair.rotation.set(rx, ry, 0, "YXZ");
    host.add(pair);
    return [-1, 1].map((side) => {
      const at = new T.Object3D();
      at.position.x = side * apart;
      at.scale.setScalar(r);
      pair.add(at);
      return { at, x: 0, y: -0.4, vx: 0, vy: 0, seen: new T.Vector3(), before: null };
    });
  });
  const flat = [Math.PI / 2, 0, 0];
  const cup = gather(T, painted(T)), dot = gather(T, painted(T));
  cup.add(new T.CylinderGeometry(1.07, 1.07, 0.16, 16), 0x05040a, 0, 0, 0.02, flat);
  cup.add(new T.CylinderGeometry(0.93, 1, 0.24, 16), 0xf7f5f0, 0, 0, 0.1, flat);
  dot.add(new T.CylinderGeometry(0.5, 0.54, 0.07, 12), 0x17151e, 0, 0, 0, flat);
  dot.add(new T.CylinderGeometry(0.13, 0.13, 0.02, 8), 0xffffff, -0.17, 0.2, 0.04, flat);
  const [whites, pupils] = [cup, dot].map((parts, i) => {
    const { geometry, material } = parts.mesh();
    // Bright enough to find in the dark.
    material.emissive.set(i ? 0x08080c : 0x85838a);
    const o = new T.InstancedMesh(geometry, material, eyes.length);
    o.frustumCulled = false;
    world.add(o);
    return o;
  });
  const pointer = { x: 0, y: 0, last: -99 };
  let clock = 0, jolt = 3;
  for (const event of ["pointermove", "pointerdown"])
    document.addEventListener(event, ({ clientX, clientY }) =>
      Object.assign(pointer, { x: clientX, y: clientY, last: clock }), { passive: true });
  const m = new T.Matrix4(), slide = new T.Matrix4(), here = new T.Vector3();
  const reach = 0.4;
  return {
    show(on) {
      whites.visible = pupils.visible = on;
    },
    update(dt, still) {
      if (!whites.visible) return;
      clock += still ? 0 : dt;
      const watching = clock - pointer.last < 5;
      // Left alone they hang down, and now and then something shakes them.
      const shaken = !still && !watching && clock > jolt;
      if (shaken) jolt = clock + 3 + 5 * Math.random();
      eyes.forEach((eye, i) => {
        const { at, seen } = eye;
        at.updateWorldMatrix(true, false);
        here.setFromMatrixPosition(at.matrixWorld);
        seen.copy(here).project(cam);
        let aimX = 0, aimY = -reach;
        if (watching) {
          const dx = pointer.x - (seen.x + 1) * innerWidth / 2, dy = (1 - seen.y) * innerHeight / 2 - pointer.y;
          const far = Math.hypot(dx, dy) || 1, pull = reach * Math.min(1, far / 45);
          aimX = dx / far * pull;
          aimY = dy / far * pull;
        }
        if (still) Object.assign(eye, { x: aimX, y: aimY });
        else {
          if (shaken) {
            eye.vx += 9 * (Math.random() - 0.5);
            eye.vy += 5 * Math.random();
          }
          // They lag behind whatever they are stuck to.
          if (eye.before) {
            const r = at.matrixWorld.getMaxScaleOnAxis();
            eye.vx -= T.MathUtils.clamp((here.x - eye.before.x) / r, -0.3, 0.3) * 9;
            eye.vy -= T.MathUtils.clamp((here.y - eye.before.y) / r, -0.3, 0.3) * 9;
          }
          const step = Math.min(dt, 0.04);
          eye.vx += ((aimX - eye.x) * 130 - eye.vx * 7.5) * step;
          eye.vy += ((aimY - eye.y) * 130 - eye.vy * 7.5) * step;
          eye.x += eye.vx * step;
          eye.y += eye.vy * step;
          const out = Math.hypot(eye.x, eye.y);
          if (out > reach) {
            // Off the rim with a bounce.
            const nx = eye.x / out, ny = eye.y / out, hit = eye.vx * nx + eye.vy * ny;
            eye.x = nx * reach;
            eye.y = ny * reach;
            if (hit > 0) {
              eye.vx -= 1.45 * hit * nx;
              eye.vy -= 1.45 * hit * ny;
            }
          }
        }
        (eye.before ??= new T.Vector3()).copy(here);
        whites.setMatrixAt(i, at.matrixWorld);
        pupils.setMatrixAt(i, m.multiplyMatrices(at.matrixWorld, slide.makeTranslation(eye.x, eye.y, 0.25)));
      });
      whites.instanceMatrix.needsUpdate = pupils.instanceMatrix.needsUpdate = true;
    },
  };
}

// A sticky note for the corner of the monitor, so that nobody has to wonder.
export function buildNote({ T, texture }) {
  const paper = texture(256, 256, () => {}, true);
  function write() {
    const c = paper.map.image.getContext("2d");
    c.fillStyle = "#f8dc5c";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#e9c84a";
    c.fillRect(0, 0, 256, 34);
    c.save();
    c.translate(128, 142);
    c.rotate(-0.07);
    c.fillStyle = "#26304f";
    c.textAlign = "center";
    c.font = "600 100px Notebook, Caveat, cursive";
    c.fillText("April", 0, -6);
    c.fillText("Fools!", 0, 76);
    c.restore();
    paper.map.needsUpdate = true;
  }
  write();
  // The handwriting may still be on its way.
  document.fonts.ready.then(write);
  document.fonts.addEventListener("loadingdone", write);
  paper.side = T.DoubleSide;
  paper.emissiveMap = paper.map;
  paper.emissive.set(0x909090);
  const size = 0.6, sheet = new T.PlaneGeometry(size, size, 1, 4), p = sheet.attributes.position;
  // Stuck along the top, and lifting toward the bottom.
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.1 * (0.5 - p.getY(i) / size) ** 2);
  sheet.computeVertexNormals();
  const o = new T.Mesh(sheet, paper);
  o.castShadow = true;
  return o;
}

function duckling(T) {
  const parts = gather(T, painted(T));
  const yellow = 0xf7c92e, light = 0xffdc55, orange = 0xef7f22;
  const ball = new T.IcosahedronGeometry(1, 1);
  parts.add(ball, yellow, 0, 0.42, 0, [0, 0.3, 0], [1.12, 0.62, 0.86]);
  parts.add(new T.ConeGeometry(0.42, 0.75, 6), yellow, -1.02, 0.78, 0, [0, 0, 0.75], [1, 1, 0.8]);
  for (const side of [-1, 1])
    parts.add(new T.IcosahedronGeometry(0.5, 0), light, -0.15, 0.56, side * 0.7, [0.2 * side, 0.3, 0.2], [1.15, 0.62, 0.42]);
  parts.add(ball, light, 0.52, 1.36, 0, [0, 0.5, 0], [0.6, 0.56, 0.56]);
  parts.add(new T.ConeGeometry(0.25, 0.42, 6), orange, 1.17, 1.29, 0, [0, 0, -Math.PI / 2 + 0.1], [0.5, 1, 1.05]);
  parts.add(new T.ConeGeometry(0.2, 0.3, 6), 0xd96a18, 1.1, 1.2, 0, [0, 0, -Math.PI / 2 - 0.15], [0.35, 1, 0.95]);
  for (const side of [-1, 1]) {
    parts.add(new T.IcosahedronGeometry(0.1, 0), 0x1b1922, 0.87, 1.5, side * 0.37);
    parts.add(new T.IcosahedronGeometry(0.035, 0), 0xffffff, 0.93, 1.55, side * 0.42);
  }
  return parts.mesh();
}
// A rubber duck, about as tall as the bridge has room for.
export function buildDuck({ T, city, clip }) {
  const duck = duckling(T);
  duck.material.clippingPlanes = [clip];
  const ring = new T.Mesh(new T.RingGeometry(1.02, 1.2, 14),
    new T.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.4, depthWrite: false, clippingPlanes: [clip] }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  const o = new T.Group();
  o.add(duck, ring);
  o.scale.setScalar(0.94);
  city.add(o);
  // It is just coming out from the bridge when the page opens.
  let z = -1.2, aside = 0;
  return {
    object: o,
    update(dt, time, lane, busy) {
      z += dt * 0.42;
      if (z > 21) z = -15;
      // Make way for the water taxi.
      aside += ((busy ? 1 : 0) - aside) * (1 - Math.exp(-dt * 1.1));
      o.position.set(lane(z) - 2.7 * aside, -1.2 + 0.05 * Math.sin(time * 1.5), z);
      o.rotation.set(0.035 * Math.sin(time * 1.2 + 1), -0.75 + 0.55 * Math.sin(time * 0.17), 0.045 * Math.sin(time * 1.5 + 0.6));
      ring.scale.setScalar(1 + 0.04 * Math.sin(time * 1.5 + 2));
    },
  };
}

// ---------- Hanukkah
// The menorah in place of the lamp. nightOf() says how many candles are out
// tonight, beside the one in the middle that lights the others.
export function buildMenorah({ T, nightOf }) {
  const o = new T.Group();
  const metal = new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: 0xffdfa5, shininess: 16 });
  const parts = gather(T, metal);
  const brass = 0xc38a34, deep = 0x8a5a22, level = 0.8;
  parts.add(new T.CylinderGeometry(0.3, 0.36, 0.06, 8), deep, 0, 0.03, 0);
  parts.add(new T.CylinderGeometry(0.17, 0.28, 0.06, 8), brass, 0, 0.09, 0);
  parts.add(new T.CylinderGeometry(0.034, 0.05, level + 0.02, 6), brass, 0, 0.1 + (level + 0.02) / 2, 0);
  parts.add(new T.OctahedronGeometry(0.075, 0), brass, 0, 0.19, 0);
  // Four pairs of arms, each a half ring under the one before.
  const spread = 0.185;
  for (let i = 1; i <= 4; i++)
    parts.add(new T.TorusGeometry(i * spread, 0.024, 5, 6 + i * 2, Math.PI), brass, 0, level, 0,
      [0, 0, Math.PI], [1, 0.74, 1]);
  // From right to left, as they are set out, with the middle one last.
  const places = [4, 3, 2, 1, -1, -2, -3, -4].map((i) => [i * spread, level]).concat([[0, level + 0.15]]);
  for (const [x, y] of places) {
    parts.add(new T.CylinderGeometry(0.052, 0.03, 0.05, 7), brass, x, y + 0.015, 0);
    parts.add(new T.CylinderGeometry(0.06, 0.06, 0.012, 7), deep, x, y + 0.045, 0);
  }
  const frame = parts.mesh();
  frame.castShadow = true;
  o.add(frame);
  const tall = 0.2;
  const crowd = (geometry, material) => {
    const mesh = new T.InstancedMesh(geometry, material, places.length);
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new T.Color());
    o.add(mesh);
    return mesh;
  };
  const candles = crowd(new T.CylinderGeometry(0.024, 0.026, tall, 6), new T.MeshLambertMaterial({ flatShading: true }));
  const flames = crowd(new T.OctahedronGeometry(0.033, 0), new T.MeshBasicMaterial());
  const cores = crowd(new T.OctahedronGeometry(0.017, 0), new T.MeshBasicMaterial({ color: 0xfff6cc }));
  places.forEach((place, i) => {
    candles.setColorAt(i, new T.Color(i === 8 ? 0xf6f0e0 : i % 2 ? 0xe8eef6 : 0x4f86c6));
    flames.setColorAt(i, new T.Color(0xffb43c));
  });
  const at = new T.Matrix4(), turn = new T.Quaternion(), tip = new T.Euler(), spot = new T.Vector3(), size = new T.Vector3();
  o.position.set(-0.16, 0, 0.02);
  o.rotation.y = -0.16;
  return {
    object: o, name: "Menorah", glow: 0xffb35c, bulb: [-0.16, 1.15, 0.2], power: 0.6, size: [1.7, 1.35], middle: 0.68,
    light(lit, time) {
      const night = nightOf();
      places.forEach(([x, y], i) => {
        const there = i === 8 || i < night;
        spot.set(x, y + 0.05 + tall / 2, 0);
        candles.setMatrixAt(i, at.compose(spot, turn.identity(), size.setScalar(there ? 1 : 0)));
        const burning = there && lit ? 1 : 0;
        tip.set(0, 0, 0.09 * Math.sin(time * 4.7 + i * 2.1));
        spot.y += tall / 2 + 0.05;
        const lick = 1 + 0.13 * Math.sin(time * 8.7 + i * 1.7) + 0.08 * Math.sin(time * 13.9 + i);
        flames.setMatrixAt(i, at.compose(spot, turn.setFromEuler(tip), size.set(0.85, 1.75 * lick, 0.85).multiplyScalar(burning)));
        spot.y -= 0.012;
        spot.z = 0.02;
        cores.setMatrixAt(i, at.compose(spot, turn, size.set(0.8, 1.6 * lick, 0.8).multiplyScalar(burning)));
      });
      for (const mesh of [candles, flames, cores]) mesh.instanceMatrix.needsUpdate = true;
      // Every night is brighter than the last.
      return (0.75 + 0.09 * night) * (1 + 0.035 * Math.sin(time * 7.1) + 0.03 * Math.sin(time * 11.3));
    },
  };
}

// ---------- Pi Day
// A whole pie, with the letter cut from the crust and the filling showing.
export function buildPiPie({ T }) {
  const parts = gather(T, painted(T));
  parts.add(new T.CylinderGeometry(0.5, 0.36, 0.13, 14), 0x9aa3b5, 0, 0.065, 0);
  parts.add(new T.CylinderGeometry(0.455, 0.47, 0.06, 14), 0xdca45a, 0, 0.15, 0);
  parts.add(new T.CylinderGeometry(0.3, 0.45, 0.035, 14), 0xe6b56c, 0, 0.197, 0);
  // The crimped edge.
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * Math.PI;
    parts.add(new T.BoxGeometry(0.135, 0.06, 0.09), i % 2 ? 0xd4964a : 0xe9b968,
      Math.sin(a) * 0.475, 0.163, Math.cos(a) * 0.475, [0, a, 0]);
  }
  // The letter: a wavy bar and two legs, in dark cherry with a lighter gloss.
  const stroke = (points, width) => {
    const shape = new T.Shape(), left = [], right = [];
    points.forEach(([x, y], i) => {
      const [px, py] = points[Math.max(0, i - 1)], [nx, ny] = points[Math.min(points.length - 1, i + 1)];
      const l = Math.hypot(nx - px, ny - py) || 1, ox = -(ny - py) / l * width / 2, oy = (nx - px) / l * width / 2;
      left.push([x + ox, y + oy]);
      right.unshift([x - ox, y - oy]);
    });
    [...left, ...right].forEach(([x, y], i) => shape[i ? "lineTo" : "moveTo"](x, y));
    shape.closePath();
    return new T.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false }).rotateX(-Math.PI / 2);
  };
  const tilt = [0, -0.12, 0];
  for (const [points, width] of [
    [[[-0.25, 0.08], [-0.19, 0.15], [-0.08, 0.16], [0.25, 0.16]], 0.075],
    [[[-0.085, 0.15], [-0.095, 0], [-0.15, -0.17]], 0.075],
    [[[0.1, 0.15], [0.09, -0.08], [0.12, -0.16], [0.2, -0.15]], 0.075],
  ]) parts.add(stroke(points, width), 0x8c1c2c, 0, 0.212, 0, tilt);
  const pie = parts.mesh();
  pie.castShadow = true;
  const o = new T.Group();
  o.add(pie);
  return { object: o, wide: 1.2, food: true };
}

// ---------- Programmer's Day
// A small rubber duck to explain the bug to.
export function buildDeskDuck({ T }) {
  const o = new T.Group(), duck = duckling(T);
  duck.castShadow = true;
  duck.scale.setScalar(0.24);
  duck.rotation.y = -0.95;
  o.add(duck);
  return { object: o, wide: 0.75 };
}
