// Traffic on the bridge and people on the walks. Everything here is made of
// boxes, one instanced draw for the cars and one for each group of people.
const pick = (list, roll) => list[Math.min(list.length - 1, Math.floor(roll * list.length))];
// A repeatable roll from 0 to 1 for a person or car and a trait.
const roll = (id, trait) => {
  const n = Math.sin(id * 127.1 + trait * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function crowd(T, parent, capacity) {
  const boxes = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), capacity);
  boxes.frustumCulled = false;
  boxes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Allocate the colors now, since the first frame may hold nobody.
  boxes.setColorAt(0, new T.Color());
  parent.add(boxes);
  const pose = new T.Object3D();
  const tint = new T.Color();
  let count = 0;
  return {
    boxes,
    begin: () => (count = 0),
    // Turn first, then tilt. A dog heads any way it likes, so it tilts first.
    put(color, bright, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, order = "XZY") {
      if (count === capacity) return;
      pose.position.set(x, y, z);
      pose.rotation.set(rx, ry, rz, order);
      pose.scale.set(w, h, d);
      pose.updateMatrix();
      boxes.setMatrixAt(count, pose.matrix);
      boxes.setColorAt(count++, tint.setHex(color).multiplyScalar(bright));
    },
    end() {
      boxes.count = count;
      if (!count) return;
      boxes.instanceMatrix.needsUpdate = true;
      boxes.instanceColor.needsUpdate = true;
    },
  };
}

const glassDark = 0x1b2234, tire = 0x17171f;
const paints = [
  0xe9e6df, 0xc2c7cd, 0x8d949c, 0x3a3f49, 0x24262d, 0x2f4d78, 0x9c2f2b, 0x3f6a59,
  0x7a5a3e, 0xc9b48d, 0x4f7f97, 0xb9622f,
];
// Half-length, usual speed, and the parts in front of and behind the wheels.
const vehicles = {
  sedan: { half: 0.68, pace: 2.9, wheels: 0.43 },
  hatch: { half: 0.55, pace: 2.8, wheels: 0.34 },
  suv: { half: 0.7, pace: 2.6, wheels: 0.44 },
  pickup: { half: 0.78, pace: 2.5, wheels: 0.5 },
  van: { half: 0.82, pace: 2.2, wheels: 0.52 },
  taxi: { half: 0.68, pace: 3.1, wheels: 0.43 },
  bus: { half: 1.5, pace: 1.85, wheels: 0.84 },
};
const mix = [
  "sedan", "sedan", "sedan", "sedan", "suv", "suv", "suv", "suv", "hatch", "hatch", "hatch",
  "pickup", "pickup", "van", "van", "taxi", "taxi", "bus",
];

