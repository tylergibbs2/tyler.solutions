// The near banks frame a channel in the river behind the double-leaf bridge.
export function buildRiver({
  T,
  city,
  group,
  mesh,
  box,
  cyl,
  basic,
  texture,
  random,
  dark,
  trim,
  fixed,
  merge,
  riverPalette,
  dust,
}) {
  const matte = (color) => new T.MeshLambertMaterial({ color });
  const stone = matte(0x967369),
    cap = matte(0xd6ad85),
    red = new T.MeshPhongMaterial({
      color: 0x9e4333, specular: 0x321c16, shininess: 18,
    }),
    rust = matte(0x71302a),
    sunlit = matte(0xce7753),
    gold = basic(0xffd78a),
    asphalt = matte(0x393442),
    roof = matte(0x2e5d5e);
  const masonry = texture(256, 256, (c) => {
    c.fillStyle = "#433540";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 24; i++)
      for (let j = -1; j < 10; j++) {
        c.fillStyle = ["#7f6058", "#846358", "#755758", "#86675c"][
          Math.floor(random() * 4)
        ];
        c.fillRect(j * 28 + (i % 2) * 14, i * 11, 27, 10);
      }
  }, true);
  const canopy = new T.IcosahedronGeometry(1, 0);
  // Winter, spring, summer and autumn. Four leaf colors, the planter leaves
  // and three flowers, then evergreens, lawn, bark, whatever has fallen, longer
  // grass, paths and two wildflowers.
  const seasons = [
    [0x62a080, 0x7fb07c, 0x4f9170, 0x93b884, 0x33503f, 0xa52f35, 0x3b5a48, 0xa52f35, 0x3a6b54, 0x7d8a72, 0x86694f, 0,
      0x74826c, 0xb9a07a, 0xdfe6f5, 0xdfe6f5],
    [0xeb9db6, 0x86b552, 0x5f9c4a, 0xf4bfd0, 0x69a84a, 0xf4d558, 0xef7fa6, 0xb58be0,
      0x3f7a52, 0x74ab4d, 0x6b4a37, 0xf3b6ca, 0x86bb58, 0xd8b98a, 0xfff3c9, 0xc59bea],
    [0x357a41, 0x5a9640, 0x2f6e3c, 0x7aa53d, 0x3f8a40, 0xf2b52f, 0xe2513f, 0xf3e6c4,
      0x2b6146, 0x5c9a42, 0x6b4a37, 0, 0x4c8a3c, 0xdcbd8b, 0xffd44f, 0xf07a9c],
    [0xd56a26, 0xb23a25, 0xe3a031, 0xa8452a, 0x87752f, 0xe0832a, 0xc24a24, 0xeab53c,
      0x37644a, 0x93963f, 0x5f4030, 0xd0702a, 0xa8973f, 0xcfa877, 0xd9893a, 0xb5462e],
  ];
  const foliage = seasons[0].map((color) => matte(color));
  // The leaves give off no light, so their palette is only set once.
  riverPalette(foliage, { flatShading: true })();
  const [evergreen, lawn, bark, fallen, meadow, path, wildA, wildB] = foliage.slice(8);
  // Only the colors, the snow and this litter differ between seasons.
  const litter = [];
  // Keep the planting independent of the scene RNG.
  let plot = 53;
  const sow = () => (plot = (plot * 16807) % 2147483647) / 2147483647;
  const cone = new T.CylinderGeometry(0, 1, 1, 6);
  const up = new T.Vector3(0, 1, 0);
  function limb(parent, from, to, width) {
    const run = new T.Vector3().subVectors(to, from);
    const middle = new T.Vector3().addVectors(from, to).multiplyScalar(0.5);
    box(parent, bark, middle.x, middle.y, middle.z, width, run.length(), width)
      .quaternion.setFromUnitVectors(up, run.normalize());
  }
  // Clumps of leaves as [across, up, toward, radius, stretch]. The first one
  // sits on the trunk and the others grow out of it.
  const habits = [
    // Rounded
    [[0, 1.22, 0, 0.54, 0.9], [-0.34, 1.06, 0.14, 0.35, 0.9], [0.34, 1.1, 0.12, 0.33, 0.9]],
    // Tall and narrow
    [[0, 1.1, 0, 0.38, 1.1], [0.05, 1.45, 0.02, 0.32, 1.1], [-0.02, 1.74, 0, 0.22, 1.2]],
    // Wide and layered
    [[0, 1.2, 0, 0.46, 0.78], [-0.42, 1.12, 0.05, 0.36, 0.74], [0.44, 1.16, 0.06, 0.34, 0.74],
      [0.1, 1.42, -0.04, 0.3, 0.75]],
    // Fuller on one side
    [[0.04, 1.2, 0, 0.46, 0.95], [0.34, 1.38, -0.03, 0.33, 0.9], [-0.28, 1.06, 0.1, 0.29, 0.9]],
    // Young and compact
    [[0, 1.1, 0, 0.43, 1.05], [0.08, 1.42, 0.03, 0.27, 1]],
    // Two rising tiers
    [[0, 1.1, 0, 0.45, 0.82], [-0.23, 1.36, 0.04, 0.33, 0.85], [0.24, 1.42, -0.04, 0.31, 0.88],
      [0.02, 1.64, 0, 0.23, 0.95]],
  ];
  const leafShapes = [canopy, new T.DodecahedronGeometry(1, 0), new T.OctahedronGeometry(1, 1)];
  function tree(bank, x, z, size, tone, habit) {
    const cast = 0.5 + (sow() - 0.5) * 0.45;
    const lean = sow() < 0.5 ? -1 : 1;
    const at = (dx, dy, dz) =>
      new T.Vector3(x + dx * lean * size, 0.4 + dy * size, z + dz * size);
    const near = (n, spread) => n + (sow() - 0.5) * spread;
    const fork = at(0.01, 0.74, 0);
    const placed = [];
    for (const [dx, dy, dz, r, stretch] of habits[habit]) {
      const p = at(near(dx, 0.08), near(dy, 0.06), near(dz, 0.08));
      const radius = r * size * near(1, 0.14);
      // Never let a clump drift away from the one it grows out of.
      if (placed.length) {
        const parent = placed.reduce((a, b) =>
          a.p.distanceTo(p) - a.radius < b.p.distanceTo(p) - b.radius ? a : b);
        const reach = 0.62 * (radius + parent.radius);
        const gap = p.clone().sub(parent.p);
        if (gap.length() > reach) p.copy(parent.p).add(gap.setLength(reach));
        if (Math.abs(dx) > 0.2) limb(bank, fork, p, 0.075 * size);
      } else {
        limb(bank, at(0, 0, 0), fork, 0.13 * size);
        limb(bank, at(0.01, 0.7, 0), p, 0.11 * size);
      }
      placed.push({ p, radius });
      const clump = mesh(bank, leafShapes[Math.floor(sow() * 3)], foliage[tone], p.x, p.y, p.z);
      clump.userData.tone = cast + (sow() - 0.5) * 0.5;
      clump.scale.set(radius * near(1, 0.14), radius * stretch, radius * near(1, 0.14));
      clump.rotation.set((sow() - 0.5) * 0.4, sow() * 6, (sow() - 0.5) * 0.4);
    }
  }
  function fir(bank, x, z, size) {
    box(bank, bark, x, 0.4 + 0.12 * size, z, 0.12 * size, 0.24 * size, 0.12 * size);
    const turn = sow() * 2;
    const cast = 0.3 + sow() * 0.4;
    for (const [y, r, h] of [[0.52, 0.5, 0.72], [0.92, 0.39, 0.64], [1.3, 0.27, 0.56]]) {
      const tier = mesh(bank, cone, evergreen, x, 0.4 + y * size, z);
      tier.scale.set(r * size, h * size, r * size);
      tier.rotation.y = turn + y;
      tier.userData.tone = cast + (sow() - 0.5) * 0.25;
    }
  }
  // Placed by hand, west bank then east: single trees and close pairs along
  // the promenade, then small groves across the path. The gaps between them
  // keep the paths, bridge and skyline in view.
  const planting = [
    [
      ["tree", 9.3, -4.2, 0.95, 2],
      ["tree", 9.25, 2.9, 0.9, 3],
      ["tree", 10, 3.6, 0.7, 3],
      ["fir", 9.4, 5.6, 0.8],
      ["tree", 9.3, 7.2, 1.05, 1],
      ["tree", 10, 8.1, 0.75, 1],
      ["tree", 9.4, 10.6, 1, 0],
      ["fir", 14.2, -4.8, 1.1],
      ["fir", 15.2, -4.1, 0.8],
      ["tree", 16.6, -3.4, 1.2, 1],
      ["tree", 19, -4, 1.1, 3],
      ["fir", 20.5, -3.5, 1.3],
      ["tree", 14.3, 2.9, 1.1, 2],
      ["fir", 15.7, 2.7, 1.5],
      ["fir", 16.7, 3.5, 1.1],
      ["fir", 14.9, 3.9, 0.8],
      ["tree", 18, 3.2, 1.25, 0],
      ["tree", 19.2, 4.2, 0.9, 0],
      ["tree", 14.2, 6.4, 1.3, 0],
      ["tree", 15.4, 7, 0.9, 1],
      ["fir", 16.7, 6.6, 1.35],
      ["fir", 13.9, 10, 1.1],
      ["tree", 15.2, 10.6, 1.1, 3],
    ],
    [
      ["tree", 9.3, -4.4, 0.9, 0],
      ["tree", 9.3, 2.9, 0.95, 1],
      ["tree", 10, 3.7, 0.7, 1],
      ["tree", 9.35, 6.4, 1.05, 2],
      ["tree", 10.1, 7.1, 0.75, 2],
      ["fir", 9.4, 8.9, 0.85],
      ["tree", 9.35, 11.2, 0.95, 0],
      ["tree", 14.1, -3.9, 1.1, 3],
      ["fir", 15.4, -4.6, 1.25],
      ["fir", 16.5, -3.9, 0.9],
      ["tree", 18.4, -4.2, 1.15, 0],
      ["fir", 20.2, -3.7, 1.2],
      ["tree", 14.4, 3.3, 1.3, 0],
      ["tree", 15.6, 4.2, 0.95, 3],
      ["fir", 17, 3.1, 1.5],
      ["fir", 18, 3.9, 1.1],
      ["fir", 16.3, 4.9, 0.8],
      ["tree", 19.6, 3.6, 1.1, 2],
      ["fir", 14.1, 6.4, 1.35],
      ["fir", 15.1, 6.9, 0.95],
      ["tree", 13.9, 9.2, 0.85, 1],
      ["tree", 14.8, 10.9, 1.15, 1],
    ],
  ];
  // The main path winds along the park, passing under the bridge between piers.
  const wander = (side, z) =>
    11.75 + 0.75 * Math.sin(z * 0.42 + (side < 0 ? 1.2 : 0)) + 0.2 * Math.sin(z * 1.1);
  function trail(bank, points, width) {
    const positions = [], normals = [], index = [];
    points.forEach(([x, z], i) => {
      const [ax, az] = points[Math.max(0, i - 1)];
      const [bx, bz] = points[Math.min(points.length - 1, i + 1)];
      const run = Math.hypot(bx - ax, bz - az);
      // Widths vary a little, like a path worn in by feet.
      const half = (width / 2) * (0.92 + 0.16 * sow());
      const nx = (-(bz - az) / run) * half, nz = ((bx - ax) / run) * half;
      positions.push(x + nx, 0.42, z + nz, x - nx, 0.42, z - nz);
      // Flat shading ignores these. The tilt halves the snow, so the path
      // still shows in winter.
      normals.push(0.8, 0.6, 0, 0.8, 0.6, 0);
      if (i) {
        const k = i * 2;
        index.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    // Face upward whichever way the points run.
    const [a, b, c] = [0, 1, 2].map((i) =>
      new T.Vector3().fromArray(positions, index[i] * 3));
    if (b.sub(a).cross(c.sub(a)).y < 0) index.reverse();
    geometry.setIndex(index);
    mesh(bank, geometry, path, 0, 0, 0);
  }
  const disc = new T.CircleGeometry(1, 7);
  function park(bank, side) {
    box(bank, lawn, side * 21, 0.365, 7, 25, 0.09, 32);
    const main = [];
    for (let z = -8.9; z < 15; z += 0.85) main.push([side * wander(side, z), z]);
    trail(bank, main, 1.15);
    // A side path runs between the groves.
    const branch = [];
    for (let i = 0; i <= 14; i++) {
      const x = wander(side, 5.5) + i * 0.95;
      branch.push([side * x, 5.5 + 0.35 * Math.sin(i * 0.75) - i * 0.03]);
    }
    trail(bank, branch, 0.85);
    // Longer grass in loose patches, with tufts and wildflowers around them.
    const clear = (x, z) => Math.abs(x - wander(side, z)) > 0.75 &&
      (Math.abs(z - 5.4) > 0.75 || x < 12);
    for (let i = 0; i < 26; i++) {
      const x = 9 + sow() * 13, z = -6 + sow() * 20;
      const patch = mesh(bank, disc, meadow, side * x, 0.413 + i * 0.0001, z);
      patch.rotation.set(-Math.PI / 2, 0, sow() * 3);
      patch.scale.set(0.5 + sow() * 0.9, 0.35 + sow() * 0.6, 1);
      const wild = i % 2 ? wildA : wildB;
      for (let j = 0; j < 9; j++) {
        const px = x + (sow() - 0.5) * 1.9, pz = z + (sow() - 0.5) * 1.5;
        if (px < 8.75 || !clear(px, pz)) continue;
        if (j % 3) {
          box(bank, wild, side * px, 0.47, pz, 0.06, 0.06, 0.06);
          continue;
        }
        const h = 0.09 + sow() * 0.07;
        box(bank, meadow, side * px, 0.41 + h / 2, pz, 0.05, h, 0.05).rotation.z = 0.2;
        box(bank, lawn, side * px + 0.05, 0.41 + h / 2, pz, 0.04, h * 0.8, 0.04).rotation.z = -0.3;
      }
    }
    // Planted beds sit where the path bends and where the paths meet.
    for (const [offset, z, r] of [
      [-1.15, -3.2, 0.42], [1.2, 2.6, 0.5], [-1.2, 5, 0.5], [1.25, 4.4, 0.45],
      [1.3, 6.8, 0.55], [-1.2, 8.8, 0.48], [1.2, 9.6, 0.5],
    ]) {
      const x = wander(side, z) + offset;
      mesh(bank, canopy, foliage[4], side * x, 0.41, z).scale.set(r, 0.1, r * 0.8);
      const main = 5 + Math.floor(sow() * 3);
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4, d = r * 0.82 * Math.sqrt((i + 0.5) / 15);
        const flower = foliage[i % 4 ? main : 5 + (main + i) % 3];
        box(bank, flower, side * x + d * Math.cos(a), 0.52 - d * 0.07,
          z + d * 0.8 * Math.sin(a), 0.085, 0.075, 0.085);
      }
    }
    for (const z of [3.7, 8, -2.6]) {
      const x = side * (wander(side, z) + 0.88);
      box(bank, bark, x, 0.56, z, 0.2, 0.035, 0.72);
      box(bank, bark, x + side * 0.1, 0.7, z, 0.035, 0.17, 0.72);
      for (const dz of [-0.27, 0.27]) box(bank, dark, x, 0.48, z + dz, 0.16, 0.14, 0.04);
    }
    for (const z of [2.2, 6.1, 10.4]) {
      const x = wander(side, z) - 0.82;
      lamp(bank, side * x, 0.41, z);
      const glow = mesh(bank, pavingLight, spill, side * (x + 0.5), 0.426, z);
      glow.rotation.x = -Math.PI / 2;
      glow.renderOrder = 1;
    }
  }
  function planter(bank, side, z) {
    box(bank, stone, side * 8.31, -0.13, z, 0.2, 0.17, 1.05);
    for (let i = 0; i < 7; i++) {
      const dz = (i - 3) * 0.145;
      const h = 0.12 + sow() * 0.08;
      box(bank, foliage[4], side * 8.31, -0.03 + h / 2, z + dz, 0.17, h, 0.14);
      box(bank, foliage[5 + Math.floor(sow() * 3)], side * (8.25 + sow() * 0.08),
        -0.01 + h, z + dz + (sow() - 0.5) * 0.06, 0.075, 0.06, 0.075);
    }
  }
  // Feather the bridge shadow past both portals, leaving the paving visible.
  const shelter = texture(64, 256, (c) => {
    const shade = c.createLinearGradient(0, 0, 0, 256);
    for (const [t, alpha] of [[0, 0], [0.21, 0.14], [0.36, 0.54], [0.5, 0.68],
      [0.64, 0.54], [0.79, 0.14], [1, 0]])
      shade.addColorStop(t, "rgba(20, 19, 40," + alpha + ")");
    c.fillStyle = shade;
    c.fillRect(0, 0, 64, 256);
  });
  const spill = texture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#ffd080c0");
    g.addColorStop(0.45, "#ffae5644");
    g.addColorStop(1, "#ff993300");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  spill.blending = T.AdditiveBlending;
  for (const mat of [shelter, spill]) {
    mat.transparent = true;
    mat.depthWrite = false;
    mat.fog = false;
  }
  const halo = spill.clone();
  const pierShade = texture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 8, 32, 32, 32);
    g.addColorStop(0, "#080c20df");
    g.addColorStop(1, "#080c2000");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  pierShade.transparent = true;
  pierShade.depthWrite = false;
  const passage = matte(0x836054);
  const banks = group(city, 0.5, 0, 0);
  // The far quay opens where the river runs on beneath the bridge.
  for (const side of [-1, 1]) {
    box(banks, masonry, side * 19.4, -0.8, -18, 24, 2, 21);
    box(banks, stone, side * 19.4, 0.18, -17.5, 24, 0.15, 21);
    box(banks, cap, side * 19.4, 0.45, -7.1, 24, 0.12, 0.45);
  }
  const pavingLight = new T.PlaneGeometry(1.32, 2.3);
  // Wells Street: a pair of through trusses carry the L above the roadway.
  const railTop = 3.72;
  const flange = matte(0xb45a40);
  const rail = fixed(basic(0xa89882));
  const seam = fixed(basic(0x452723));
  // Approximate the rail deck's shadow without a shadow map. Both leaves
  // and the approaches share the same paint and the same depth contrast.
  const exposed = { red, flange, rust };
  const rear = matte(red.color.clone().multiplyScalar(0.21));
  rear.emissive.copy(rear.color);
  const shaded = { red: rear, flange: rear, rust: rear };
  // Flared plates join the paired diagonals to the upper chord.
  const plate = new T.Shape();
  plate.moveTo(-0.43, 0);
  plate.lineTo(0.43, 0);
  plate.quadraticCurveTo(0.21, -0.14, 0.35, -0.62);
  plate.lineTo(0.18, -0.62);
  plate.quadraticCurveTo(0, -0.32, -0.18, -0.62);
  plate.lineTo(-0.35, -0.62);
  plate.quadraticCurveTo(-0.21, -0.14, -0.43, 0);
  const gusset = new T.ExtrudeGeometry(plate, {
    depth: 0.14, bevelEnabled: false, curveSegments: 5,
  });
  // Settled snow is hidden outside winter, so it stays out of the merges.
  const snow = matte(0xf1f5ff);
  snow.emissive.set(0x9aa6cf);
  const drifts = [];
  // Keep the wear fixed as the leaves lift, independent of the scene RNG.
  const girderPaint = [];
  let seed = 37;
  const wear = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function deck(g, length, span) {
    const bays = span ? 3 : 16;
    const pitch = length / bays;
    const center = length / 2;
    const beam = (x, y, a, b, z, w, d, m) => {
      box(g, m, (x + a) / 2, (y + b) / 2, z, Math.hypot(a - x, b - y), w, d)
        .rotation.z = Math.atan2(b - y, a - x);
    };
    // Pixel-scale runoff beneath the rail lip and around the splice plates.
    const fascia = texture(bays * 84, 8, (c) => {
      const width = c.canvas.width;
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, width, 8);
      c.fillStyle = "#48263538";
      c.fillRect(0, 0, width, 2);
      for (let x = 0; x < width; x += 2 + Math.floor(wear() * 7)) {
        c.fillStyle = wear() < 0.5 ? "#54282833" : "#75373820";
        c.fillRect(x, Math.floor(wear() * 7), 1 + Math.floor(wear() * 8), 2);
      }
      for (let x = 42; x < width; x += 84) {
        for (let i = 0; i < 6; i++)
          c.fillRect(x + Math.floor(wear() * 20) - 10, 0, 2, 2 + wear() * 6);
      }
    }, true);
    fascia.color.copy(red.color);
    fascia.emissive.copy(red.color);
    fascia.emissiveMap = fascia.map;
    girderPaint.push(fascia);
    // Sidewalk, lower deck, rail stringers, timber ties and running rails.
    box(g, asphalt, center, 1.61, 0, length, 0.24, 2.36);
    box(g, cap, center, 1.71, 1.46, length, 0.14, 0.58);
    box(g, rust, center, 1.55, 1.45, length, 0.18, 0.62);
    box(g, dark, center, railTop - 0.24, 0, length, 0.24, 1.41);
    for (let x = 0.12; x < length; x += 0.28)
      box(g, seam, x, railTop - 0.105, 0, 0.13, 0.085, 1.53);
    for (const z of [-0.352, 0.352])
      box(g, rail, center, railTop - 0.035, z, length, 0.07, 0.068);
    for (const z of [-1, 1]) {
      const { red, flange, rust } = z > 0 ? exposed : shaded;
      box(g, z > 0 ? fascia : red, center, 3.57, z, length, 0.23, 0.19);
      // Rail seats, splice plates and fasteners break up the long land girders.
      if (z > 0) {
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) * pitch;
          box(g, rust, x, 3.57, 1.109, 0.29, 0.23, 0.025);
          for (const dx of [-0.085, 0.085])
            for (const y of [3.51, 3.63])
              box(g, flange, x + dx, y, 1.134, 0.032, 0.032, 0.027);
          box(g, red, x, 3.77, 1, 0.14, 0.1, 0.11);
          box(g, rail, x, 3.83, 1, 0.19, 0.03, 0.14);
        }
      }
      box(g, flange, center, 3.7, z, length, 0.044, 0.215);
      box(g, rust, center, 3.44, z, length, 0.05, 0.22);
      box(g, red, center, 1.59, z, length, 0.29, 0.18);
      for (let i = 0; i < bays; i++) {
        const x = i * pitch, end = x + pitch, mid = x + pitch / 2;
        box(g, red, x + 0.07, 2.55, z, 0.14, 1.83, 0.154);
        if (span) {
          beam(x, 1.69, mid, 3.49, z, 0.153, 0.12, red);
          beam(mid, 3.49, end, 1.69, z, 0.153, 0.12, red);
          if (z > 0) {
            // Broken glints along the worn outer edges of the diagonals.
            for (const side of [-1, 1]) {
              const start = 0.12 + wear() * 0.32;
              const stop = 0.6 + wear() * 0.23;
              const edge = (t) => mid + side * (pitch / 2 * (1 - t) + 0.05);
              beam(edge(start), 1.72 + start * 1.8, edge(stop), 1.72 + stop * 1.8,
                z, 0.034, 0.132, flange);
            }
          }
          mesh(g, gusset, red, mid, 3.455, z - 0.07);
          box(g, flange, mid, 3.37, z, 0.55, 0.054, 0.176);
          box(g, red, x + 0.095, 1.85, z, 0.26, 0.33, 0.172);
          const haunch = (u) => 1.34 - 0.87 * (1 - u / length) ** 2;
          beam(x, haunch(x), end, haunch(end), z, 0.14, 0.155, rust);
          box(g, red, x + 0.075, (haunch(x) + 1.52) / 2, z,
            0.13, 1.52 - haunch(x), 0.135);
        } else {
          // Open street bays on the shore with knee braces and pier footings.
          box(g, red, x + 0.09, 0.92, z, 0.26, 1.26, 0.225);
          box(g, stone, x + 0.09, 0.47, z, 0.46, 0.29, 0.46);
          beam(x, 2.68, x + 0.79, 3.46, z, 0.12, 0.11, red);
          beam(end, 2.68, end - 0.79, 3.46, z, 0.12, 0.11, red);
          box(g, red, mid, 3.27, z, pitch, 0.095, 0.135);
          box(g, flange, x + 0.07, 2.98, z, 0.23, 0.18, 0.16);
          box(g, red, x + 0.07, 1.81, z, 0.26, 0.24, 0.18);
          for (let k = 0; k < 6; k++) {
            const a = x + k * pitch / 6;
            beam(a, 3.29, a + pitch / 6, 3.45, z, 0.042, 0.082, red);
          }
        }
      }
    }
    for (let i = 0; i < bays; i++) {
      const x = i * pitch + 0.08;
      box(g, rust, x, 3.4, 0, 0.19, 0.14, 2.06);
      box(g, rust, x, 1.47, 0.21, 0.15, 0.15, 3.07);
      box(g, gold, x, 3.305, 0.41, 0.18, 0.05, 0.24);
    }
    if (span) {
      // Heel bearings, a center joint and navigation lights below the sidewalk.
      box(g, dark, 0.18, 1.375, 0, 0.38, 0.18, 1.9);
      box(g, rust, length - 0.052, 2.55, 1, 0.075, 1.92, 0.143);
      box(g, red, length - 0.19, 1.365, 1.4, 0.36, 0.1, 0.6);
      box(g, gold, length - 0.19, 1.35, 1.71, 0.104, 0.066, 0.042);
    }
    // The guardrail sits outside the trusses, with its own posts and balusters.
    box(g, flange, center, 2.08, 1.74, length, 0.049, 0.063);
    box(g, red, center, 1.81, 1.74, length, 0.055, 0.07);
    drifts.push(box(g, snow, center, 2.132, 1.74, length, 0.056, 0.115));
    for (let x = 0.04; x < length; x += 0.14)
      box(g, red, x, 1.94, 1.74, 0.031, 0.26, 0.042);
    for (let i = 0; i < bays * 2; i++) {
      const x = i * pitch / 2 + 0.04;
      box(g, red, x, 1.84, 1.74, 0.079, 0.54, 0.081);
      box(g, sunlit, x, 2.11, 1.74, 0.1, 0.04, 0.1);
    }
  }
  flange.emissive.copy(flange.color).multiplyScalar(0.16);
  const sidewalk = group(banks, 0, 2.0, 1.44);
  sidewalk.rotation.y = Math.PI / 2;
  const cross = pedestrians(T, sidewalk, 1, true);
  const traffic = [];
  for (const [color, direction, start] of [
    [0xe5af36, 1, 46], [0x497487, 1, 64], [0xece1ca, -1, 48],
    [0xb64136, -1, 34], [0xb6bccc, 1, 28], [0x477b68, -1, 73],
  ]) {
    const body = group(city, 0, 1.73, direction * 0.45);
    const paint = matte(color);
    paint.emissive.copy(paint.color).multiplyScalar(0.16);
    box(body, paint, 0, 0.226, 0, 1.36, 0.25, 0.57);
    box(body, dark, -0.05 * direction, 0.422, 0, 0.8, 0.18, 0.515);
    box(body, paint, -0.05 * direction, 0.532, 0, 0.77, 0.046, 0.51);
    box(body, paint, 0, 0.425, 0, 0.052, 0.2, 0.53);
    for (const x of [-0.44, 0.44])
      cyl(body, dark, x, 0.117, 0.266, 0.117, 0.117, 0.103, 10).rotation.x = Math.PI / 2;
    box(body, gold, 0.66 * direction, 0.28, 0.25, 0.06, 0.07, 0.09);
    merge(body);
    traffic.push({ body, speed: direction * 2.65, start });
  }

  const updatePalette = riverPalette([
    stone, cap, asphalt, roof, passage, rear,
  ]);
  const shores = [];
  const glowPlane = new T.PlaneGeometry();
  function pool(parent, x, y, z, w, h) {
    const patch = mesh(parent, glowPlane, halo, x, y, z);
    patch.scale.set(w, h, 1);
  }
  function lamp(bank, x, y, z) {
    box(bank, dark, x, y + 0.39, z, 0.063, 0.78, 0.063);
    box(bank, dark, x, y + 0.08, z, 0.126, 0.16, 0.126);
    pool(bank, x, y + 0.817, z + 0.11, 0.81, 0.84);
    box(bank, gold, x, y + 0.817, z, 0.135, 0.19, 0.135);
    box(bank, dark, x, y + 0.934, z, 0.186, 0.046, 0.186);
  }
  for (const side of [-1, 1]) {
    const bank = group(banks);
    box(bank, masonry, side * 20, -0.92, 7, 26, 1.19, 32);
    box(bank, stone, side * 20, -0.31, 7, 26, 0.14, 32);
    box(bank, cap, side * 7, -0.24, 7, 0.31, 0.14, 32);
    box(bank, masonry, side * 21, 0.01, 7, 25, 0.62, 32);
    park(bank, side);
    box(bank, cap, side * 8.5, 0.35, 7, 0.22, 0.16, 32);
    box(bank, trim, side * 7.22, 0.047, 7, 0.03, 0.04, 32);
    for (let z = -7; z < 15; z += 0.6)
      box(bank, trim, side * 7.22, -0.09, z, 0.04, 0.35, 0.04);
    for (let z = -6; z < 15; z += 2) {
      if (Math.abs(z) < 1.9) continue;
      lamp(bank, side * 7.5, -0.25, z);
      const lightPool = mesh(bank, pavingLight, spill, side * 7.72, -0.224, z);
      lightPool.rotation.x = -Math.PI / 2;
      lightPool.renderOrder = 1;
      // Later scenery depends on these draws, so keep the sequence.
      for (let i = 0; i < 4; i++) {
        random();
        if (i !== 1) for (let j = 0; j < 2; j++) random();
      }
    }
    planting[side < 0 ? 0 : 1].forEach(([kind, x, z, size, tone], i) => {
      if (kind === "fir") fir(bank, side * x, z, size);
      // Stepping by five keeps neighbors from sharing a shape.
      else tree(bank, side * x, z, size, tone, (i * 5 + (side < 0 ? 2 : 0)) % habits.length);
    });
    for (const z of [-5, 3, 5, 7, 9, 11, 13]) planter(bank, side, z);
    const scatter = group(bank);
    for (let i = 0; i < 150; i++) {
      // Drift toward the wall below, with the rest up in the park.
      const upper = i % 2 === 0;
      const x = upper ? 8.8 + sow() * 8 : 8.22 - sow() ** 2 * 0.95;
      const z = 2.3 + sow() * 11.5;
      const size = 0.035 + sow() * 0.05;
      box(scatter, fallen, side * x, upper ? 0.43 : -0.232, z, size, 0.008, size * 0.8)
        .rotation.y = sow() * 3;
    }
    merge(scatter);
    litter.push(scatter);
    // Carry the bridge over the walk between the river pier and street wall.
    const contact = mesh(bank, new T.PlaneGeometry(3.2, 6.9), pierShade,
      side * 6.46, -1.136, 0.35);
    contact.rotation.x = -Math.PI / 2;
    box(bank, stone, side * 6.5, -0.14, 0, 0.96, 2.55, 3.6);
    box(bank, stone, side * 8.75, 0.65, 0, 0.54, 0.94, 3.6);
    box(bank, stone, side * 7.5, 1.01, 0, 3, 0.24, 3.64);
    const floor = mesh(bank, new T.PlaneGeometry(1.42, 8), shelter,
      side * 7.7, -0.233, 0);
    floor.rotation.x = -Math.PI / 2;
    box(bank, passage, side * 6.99, 0.33, 0, 0.02, 1.12, 3.55);
    box(bank, passage, side * 8.39, 0.33, 0, 0.02, 1.12, 3.55);
    for (const z of [-1.4, 1.4]) {
      const pool = mesh(bank, new T.PlaneGeometry(1.42, 2.8), spill,
        side * 7.74, -0.226, z);
      pool.rotation.x = -Math.PI / 2;
      pool.renderOrder = 1;
      box(bank, dark, side * 7.75, 0.83, z, 0.44, 0.12, 0.26);
      box(bank, gold, side * 7.75, 0.75, z, 0.32, 0.05, 0.18);
    }
    box(bank, cap, side * 7.3, 1.19, 0, 2.72, 0.2, 3.82);
    // Project the operator houses out over the abutments, clear of both decks.
    const house = group(bank, side * 7.18, 0, 2.54);
    box(house, stone, 0, 1.12, -0.15, 1.56, 0.35, 1.76);
    box(house, cap, 0, 1.34, -0.12, 1.7, 0.15, 1.81);
    box(house, stone, 0, 1.81, 0, 1.29, 0.82, 1.36);
    box(house, cap, 0, 2.22, 0, 1.48, 0.15, 1.51);
    pool(house, 0, 2.56, 0.81, 2.34, 1.86);
    box(house, dark, 0, 2.62, 0, 1.32, 0.67, 1.38);
    for (let i = -2; i <= 2; i++) {
      box(house, gold, i * 0.245, 2.63, 0.701, 0.186, 0.45, 0.022);
      box(house, gold, -side * 0.671, 2.63, i * 0.25, 0.022, 0.45, 0.18);
    }
    // The river side is seen at a slant, which hides flush gaps. Posts that
    // stand just proud of the glass keep its panes apart, with a rail across both.
    for (let i = -3; i <= 2; i++)
      box(house, dark, -side * 0.681, 2.63, (i + 0.5) * 0.25, 0.03, 0.5, 0.05);
    box(house, dark, -side * 0.681, 2.73, 0, 0.03, 0.03, 1.3);
    box(house, dark, 0, 2.73, 0.708, 1.24, 0.03, 0.03);
    box(house, cap, 0, 2.96, 0, 1.55, 0.11, 1.58);
    cyl(house, roof, 0, 3.31, 0, 0.28, 1.24, 0.62, 4).rotation.y = Math.PI / 4;
    cyl(house, cap, 0, 3.69, 0, 0.046, 0.066, 0.17, 6);

    // Both leaves meet at the centerline. The approaches move with the piers.
    const leaf = group(bank, side * 6.5, 0, 0);
    leaf.scale.x = -side;
    deck(leaf, 6.5, true);
    const approach = group(bank, side * 6.5, 0, 0);
    approach.scale.x = side;
    deck(approach, 55, false);
    merge(leaf, drifts);
    shores.push({ side, bank, leaf, walk: pedestrians(T, bank, side, false, (z) => side * wander(side, z)) });
  }
  const ripples = [0xd09852, 0xe3a777, 0x9d5535, 0x9d5755, 0x396489].map(basic);
  for (let i = 0; i < 210; i++) {
    const x = (i % 2 ? 1 : -1) * (6.5 + random() * 0.4 - random() * 2);
    const z = random() * 12;
    box(
      shores[x < 0 ? 0 : 1].bank,
      ripples[i % 5],
      x,
      -1.14,
      z,
      0.02 + random() * 0.49,
      0.005,
      0.03 + random() * 0.105,
    );
  }
  // The bridge catches warm light from the fixtures even after sunset.
  for (const m of [red, rust, sunlit, cap, stone, roof]) m.emissive.copy(m.color);
  for (const m of [masonry, red, rust, flange, sunlit]) dust(m);
  riverPalette(ripples);
  const reflections = ripples.map((m) => m.color.clone());
  // Keep one draw per material. Pack dense opaque meshes from the river
  // outward once, so narrower views can submit a shorter index range.
  const ranges = [];
  for (const { bank, side } of shores) {
    merge(bank, drifts);
    for (const part of bank.children) {
      if (!part.isMesh || part.isInstancedMesh || part.material.transparent) continue;
      const geometry = part.geometry;
      const index = geometry.index.array;
      if (index.length < 600) continue;
      const position = geometry.attributes.position;
      geometry.computeBoundingBox();
      const bins = [];
      for (let i = 0; i < index.length; i += 3) {
        // Use the innermost vertex so long beams crossing a bin stay whole.
        const x = Math.min(
          side * position.getX(index[i]),
          side * position.getX(index[i + 1]),
          side * position.getX(index[i + 2]),
        );
        const bin = Math.max(0, Math.floor(x));
        (bins[bin] ??= []).push(index[i], index[i + 1], index[i + 2]);
      }
      let count = 0;
      const ends = [];
      for (const bin of bins) {
        if (bin) {
          index.set(bin, count);
          count += bin.length;
        }
        ends.push(count);
      }
      ranges.push({ bank, side, geometry, ends });
    }
  }
  merge(banks);
  // The city camera can pan vertically during inspections. Its horizontal
  // limits are unchanged until the next resize.
  const view = new T.Frustum();
  const projection = new T.Matrix4();
  let streetGlow = 0;
  function light(glow, day, night, waterTint, snowing, season) {
    foliage.forEach((m, i) => m.color.set(seasons[season][i]));
    for (const patch of litter) patch.visible = season === 1 || season === 3;
    for (const drift of drifts) drift.visible = snowing;
    snow.emissiveIntensity = 0.1 + 0.55 * glow;
    streetGlow = glow;
    red.emissiveIntensity = 0.075 + 0.26 * glow;
    for (const m of girderPaint) m.emissiveIntensity = red.emissiveIntensity;
    rear.emissiveIntensity = red.emissiveIntensity * 0.55 + 1.1 * day;
    rust.emissiveIntensity = 0.08 + 0.2 * glow;
    sunlit.emissiveIntensity = 0.12 + 0.43 * glow;
    cap.emissiveIntensity = 0.04 + 0.07 * glow;
    stone.emissiveIntensity = 0.045 + 0.055 * glow;
    roof.emissiveIntensity = 0.24;
    shelter.opacity = 0.78 - day * 0.5 - night * 0.34;
    pierShade.opacity = 1 - 0.6 * day;
    spill.opacity = 0.12 + 0.84 * glow;
    halo.opacity = 0.52 * glow;
    passage.emissive.set(0xff9851);
    passage.emissiveIntensity = 0.036 + glow * 0.085;
    updatePalette();
    gold.color.set(0xe6c99a).lerp(new T.Color(0xffeab1), glow);
    ripples.forEach((m, i) => m.color.copy(reflections[i]).multiplyScalar(0.45 + 0.5 * glow));
  }
  return {
    railTop,
    light,
    walk(time) {
      cross(time, streetGlow, view);
      for (const car of traffic) {
        const dir = Math.sign(car.speed);
        car.body.position.x = dir * (T.MathUtils.euclideanModulo(
          car.start + time * Math.abs(car.speed), 100) - 50);
      }
      for (const shore of shores) shore.walk(time, streetGlow, view);
    },
    // Paint the reflected windows into the same moving UVs as the current.
    // The 60 x 48 river starts at (-30, -25) in city coordinates.
    reflections(ctx, rand, strength) {
      ctx.fillStyle = "#ffbf60";
      for (const { bank, side } of shores) {
        const edge = banks.position.x + bank.position.x + side * 6.7;
        for (let i = 0; i < 80; i++) {
          const t = rand();
          const x = edge - side * (0.25 + t * 0.7 + rand() * 0.9);
          ctx.globalAlpha = strength * (1 - t) * (0.2 + rand() * 0.8);
          ctx.fillRect((x + 30) * ctx.canvas.width / 60,
            (27.2 + t * 9) * ctx.canvas.height / 48, 1 + rand() * 7, 1.8);
        }
      }
    },
    cull(camera) {
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      view.setFromProjectionMatrix(projection);
      // The city camera only shifts vertically. At the farthest depth of
      // each mesh the horizontal field of view gives a conservative bound.
      const scale = city.scale.x;
      for (const { bank, side, geometry, ends } of ranges) {
        const depth = camera.position.z / scale - geometry.boundingBox.min.z;
        const edge = depth / camera.projectionMatrix.elements[0]
          - side * (banks.position.x + bank.position.x);
        const bin = Math.max(0, Math.floor(edge));
        geometry.setDrawRange(0, ends[bin] ?? geometry.index.count);
      }
    },
    frame(aspect) {
      // Bring the paths inside tall phone views without stretching people.
      const inset = T.MathUtils.clamp(8.5 - 13 * aspect, 0, 3.4);
      banks.position.x = 0.5 * (1 - Math.min(1, inset));
      for (const { bank, leaf, side } of shores) {
        bank.position.x = -side * inset;
        leaf.scale.x = -side * (6.5 - inset) / 6.5;
      }
    },
  };
}

