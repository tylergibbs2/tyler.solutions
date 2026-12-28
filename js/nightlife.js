// Small goings-on beyond the bridge, run by the visitor's own clock: a window
// washer on dry working days and airplanes at night. Each is one instanced
// draw while it shows, and nothing otherwise.
const floor = 1 / 3;
// Luck of its own, so that nothing else on the page is dealt a different hand.
let state = Date.now() % 2147483646 + 1;
export const chance = () => (state = (state * 16807) % 2147483647) / 2147483647;

export function buildNightlife({ T, city, lights, cues }) {
  const at = new T.Object3D();
  const place = (o, i, x, y, z, w, h, d, turn = 0) => {
    at.position.set(x, y, z);
    at.rotation.z = turn;
    at.scale.set(w, h, d);
    at.updateMatrix();
    o.setMatrixAt(i, at.matrix);
  };
  function crowd(geometry, material, count) {
    const o = new T.InstancedMesh(geometry, material, count);
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.frustumCulled = o.visible = false;
    city.add(o);
    return o;
  }

  // ---------- The clock
  // Follows the visitor's to the second between the weather's updates.
  let hour = 0, weekday = false;
  function sync() {
    const now = new Date();
    const exact = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    if (Math.abs(exact - hour) > 2 / 3600) hour = exact;
    weekday = now.getDay() % 6 !== 0;
  }
  document.addEventListener("scenechange", sync);
  sync();
  // Run the evening in under a minute, slowing down for the last floor.
  let rush = null;
  cues.closing = () => (rush = 0);
  const rushed = (t) => t < 40 ? 18.9 + t * 0.176 : 25.94 + (t - 40) * 0.006;

  // ---------- The window washer
  const colors = {
    deck: 0x454956, rail: 0xd9a03a, cable: 0x23222d, bucket: 0x3f7fb0, blade: 0xe6e2d6,
    trousers: 0x2f3550, skin: 0xb98263, vests: [0xff8436, 0xd6de45], hats: [0xf3ecd8, 0xf2b52c],
  };
  const paint = [
    // Two davits on the roof, two cables, the platform with its rail, a bucket.
    ...Array(4).fill(colors.deck), ...Array(2).fill(colors.cable), colors.deck,
    ...Array(5).fill(colors.rail), colors.bucket,
    ...[0, 1].flatMap((i) => [
      colors.trousers, colors.vests[i], colors.skin, colors.hats[i], colors.vests[i], colors.blade,
    ]),
  ];
  const washer = crowd(new T.BoxGeometry(),
    new T.MeshLambertMaterial({ flatShading: true }), paint.length);
  paint.forEach((color, i) => washer.setColorAt(i, new T.Color(color)));
  const span = 1.3, stay = 50, lower = 6;
  let walls = [], wall = null, shift = null;
  // The tall building beside the Willis Tower, or on a phone, where the tower
  // stands in front of that one, the one beyond the Hancock.
  function resize(willis) {
    const edge = (willis.position.x + 1.75) * city.scale.x / (27 + 9.5 * city.scale.x);
    const free = ([x, , z, w]) => (x - w / 2) * city.scale.x / (27 - z * city.scale.x) > edge - 0.012;
    wall = walls.find(free) ?? walls[walls.length - 1];
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  // Raise the squeegee and draw it across a few times, then rest.
  function stroke(t, i) {
    const p = (t * (0.9 + 0.13 * i) + i * 4.7) % 11;
    return p < 6 ? Math.sin(Math.PI * Math.min(1, p, 6 - p) / 2) * (0.35 + 0.55 * Math.cos(p * 2.1)) : -1.9;
  }
  // Down a floor at a time, then a quick ride back up to the next bay.
  const floorsOf = ([, top]) => Math.floor((top - 1.9) / floor);
  const roundOf = (wall) => floorsOf(wall) * stay + 90;
  function wash(seconds, still) {
    const [x, top, z, w] = wall;
    const floors = floorsOf(wall), round = roundOf(wall);
    const drop = Math.floor(seconds / round), t = seconds % round;
    const level = Math.floor(t / stay);
    const down = level < floors
      ? level + smooth(Math.max(0, (t % stay) - stay + lower) / lower)
      : floors * (1 - smooth(Math.min(1, (t - floors * stay) / 75)));
    const wind = still ? 0 : (window.wind?.strength ?? 0);
    const reach = Math.max(0, w / 2 - span / 2 - 0.12);
    const bay = x + ((drop * 2 + 1) % 3 - 1) * reach;
    const mid = bay + 0.012 * (1 + 3 * wind) * Math.sin(seconds * 0.9);
    const y = top - 0.42 - down * floor, front = z + 0.24;
    let i = 0;
    for (const side of [-1, 1]) {
      place(washer, i++, bay + side * 0.56, top + 0.22, z - 0.2, 0.06, 0.34, 0.06);
      place(washer, i++, bay + side * 0.56, top + 0.38, z + 0.02, 0.06, 0.05, 0.56);
    }
    for (const side of [-1, 1])
      place(washer, i++, (bay + mid) / 2 + side * 0.56, (y + top + 0.38) / 2, front, 0.03, top + 0.38 - y, 0.03);
    place(washer, i++, mid, y, front, span, 0.06, 0.34);
    place(washer, i++, mid, y + 0.24, front + 0.16, span, 0.035, 0.03);
    for (const dx of [-0.63, -0.21, 0.21, 0.63])
      place(washer, i++, mid + dx, y + 0.13, front + 0.16, 0.035, 0.22, 0.03);
    place(washer, i++, mid + 0.05, y + 0.08, front + 0.05, 0.1, 0.11, 0.1);
    for (const n of [0, 1]) {
      // They work along the glass while the platform stays put.
      const along = 0.13 * Math.sin((still ? 0 : seconds) * 0.11 + n * 2);
      const px = mid + (n ? 0.36 : -0.34) + along;
      place(washer, i++, px, y + 0.11, front, 0.13, 0.17, 0.1);
      place(washer, i++, px, y + 0.29, front, 0.17, 0.2, 0.12);
      place(washer, i++, px, y + 0.43, front, 0.09, 0.09, 0.09);
      place(washer, i++, px, y + 0.49, front, 0.13, 0.05, 0.13);
      const turn = still ? 0.4 : stroke(seconds, n);
      const sx = px + (n ? 0.09 : -0.09), sy = y + 0.36;
      const up = (r) => [sx - Math.sin(turn) * r, sy + Math.cos(turn) * r];
      const [ax, ay] = up(0.1), [bx, by] = up(0.24);
      place(washer, i++, ax, ay, front - 0.06, 0.06, 0.22, 0.06, turn);
      place(washer, i++, bx, by, front - 0.08, 0.17, 0.035, 0.03, turn);
    }
    washer.instanceMatrix.needsUpdate = true;
  }
  // The cue sets them going halfway down, about to lower.
  cues.washer = () => (shift = { age: 0 });

  // ---------- Airplanes
  // The office looks west up the river, with the Willis Tower to the south on
  // the left and the Hancock to the north on the right. O'Hare is northwest,
  // so arrivals cross from left to right, going away. That shows the starboard
  // side, whose light is green.
  const planes = crowd(new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }), 14);
  // Body, tail and wing, barely lighter than the sky, then the lights: a warm
  // one at the nose, green on the wing, and the strobe.
  const hull = [0x6f6c9e, 0x625f90, 0x8582b3, 0x8b88ba];
  [0, 7].forEach((from) => [...hull, 0xffe2b0, 0x52f08e, 0xffffff]
    .forEach((color, i) => planes.setColorAt(from + i, new T.Color(color))));
  // Beyond the last buildings, so that they pass behind every roof.
  const far = -78, trail = 26;
  let flight = null, next = 35 + 60 * chance();
  function launch() {
    flight = { age: 0, pair: chance() < 0.28, high: chance() };
  }
  cues.plane = () => {
    launch();
    flight.shown = true;
  };
  function fly(dt, still, { night, rain, clouds }) {
    if (!still) {
      next -= dt;
      if (next < 0) {
        // Fewer land in the small hours.
        const quiet = hour > 0.5 && hour < 5;
        if (!flight && night > 0.6 && !rain && !(quiet && chance() < 0.7)) launch();
        next = 95 + 80 * chance();
      }
      if (flight) flight.age += dt;
    }
    planes.visible = !!flight && night > 0.3 && !rain;
    if (!planes.visible) return;
    const s = city.scale.x;
    const depth = 27 - far * s;
    // What one CSS pixel and half the window measure at that distance.
    const px = 0.85 * depth / innerHeight / s * Math.max(1, innerHeight / 760), half = 0.425 * innerWidth / innerHeight * depth / s;
    planes.material.opacity = Math.min(1, (night - 0.3) / 0.5) * (1 - 0.35 * clouds);
    // A test flight starts well inside the window.
    if (flight.shown) flight.age = 0.44 * half / (20 * px);
    flight.shown = false;
    let flying = false;
    for (let n = 0; n < 2; n++) {
      const age = flight.age - n * trail;
      const x = -half + age * 20 * px;
      const on = age > 0 && x < half && (!n || flight.pair);
      flying ||= on || (n && flight.pair && age <= 0);
      // A steady rate of descent, whatever the width of the window.
      const y = 21.8 + 3.2 * flight.high - (x + 60) * 0.05;
      const beat = (age + n * 0.6) % 1.4;
      const flash = !still && (beat < 0.06 || (beat > 0.17 && beat < 0.23));
      const size = on ? px : 0;
      let i = n * 7;
      const part = (dx, dy, w, h, turn = 0) =>
        place(planes, i++, x + dx * px, y + dy * px, far + i * 0.002, w * size, h * size, 1, turn);
      part(0, 0, 15, 2.2, -0.05);
      part(8, -0.3, 2.4, 1.4, -0.05);
      part(-6.8, 2.4, 2.4, 4, 0.35);
      part(-2, -1.4, 8, 1.5, 0.42);
      part(8.6, -0.6, 2, 2);
      part(-4.2, -2.6, 2.2, 2.2);
      part(-1, 1.8, flash ? 4 : 0, flash ? 4 : 0);
    }
    if (!flying) flight = null;
    planes.instanceMatrix.needsUpdate = true;
  }

  return {
    // Tall plain buildings with a flat roof, the first choice first.
    washes(...list) { walls = list; },
    resize,
    update(dt, still, weather) {
      if (!still) hour = (hour + dt / 3600) % 24;
      if (rush !== null && !still) rush = rush < 66 ? rush + dt : null;
      lights.update(rush === null ? hour : rushed(rush) % 24);

      const { season, rain, night } = weather;
      if (shift && !still) shift.age += dt;
      if (shift?.age > 150) shift = null;
      // Mornings and afternoons, with a break for lunch. They finish the wall
      // they are on first, so that they never stop halfway down.
      const round = roundOf(wall) / 3600;
      const began = 9 + Math.floor((hour - 9) / round) * round;
      const working = weekday && season !== 0 && !rain && night < 0.1 &&
        began >= 9 && began < 15.7 && (began < 11.7 || began >= 12.7);
      washer.visible = !!shift || working;
      if (washer.visible) wash(shift ? 8 * stay + 30 + shift.age : (hour - 9) * 3600, still);
      fly(dt, still, weather);
    },
  };
}