export function traffic(T, city) {
  const { boxes, begin, put, end } = crowd(T, city, 760);
  boxes.position.y = 1.73;
  // What the headlights throw ahead at night: a beam in the air, seen from the
  // side, a pool on the road and the glare of the lamp, all in one draw.
  const beam = new T.BufferGeometry();
  {
    const near = 0.2, mid = 0.075;
    const strip = [
      // Distance ahead, bottom, top, brightness.
      [0, -0.01, 0.07, near], [0.6, -0.12, 0.1, mid], [1.5, -0.25, 0.14, 0],
    ];
    const pool = [[0.15, 0.06, 0], [0.55, 0.2, 0.22], [2, 0.32, 0]];
    const corners = [], tones = [];
    const quads = (rows, corner) => {
      for (let i = 1; i < rows.length; i++)
        for (const [row, side] of [[i - 1, 0], [i, 0], [i, 1], [i - 1, 0], [i, 1], [i - 1, 1]]) {
          corners.push(...corner(rows[row], side));
          const tone = rows[row][rows[row].length - 1];
          tones.push(tone, tone * 0.72, tone * 0.34);
        }
    };
    quads(strip, ([x, low, high], side) => [x, side ? high : low, 0.2]);
    quads(pool, ([x, wide], side) => [x, -0.235, side ? wide : -wide]);
    // The glare: a small bright facet that fades out around its rim.
    for (let i = 0; i < 6; i++) {
      corners.push(0.03, 0.05, 0.27);
      tones.push(1, 0.86, 0.56);
      for (const a of [i, i + 1]) {
        corners.push(0.03 + 0.2 * Math.cos(a * Math.PI / 3), 0.05 + 0.15 * Math.sin(a * Math.PI / 3), 0.27);
        tones.push(0, 0, 0);
      }
    }
    beam.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
    beam.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  }
  const beams = new T.InstancedMesh(beam, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, fog: false,
    side: T.DoubleSide, blending: T.AdditiveBlending,
  }), 60);
  beams.frustumCulled = beams.visible = false;
  beams.instanceMatrix.setUsage(T.DynamicDrawUsage);
  beams.position.y = boxes.position.y;
  city.add(beams);
  const throwing = new T.Matrix4();
  let serial = 0;
  const recent = [];
  function car(at, speed) {
    const id = ++serial;
    // Skip whatever has just gone by, so a street never fills with taxis.
    let kind = pick(mix, roll(id, 1));
    for (let t = 30; recent.includes(kind) && t < 36; t++) kind = pick(mix, roll(id, t));
    recent.push(kind);
    if (recent.length > 2) recent.shift();
    const cruise = vehicles[kind].pace * (0.86 + 0.3 * roll(id, 2));
    return {
      id, kind, at, cruise, speed: speed ?? cruise, half: vehicles[kind].half,
      paint: pick(paints, roll(id, 3)), snowy: roll(id, 4) < 0.6,
      gap: 2.5 + roll(id, 5) ** 2 * 17, braking: 0,
    };
  }
  // Each lane runs from -42 to 42 in its own direction, leader first.
  const lanes = [1, -1].map((dir) => {
    const cars = [];
    for (let at = 36 - 4 * roll(dir + 9, 1); at > -40;) {
      const next = car(at);
      cars.push(next);
      at -= next.half + next.gap + 1.2;
    }
    return { dir, cars };
  });
  function drive({ cars }, dt, time) {
    cars.forEach((c, i) => {
      // Drivers drift around their own pace and ease off behind slower ones.
      let target = c.cruise * (1 + 0.1 * Math.sin(time * 0.35 + c.id * 2.4));
      const lead = cars[i - 1];
      if (lead) {
        const room = lead.at - lead.half - c.at - c.half - 0.35;
        const wanted = 0.5 + 0.55 * c.speed;
        if (room < wanted) target = Math.min(target, lead.speed * Math.max(0, room / wanted));
      }
      const change = Math.max(-5 * dt, Math.min(1.3 * dt, target - c.speed));
      c.speed = Math.max(0, c.speed + change);
      c.braking = change < -0.6 * dt ? 0.35 : Math.max(0, c.braking - dt);
      c.at += c.speed * dt;
    });
    while (cars.length && cars[0].at > 42) cars.shift();
    const last = cars[cars.length - 1];
    if (!last || last.at - last.half > last.gap - 42) cars.push(car(-43.5, last?.speed));
  }
  // The marathon takes over the road by day. Everyone runs the same way, and
  // each trip across is somebody new.
  const vests = [0xff5a3c, 0xf5e63d, 0x3fc7e8, 0xff7fb0, 0x6fdc5a, 0xf4f1ea, 0x8f6fe0, 0xff9a2e, 0x2f5fd0];
  const runners = Array.from({ length: 70 }, (_, i) => ({
    start: i * 0.55 + 0.4 * roll(i, 60), z: (roll(i, 61) - 0.5) * 1.25, pace: 1.5 + 0.65 * roll(i, 62),
  }));
  function run({ start, z, pace }, i, time, glow) {
    const along = start + pace * time, span = 38;
    const x = along % span - span / 2, id = i + 211 * Math.floor(along / span);
    const size = 0.98 + 0.14 * roll(id, 63), bright = 1.08 + 0.75 * glow;
    const phase = time * (8.6 + 1.2 * roll(id, 64)) + i;
    const lift = 0.02 + 0.035 * Math.abs(Math.cos(phase));
    const part = (color, dx, y, dz, w, h, d, rz = 0) =>
      put(color, bright, x + dx * size, lift + y * size, z + dz * size, w * size, h * size, d * size, 0, 0, rz);
    const skin = pick(skins, roll(id, 65)), hip = 0.25;
    part(pick(vests, roll(id, 66)), 0.02, hip + 0.105, 0, 0.1, 0.2, 0.14, -0.12);
    part(pick(trousers, roll(id, 67)), 0, hip, 0, 0.105, 0.07, 0.145);
    part(skin, 0.05, hip + 0.265, 0, 0.1, 0.11, 0.098);
    part(roll(id, 68) < 0.3 ? pick(accents, roll(id, 69)) : pick(hairs, roll(id, 70)),
      0.04, hip + 0.315, 0, 0.115, 0.05, 0.112);
    for (const side of [-1, 1]) {
      const swing = 0.75 * Math.sin(phase) * side, bend = swing - 0.35 - 0.75 * Math.max(0, -Math.cos(phase) * side);
      const kneeX = 0.12 * Math.sin(swing), kneeY = hip - 0.12 * Math.cos(swing);
      part(skin, kneeX / 2, (hip + kneeY) / 2, side * 0.04, 0.056, 0.13, 0.056, swing);
      part(skin, kneeX + 0.06 * Math.sin(bend), kneeY - 0.06 * Math.cos(bend), side * 0.04, 0.044, 0.13, 0.044, bend);
      // Elbows bent, swinging against the legs.
      part(skin, 0.04 - 0.07 * Math.sin(phase) * side, hip + 0.1, side * 0.095, 0.14, 0.04, 0.04, 0.45 - 0.5 * swing);
    }
  }
  function draw(c, dir, glow, snowing, dark, way) {
    const x = c.at * dir, z = dir * 0.45;
    if (Math.abs(x) > 40) return;
    const lit = 1.08 + 0.75 * glow;
    const lamp = 1 + 3.2 * glow;
    const part = (color, dx, y, w, h, d, dz = 0, bright = lit, rz = 0) =>
      put(color, bright, x + dx * way, y, z + dz, w, h, d, 0, 0, rz * way);
    const { half } = c;
    const { wheels } = vehicles[c.kind];
    let paint = c.paint, top = 0.56, nose = 0.27;
    if (c.kind === "sedan" || c.kind === "taxi") {
      if (c.kind === "taxi") paint = 0xe5af36;
      part(paint, 0, 0.225, 1.36, 0.2, 0.56);
      part(paint, -0.08, 0.32, 1, 0.05, 0.55);
      part(glassDark, -0.07, 0.42, 0.74, 0.17, 0.5);
      part(paint, -0.08, 0.525, 0.6, 0.045, 0.5);
      part(paint, -0.06, 0.42, 0.045, 0.18, 0.52);
      if (c.kind === "taxi") {
        part(0xfff0b8, -0.06, 0.59, 0.2, 0.07, 0.12, 0, lamp);
        part(0x2a2a30, 0, 0.27, 0.8, 0.035, 0.57);
      }
    } else if (c.kind === "hatch") {
      part(paint, 0, 0.23, 1.1, 0.22, 0.54);
      part(glassDark, -0.1, 0.42, 0.72, 0.18, 0.49);
      part(paint, -0.14, 0.53, 0.64, 0.045, 0.49);
      part(paint, -0.42, 0.42, 0.09, 0.2, 0.51);
    } else if (c.kind === "suv") {
      part(paint, 0, 0.26, 1.4, 0.26, 0.58);
      // The glass stops short of the tailgate, so the two never share a face.
      part(glassDark, -0.105, 0.47, 0.99, 0.18, 0.53);
      part(paint, -0.15, 0.585, 0.96, 0.05, 0.53);
      for (const dx of [-0.6, -0.1]) part(paint, dx, 0.47, 0.06, 0.2, 0.55);
      part(0x3a3d45, -0.15, 0.625, 0.8, 0.02, 0.44);
      top = 0.64;
    } else if (c.kind === "pickup") {
      part(paint, 0, 0.24, 1.56, 0.2, 0.58);
      part(glassDark, 0.12, 0.43, 0.52, 0.18, 0.52);
      part(paint, 0.1, 0.54, 0.46, 0.045, 0.52);
      part(paint, -0.44, 0.37, 0.66, 0.08, 0.58);
      part(0x2b2c33, -0.44, 0.415, 0.58, 0.02, 0.46);
      if (roll(c.id, 6) < 0.5) part(0x8a6a45, -0.42, 0.47, 0.36, 0.12, 0.34);
    } else if (c.kind === "van") {
      if (roll(c.id, 7) < 0.7) paint = pick([0xe9e6df, 0xd5d9dc, 0x5b4632], roll(c.id, 8));
      part(paint, -0.1, 0.42, 1.42, 0.6, 0.6);
      part(paint, 0.67, 0.25, 0.3, 0.26, 0.58);
      part(glassDark, 0.5, 0.53, 0.28, 0.2, 0.61);
      part(pick([0x2f6ea5, 0xb5402f, 0x3d7d58, 0xd9a431], roll(c.id, 9)), -0.28, 0.4, 0.9, 0.07, 0.61);
      top = 0.73;
    } else {
      // CTA: a white roof over one black band of windows, a blue stripe that
      // steps down behind the back wheels with red beneath it, and a grey skirt.
      const white = 0xeef0f0, black = 0x14161d, stripe = 0x274a94, red = 0xc3262f;
      part(white, 0, 0.46, 2.98, 0.66, 0.64);
      part(0xa9aeb2, 0, 0.155, 2.96, 0.07, 0.645);
      part(black, 0.05, 0.575, 2.86, 0.25, 0.65);
      for (const dx of [-1.02, -0.62, -0.22, 0.28, 0.66]) part(0x343b4a, dx, 0.575, 0.02, 0.23, 0.655);
      // Wraparound windshield, amber signs, red corners and a black bumper.
      part(black, 1.43, 0.545, 0.14, 0.37, 0.655);
      part(0xff9d2e, 0.98, 0.675, 0.34, 0.045, 0.66, 0, lamp);
      part(0xff9d2e, 1.505, 0.7, 0.012, 0.06, 0.44, 0, lamp);
      part(red, 1.42, 0.255, 0.15, 0.08, 0.655);
      part(black, 1.5, 0.17, 0.06, 0.08, 0.65);
      for (const [dx, y, w] of [[-0.97, 0.405, 1], [0.2, 0.28, 1.08]]) {
        part(stripe, dx, y, w, 0.055, 0.65);
        part(red, dx, y - 0.038, w, 0.016, 0.65);
      }
      part(stripe, -0.405, 0.342, 0.19, 0.05, 0.65, 0, lit, -0.75);
      // Doors are on the curb side, which faces us only in the near lane.
      if (dir > 0) for (const dx of [1.17, -0.02]) {
        part(black, dx, 0.42, 0.22, 0.56, 0.656);
        part(0x5a6272, dx, 0.42, 0.014, 0.52, 0.66);
      }
      if (roll(c.id, 6) < 0.65) part(pick([0xe8c13a, 0x2f8f8a, 0xd8573f, 0x7a5a97, 0x3f7fb0],
        roll(c.id, 7)), 0.42, 0.375, 0.6, 0.12, 0.655);
      part(stripe, 0.84, 0.385, 0.065, 0.065, 0.655);
      // Roof equipment, tallest over the engine.
      part(white, -1.05, 0.825, 0.66, 0.08, 0.5);
      part(0xd5d9db, 0.35, 0.805, 0.7, 0.04, 0.42);
      top = 0.8;
    }
    // Two boxes an eighth of a turn apart make a round enough wheel.
    for (const dx of [-wheels, wheels])
      for (const turn of [0, Math.PI / 4])
        part(tire, dx, 0.115, 0.17, 0.17, 0.1, 0.265, lit, turn);
    part(0xffecb0, half - 0.02, nose + 0.05 * dark, 0.05 + 0.03 * dark, 0.07 + 0.03 * dark, 0.1 + 0.02 * dark, 0.2,
      lamp + 1.5 * dark);
    if (dark && beams.count < 60)
      beams.setMatrixAt(beams.count++, throwing.makeScale(way, 1, 1).setPosition(x + half * way, nose, z));
    part(c.braking > 0 ? 0xff3b28 : 0x9e2a24, 0.02 - half, nose, 0.05, 0.07, 0.1, 0.2,
      c.braking > 0 ? 1.5 + 2.5 * glow : 1 + 1.4 * glow);
    if (snowing && c.snowy) part(0xf1f5ff, -0.1, top + 0.02, half * 1.05, 0.045, 0.46);
  }
  let before = null;
  return (time, glow, { season, raining, racing, backward }) => {
    const dt = before === null ? 0 : Math.max(0, Math.min(0.1, time - before));
    before = time;
    begin();
    // Headlights come on at dusk, or in the rain.
    const dark = Math.max(raining ? 0.35 : 0, Math.min(1, Math.max(0, (glow - 0.3) / 0.4)));
    beams.count = 0;
    if (racing) runners.forEach((runner, i) => run(runner, i, time, glow));
    else for (const lane of lanes) {
      if (dt) drive(lane, dt, time);
      // On April Fools' Day everyone drives in reverse.
      for (const c of lane.cars) draw(c, lane.dir, glow, season === 0, dark, backward ? -lane.dir : lane.dir);
    }
    end();
    beams.visible = beams.count > 0;
    beams.material.opacity = dark;
    beams.instanceMatrix.needsUpdate = true;
  };
}