// Each bank shares one draw call for all the walkers and their shadows.
function pedestrians(T, bank, side, crossing = false, trail) {
  const coats = [0xeab342, 0x4c94a1, 0xc45642, 0x8877a6, 0xe1ceb4, 0x426781];
  const skin = [0xc68c67, 0xe3b090, 0x87553e];
  const walkers = Array.from({ length: 12 }, (_, i) => {
    const lane = i % 2;
    const index = Math.floor(i / 2);
    const start = [0, 4.6, 8.9, 12.4, 16.3, 21.5][index];
    return {
      x: crossing ? (lane ? -0.13 : 0.13) : side * (7.8 + lane * 0.33),
      start: start + lane * 1.9 + (side < 0 ? 1.1 : 0),
      speed: lane ? -0.41 : 0.48,
      coat: coats[(i + (side < 0 ? 3 : 0)) % coats.length],
      face: skin[(index + lane) % skin.length],
      size: 0.92 + (i * 7 % 5) * 0.04,
      lift: 0,
    };
  });
  // More people stroll the park path, in the same draw.
  if (trail)
    [2.5, 3.3, 7.4, 11.8, 12.4, 17, 21.6, 25.9].forEach((start, i) => walkers.push({
      trail, start, x: i % 2 ? 0.2 : -0.2,
      speed: (i % 3 ? 0.33 : -0.3) * (0.9 + (i % 4) * 0.08),
      coat: coats[(i * 2 + (side < 0 ? 1 : 0)) % coats.length],
      face: skin[i % skin.length],
      size: 0.9 + (i * 3 % 5) * 0.05,
      lift: 0.645,
    }));
  const people = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    walkers.length * 9,
  );
  people.frustumCulled = false;
  people.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bank.add(people);
  const center = new T.Vector3();
  const pose = new T.Object3D();
  const tint = new T.Color();
  let count, x, z, size, brightness, lift;
  function part(color, dx, y, dz, w, h, d, angle = 0) {
    pose.position.set(x + dx * size, lift - 0.22 + y * size, z + dz * size);
    pose.rotation.x = angle;
    pose.scale.set(w * size, h * size, d * size);
    pose.updateMatrix();
    people.setMatrixAt(count, pose.matrix);
    people.setColorAt(count++, tint.setHex(color).multiplyScalar(brightness));
  }
  return (time, glow, view) => {
    count = 0;
    for (const walker of walkers) {
      x = walker.x;
      size = walker.size;
      const distance = walker.speed * time;
      // Wrap behind the bridge and below the sill, outside the visible walk.
      z = crossing
        ? T.MathUtils.euclideanModulo(walker.start * 4 + distance, 100) - 50
        : T.MathUtils.euclideanModulo(walker.start + 3.7 + distance, 29.7) - 6.7;
      ({ lift } = walker);
      if (walker.trail) {
        x += walker.trail(z);
        // Grow in at the far end instead of appearing.
        size *= T.MathUtils.smoothstep(z, -6.6, -5);
      }
      center.set(x, 0.04, z).applyMatrix4(people.matrixWorld);
      if (view.planes[0].distanceToPoint(center) < -0.42 ||
          view.planes[1].distanceToPoint(center) < -0.42) continue;
      const phase = distance * Math.PI / (0.24 * size) + walker.start;
      const step = Math.sin(phase);
      const swing = 0.47 * step;
      const hip = 0.24 * Math.cos(swing);
      const lamp = 0.5 + 0.5 * Math.cos(z * Math.PI);
      brightness = 0.45 + 0.55 * T.MathUtils.smoothstep(Math.abs(z), 0, 3);
      brightness *= 1 + glow * (1.4 + 3.6 * lamp);
      if (walker.trail) brightness = 0.6 + 1.1 * glow * lamp;
      else if (!crossing) brightness *= T.MathUtils.smoothstep(z, -6.7, -3.5);
      part(0x382c39, 0, 0, 0, 0.21, 0.008, 0.26);
      part(walker.coat, 0, hip + 0.095, 0, 0.146, 0.21, 0.107);
      part(walker.face, 0, hip + 0.25, 0, 0.098, 0.11, 0.1);
      part(0x302439, 0, hip + 0.3, 0, 0.116, 0.055, 0.114);
      part(0x443445, 0, hip + 0.13, -Math.sign(walker.speed) * 0.068, 0.1, 0.14, 0.05);
      for (let sign = -1; sign <= 1; sign += 2) {
        const stride = sign * swing;
        const raise = Math.max(0, -sign * Math.cos(phase)) * 0.04;
        part(0x293049, sign * 0.04, (hip + raise) / 2, -0.12 * Math.sin(stride),
          0.059, 0.24 - raise, 0.072, stride);
        part(walker.coat, sign * 0.093, hip + 0.095, 0.085 * Math.sin(stride),
          0.045, 0.17, 0.058, -stride);
      }
    }
    people.count = count;
    if (!count) return;
    people.instanceMatrix.needsUpdate = true;
    people.instanceColor.needsUpdate = true;
  };
}
