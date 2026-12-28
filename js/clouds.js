// The clouds. Each is cut from flat facets onto a small canvas of its own and
// slides across the sky, so moving them repaints nothing. One that leaves comes
// back round as a different cloud. weather.js gives them their colors.
const clouds = (() => {
  const layer = document.querySelector("#clouds");
  const rand = (low = 0, high = 1) => low + Math.random() * (high - low);
  const lerp = (a, b, t) => a + (b - a) * t;
  let list = [], look = null, made = "", heading = 1, scale = 1;

  // What a cloud is made of, in a box 1 wide. Lumps are [x, height, radius,
  // turn], and strips are long thin wedges.
  function shape(kind) {
    if (kind === "wisp")
      return { tall: 0.13, strips: Array.from({ length: 2 + Math.floor(rand(0, 3)) }, (_, i) => {
        const long = rand(0.4, 0.75);
        return [rand(0, 1 - long), 0.02 + i * 0.032, long, rand(0.012, 0.024)];
      }) };
    const bank = kind === "bank", count = bank ? 7 : 3 + Math.floor(rand(0, 3));
    const peak = rand(0.3, 0.7), tall = bank ? 0.2 : rand(0.3, 0.42);
    const lumps = Array.from({ length: count }, (_, i) => {
      const at = (i + 0.5) / count;
      // Highest somewhere off the middle, and low at both ends.
      const rise = Math.max(0, 1 - Math.abs(at - peak) / (at < peak ? peak : 1 - peak));
      const r = (bank ? 0.075 : 0.36 / count) + tall * (bank ? 0.3 : 0.42) * rise * rand(0.7, 1);
      return [0.1 + 0.8 * at + rand(-0.02, 0.02), rise * tall * rand(0.2, 0.42), r, rand(0, 6)];
    });
    return { tall, lumps };
  }
  function draw(cloud) {
    const { canvas, form, size, kind } = cloud, density = Math.min(devicePixelRatio * 1.5, 2.5);
    const tall = (form.tall + 0.04) * size;
    canvas.width = Math.ceil(size * density);
    canvas.height = Math.ceil(tall * density);
    canvas.style.width = size + "px";
    canvas.style.height = tall + "px";
    cloud.tall = tall;
    const c = canvas.getContext("2d");
    c.scale(size * density, size * density);
    const poly = (color, points) => {
      c.fillStyle = color;
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.fill();
    };
    if (form.strips) {
      for (const [x, y, long, h] of form.strips)
        poly(look.light, [[x, y + h], [x + long * 0.3, y], [x + long, y + h * 0.8], [x + long * 0.45, y + h * 1.7]]);
      return;
    }
    // Flat along the bottom, with a thin edge that runs past the lumps.
    const base = form.tall + 0.02;
    c.save();
    c.beginPath();
    c.rect(0, 0, 1, base);
    c.clip();
    // Three passes of the same lumps: shade, body, and the side to the sun.
    for (const [color, part, up, over] of [
      [look.dark, 1, 0, 0], [look.mid, 0.9, 0.16, 0.05], [look.light, 0.62, 0.36, 0.16],
    ]) for (const [x, y, r, turn] of form.lumps)
      poly(color, Array.from({ length: 7 }, (_, i) => {
        const a = turn + (i / 7) * 2 * Math.PI;
        return [x + (Math.cos(a) * part + over * look.sun) * r * 1.12, base - y - (up + Math.sin(a) * part) * r];
      }));
    c.restore();
    const [first, last] = [form.lumps[0], form.lumps.at(-1)];
    poly(look.dark, [[first[0] - first[2] * 1.5, base], [first[0], base - 0.018],
      [last[0], base - 0.018], [last[0] + last[2] * 1.5, base], [0.5, base + 0.014]]);
  }
  // Large ones pass high and quickly. Small ones are far off, low and slow.
  function form(cloud, x) {
    const roll = Math.random(), { grey } = look;
    const kind = roll < (grey ? 0.15 : 0.36) ? "wisp" : roll < (grey ? 0.65 : 0.52) ? "bank" : "puff";
    const near = cloud.near = rand();
    Object.assign(cloud, { kind, form: shape(kind) });
    cloud.size = scale * (kind === "wisp" ? rand(210, 400) : kind === "bank" ? lerp(190, 430, near) : lerp(90, 265, near));
    cloud.speed = scale * (kind === "wisp" ? rand(1.6, 2.6) : lerp(2.2, 6.5, near));
    cloud.y = innerHeight * (kind === "wisp" ? rand(0.015, 0.19) : lerp(0.2, 0.025, near) + rand(-0.02, 0.035));
    cloud.x = x ?? (heading > 0 ? -cloud.size - rand(0, 160) : innerWidth + rand(0, 160));
    cloud.canvas.style.opacity = kind === "wisp" ? look.thin : look.thick;
    draw(cloud);
    put(cloud);
  }
  function put({ canvas, x, y }) {
    canvas.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }
  return {
    // colors: light, mid and dark. grey: overcast. sun: which side is lit.
    paint(next) {
      look = next;
      const key = [innerWidth, innerHeight, look.grey].join();
      if (key === made) {
        for (const cloud of list) {
          cloud.canvas.style.opacity = cloud.kind === "wisp" ? look.thin : look.thick;
          draw(cloud);
        }
        return;
      }
      made = key;
      heading = wind.prevailing;
      scale = Math.max(0.5, Math.min(1.7, Math.min(innerWidth, innerHeight * 1.6) / 1280));
      const count = Math.round((look.grey ? 7 : 4) + 2.4 * innerWidth / innerHeight);
      layer.replaceChildren();
      list = Array.from({ length: count }, (_, i) => {
        const cloud = { canvas: document.createElement("canvas") };
        // Spread out to begin with, at uneven gaps.
        form(cloud, ((i + rand(0.05, 0.95)) / count) * (innerWidth + 200 * scale) - 200 * scale);
        return cloud;
      });
      // The far ones go behind.
      layer.append(...[...list].sort((a, b) => a.near - b.near).map(({ canvas }) => canvas));
    },
    // A whole new sky.
    renew() {
      made = "";
      this.paint(look);
    },
    drift(dt) {
      const pace = heading * dt * (1 + 0.8 * wind.strength);
      for (const cloud of list) {
        cloud.x += cloud.speed * pace;
        if (heading > 0 ? cloud.x > innerWidth : cloud.x < -cloud.size) form(cloud);
        else put(cloud);
      }
    },
    // How much of the sky shows at a point. Stars are drawn over the clouds, so
    // they have to know when to hide.
    clear(x, y) {
      for (const cloud of list) {
        if (cloud.kind === "wisp") continue;
        const dx = (x - cloud.x) / cloud.size - 0.5, dy = (y - cloud.y) / cloud.tall - 0.6;
        if (dx * dx * 4.6 + dy * dy * 3.4 < 1) return 0;
      }
      return 1;
    },
    layer,
  };
})();