const skins = [0xf0c8a4, 0xe3b090, 0xc68c67, 0xa06c4a, 0x87553e, 0x5f3b2c];
const hairs = [0x2a2028, 0x3c2a24, 0x5e3f2a, 0x8a5a34, 0xc79a5a, 0x9c9a9c, 0x7a3524];
const trousers = [0x2f3f5c, 0x24262f, 0x4b5568, 0x6a5b48, 0x3a3f36, 0x8b7d68];
const shorts = [0x6f7f94, 0xb39f7c, 0x35435c, 0x7c8a63, 0x55555e];
const tees = [
  0xf0ece0, 0xd8573f, 0x3f8f9c, 0xe6b23c, 0x6f9b57, 0xc56b8c, 0x3d4f7c, 0x9fc4d6, 0x7a5a97,
];
const slickers = [0xe9bd33, 0x2f8f8a, 0xcf4b3a, 0x33507f, 0x6f8a4c, 0xd98aa6];
const knits = [0x9a4a32, 0xc08a3a, 0x5d6b46, 0x6b4a3a, 0x3f5468, 0x8a3b46, 0xc9b592];
const puffers = [
  0x24262f, 0x2f4668, 0xa8362f, 0xd08a2e, 0x4e6b4c, 0x6a4a78, 0xcfd4dc, 0x2f7f86, 0x3a3340,
];
const accents = [0xd8573f, 0xe9bd33, 0x3f8f9c, 0xf0ece0, 0x7a5a97, 0x5d8a4e];
const umbrellas = [0x1f222c, 0x1f222c, 0xc23c36, 0x2f5f9c, 0xe2b13a, 0x3f8a72, 0x8d5aa0];

