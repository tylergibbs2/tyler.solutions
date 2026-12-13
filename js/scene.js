// Back to front. Each rectangle is [left, top, width, height] in art pixels.
// A shared name links an image, its optional button and any light or steam.
const officeLayers = (() => {
  const layouts = {
    desktop: {
      size: [1672, 941],
      rail: 411,
      carHeight: 75,
      sun: [957, 328, 35],
      crossbar: 265,
      landmarks: {
        tower: [506, 219, 112, 204],
        hancock: [1345, 241, 119, 180],
        river: [907, 588, 322, 85],
      },
      rects: {
        city: [114, 85, 1446, 553],
        room: [0, 0, 1672, 941],
        frame: [114, 85, 1446, 553],
        desk: [0, 735, 1672, 206],
        ivy: [1585, 0, 81, 302],
        plantLeft: [-93, 298, 234, 373],
        shelf: [25, 571, 198, 150],
        plantRight: [1493, 330, 252, 351],
        books: [123, 704, 168, 98],
        lamp: [1306, 539, 193, 242],
        stationery: [1260, 690, 132, 99],
        pencils: [1223, 698, 45, 71],
        monitor: [280, 520, 332, 254],
        keyboard: [538, 737, 285, 60],
        nameplate: [875, 712, 210, 43],
        journal: [888, 753, 251, 74],
        coffee: [1102, 690, 86, 78],
        vineLeft: [-30, 648, 173, 258],
        vineRight: [1518, 646, 184, 275],
        chair: [474, 818, 569, 123],
        pass: [338, 776, 127, 40],
      },
    },
    mobile: {
      size: [910, 1728],
      rail: 867,
      carHeight: 62,
      sun: [512, 765, 29],
      crossbar: 714,
      landmarks: {
        tower: [255, 684, 100, 198],
        hancock: [760, 695, 100, 175],
        river: [465, 1067, 232, 129],
      },
      rects: {
        city: [60, 507, 790, 631],
        room: [0, 0, 910, 1728],
        frame: [60, 507, 790, 631],
        desk: [0, 1227, 910, 305],
        ivy: [855, 420, 53, 208],
        plantLeft: [-82, 910, 164, 270],
        shelf: [13, 1102, 113, 111],
        plantRight: [810, 937, 189, 267],
        books: [63, 1211, 98, 70],
        lamp: [706, 1084, 130, 179],
        stationery: [678, 1200, 86, 74],
        pencils: [652, 1187, 27, 69],
        monitor: [120, 1073, 222, 184],
        keyboard: [276, 1235, 167, 46],
        nameplate: [398, 1196, 196, 42],
        journal: [463, 1245, 159, 57],
        coffee: [602, 1195, 57, 58],
        vineLeft: [-41, 1174, 115, 171],
        vineRight: [837, 1170, 117, 178],
        chair: [252, 1306, 366, 389],
        pass: [162, 1249, 110, 36],
      },
    },
  };
  const shared = {
    nameplate: "nameplate",
    ivy: "ivy",
    books: "books",
    plantLeft: "plantLeft",
    plantRight: "plantRight",
    vineLeft: "vine",
    vineRight: "vine",
    shelf: "shelf",
  };
  const media = matchMedia("(max-aspect-ratio:13/10)");
  const scene = document.querySelector("#scene");
  const lighting = scene.querySelector("#motion-layer");
  const layers = new Map();
  let active;
  function place(el, [x, y, w, h]) {
    const [width, height] = active.size;
    Object.assign(el.style, {
      left: (x / width) * 100 + "%",
      top: (y / height) * 100 + "%",
      width: (w / width) * 100 + "%",
      height: (h / height) * 100 + "%",
    });
  }
  function layout() {
    const key = media.matches ? "mobile" : "desktop";
    active = layouts[key];
    for (const [name, rect] of Object.entries(active.rects)) {
      if (name === "city") continue;
      let sprite = layers.get(name);
      if (!sprite) {
        const image = new Image();
        image.alt = "";
        sprite = image;
        if (name === "nameplate") {
          sprite = document.createElement("div");
          sprite.append(image);
        }
        sprite.className = "sprite";
        sprite.dataset.layer = name;
        layers.set(name, sprite);
        scene.insertBefore(sprite, lighting);
      }
      const src = name === "pass" ? "img/pass.webp" : path(name);
      const image = sprite.firstElementChild || sprite;
      if (image.getAttribute("src") !== src) image.src = src;
      place(sprite, rect);
      const button = scene.querySelector(".spot." + name);
      if (button) {
        const [x, y, w, h] = rect;
        place(button, [x + w / 2, y + h / 2, w, h]);
      }
    }
    for (const button of scene.querySelectorAll(".secret")) {
      const name = button.dataset.effect;
      place(button, active.landmarks[name]);
    }
    const [x, y, w] = active.rects.coffee;
    const message = scene.querySelector("#break");
    message.style.left = ((x + w / 2) / active.size[0]) * 100 + "%";
    message.style.top =
      ((y + active.rects.coffee[3] * 0.84) / active.size[1]) * 100 + "%";
    lighting.before(message, layers.get("coffee"));
  }
  function path(name) {
    if (shared[name]) return "img/scene/shared/" + shared[name] + ".webp";
    return (
      "img/scene/" +
      (media.matches ? "mobile" : "desktop") +
      "/" +
      name +
      ".webp"
    );
  }
  function point(name, u, v) {
    const [x, y, w, h] = active.rects[name];
    return [x + w * u, y + h * v];
  }
  layout();
  media.addEventListener("change", layout);
  function move(name, x, y) {
    const rect = active.rects[name];
    if (!layers.has(name) || !Number.isFinite(x) || !Number.isFinite(y))
      throw new Error("Expected a sprite name and numeric coordinates");
    rect[0] = x;
    rect[1] = y;
    layout();
    document.dispatchEvent(new Event("scenechange"));
  }
  return {
    path,
    point,
    move,
    get layout() {
      return active;
    },
  };
})();
