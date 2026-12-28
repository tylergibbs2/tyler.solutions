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
    put(color, bright, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      if (count === capacity) return;
      pose.position.set(x, y, z);
      pose.rotation.set(rx, ry, rz);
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
  const { boxes, begin, put, end } = crowd(T, city, 420);
  boxes.position.y = 1.73;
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
  function draw(c, dir, glow, snowing) {
    const x = c.at * dir, z = dir * 0.45;
    if (Math.abs(x) > 40) return;
    const lit = 1.08 + 0.75 * glow;
    const lamp = 1 + 3.2 * glow;
    const part = (color, dx, y, w, h, d, dz = 0, bright = lit, rz = 0) =>
      put(color, bright, x + dx * dir, y, z + dz, w, h, d, 0, 0, rz * dir);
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
      part(glassDark, -0.12, 0.47, 1.02, 0.18, 0.53);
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
      part(black, 1.5, 0.17, 0.06, 0.08, 0.64);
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
    part(0xffecb0, half - 0.02, nose, 0.05, 0.07, 0.1, 0.2, lamp);
    part(c.braking > 0 ? 0xff3b28 : 0x9e2a24, 0.02 - half, nose, 0.05, 0.07, 0.1, 0.2,
      c.braking > 0 ? 1.5 + 2.5 * glow : 1 + 1.4 * glow);
    if (snowing && c.snowy) part(0xf1f5ff, -0.1, top + 0.02, half * 1.05, 0.045, 0.46);
  }
  let before = null;
  return (time, glow, { season }) => {
    const dt = before === null ? 0 : Math.max(0, Math.min(0.1, time - before));
    before = time;
    begin();
    for (const lane of lanes) {
      if (dt) drive(lane, dt, time);
      for (const c of lane.cars) draw(c, lane.dir, glow, season === 0);
    }
    end();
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
function dress(id, season, raining) {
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
  return person;
}

export function pedestrians(T, bank, side, crossing = false, trail) {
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
      lift: 0,
    };
  });
  // More people stroll the park path, in the same draw.
  if (trail)
    [2.5, 3.3, 7.4, 11.8, 12.4, 17, 21.6, 25.9].forEach((start, i) => {
      const id = 20 + i + (side < 0 ? 40 : 0);
      walkers.push({
        id, trail, start, x: i % 2 ? 0.2 : -0.2, lift: 0.645,
        speed: (i % 3 ? 0.33 : -0.3) * (0.75 + 0.5 * roll(id, 20)),
      });
    });
  const { boxes, begin, put, end } = crowd(T, bank, walkers.length * 24);
  const center = new T.Vector3();
  const { euclideanModulo, smoothstep } = T.MathUtils;
  const span = crossing ? 100 : 29.7;

  function draw(walker, x, z, distance, scale, bright) {
    const { look, lift } = walker;
    const size = look.size * scale;
    const facing = Math.sign(walker.speed);
    const part = (color, dx, y, dz, w, h, d, tilt = 0, turn = 0) => put(color, bright,
      x + dx * size, lift - 0.22 + y * size, z + dz * size, w * size, h * size, d * size, tilt, turn);
    const phase = distance * Math.PI / (0.24 * size) + walker.start;
    const swing = 0.47 * Math.sin(phase);
    const hip = 0.24 * Math.cos(swing);
    const wide = 0.146 * look.girth * look.bulk, deep = 0.107 * look.bulk;
    part(0x382c39, 0, 0, 0, 0.21, 0.008, 0.26);
    // Coat or shirt, with a longer hem or quilting where it has them.
    part(look.top, 0, hip + 0.095 - look.length / 2, 0, wide, 0.21 + look.length, deep);
    if (look.quilted)
      for (const y of [0.05, 0.13]) part(0x15161d, 0, hip + y, 0, wide * 1.02, 0.01, deep * 1.03);
    if (look.skirt) part(look.legs, 0, hip - 0.045, 0, wide * 1.25, 0.12, deep * 1.35);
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
      part(look.hair, 0, head + (look.long ? -0.025 : 0.02), -facing * 0.05,
        0.112, look.long ? 0.16 : 0.07, 0.03);
      if (look.beanie) part(0xf0ece0, 0, head + 0.09, 0, 0.04, 0.035, 0.04);
      if (look.cap) part(look.cap, 0, head + 0.035, facing * 0.075, 0.1, 0.015, 0.06);
    }
    if (look.scarf) {
      part(look.scarf, 0, hip + 0.195, 0, wide * 0.86, 0.045, deep * 1.12);
      part(look.scarf, 0.03, hip + 0.13, facing * deep * 0.54, 0.035, 0.12, 0.014);
    }
    if (look.bag) part(look.bag, 0, hip + 0.12, -facing * (deep / 2 + 0.024), 0.1, 0.14, 0.05);
    for (let sign = -1; sign <= 1; sign += 2) {
      const stride = sign * swing;
      const raise = Math.max(0, -sign * Math.cos(phase)) * 0.04;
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
      if (look.umbrella && sign > 0) {
        part(look.top, shoulder - 0.012, hip + 0.14, facing * 0.045, 0.045, 0.05, 0.11);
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
      const dx = wide / 2, dz = facing * 0.06, y = head + 0.17;
      part(0x3a3a42, dx, hip + 0.27, dz, 0.012, 0.3, 0.012);
      // Two squares an eighth of a turn apart, then a smaller crown.
      for (const turn of [0, Math.PI / 4])
        part(look.umbrella, dx * 0.6, y, dz, 0.36, 0.028, 0.36, 0, turn);
      part(look.umbrella, dx * 0.6, y + 0.032, dz, 0.24, 0.04, 0.24, 0, Math.PI / 8);
      part(look.umbrella, dx * 0.6, y + 0.066, dz, 0.09, 0.035, 0.09);
    }
  }

  return (time, glow, view, { season, raining }) => {
    begin();
    for (const walker of walkers) {
      const distance = walker.speed * time;
      // Wrap behind the bridge and below the sill, outside the visible walk.
      const along = (crossing ? walker.start * 4 : walker.start + 3.7) + distance;
      const z = euclideanModulo(along, span) - (crossing ? 50 : 6.7);
      let x = walker.x, scale = 1;
      if (walker.trail) {
        x += walker.trail(z);
        // Grow in at the far end instead of appearing.
        scale = smoothstep(z, -6.6, -5);
      }
      center.set(x, 0.04, z).applyMatrix4(boxes.matrixWorld);
      if (view.planes[0].distanceToPoint(center) < -0.42 ||
          view.planes[1].distanceToPoint(center) < -0.42) continue;
      // Every trip along the walk is somebody new.
      const who = walker.id + 131 * Math.floor(along / span);
      const key = who + "," + season + "," + raining;
      if (walker.key !== key) {
        walker.key = key;
        walker.look = dress(who, season, raining);
      }
      const lamp = 0.5 + 0.5 * Math.cos(z * Math.PI);
      let bright = 0.45 + 0.55 * smoothstep(Math.abs(z), 0, 3);
      bright *= 1 + glow * (1.4 + 3.6 * lamp);
      if (walker.trail) bright = 0.6 + 1.1 * glow * lamp;
      else if (!crossing) bright *= smoothstep(z, -6.7, -3.5);
      draw(walker, x, z, distance, scale, bright);
    }
    end();
  };
}