// Decide who someone is, then what they would wear in this weather.
const greens = [0x1f8f4a, 0x2fae5a, 0x19703c, 0x58c26a];
function dress(id, season, raining, wearGreen) {
  const r = (trait) => roll(id, trait);
  const person = {
    skin: pick(skins, r(1)), hair: pick(hairs, r(2)),
    long: r(3) < 0.42, size: 0.88 + 0.16 * r(4), girth: 0.92 + 0.18 * r(5),
    legs: pick(trousers, r(6)), bag: r(7) < 0.24 ? pick(accents, r(8)) : 0,
    top: 0, bulk: 1, length: 0, sleeve: 1, bare: false, skirt: false,
  };
  if (season === 0) {
    // Puffers and long parkas, with a hood up or a hat and scarf.
    person.top = pick(puffers, r(9));
    person.bulk = 1.3;
    person.quilted = r(10) < 0.6;
    person.length = person.quilted ? 0 : 0.1;
    person.hood = r(11) < 0.62;
    person.fur = r(12) < 0.6;
    person.scarf = r(13) < (person.hood ? 0.25 : 0.8) ? pick(accents, r(14)) : 0;
    if (!person.hood) person.beanie = pick(accents, r(15));
    person.gloves = 0x2a2a33;
  } else if (season === 1) {
    const jacket = r(9) < (raining ? 0.72 : 0.4);
    person.top = pick(jacket ? slickers : knits, r(10));
    person.bulk = jacket ? 1.1 : 1.02;
    person.length = jacket && r(11) < 0.45 ? 0.07 : 0;
    if (raining) {
      if (r(12) < 0.55) person.umbrella = pick(umbrellas, r(13));
      else if (jacket) person.hood = true;
    }
  } else if (season === 2) {
    person.top = pick(tees, r(9));
    person.sleeve = 0.4;
    if (r(10) < 0.42) {
      person.bare = true;
      person.legs = pick(shorts, r(11));
    } else if (r(10) < 0.56) {
      person.bare = person.skirt = true;
      person.legs = person.top;
    }
    if (r(12) < 0.16) person.cap = pick(accents, r(13));
    if (raining && r(14) < 0.5) person.umbrella = pick(umbrellas, r(15));
  } else {
    person.top = pick(knits, r(9));
    person.bulk = 1.08;
    person.length = r(10) < 0.35 ? 0.09 : 0;
    person.scarf = r(11) < 0.38 ? pick(accents, r(12)) : 0;
    if (r(13) < 0.22) person.beanie = pick(knits, r(14));
  }
  // On St. Patrick's Day most people find something green to wear.
  if (wearGreen && r(20) < 0.7) {
    person.top = pick(greens, r(21));
    if (person.skirt) person.legs = person.top;
    if (!person.umbrella && !person.hood && r(22) < 0.45) person.beanie = pick(greens, r(23));
  }
  // Unquilted coats have a hem that the wind can lift, and some people have a
  // hat worth holding on to.
  person.tails = !person.quilted && person.sleeve === 1;
  person.holds = (person.cap || person.beanie) && !person.umbrella && r(16) < 0.6;
  return person;
}

// Dogs. The heights and lengths are a little generous, since they are tiny
// from up here. A leg is the clearance under the body.
const dogs = [
  // Terrier, corgi and a dark lab pup.
  { coats: [0xe9e2d2, 0xb98a5a, 0x8f8a86], leg: 0.062, long: 0.155, tall: 0.072, wide: 0.076, head: 0.076, chest: 0, tail: 0.06, perk: true },
  { coats: [0xc9803f, 0xd09a5c, 0xa9602f], leg: 0.045, long: 0.195, tall: 0.082, wide: 0.088, head: 0.082, chest: 0xf0e8da, tail: 0.03, perk: true },
  { coats: [0x2a2428, 0x35302f, 0x4a3226], leg: 0.085, long: 0.19, tall: 0.085, wide: 0.084, head: 0.086, chest: 0, tail: 0.09, perk: false },
];
// Only one dog is ever out. It belongs to whoever sets off next once the last
// one has been gone for a while.
const kennel = { dog: null, count: Math.floor(Date.now() % 997), ready: null, called: false };
export const callDog = () => (kennel.called = true);

