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
  viaduct,
  batch,
}) {
  viaduct.position.y = 1.64;
  for (let i = -11; i <= 11; i++) {
    box(viaduct, dark, i * 2.6, -0.83, 0, 0.21, 1.55, 0.52);
  }
  batch(viaduct);
  const stone = basic(0x967369),
    cap = basic(0xd6ad85),
    red = basic(0xb13726),
    rust = basic(0x702021),
    sunlit = basic(0xee6540),
    gold = basic(0xffd78a),
    asphalt = basic(0x393442),
    roof = basic(0x2e5d5e);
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
  });
  const canopy = new T.IcosahedronGeometry(1, 0);
  const foliage = [0x35503d, 0x526037, 0x263c33, 0x636739].map(
    (color) => new T.MeshLambertMaterial({ color, flatShading: true }),
  );
  const banks = group(city, 0.5, 0, 0);
  box(banks, masonry, 0, -0.8, -18, 62, 2, 21);
  box(banks, stone, 0, 0.18, -17.5, 62, 0.15, 21);
  box(banks, cap, 0, 0.45, -7.1, 62, 0.12, 0.45);
  for (const side of [-1, 1]) {
    for (let z = -6; z < 15; z += 1.2) {
      box(banks, cap, side * 12.35, 0.425, z, 0.07, 0.02, 0.65);
    }
  }
  function lamp(x, y, z) {
    box(banks, dark, x, y + 0.39, z, 0.063, 0.78, 0.063);
    box(banks, dark, x, y + 0.08, z, 0.126, 0.16, 0.126);
    box(banks, gold, x, y + 0.817, z, 0.135, 0.19, 0.135);
    box(banks, dark, x, y + 0.934, z, 0.186, 0.046, 0.186);
  }
  for (const side of [-1, 1]) {
    const front = side * 7;
    box(banks, masonry, side * 20, -0.92, 3, 26, 1.19, 24);
    box(banks, stone, side * 20, -0.31, 3, 26, 0.14, 24);
    box(banks, cap, front, -0.24, 3, 0.31, 0.14, 24);
    box(banks, masonry, side * 21, 0.01, 3, 25, 0.62, 24);
    box(banks, asphalt, side * 21, 0.365, 3, 25, 0.09, 24);
    box(banks, cap, side * 8.5, 0.35, 3, 0.22, 0.16, 24);
    box(banks, trim, side * 7.22, 0.047, 3, 0.03, 0.04, 24);
    for (let z = -7; z < 15; z += 0.6)
      box(banks, trim, side * 7.22, -0.09, z, 0.04, 0.35, 0.04);
    for (let z = -6; z < 15; z += 2) {
      if (Math.abs(z) < 1.9) continue;
      lamp(side * 7.5, -0.25, z);
      for (let i = 0; i < 4; i++) {
        const x = side * (i * 3 + 9.25 + random() * 0.36);
        if (i === 1) continue;
        box(banks, dark, x, 0.83, z, 0.12, 0.87, 0.12);
        const crown = mesh(
          banks,
          canopy,
          foliage[Math.floor(random() * 4)],
          x,
          1.35,
          z,
        );
        crown.scale.set(0.66, 0.5 + random() * 0.84, 0.65);
      }
    }
    // Masonry abutments and copper-roofed bridge houses
    box(banks, stone, side * 7.3, -0.14, 0, 2.56, 2.55, 3.6);
    box(banks, cap, side * 7.3, 1.19, 0, 2.72, 0.2, 3.82);
    box(banks, asphalt, side * 16, 1.52, 0, 18, 0.38, 1.72);
    box(banks, stone, front, 1.75, 1.17, 1.26, 1.68, 1.45);
    box(banks, cap, front, 2.26, 1.17, 1.46, 0.21, 1.62);
    box(banks, dark, front, 2.66, 1.17, 1.32, 0.68, 1.51);
    for (let i = -2; i <= 2; i++)
      box(banks, gold, front + i * 0.24, 2.66, 1.936, 0.18, 0.47, 0.02);
    box(banks, cap, front, 3, 1.17, 1.53, 0.135, 1.65);
    cyl(banks, roof, front, 3.36, 1.17, 0.31, 1.26, 0.66, 4).rotation.y =
      Math.PI / 4;
    box(banks, cap, front, 3.76, 1.17, 0.09, 0.31, 0.09);
    for (let i = 0; i < 12; i++) {
      box(banks, cap, side * (8 + i * 1.5), 1, 0.8, 0.22, 1.34, 0.24);
      box(banks, rust, side * (8 + i * 1.5), 1.37, 0.86, 1.5, 0.27, 0.18);
    }
    for (let x = 0; x < 10; x++) lamp(side * (9 + x * 1.95), 1.7, 0.82);
    // Cantilever trusses deepen at the pivots.
    const leaf = group(banks, side * 6.5, 1.62, 0);
    leaf.scale.x = -side;
    box(leaf, asphalt, 3.23, 0, 0, 6.45, 0.22, 1.85);
    box(leaf, cap, 3.23, 0.118, 0, 6.45, 0.01, 0.05);
    function strut(x, y, X, Y, z, w, m) {
      box(
        leaf,
        m,
        (x + X) / 2,
        (y + Y) / 2,
        z,
        Math.hypot(X - x, Y - y) + 0.04,
        w,
        0.115,
      ).rotation.z = Math.atan2(Y - y, X - x);
    }
    for (const z of [-0.94, 0.94]) {
      strut(0, 0.13, 6.46, 0.13, z, 0.17, red);
      strut(0, 0.23, 6.46, 0.23, z, 0.035, sunlit);
      strut(0, 0.47, 6.46, 0.47, z, 0.06, rust);
      for (let j = 0; j < 9; j++) {
        const x = j * 0.717,
          X = x + 0.717;
        const y = -0.37 - 0.93 * (1 - x / 6.5) ** 2,
          Y = -0.37 - 0.93 * (1 - X / 6.5) ** 2;
        strut(x, y, X, Y, z, 0.15, red);
        strut(x, y, x, 0.47, z, 0.084, rust);
        strut(x, y, X, 0.08, z, 0.095, red);
        strut(x, 0.08, X, Y, z, 0.065, red);
      }
      for (let i = 0; i < 4; i++) lamp(side * (0.5 + 1.7 * i), 1.83, z);
    }
    batch(leaf);
  }
  const ripples = [0xd09852, 0xe3a777, 0x9d5535, 0x9d5755, 0x396489].map(basic);
  for (let i = 0; i < 210; i++) {
    const x = (i % 2 ? 1 : -1) * (6.5 + random() * 0.4 - random() * 2);
    const z = random() * 12;
    box(
      banks,
      ripples[i % 5],
      x,
      -1.14,
      z,
      0.02 + random() * 0.49,
      0.005,
      0.03 + random() * 0.105,
    );
  }
  batch(banks);
}