export function pedestrians(T, bank, side, crossing = false, trail, posts = []) {
  // How far the wind and the dog have set someone back or aside.
  const fresh = { behind: 0, hold: 1, want: 1, aside: 0, shift: 0, gust: 0, pet: null };
  // Promenade and bridge walkers keep to two lanes.
  const walkers = Array.from({ length: 12 }, (_, i) => {
    const lane = i % 2;
    const index = Math.floor(i / 2);
    const id = i + (side < 0 ? 40 : 0) + (crossing ? 80 : 0);
    const pace = 0.78 + 0.48 * roll(id, 20);
    return {
      id,
      x: (crossing ? (lane ? -0.13 : 0.13) : side * (7.8 + lane * 0.33)) +
        (roll(id, 21) - 0.5) * 0.08,
      start: [0, 4.6, 8.9, 12.4, 16.3, 21.5][index] + lane * 1.9 + (side < 0 ? 1.1 : 0),
      speed: (lane ? -0.43 : 0.46) * pace,
      lift: 0, ...fresh,
    };
  });
  // More people stroll the park path, in the same draw.
  if (trail)
    [2.5, 3.3, 7.4, 11.8, 12.4, 17, 21.6, 25.9].forEach((start, i) => {
      const id = 20 + i + (side < 0 ? 40 : 0);
      walkers.push({
        id, trail, start, x: i % 2 ? 0.2 : -0.2, lift: 0.645, ...fresh,
        speed: (i % 3 ? 0.33 : -0.3) * (0.75 + 0.5 * roll(id, 20)),
      });
    });
  const { boxes, begin, put, end } = crowd(T, bank, walkers.length * 26 + 36);
  const center = new T.Vector3();
  const { clamp, euclideanModulo, lerp, smoothstep } = T.MathUtils;
  const span = crossing ? 100 : 29.7;

  // The wind along this walk. The bridge walk is turned a quarter from the banks.
  const air = { x: 0, z: 0, id: 0, peak: 0 };
  const outward = -side;
  let clock = 0;

  function draw(walker, x, z, distance, scale, bright) {
    const { look, lift, gust, pet } = walker;
    const size = look.size * scale;
    const facing = Math.sign(walker.speed);
    // Lean into the wind from the feet up, more when walking against it.
    const against = Math.max(0, -air.z * facing);
    const leanX = -0.13 * gust * air.x, leanZ = -(0.06 + 0.16 * against) * gust * air.z;
    const part = (color, dx, y, dz, w, h, d, tilt = 0, turn = 0, roll = 0) => put(color, bright,
      x + (dx + leanX * y) * size, lift - 0.22 + y * size, z + (dz + leanZ * y) * size,
      w * size, h * size, d * size, tilt + leanZ, turn, roll - leanX);
    // Something that hangs from its top edge and streams downwind. It slides
    // round to the lee side, so it never blows back through its owner.
    const hang = (color, dx, y, dz, w, h, d, give, leeX, leeZ) => {
      const flap = give * gust * (1 + 0.17 * Math.sin(clock * 12 + walker.start * 5));
      const slip = smoothstep(gust, 0, 0.3);
      const sx = Math.sin(flap) * air.x, sz = Math.sin(flap) * air.z, drop = Math.cos(flap);
      part(color, lerp(dx, leeX * air.x, slip) + sx * h / 2, y - drop * h / 2,
        lerp(dz, leeZ * air.z, slip) + sz * h / 2, w, h, d, Math.atan2(-sz, drop), 0, Math.asin(sx));
    };
    const phase = distance * Math.PI / (0.24 * size) + walker.start;
    // Bring the feet together when standing still.
    const going = smoothstep(walker.hold, 0, 0.4);
    const swing = 0.47 * going * Math.sin(phase);
    const hip = 0.24 * Math.cos(swing);
    const wide = 0.146 * look.girth * look.bulk, deep = 0.107 * look.bulk;
    put(0x382c39, bright, x, lift - 0.22, z, 0.21 * size, 0.008 * size, 0.26 * size);
    // Coat or shirt, with a longer hem or quilting where it has them.
    part(look.top, 0, hip + 0.095 - look.length / 2, 0, wide, 0.21 + look.length, deep);
    if (look.quilted)
      for (const y of [0.05, 0.13]) part(0x15161d, 0, hip + y, 0, wide * 1.02, 0.01, deep * 1.03);
    if (look.skirt) hang(look.legs, 0, hip + 0.015, 0, wide * 1.25, 0.12, deep * 1.35, 0.38, 0.012, 0.012);
    else if (look.tails && gust > 0.02) {
      // The hem of an open coat lifts on the lee side.
      const out = Math.min(1, gust * 3), hem = hip - 0.01 - look.length;
      hang(look.top, 0, hem + 0.05, 0, Math.abs(air.x) * 0.02 + Math.abs(air.z) * wide * 0.96,
        0.05 + 0.075 * out, Math.abs(air.z) * 0.02 + Math.abs(air.x) * deep * 0.94, 1.05,
        wide / 2 - 0.008, deep / 2 - 0.008);
    }
    // Head, hair and whatever is on it.
    const head = hip + 0.25;
    part(look.skin, 0, head, facing * 0.006, 0.098, 0.11, 0.1);
    if (look.hood) {
      part(look.top, 0, head + 0.012, -facing * 0.022, 0.138, 0.148, 0.108);
      part(look.top, 0, head + 0.075, facing * 0.01, 0.13, 0.03, 0.13);
      if (look.fur) for (const dx of [-0.062, 0.062])
        part(0xd9c7a8, dx, head + 0.005, facing * 0.04, 0.026, 0.125, 0.03);
    } else {
      const cover = look.beanie || look.cap || look.hair;
      part(cover, 0, head + 0.05, -facing * 0.004, 0.116, 0.055, 0.114);
      if (!look.long || gust > 0.02)
        part(look.hair, 0, head + 0.02, -facing * 0.05, 0.112, 0.07, 0.03);
      if (look.long)
        hang(look.hair, 0, head + 0.055, -facing * 0.05, 0.112 - 0.06 * gust * Math.abs(air.x), 0.16, 0.03, 1.15, 0.05, 0.05);
      if (look.beanie) part(0xf0ece0, 0, head + 0.09, 0, 0.04, 0.035, 0.04);
      if (look.cap) part(look.cap, 0, head + 0.035, facing * 0.075, 0.1, 0.015, 0.06);
    }
    if (look.scarf) {
      part(look.scarf, 0, hip + 0.195, 0, wide * 0.86, 0.045, deep * 1.12);
      hang(look.scarf, 0.03, hip + 0.19, facing * deep * 0.54, 0.035, 0.12 + 0.07 * gust, 0.014, 1.5,
        wide / 2, deep * 0.54);
    }
    if (look.bag) part(look.bag, 0, hip + 0.12, -facing * (deep / 2 + 0.024), 0.1, 0.14, 0.05);
    // The umbrella changes hands when the other one has a dog.
    const hold = pet && outward > 0 ? -1 : 1;
    for (let sign = -1; sign <= 1; sign += 2) {
      const stride = sign * swing;
      const raise = Math.max(0, -sign * Math.cos(phase)) * 0.04 * going;
      const tall = 0.24 - raise, y = (hip + raise) / 2, dz = -0.12 * Math.sin(stride);
      if (look.bare) {
        // Skin below the knee, cloth above unless there is a skirt.
        const up = 0.26 * tall;
        const upper = look.skirt ? look.skin : look.legs;
        part(upper, sign * 0.04, y + up * Math.cos(stride), dz + up * Math.sin(stride),
          0.066, tall * 0.48, 0.078, stride);
        part(look.skin, sign * 0.04, y - up * Math.cos(stride), dz - up * Math.sin(stride),
          0.046, tall * 0.5, 0.054, stride);
      } else part(look.legs, sign * 0.04, y, dz, 0.059, tall, 0.072, stride);
      part(0x2a2529, sign * 0.04, y - 0.5 * tall * Math.cos(stride) + 0.012,
        dz - 0.5 * tall * Math.sin(stride) + facing * 0.012, 0.062, 0.028, 0.1);
      // The arm on the umbrella's side stays raised.
      const shoulder = sign * (wide / 2 + 0.02);
      if (look.umbrella && sign === hold) {
        part(look.top, shoulder - sign * 0.012, hip + 0.14, facing * 0.045, 0.045, 0.05, 0.11);
        continue;
      }
      // One hand goes to a hat in a gust, or holds the leash out in front.
      const hat = look.holds && sign > 0 ? smoothstep(gust, 0.28, 0.5) : 0;
      const leash = pet && sign === outward;
      if (hat || leash) {
        const turn = leash ? -facing * 0.4 + 0.25 * stride : lerp(-stride, -facing * 2.75, hat);
        const dx = shoulder - sign * 0.045 * hat, bent = 1 - 0.24 * hat;
        const along = (color, far, w, h, d) => part(color, dx, hip + 0.18 - far * bent * Math.cos(turn),
          -far * bent * Math.sin(turn), w, h * bent, d, turn);
        if (look.sleeve < 1) {
          along(look.top, 0.02, 0.045, 0.07, 0.06);
          along(look.skin, 0.105, 0.034, 0.12, 0.044);
        } else {
          along(look.top, 0.085, 0.045 * (look.bulk > 1.2 ? 1.25 : 1), 0.17, 0.058 * look.bulk);
          along(look.gloves || look.skin, 0.175, 0.036, 0.03, 0.044);
        }
        if (leash) {
          const y = hip + 0.18 - 0.175 * Math.cos(turn);
          pet.handX = x + (dx + leanX * y) * size;
          pet.handY = lift - 0.22 + y * size;
          pet.handZ = z + (leanZ * y - 0.175 * Math.sin(turn)) * size;
        }
        continue;
      }
      const reach = 0.085 * Math.sin(stride);
      const arm = 0.045 * (look.bulk > 1.2 ? 1.25 : 1);
      if (look.sleeve < 1) {
        part(look.top, shoulder, hip + 0.16, reach * 0.4, arm, 0.07, 0.06, -stride);
        part(look.skin, shoulder, hip + 0.075, reach * 1.2, 0.034, 0.12, 0.044, -stride);
      } else {
        part(look.top, shoulder, hip + 0.095, reach, arm, 0.17, 0.058 * look.bulk, -stride);
        part(look.gloves || look.skin, shoulder, hip + 0.005, reach * 1.9, 0.036, 0.03, 0.044);
      }
    }
    if (look.umbrella) {
      const dx = hold * wide / 2, dz = facing * 0.06, grip = hip + 0.14, top = head + 0.17 - grip;
      // Tip it into the wind about the hand. Once in a long while a strong
      // gust turns one inside out for a moment.
      const tip = 0.5 * gust * (1 + 0.1 * Math.sin(clock * 9 + walker.start));
      const sx = -Math.sin(tip) * air.x, sz = -Math.sin(tip) * air.z, rise = Math.cos(tip);
      const rx = Math.atan2(sz, rise), rz = -Math.asin(sx);
      const cover = (color, off, up, w, h, turn = 0) => part(color, off + sx * up, grip + rise * up,
        dz + sz * up, w, h, w, rx, turn, rz);
      let flip = 0;
      if (gust && air.peak > 0.75 && roll(walker.who * 3 + air.id, 31) < 0.05) {
        const age = wind.since(clock, crossing ? z : x);
        flip = smoothstep(age, 0.9, 1.1) * (1 - smoothstep(age, 2.1, 2.5));
      }
      cover(0x3a3a42, dx, 0.13, 0.012, 0.3);
      // Two squares an eighth of a turn apart, then a smaller crown.
      for (const turn of [0, Math.PI / 4])
        cover(look.umbrella, dx * 0.6, top + 0.085 * flip, 0.36 - 0.03 * flip, 0.028, turn);
      cover(look.umbrella, dx * 0.6, top + 0.032 + 0.018 * flip, 0.24, 0.04, Math.PI / 8);
      cover(look.umbrella, dx * 0.6, top + 0.066 - 0.056 * flip, 0.09, 0.035 + 0.02 * flip);
    }
  }

  // Pace: a head wind slows people and a tail wind hurries them along. The
  // difference is added up, so nobody jumps when the gust has gone.
  function step(walker, dt, time) {
    const facing = Math.sign(walker.speed);
    walker.gust = wind.at(time, (crossing ? walker.z : walker.at) ?? walker.x);
    const tail = air.z * facing;
    const pace = 1 + walker.gust * (0.22 * Math.max(0, tail) + 0.36 * Math.min(0, tail) - 0.08);
    walker.hold += clamp(walker.want - walker.hold, -2.5 * dt, 1.3 * dt);
    walker.want = 1;
    walker.aside += (walker.shift - walker.aside) * (1 - Math.exp(-3 * dt));
    walker.shift = 0;
    walker.behind += walker.speed * dt * (pace * walker.hold - 1);
    walker.distance = walker.speed * time + walker.behind;
    // Wrap behind the bridge and below the sill, outside the visible walk.
    const along = (crossing ? walker.start * 4 : walker.start + 3.7) + walker.distance;
    walker.z = euclideanModulo(along, span) - (crossing ? 50 : 6.7);
    walker.at = walker.x + walker.aside + (walker.trail ? walker.trail(walker.z) : 0);
    // Every trip along the walk is somebody new.
    const who = walker.id + 131 * Math.floor(along / span);
    walker.fresh = walker.who !== undefined && walker.who !== who;
    walker.who = who;
  }
  const inView = (view, x, z) => {
    center.set(x, 0.04, z).applyMatrix4(boxes.matrixWorld);
    return view.planes[0].distanceToPoint(center) >= -0.42 &&
      view.planes[1].distanceToPoint(center) >= -0.42;
  };
  function shine(walker, z, glow) {
    const lamp = 0.5 + 0.5 * Math.cos(z * Math.PI);
    if (walker.trail) return 0.6 + 1.1 * glow * lamp;
    const bright = (0.45 + 0.55 * smoothstep(Math.abs(z), 0, 3)) * (1 + glow * (1.4 + 3.6 * lamp));
    return crossing ? bright : bright * smoothstep(z, -6.7, -3.5);
  }

  function adopt(owner, eager, season, raining) {
    const id = ++kennel.count;
    const facing = Math.sign(owner.speed);
    const breed = pick(dogs, roll(id, 41));
    owner.pet = kennel.dog = {
      id, owner, eager, breed, who: owner.who, walk: walkers,
      coat: pick(breed.coats, roll(id, 42)), collar: pick(accents, roll(id, 43)),
      jacket: season === 0 && breed.perk && roll(id, 44) < 0.7 ? pick(accents, roll(id, 45)) : 0,
      glum: raining && roll(id, 46) < 0.6,
      x: owner.at + outward * 0.14, z: owner.z + facing * 0.42, vx: 0, vz: owner.speed,
      yaw: facing > 0 ? 0 : Math.PI, ran: 0, bow: 0, mode: "heel", until: 0,
      post: null, seen: null, rest: 0, stops: 0, handX: 0, handY: 0, handZ: 0,
    };
  }
  function release(time) {
    kennel.dog.owner.pet = null;
    kennel.dog = null;
    kennel.ready = time + 15 + 45 * roll(kennel.count, 40);
  }
  // Give someone the dog, or see to the one that is out on this bank.
  function mindDog(dt, time, view, season, raining) {
    kennel.ready ??= time + 5 + 30 * roll(kennel.count, 40);
    let { dog } = kennel;
    if (dog && dog.walk !== walkers) return;
    if (dog && dog.who !== dog.owner.who) release(time);
    dog = kennel.dog;
    const seen = (w) => w.z > 6 && w.z < 8.6 && inView(view, w.at, w.z);
    if (kennel.called && dog) {
      if (side > 0 && seen(dog.owner)) {
        dog.eager = true;
        kennel.called = false;
      } else release(time);
    }
    if (!kennel.dog)
      for (const walker of walkers) {
        // The outer lane only, where the lamps and trees are, and only on
        // paths that this window shows.
        if (walker.trail ? outward * walker.x <= 0 : Math.abs(walker.x) > 7.96) continue;
        // The monitor hides much of the west bank, and the lamp the far end
        // of this one.
        const called = kennel.called && side > 0 && seen(walker);
        if (!called && !(walker.fresh && time > kennel.ready &&
            inView(view, walker.x + (walker.trail ? walker.trail(4) : 0), 4))) continue;
        adopt(walker, called, season, raining);
        kennel.called = false;
        break;
      }
    if (kennel.dog) walkDog(kennel.dog, dt, time);
  }
  function walkDog(dog, dt, time) {
    const { owner, breed } = dog;
    const facing = Math.sign(owner.speed);
    let goalX = owner.at + outward * 0.14 + 0.015 * Math.sin(time * 0.9);
    let goalZ = owner.z + facing * (0.4 + 0.05 * Math.sin(time * 0.6));
    let carry = owner.speed * owner.hold, look = null;
    if (dog.mode === "heel") {
      for (const post of posts) {
        const ahead = facing * (post.z - owner.z), out = outward * (post.x - owner.at);
        if (post === dog.seen || ahead < 0.5 || ahead > 0.74 || out < 0.1 || out > 1.3) continue;
        dog.seen = post;
        const tempted = roll(dog.id * 13 + ++dog.stops, 47) < (owner.trail ? 0.6 : 0.34);
        if (post.z > -3 && dog.rest-- <= 0 && (dog.eager || tempted)) {
          dog.eager = false;
          Object.assign(dog, { mode: "sniff", post, rest: 1, until: 0 });
        }
        break;
      }
    }
    if (dog.mode !== "heel") {
      // Come up to the foot of it, shuffling round a little, while the walker
      // slows to a stop just short.
      const { post } = dog;
      const angle = Math.atan2(facing * -0.24, owner.at - post.x) + 0.3 * Math.sin(time * 0.8);
      const reach = 0.1 + breed.long / 2 + 0.05;
      goalX = post.x + reach * Math.cos(angle);
      goalZ = post.z + reach * Math.sin(angle);
      carry = 0;
      const near = Math.hypot(goalX - dog.x, goalZ - dog.z) < 0.05;
      if (near) look = Math.atan2(post.x - dog.x, post.z - dog.z);
      if (near && !dog.until) dog.until = time + 2.4 + 2.6 * roll(dog.id * 13 + dog.stops, 48);
      owner.shift = outward * Math.max(0, Math.abs(post.x - owner.at + owner.aside) - 0.62);
      if (dog.mode === "sniff") owner.want = clamp((facing * (post.z - owner.z) - 0.42) / 0.3, 0, 1);
      const apart = Math.hypot(dog.handX - dog.x, dog.handZ - dog.z);
      if (dog.until && time > dog.until) {
        // Sometimes it is not done yet, and holds on until the leash is tight.
        if (dog.mode === "sniff" && roll(dog.id * 13 + dog.stops, 49) < 0.45) dog.mode = "tug";
        else if (dog.mode === "sniff" || apart > 0.47 || time > dog.until + 3) dog.mode = "heel";
      }
      if (dog.mode === "tug") owner.want = 0.45;
    }
    // Speed eases in and out, and the body turns to follow it.
    let wantX = 3.4 * (goalX - dog.x), wantZ = 3.4 * (goalZ - dog.z) + carry;
    const over = Math.max(1, Math.hypot(wantX, wantZ) / 1.05), ease = 1 - Math.exp(-8 * dt);
    dog.vx += (wantX / over - dog.vx) * ease;
    dog.vz += (wantZ / over - dog.vz) * ease;
    dog.x += dog.vx * dt;
    dog.z += dog.vz * dt;
    const speed = dog.speed = Math.hypot(dog.vx, dog.vz);
    dog.ran += speed * dt;
    if (look === null && speed > 0.1) look = Math.atan2(dog.vx, dog.vz);
    if (look !== null)
      dog.yaw += clamp((euclideanModulo(look - dog.yaw + Math.PI, 2 * Math.PI) - Math.PI) *
        (1 - Math.exp(-6 * dt)), -7 * dt, 7 * dt);
    dog.bow += ((dog.until && dog.mode !== "heel" ? 1 : 0) - dog.bow) * (1 - Math.exp(-5 * dt));

    // People on the same line keep their distance: those behind wait in turn,
    // and the dog waits for whoever is in front. On the wider park path anyone
    // coming the other way steps aside.
    const mine = (w) => w !== owner && w.trail === owner.trail && w.x * owner.x > 0 &&
      Math.abs(w.x - owner.x) < 0.2;
    const follow = (w, lead, space) => {
      const room = facing * (lead.z - w.z) - space;
      if (room > 1.2) return;
      const allowed = Math.abs(lead.speed) * lead.hold * clamp(1 + 2 * room, 0, 1) + 1.2 * Math.max(0, room);
      w.want = Math.min(w.want, allowed / Math.abs(w.speed));
    };
    let lead = owner;
    for (;;) {
      let next = null;
      for (const w of walkers)
        if (mine(w) && w.speed * owner.speed > 0 && facing * (lead.z - w.z) > 0 &&
            (!next || facing * (w.z - next.z) > 0)) next = w;
      if (!next) break;
      follow(next, lead, 0.5);
      lead = next;
    }
    let front = null;
    for (const w of walkers) {
      if (!mine(w)) continue;
      const gap = facing * (w.z - owner.z);
      if (w.speed * owner.speed < 0) {
        if (Math.abs(gap - 0.25) < 1.7) w.shift = -outward * 0.42;
      } else if (gap > 0 && (!front || gap < facing * (front.z - owner.z))) front = w;
    }
    if (front) follow(owner, front, 0.85);
  }
  function drawDog(dog, time, glow) {
    const { breed, owner, bow, coat } = dog;
    const size = 1.12 * (owner.trail ? smoothstep(dog.z, -6.6, -5) : 1);
    const bright = shine(owner, dog.z, glow), floor = owner.lift - 0.22;
    const sin = Math.sin(dog.yaw), cos = Math.cos(dog.yaw);
    const part = (color, dx, y, dz, w, h, d, tilt = 0, turn = 0, tip = 0) => put(color, bright,
      dog.x + (dx * cos + dz * sin) * size, floor + y * size, dog.z + (dz * cos - dx * sin) * size,
      w * size, h * size, d * size, tilt, dog.yaw + turn, tip, "YXZ");
    const { leg, long, tall, wide, head } = breed;
    const phase = dog.ran * Math.PI / 0.085;
    const swing = 0.62 * smoothstep(dog.speed, 0.02, 0.25) * Math.sin(phase);
    const y = leg + tall / 2 + 0.006 * Math.abs(swing);
    part(0x382c39, 0, 0, 0, wide * 1.5, 0.008, long * 1.4);
    part(coat, 0, y, 0, wide, tall, long);
    if (breed.chest) part(breed.chest, 0, y - tall * 0.12, long * 0.36, wide * 1.04, tall * 0.8, long * 0.32);
    if (dog.jacket) part(dog.jacket, 0, y + tall * 0.1, -long * 0.04, wide * 1.14, tall * 0.96, long * 0.62);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const stride = dx * dz * swing;
      part(breed.chest || coat, dx * wide * 0.3, leg / 2, dz * long * 0.36 - leg / 2 * Math.sin(stride),
        0.026, leg * 1.1, 0.028, stride);
    }
    // The head goes down to the foot of the post, and nods as it sniffs.
    const glum = dog.glum ? 0.35 : 0;
    const nod = 0.85 * bow + glum + 0.1 * bow * Math.sin(time * 9);
    const hy = lerp(y + tall * 0.62 - 0.05 * glum, leg * 0.75 + 0.02, bow), hz = long / 2 + lerp(0.018, 0.035, bow);
    const face = (color, dx, up, on, w, h, d, tip = 0) => part(color, dx,
      hy + up * Math.cos(nod) - on * Math.sin(nod), hz + up * Math.sin(nod) + on * Math.cos(nod), w, h, d, nod, 0, tip);
    part(dog.collar, 0, lerp(y + tall * 0.42, y + tall * 0.05, bow), long / 2 - 0.004, wide * 0.72, 0.05, 0.03, 0.5);
    face(coat, 0, 0, 0, head, head * 0.86, head * 0.9);
    face(breed.chest || coat, 0, -head * 0.16, head * 0.62, head * 0.5, head * 0.42, head * 0.5);
    face(0x1d1a20, 0, -head * 0.04, head * 0.9, head * 0.24, head * 0.18, 0.012);
    const blown = 0.5 * owner.gust;
    for (const dx of [-1, 1]) {
      if (breed.perk) face(coat, dx * head * (0.34 + glum * 0.5), head * (0.58 - glum * 0.5), -head * 0.1,
        head * 0.26, head * 0.42, 0.018, -dx * (0.15 + 2.6 * glum) - blown * air.x * cos);
      else face(coat, dx * head * 0.54, -head * 0.02, -head * 0.08, 0.018, head * 0.62, head * 0.42,
        dx * (0.12 + blown * 0.8));
    }
    const wag = dog.glum ? 0.05 : 0.55, up = dog.glum ? -0.9 : 0.6;
    const turn = wag * Math.sin(time * (bow > 0.5 ? 9 : 14)), tail = breed.tail / 2;
    part(coat, -Math.sin(turn) * tail, y + tall * 0.32 + tail * Math.sin(up),
      -long / 2 - tail * Math.cos(up) * Math.cos(turn), 0.022, 0.024, breed.tail, up, turn);

    // The leash sags by however much of it is spare.
    const neck = long / 2 + 0.005;
    const toX = dog.x + neck * sin * size, toZ = dog.z + neck * cos * size;
    const toY = floor + lerp(y + tall * 0.6, y + tall * 0.2, bow) * size;
    const dx = toX - dog.handX, dy = toY - dog.handY, dz = toZ - dog.handZ;
    const sag = 0.42 * Math.sqrt(Math.max(0, 0.52 ** 2 - dx * dx - dy * dy - dz * dz));
    let ax = dog.handX, ay = dog.handY, az = dog.handZ;
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      const bx = dog.handX + dx * t, bz = dog.handZ + dz * t;
      const by = Math.max(floor + 0.012, dog.handY + dy * t - 4 * sag * t * (1 - t));
      const run = Math.hypot(bx - ax, by - ay, bz - az) || 1;
      put(dog.collar, bright * 0.85, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 0.011, run + 0.006, 0.011,
        Math.atan2((bz - az) / run, (by - ay) / run), 0, -Math.asin((bx - ax) / run));
      ax = bx; ay = by; az = bz;
    }
  }
  // In autumn a gust picks a few leaves up off the grass, tumbles them along
  // and sets them down again.
  function flurry(time, glow) {
    for (let i = 0; i < 16; i++) {
      const r = (trait) => roll(air.id * 31 + i + (side < 0 ? 15 : 0), trait);
      const x = side * (8.9 + 4.5 * r(51)), z = -1 + 13 * r(52);
      const u = (wind.since(time, x) - 0.35 - 1.1 * r(53)) / (1.7 + 1.1 * r(54));
      if (u <= 0 || u >= 1) continue;
      const far = (1.1 + 1.6 * r(55)) * air.peak * u * (0.5 + 0.5 * u);
      const size = (0.065 + 0.04 * r(56)) * Math.min(1, u * 7, (1 - u) * 5);
      put(pick([0xd56a26, 0xb23a25, 0xe3a031], r(57)), 0.75 + 0.5 * glow, x + air.x * far,
        0.43 + (0.3 + 0.75 * r(58)) * Math.sin(Math.PI * u) * (1 + 0.15 * Math.sin(u * 17)), z + air.z * far + 0.12 * Math.sin(u * 8 + i),
        size, 0.01, size * 0.8, u * (5 + 6 * r(59)), u * 7, i);
    }
  }

  let before = null;
  return (time, glow, view, { season, raining, wearGreen }) => {
    const dt = before === null ? 0 : clamp(time - before, 0, 0.1);
    before = clock = time;
    const { id, x, z, peak } = wind.direction;
    air.id = id;
    air.peak = peak;
    air.x = crossing ? -z : x;
    air.z = crossing ? x : z;
    for (const walker of walkers) step(walker, dt, time);
    if (!crossing) mindDog(dt, time, view, season, raining);
    begin();
    for (const walker of walkers) {
      const { at, z, who, pet } = walker;
      // Someone just out of view may still have a dog in it.
      if (!inView(view, at, z) && !(pet && inView(view, pet.x, pet.z))) continue;
      const key = who + "," + season + "," + raining + "," + wearGreen;
      if (walker.key !== key) {
        walker.key = key;
        walker.look = dress(who, season, raining, wearGreen);
      }
      // Grow in at the far end instead of appearing.
      const scale = walker.trail ? smoothstep(z, -6.6, -5) : 1;
      if (!scale) continue;
      draw(walker, at, z, walker.distance, scale, shine(walker, z, glow));
      if (pet) drawDog(pet, time, glow);
    }
    if (trail && season === 3) flurry(time, glow);
    end();
  };
}
