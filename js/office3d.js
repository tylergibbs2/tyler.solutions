import { chicagoDog } from "./chicagoDog.js?v=1";
import { buildRiver } from "./river.js?v=19";
import { buildClassics } from "./skyline.js?v=1";
import { buildLights } from "./lights.js?v=1";
import { buildNightlife, chance } from "./nightlife.js?v=1";
import {
  paintNotes, paintPage, paintPolaroid, paintScraps, paintTab, scraps, shadeUnder,
} from "./notebook.js?v=5";
import {
  buildCake, buildChocolates, buildDeskDuck, buildDuck, buildEyes, buildFireworks, buildFlags, buildFlute,
  buildHat, buildLanterns, buildMenorah, buildNote, buildPie, buildPiPie, buildPumpkin, buildShip, buildSword, buildTangerines, buildTree, gather,
} from "./holidays.js?v=11";
import { backdrops, rainWindows } from "./backdrops.js?v=2";
import { buildCat } from "./cat.js?v=5";
import { buildFrog } from "./frog.js?v=3";
import { buildPigeon } from "./pigeon.js?v=4";
import { createGame, FILLER, FLASH } from "./tetris.js?v=1";
import { buildIce } from "./ice.js?v=1";
import { liveries, paintGlow, paintLivery } from "./liveries.js?v=4";
import * as T from "./three/three.module.min.js";
let sceneBuilt = false;
await officeLoading.stage(0);
let renderer;
try {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
} catch (error) {
  officeLoading.dismiss();
  throw error;
}
scene.append(renderer.domElement);
const world = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.1, 120);
cam.position.set(0, 3, 7);
cam.rotation.x = -0.155;
const group = (parent = world, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
// Ways to bring on the rare events right away, by name, for the control panel.
const cues = {};
const city = group(),
  room = group();
// The desk and everything on it, which drops out of the way of the window.
const table = group(room);
const cube = new T.BoxGeometry(),
  materials = new Map();
function mesh(parent, geo, m, x, y, z) {
  if (!m.isMaterial) {
    if (!materials.has(m))
      materials.set(
        m,
        fixed(new T.MeshLambertMaterial({ color: m, flatShading: true })),
      );
    m = materials.get(m);
  }
  const o = new T.Mesh(geo, m);
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
function box(g, m, x, y, z, w, h, d) {
  const o = mesh(g, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function cyl(g, m, x, y, z, r, b, h, n = 10) {
  return mesh(g, new T.CylinderGeometry(r, b, h, n), m, x, y, z);
}
const basic = (color) => new T.MeshBasicMaterial({ color });
let seed = 12;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function texture(w, h, draw, lit = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  return lit
    ? new T.MeshLambertMaterial({ map })
    : new T.MeshBasicMaterial({ map });
}
// Materials whose color never changes. Merging moves the color into the
// vertices so that they can share a draw call.
const fixedColors = new Set();
const fixed = (material) => {
  fixedColors.add(material);
  return material;
};
const tinted = new Map();
function tintedMaterial(source, outdoors) {
  // Snow only settles outside, so the room keeps its own copy.
  const snowy = outdoors && source.isMeshLambertMaterial;
  const key = [source.type, source.flatShading, source.side, snowy].join();
  if (!tinted.has(key)) {
    const material = new source.constructor({
      vertexColors: true,
      ...(source.isMeshLambertMaterial && { flatShading: source.flatShading }),
      side: source.side,
    });
    tinted.set(key, snowy ? dust(material) : material);
  }
  return tinted.get(key);
}
// Break up flat outdoor surfaces, then whiten the upward ones in winter. This
// works in the existing draws, using the baked position and normal.
const snowCover = { value: 0 };
// The shadows of clouds passing over: how far along they are, and how deep.
const cloudShade = { value: new T.Vector3() };
function dust(material) {
  const compile = material.onBeforeCompile;
  const key = "snow-" + material.customProgramCacheKey();
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, target) => {
    compile.call(material, shader, target);
    shader.uniforms.snowCover = snowCover;
    shader.uniforms.cloudShade = cloudShade;
    shader.vertexShader = "varying vec3 snowAt; varying float snowUp;\n" +
      shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nsnowAt = position; snowUp = normal.y;");
    shader.fragmentShader =
      `uniform float snowCover; uniform vec3 cloudShade; varying vec3 snowAt; varying float snowUp;
      float speck(vec2 p) {
        return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 437.58);
      }
      float drift(vec2 p) {
        vec2 f = fract(p);
        f *= f * (3.0 - 2.0 * f);
        return mix(mix(speck(p), speck(p + vec2(1, 0)), f.x),
          mix(speck(p + vec2(0, 1)), speck(p + vec2(1, 1)), f.x), f.y);
      }
      ` +
      shader.fragmentShader.replace("#include <alphatest_fragment>", `
        float flake = speck(snowAt.xz * 7.0);
        // Broad worn patches with a finer fleck over them.
        float worn = drift(snowAt.xz * 0.75) + 0.5 * drift(snowAt.xz * 2.1 + 9.0) - 0.75;
        float fleck = speck(snowAt.xz * 11.0) - 0.5;
        float vary = 0.27 * worn + 0.15 * fleck;
        // The lower walk is laid in staggered slabs.
        if (snowAt.y > -0.27 && snowAt.y < -0.2) {
          vec2 slab = vec2(snowAt.x * 2.1, snowAt.z * 1.5);
          slab.y += 0.5 * mod(floor(slab.x), 2.0);
          vec2 edge = abs(fract(slab) - 0.5);
          vary = 0.2 * (speck(slab) - 0.5) + 0.05 * fleck
            - 0.16 * step(0.46, max(edge.x, edge.y));
        }
        diffuseColor.rgb *= 1.0 + smoothstep(0.3, 0.55, snowUp) * vary * vec3(1.0, 0.9, 0.7);
        // The bridge keeps the paving beneath it clear.
        float open = max(step(1.2, snowAt.y), smoothstep(1.7, 2.6, abs(snowAt.z)));
        float settled = snowCover * open * smoothstep(0.42, 0.78, snowUp) * (flake > 0.88 ? 0.6 : 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb,
          mix(vec3(0.68, 0.76, 0.9), vec3(0.88, 0.92, 1.0), flake), settled);
        // A little sheen keeps the snow readable at night.
        totalEmissiveRadiance += settled * vec3(0.05, 0.062, 0.1);
        diffuseColor.rgb *= 1.0 - cloudShade.z * smoothstep(0.5, 0.66, drift(snowAt.xz * 0.11 - cloudShade.xy));
        #include <alphatest_fragment>`);
  };
  return material;
}
// A material slot is constant across each triangle in a merged mesh.
const materialSlots = new WeakMap();
function shareMaterials(sources, material) {
  sources.forEach((source, slot) => materialSlots.set(source, { material, slot }));
  return material;
}

// Keep independently lit colors in a small palette instead of making
// separate meshes for each color on both banks and both bridge leaves.
function riverPalette(sources, options, blown) {
  const material = shareMaterials(sources, new sources[0].constructor(options));
  const colors = sources.map((m) => m.color);
  const emissions = sources.map(() => new T.Color());
  material.customProgramCacheKey = () => "river-" + sources.length;
  // The fraction of a slot varies its color, so parts can differ slightly.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.paint = { value: colors };
    shader.uniforms.glow = { value: emissions };
    if (blown) Object.assign(shader.uniforms, wind.uniforms);
    shader.vertexShader =
      "attribute float slot; flat out int paintId; flat out float tone;\n" +
      (blown ? wind.vertexPars : "") +
      shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\npaintId = int(slot);" +
        "tone = fract(slot) > 0.0 ? fract(slot) * 2.0 - 1.0 : 0.0;" +
        (blown ? "transformed.xz += bend(position, 0.4);" : ""));
    shader.fragmentShader =
      "flat in int paintId; flat in float tone; uniform vec3 paint[" + sources.length + "];" +
      "uniform vec3 glow[" + sources.length + "];\n" +
      shader.fragmentShader.replace("#include <color_fragment>",
        "diffuseColor.rgb = paint[paintId] * (1.0 + tone * vec3(0.38, 0.2, -0.1));" +
        // Leaves get a loose dapple of lighter and darker clusters.
        (options?.flatShading ? "if (paintId < 4 || paintId == 8) diffuseColor.rgb *= " +
          "0.9 + 0.2 * speck(snowAt.xy * 5.0 + floor(snowAt.z * 5.0));" : ""))
        .replace("vec3 totalEmissiveRadiance = emissive;",
          "vec3 totalEmissiveRadiance = glow[paintId];");
  };
  if (!material.isMeshLambertMaterial) return;
  dust(material);
  return () => {
    sources.forEach((m, i) =>
      emissions[i].copy(m.emissive).multiplyScalar(m.emissiveIntensity));
  };
}

// Bake the meshes under a group into one per material. Anything that moves,
// hides or is measured on its own belongs in keep, or in a group that was
// merged earlier. Groups stay in place since buttons are aligned to them.
function merge(root, keep = []) {
  let outdoors = false;
  for (let o = root; o; o = o.parent) outdoors ||= o === city;
  const batches = new Map();
  (function collect(parent, transform) {
    for (const o of [...parent.children]) {
      if (o.userData.merged || o.isInstancedMesh || keep.includes(o)) continue;
      o.updateMatrix();
      const matrix = transform.clone().multiply(o.matrix);
      collect(o, matrix);
      if (!o.isMesh) continue;
      const tint = fixedColors.has(o.material);
      const shared = materialSlots.get(o.material);
      const material = shared?.material ??
        (tint ? tintedMaterial(o.material, outdoors) : o.material);
      const { castShadow, receiveShadow, renderOrder } = o;
      const key = [material.uuid, castShadow, receiveShadow, renderOrder].join();
      if (!batches.has(key))
        batches.set(key, {
          material, tint, parts: [],
          flags: { castShadow, receiveShadow, renderOrder },
        });
      batches.get(key).parts.push({
        geometry: o.geometry, matrix, color: o.material.color,
        slot: shared && shared.slot + (o.userData.tone ?? 0),
        sway: o.userData.sway,
      });
      parent.remove(o);
    }
  })(root, new T.Matrix4());
  for (const { material, tint, parts, flags } of batches.values()) {
    // Preserve the original material order for coplanar details.
    if (parts[0].slot !== undefined) parts.sort((a, b) => Math.floor(a.slot) - Math.floor(b.slot));
    const o = new T.Mesh(bake(parts, tint), material);
    // The transform is baked into vertex positions. Only the parent moves.
    o.matrixAutoUpdate = false;
    root.add(Object.assign(o, flags));
  }
  root.userData.merged = true;
}
function bake(parts, tint) {
  const positions = [], normals = [], uvs = [], colors = [], indices = [], ids = [];
  // Only what the wind can move carries a sway. See wind.js.
  const swaying = parts.some((part) => part.sway), sways = [], still = [0, 0];
  const v = new T.Vector3(), normalMatrix = new T.Matrix3();
  for (const { geometry, matrix, color, slot, sway } of parts) {
    const { position, normal, uv } = geometry.attributes;
    const base = positions.length / 3;
    normalMatrix.getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      normals.push(v.x, v.y, v.z);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      if (slot !== undefined) ids.push(slot);
      if (swaying) sways.push(...(sway ?? still));
      if (tint) colors.push(color.r, color.g, color.b);
    }
    const { index } = geometry;
    const count = index ? index.count : position.count;
    const at = (i) => base + (index ? index.getX(i) : i);
    // A mirrored part turns inside out unless its winding is reversed.
    const mirrored = matrix.determinant() < 0;
    for (let i = 0; i < count; i += 3)
      indices.push(at(i), at(i + (mirrored ? 2 : 1)), at(i + (mirrored ? 1 : 2)));
  }
  const geometry = new T.BufferGeometry();
  const attribute = (name, values, size) =>
    geometry.setAttribute(name, new T.Float32BufferAttribute(values, size));
  attribute("position", positions, 3);
  attribute("normal", normals, 3);
  attribute("uv", uvs, 2);
  if (tint) attribute("color", colors, 3);
  if (ids.length) attribute("slot", ids, 1);
  if (swaying) attribute("sway", sways, 2);
  geometry.setIndex(indices);
  return geometry;
}
function panel(g, m, x, y, z, w, h) {
  const o = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z);
  return o;
}
function grain(base, wood = false) {
  return texture(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 24000; i++) {
        c.fillStyle = random() > 0.5 ? "#ffcd8b14" : "#270f2025";
        c.fillRect(random() * 256, random() * 256, wood ? random() * 32 : 2, 1);
      }
    },
    true,
  );
}

// A layered atlas keeps each grain's original UVs, clamp and mip chain.
function packGrains(grains) {
  const size = grains[0].map.image.width;
  const pixels = new Uint8Array(size * size * 4 * grains.length);
  grains.forEach(({ map }, layer) => {
    // Canvas textures flip vertically on upload. Array layers need flipped rows.
    const raw = map.image.getContext("2d").getImageData(0, 0, size, size).data;
    for (let row = 0; row < size; row++) {
      const offset = row * size * 4;
      pixels.set(raw.subarray(offset, offset + size * 4),
        ((layer + 1) * size - row - 1) * size * 4);
    }
  });
  const atlas = new T.DataArrayTexture(pixels, size, size, grains.length);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.generateMipmaps = true;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.magFilter = T.NearestFilter;
  atlas.needsUpdate = true;
  const material = shareMaterials(grains, grains[0]);
  material.map = null;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainAtlas = { value: atlas };
    shader.vertexShader = "attribute float slot; varying vec3 coord;\n" +
      shader.vertexShader.replace("#include <uv_vertex>", "coord = vec3(uv, slot);");
    shader.fragmentShader = "uniform highp sampler2DArray grainAtlas; varying vec3 coord;\n" +
      shader.fragmentShader.replace("#include <map_fragment>",
        "diffuseColor *= texture(grainAtlas, coord);");
  };
}
const wood = grain("#984e32", true),
  metal = grain("#827578"),
  cream = grain("#e3c99b"),
  black = 0x241e2a;
const ambient = new T.HemisphereLight(0xffebff, 0x916384, 1),
  sun = new T.DirectionalLight(0xffc596, 2);
// Only refresh the desk shadow map when the layout or daylight changes.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
sun.shadow.autoUpdate = false;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -6, right: 6, bottom: -6, top: 6, near: 0.5, far: 28,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.012;
sun.shadow.bias = -0.0003;
sun.target.position.set(0, 0, 1);
world.add(sun.target);
world.add(ambient, sun);
world.fog = new T.FogExp2(0x97779e, 0.017);
// The riverfront has its own projection so the far bank stays above the desk.
const skyline = new T.Scene();
const skylight = new T.HemisphereLight(),
  directLight = new T.DirectionalLight();
skyline.add(city, skylight, directLight);
// The nearest riverbank is six units away. Keep depth precision for the trusses.
const cityScale = () => (innerWidth / innerHeight < 1.05 ? 0.69 : 0.91);
const cityCam = new T.PerspectiveCamera(46, 1, 4, 130);
cityCam.position.set(0, 5, 27);
skyline.fog = new T.Fog(0x77678f, 34, 104);
renderer.autoClear = false;
const targets = [];
function target(button, object, w, h, exterior = false) {
  targets.push({
    button:
      typeof button === "string" ? document.querySelector(button) : button,
    object,
    w,
    h,
    exterior,
  });
}
const facades = [];
const officeLights = buildLights({ T });
let windowGlow;
function facade(cols, rows, base, lit = 0.26) {
  const windows = document.createElement("canvas");
  windows.width = cols * 8;
  windows.height = rows * 10;
  const lights = windows.getContext("2d");
  const panes = windows.cloneNode();
  const glass = panes.getContext("2d");
  const paint = texture(cols * 8, rows * 10, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, cols * 8, rows * 10);
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) {
        const r = random();
        c.fillStyle =
          r < lit
            ? r < lit * 0.3
              ? "#fff3b9"
              : "#f8ab60"
            : random() > 0.5
              ? "#ffffff18"
              : "#769ad034";
        if (r < lit) {
          // A thin warm reveal around the glass, baked once per facade.
          lights.fillStyle = "#61351e";
          lights.fillRect(x * 8, y * 10 + 1, 7, 7);
          lights.fillStyle = c.fillStyle;
          lights.fillRect(x * 8 + 1, y * 10 + 2, 5, 5);
          c.fillStyle = "#99b3d755";
        }
        c.fillRect(x * 8 + 1, y * 10 + 2, 5, 5);
        glass.fillStyle = "#fff";
        glass.fillRect(x * 8 + 1, y * 10 + 2, 5, 5);
      }
  });
  const surface = new T.MeshPhongMaterial({
    map: paint.map,
    specular: 0x839ab6,
    specularMap: new T.CanvasTexture(panes),
    shininess: 12,
  });
  surface.specularMap.magFilter = T.NearestFilter;
  // The bright windows glow independently of the shaded facade.
  surface.emissiveMap = new T.CanvasTexture(windows);
  surface.emissiveMap.colorSpace = T.SRGBColorSpace;
  surface.emissiveMap.magFilter = T.NearestFilter;
  surface.emissive.set(0xffdfbb);
  facades.push(surface);
  return surface;
}
// Pack the skyline's window textures together so every building shares one
// material. The landmarks keep their own, since their windows animate.
function packFacades(root) {
  const walls = new Map();
  (function find(parent) {
    for (const o of parent.children) {
      if (o.userData.merged) continue;
      find(o);
      if (!o.isMesh || !facades.includes(o.material)) continue;
      if (!walls.has(o.material)) walls.set(o.material, []);
      walls.get(o.material).push(o);
    }
  })(root);
  const width = 2048, pad = 8;
  const height = (material) => material.map.image.height;
  let x = 0, y = 0, shelf = 0;
  const slots = [...walls.keys()]
    .sort((a, b) => height(b) - height(a))
    .map((material) => {
      const { width: w, height: h } = material.map.image;
      if (x + w + 2 * pad > width) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      const slot = { material, x: x + pad, y: y + pad, w, h };
      x += w + 2 * pad;
      shelf = Math.max(shelf, h + 2 * pad);
      return slot;
    });
  const atlas = new T.MeshPhongMaterial({
    specular: 0x839ab6, shininess: 12, emissive: 0xffdfbb,
  });
  for (const key of ["map", "specularMap", "emissiveMap"]) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = y + shelf;
    const c = canvas.getContext("2d");
    for (const { material, x, y, w, h } of slots) {
      const { image } = material[key];
      // Repeat the edges into the gutter so mipmaps don't blend neighbors.
      c.drawImage(image, 0, 0, 1, h, x - pad, y, pad, h);
      c.drawImage(image, w - 1, 0, 1, h, x + w, y, pad, h);
      c.drawImage(image, 0, 0, w, 1, x, y - pad, w, pad);
      c.drawImage(image, 0, h - 1, w, 1, x, y + h, w, pad);
      c.drawImage(image, x, y);
    }
    atlas[key] = new T.CanvasTexture(canvas);
    atlas[key].magFilter = T.NearestFilter;
    if (key !== "specularMap") atlas[key].colorSpace = T.SRGBColorSpace;
  }
  officeLights.atlas(atlas, slots, width, y + shelf);
  for (const { material, x, y: top, w, h } of slots) {
    for (const wall of walls.get(material)) {
      wall.material = atlas;
      wall.geometry = wall.geometry.clone();
      const { uv } = wall.geometry.attributes;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (x + uv.getX(i) * w) / width,
          1 - (top + (1 - uv.getY(i)) * h) / (y + shelf),
        );
    }
    facades.splice(facades.indexOf(material), 1);
  }
  facades.push(atlas);
}
const landmarks = [];
const underDeck = new T.Plane(),
  aboveDeck = new T.Plane();
renderer.localClippingEnabled = true;
function frameBuildings(a) {
  const t = Math.max(0, Math.min(1, (1.15 - a) / 0.7));
  for (const [object, x, offset] of landmarks) {
    // Move landmarks into narrow views without squeezing the skyline.
    object.position.x = (x + offset * t) * Math.min(1, a / (1.6 * city.scale.x));
  }
}

const beacon = fixed(basic(0xff7072));
// One window size for the whole city: four bays to the unit and three floors.
// Each face samples only the bays and floors it has room for, so no wall
// stretches its windows. A shared facade has to be at least as large.
function glaze(o, w, h, d, cols, rows) {
  const front = Math.max(1, Math.round(w * 4)),
    side = Math.max(1, Math.round(d * 4)),
    floors = Math.max(1, Math.round(h * 3)) / rows;
  const { uv, normal } = o.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const flank = Math.abs(normal.getX(i)) > 0.5;
    const from = flank ? Math.min(front, cols - side) : 0;
    uv.setXY(i, (from + uv.getX(i) * (flank ? side : front)) / cols, uv.getY(i) * floors);
  }
}
function wall(parent, x, y, z, w, h, d, base, lit) {
  const cols = Math.max(1, Math.round(w * 4)) + Math.max(1, Math.round(d * 4)),
    rows = Math.max(1, Math.round(h * 3));
  const o = mesh(parent, new T.BoxGeometry(), facade(cols, rows, base, lit), x, y + h / 2, z);
  o.scale.set(w, h, d);
  glaze(o, w, h, d, cols, rows);
}
// Run something on its own random sequence, then hand the scene's back.
function apart(start, run) {
  const saved = seed;
  seed = start;
  const result = run();
  seed = saved;
  return result;
}
// Step the scene's sequence as a facade of this size would. The rest of the
// city was laid out from what follows.
function skipFacade(cols, rows, lit) {
  for (let i = 0; i < cols * rows; i++) if (random() >= lit) random();
}
const classics = buildClassics({ T, city, mesh, box, wall });
// Pick details from the building's place in line, apart from the scene RNG.
const choose = (k, count) => {
  const n = Math.sin(k * 12.9898) * 43758.5453;
  return Math.floor((n - Math.floor(n)) * count);
};
const stone = [0x373044, 0x3f3a4c, 0x3a4052];
// One water tank on each side of the river, on roofs that show from the desk.
// These are slopes from the camera, so they hold at any depth.
const tankSpots = [-0.514, 0.571];
// Mostly plain roofs, with a setback, cornice, hip or some equipment.
function roofline(parent, k, x, y, z, w, depth, colors = stone) {
  const main = colors[choose(k + 3, colors.length)];
  const block = (dx, dy, dz, a, b, c) => box(parent, main, x + dx, y + dy + b / 2, z + dz, a, b, c);
  function rooftop(kind) {
    const front = depth * 0.24;
    if (kind === 0) // A row of cooling units
      for (let i = 0; i < 3; i++) block(w * (0.08 + i * 0.14), 0, front, w * 0.1, 0.2, 0.36);
    else if (kind === 1) { // A pitched skylight
      const glass = cyl(parent, 0x6f8797, x + w * 0.2, y + 0.13, z + front, 0, Math.SQRT1_2, 1, 4);
      glass.geometry.rotateY(Math.PI / 4);
      glass.scale.set(w * 0.36, 0.26, 0.9);
    } else if (kind === 2) // A roof garden
      for (let i = 0; i < 4; i++)
        box(parent, [0x4d6a4c, 0x5b7750][i % 2], x + w * (0.02 + i * 0.12), y + 0.08 + (i % 3) * 0.03,
          z + front, w * 0.11, 0.16 + (i % 3) * 0.06, 0.4);
    else // A stair head and a pair of flues
      for (const [dx, a, b] of [[0.12, 0.2, 0.32], [0.28, 0.05, 0.46], [0.35, 0.05, 0.38]])
        block(w * dx, 0, front, w * a, b, w * a);
  }
  const distance = 29.7 - z;
  const spot = parent === city && z > -30
    ? tankSpots.findIndex((slope) => Math.abs(x - slope * distance) < w / 2) : -1;
  if (spot >= 0) {
    tankSpots.splice(spot, 1);
    // Stand it at the outer end, clear of the buildings nearer the middle.
    const at = w * 0.22 * Math.sign(x);
    block(-at, 0, 0, w * 0.4, 0.28, depth * 0.5);
    for (const dx of [-0.17, 0.17]) block(at + dx, 0, 0.3, 0.05, 0.36, 0.05);
    cyl(parent, 0x5a4540, x + at, y + 0.56, z + 0.3, 0.25, 0.25, 0.4, 8);
    cyl(parent, 0x453840, x + at, y + 0.86, z + 0.3, 0, 0.29, 0.2, 8);
    return;
  }
  switch (choose(k, 10)) {
    case 0:
    case 1: // Setbacks
      block(0, 0, 0, w * 0.74, 0.5, depth * 0.74);
      block(0, 0.5, 0, w * 0.46, 0.4, depth * 0.46);
      break;
    case 2: { // Hipped roof
      const o = cyl(parent, main, x, y + 0.35, z, 0, Math.SQRT1_2, 1, 4);
      o.geometry.rotateY(Math.PI / 4);
      o.scale.set(w * 0.9, 0.7, depth * 0.9);
      break;
    }
    case 3: // Heavy cornice
      block(0, 0, 0, w + 0.2, 0.15, depth + 0.2);
      block(0, 0.15, 0, w * 0.4, 0.28, depth * 0.4);
      break;
    case 4:
    case 5: { // Something on the roof
      block(-w * 0.22, 0, -depth * 0.1, w * 0.34, 0.3, depth * 0.4);
      rooftop(choose(k + 21, 4));
      break;
    }
    default: // Flat, with a plant room
      block(w * (choose(k + 9, 3) - 1) * 0.16, 0, 0, w * 0.5, 0.36, depth * 0.6);
  }
}
// Where the tall plain ones stand, for the window washer.
const washable = {};
let plot = 0;
for (let row = 0; row < 3; row++) {
  let x = -47;
  while (x < 47) {
    const w = 1.5 + random() * 3.2,
      baseHeight =
        2.3 + random() ** 2 * (10 - row * 3) + Math.sin(x * 0.31) * 0.8,
      h = x > 0 && x < 10 ? Math.min(baseHeight, 6.4) : baseHeight;
    const base = [
      ["#28314e", "#30365a"], ["#443956", "#3d3b58"], ["#26283e", "#38303f"],
    ][row][choose(++plot, 2)];
    const lit = 0.08 + random() * 0.23;
    skipFacade(Math.round(w * 4), Math.round(baseHeight * 3), lit);
    const z = -36 + row * 10 - random() * 3;
    const tall = random() < 0.27;
    if (row < 2 || classics.clear(x, w)) {
      // The nearest row stands on the quay, clear of the river beneath it.
      const foot = row === 2 ? 0.2 : -6.7;
      apart(700 + plot * 31, () => wall(city, x, foot, z, w, h - 1.3 - foot, 3, base, lit));
      box(city, 0x292538, x, h - 1.26, z, w + 0.06, 0.15, 3.1);
      roofline(city, plot, x, h - 1.19, z, w, 3);
      if (plot === 13 || plot === 19) washable[plot] = [x, h - 1.19, z + 1.5, w];
      // Only a few of the tallest carry a warning light, off to one side.
      if (tall && h > 5) {
        box(city, 0x262436, x + w * 0.3, h - 0.6, z, 0.045, 1.2, 0.045);
        box(city, beacon, x + w * 0.3, h + 0.03, z, 0.08, 0.08, 0.08);
      }
    }
    x += w + 0.15;
  }
}
apart(4181, classics.build);
// Ground under the skyline, open where the river runs through it, with lower
// storefronts behind the L.
for (const side of [-1, 1]) box(city, 0x302a3b, side * 23.4, -2.4, -17, 32, 3.8, 14);
for (let x = -32; x < 32; x += 3.4) {
  // Seat storefronts on the far quay so its top cannot bury their windows.
  const h = 1.45 + random() * 1.23;
  box(city, facade(11, 7, ["#6d4c48", "#5b4c60", "#765b4c"][Math.round(x / 3.4 + 10) % 3], 0.4), x, h / 2 + 0.22, -12.9, 3.38, h, 2);
  box(city, 0x463546, x, h + 0.24, -12.9, 3.44, 0.16, 2.1);
}
const dark = fixed(basic(0x121629)),
  trim = fixed(basic(0x49455b)),
  mast = fixed(basic(0xbdb6bf));
function crossBraces(parent, width, height) {
  for (const sign of [-1, 1]) {
    box(parent, dark, 0, 0, 0.055, 0.083, Math.hypot(height, width) - 0.09, 0.06)
      .rotation.z = sign * Math.atan(width / height);
  }
}

function shadeReturn(canvas, cols, brightness) {
  const ctx = canvas.getContext("2d");
  const x = cols * 8;
  const w = canvas.width - x;
  ctx.fillStyle = "#000";
  ctx.fillRect(x, 0, w, canvas.height);
  ctx.globalAlpha = brightness;
  ctx.drawImage(canvas, 0, 0, w, canvas.height, x, 0, w, canvas.height);
  ctx.globalAlpha = 1;
}

// The two faces share a floor grid and light animation. The flank samples
// only the columns it needs, with less reflected and emitted light.
function towerTier(g, wall, level, y) {
  const { cols, shift, sideCols, h, taper = 0 } = level;
  const width = cols * (taper ? 0.178 : 0.2);
  const depth = sideCols * 0.2;
  const mid = y + h / 2;
  const flank = taper ? -1 : 1;
  const coreWidth = taper ? level.w : width + 0.08;
  const core = box(g, dark, shift, mid, 0, coreWidth, h, depth + 0.08);
  const front = group(g, shift, mid, depth / 2 + 0.048);
  const side = group(g, shift + flank * (coreWidth / 2 + 0.008), mid, 0);
  side.rotation.set(0, flank * Math.PI / 2, flank * Math.atan(taper / (2 * h)), "ZYX");
  if (taper) {
    // Keep the glass rectangular inside the Hancock's sloping perimeter.
    core.geometry = cube.clone();
    const pos = core.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setX(i, pos.getX(i) * (1 - taper * pos.getY(i) / coreWidth));
    crossBraces(front, coreWidth - 0.19, h);
    crossBraces(side, depth, h);
  }
  const glassHeight = h - 0.2;
  const facadePanel = panel(front, wall, 0, 0, 0, width, glassHeight);
  const flankPanel = panel(side, wall, 0, 0, 0, depth, glassHeight);
  // Put the shaded return in the same maps, keeping one draw per tier.
  const split = cols / (cols + sideCols);
  for (const plane of [facadePanel, flankPanel]) {
    const uv = plane.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      uv.setX(i, plane === facadePanel ? u * split : split + u * (1 - split));
    }
  }
  for (const map of [wall.map, wall.specularMap, wall.emissiveMap]) {
    const source = map.image;
    const canvas = document.createElement("canvas");
    canvas.width = (cols + sideCols) * 8;
    canvas.height = source.height;
    canvas.getContext("2d").drawImage(source, 0, 0);
    map.image = canvas;
    shadeReturn(canvas, cols, map === wall.emissiveMap ? 0.46 : 0.62);
  }
  const capWidth = coreWidth - taper / 2 + (taper ? 0 : 0.06);
  box(g, dark, shift, y + h - 0.05, 0, capWidth, 0.1, depth + 0.14);
}

// Keep each tier's native texture size and mip levels. A sampler bank
// avoids rescaling the window grids or uploading an entire tower per row.
function packTower(walls) {
  if (renderer.capabilities.maxTextures < walls.length * 3) return;
  const shared = shareMaterials(walls, walls[0]);
  shared.customProgramCacheKey = () => "tower-" + walls.length;
  shared.onBeforeCompile = (shader) => {
    shader.vertexShader = "attribute float slot; flat out int tier;\n" +
      shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\ntier = int(slot);");
    let prefix = "flat in int tier;\n";
    for (const [key, chunk] of [
      ["map", "map_fragment"],
      ["emissiveMap", "emissivemap_fragment"],
      ["specularMap", "specularmap_fragment"],
    ]) {
      const name = key + "Layers";
      shader.uniforms[name] = { value: walls.map((wall) => wall[key]) };
      prefix += "uniform sampler2D " + name + "[" + walls.length + "];\n";
      prefix += "vec4 read" + key + "(vec2 uv) { vec2 dx=dFdx(uv), dy=dFdy(uv);\n";
      walls.forEach((_, i) => {
        if (i < walls.length - 1) prefix += "if(tier==" + i + ") ";
        prefix += "return textureGrad(" + name + "[" + i + "],uv,dx,dy);\n";
      });
      prefix += "}\n";
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <" + chunk + ">",
        T.ShaderChunk[chunk].replace("texture2D( " + key + ",", "read" + key + "("),
      );
    }
    shader.fragmentShader = prefix + shader.fragmentShader;
  };
}

const messageTime = 14;
// Tower lights climb from behind the bridge to the roof, then set off the
// beacons. They fall back the same way before the effect ends.
const climb = (time) => Math.min(1.5 + time * 6.5, (messageTime - time) * 9);
function redGlow(stops) {
  const material = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  material.map.magFilter = T.LinearFilter;
  return Object.assign(material, {
    transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending,
  });
}
function beacons(g, xs, y, height) {
  const tip = basic(0xff433f);
  const idle = tip.color.clone(),
    low = new T.Color(0x8a1a1c),
    hot = new T.Color(0xff9a86);
  // The masts and the light close around each tip pulse together.
  const flare = group(g);
  const halo = redGlow([
    [0, "#ffb8a4"], [0.12, "#ff5a48d0"], [0.32, "#ff2a2470"], [0.65, "#ff141420"], [1, "#ff000000"],
  ]);
  const redMast = new T.MeshBasicMaterial({
    color: 0xff2620, transparent: true, depthWrite: false, fog: false,
  });
  for (const x of xs) {
    box(g, tip, x, y + 1.99, 0, 0.14, 0.14, 0.14);
    box(flare, redMast, x, y + 1, 0, 0.075, 1.94, 0.075);
    panel(flare, halo, x, y + 1.99, 0.12, 1.5, 1.5);
  }
  merge(flare);
  // A wider wave spreads over the roof and sky as each flash fades.
  const wave = panel(g, redGlow([
    [0, "#ff3a2ca0"], [0.35, "#ff241e66"], [0.7, "#ff141422"], [1, "#ff000000"],
  ]), (xs[0] + xs[1]) / 2, y + 1.7, 1.5, 1, 1);
  const start = (height - 1.5) / 6.5;
  function update(time) {
    const on = time > start && time < messageTime - 0.7;
    flare.visible = wave.visible = on;
    if (!on) {
      tip.color.copy(idle);
      return;
    }
    // A quick rise and slow fall, a little under once a second.
    const beat = ((time - start) % 1.15) / 1.15;
    const pulse = (beat < 0.12 ? beat / 0.12 : ((1 - beat) / 0.88) ** 1.5) *
      Math.min(1, (messageTime - 0.7 - time) / 0.5);
    tip.color.copy(low).lerp(hot, pulse);
    halo.opacity = 0.8 * pulse;
    redMast.opacity = 0.1 + 0.55 * pulse;
    wave.material.opacity = 0.32 * pulse;
    wave.scale.setScalar(2.6 + 3.4 * Math.sqrt(beat));
  }
  return { update, wave, start };
}
// The Hancock's upper floors play a game of falling blocks, one window to a
// square. Every game is different, and runs until the player tops out.
const blocks = [
  null, "#4be8ff", "#ffe23d", "#c86bff", "#58f05c", "#ff4f4a", "#5b8dff", "#ffa02e",
];
blocks[FILLER] = "#c9c3d6";
blocks[FLASH] = "#ffffff";
const gameCols = 10;
let gameLength = Infinity;
// The rain in the windows is repainted twenty times a second.
const rainStep = () => "-" + Math.floor(elapsed * 20);
// Pride: six bands of color down the upper floors, two lit and two not.
function paintBands(c, cols, rows, above) {
  for (let y = 0; y < rows; y++) {
    const floor = above + y;
    if (floor >= 24 || floor % 4 > 1) continue;
    c.fillStyle = rainbow[Math.floor(floor / 4)];
    for (let x = 0; x < cols; x++) c.fillRect(x * 8, y * 10, 7.5, 9.5);
  }
}
const rainbow = ["#ff3b4e", "#ff9130", "#ffe04a", "#35c96a", "#3f7bff", "#a04dff"];
const sweetheart = [
  ".XXX..XXX.", "XooXXXXXXX", "XoXXXXXXXX", "XXXXXXXXXX", ".XXXXXXXX.", "..XXXXXX..", "...XXXX...", "....XX....",
];
function marquee(tiers, lower, beacon) {
  // Tiers run from the top down, each with its own window canvas.
  const rows = tiers.reduce((sum, { rows }) => sum + rows, 0);
  const shared = lower[0].wall;
  // Set when an office light has changed since the windows were painted.
  let stale = false;
  for (const tier of [...tiers, ...lower]) {
    tier.lit = tier.wall.emissiveMap.image;
    tier.base = document.createElement("canvas");
    tier.base.width = tier.lit.width;
    tier.base.height = tier.lit.height;
    tier.base.getContext("2d").drawImage(tier.lit, 0, 0);
    officeLights.board(tier.base, tier.cols, -1, () => (stale = true));
  }
  const brightness = 1.275;
  let game = null, seed = 0, shown = "", mood = "";
  function paint(playing, day) {
    stale = false;
    // The tower shares one brightness, raised so the blocks show by day. Dim the
    // windows to cancel that out, so the building itself looks no different.
    // On Programmer's Day the falling lights are the only ones on.
    const usual = day === "code" ? 0 : playing || day ? Math.min(1, windowGlow / brightness) ** (1 / 2.2) : 1;
    for (const { wall, lit, base } of [...tiers, ...lower]) {
      const c = lit.getContext("2d");
      c.fillStyle = "#000";
      c.fillRect(0, 0, lit.width, lit.height);
      c.globalAlpha = usual;
      c.drawImage(base, 0, 0);
      c.globalAlpha = 1;
      wall.emissiveMap.needsUpdate = true;
    }
    if (day === "code")
      tiers.concat(lower).forEach(({ lit, cols, rows }, i, all) => rainWindows(lit.getContext("2d"), cols, rows,
        all.slice(0, i).reduce((sum, tier) => sum + tier.rows, 0), elapsed));
    if (day === "pride")
      tiers.forEach(({ lit, cols, rows }, i) => paintBands(lit.getContext("2d"), cols, rows, i * rows));
    if (day === "valentine") {
      // Valentine's Day: a heart, one window to a square.
      const { lit, cols } = tiers[1], c = lit.getContext("2d");
      sweetheart.forEach((line, y) => [...line].forEach((on, x) => {
        if (on === ".") return;
        c.fillStyle = on === "o" ? "#ff9db0" : "#ff3558";
        c.fillRect((x + (cols - 10) / 2) * 8, y * 10, 7.5, 9.5);
      }));
    }
    if (!playing) return;
    let above = 0;
    for (const { lit, cols, rows } of tiers) {
      const c = lit.getContext("2d");
      const inset = (cols - gameCols) / 2;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < gameCols; x++) {
          const cell = game.cells[(above + y) * gameCols + x];
          if (!cell) continue;
          c.fillStyle = blocks[cell];
          c.fillRect((x + inset) * 8, y * 10, 7.5, 9.5);
        }
      above += rows;
    }
  }
  return (time) => {
    if (time < 0) {
      const day = ["valentine", "pride", "code"].includes(holiday) && holiday;
      const now = day ? day + windowGlow + (day === "code" ? rainStep() : "") : "";
      if (game || stale || now !== mood) paint(false, day);
      mood = now;
      game = null;
      gameLength = Infinity;
      shared.emissiveIntensity = day ? brightness : windowGlow;
      beacon.update(-1);
      return;
    }
    if (!game || time < game.time - 0.5) {
      // A game shown while motion is paused starts over when motion resumes.
      if (!game) seed = Math.random();
      game = createGame(gameCols, rows, seed);
      shown = "";
    }
    game.advance(time);
    if (game.over) gameLength = game.time;
    shared.emissiveIntensity = brightness;
    const frame = game.cells.join("") + windowGlow;
    if (frame !== shown || stale) {
      shown = frame;
      paint(true);
    }
    // The beacons pulse once for every clear and three times at the end.
    const since = game.time - (game.ended ?? game.cleared);
    beacon.update(since < (game.ended === null ? 1.14 : 3.4) ? beacon.start + 0.01 + since : -1);
  };
}
// Chicago's towers spell out messages in their windows. This is the one that
// greets Lollapalooza, with a line on each of the upper tiers.
const letters = {
  S: "111100111001111", T: "111010010010010", A: "010101111101101", Y: "101101111010010",
  F: "111100110100100", E: "111100111100111", L: "100100100100111", O: "111101101101111",
};
const stripes = ["#ff2f4e", "#ff8a3c", "#ffe27a", "#38d66b", "#3f63ff", "#a04dff"];
function paintMessage(c, text, cols, rows, count) {
  const width = cols * 8;
  const row = (y) => y >= rows - count;
  // Dark windows all around, so nothing stray joins a letter.
  c.fillStyle = "#000";
  c.fillRect(0, 0, width, rows * 10);
  for (const y of rows > 8 ? [0, 8] : [0])
    if (row(y)) stripes.forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(width * (0.12 + i * 0.152) - 2, y * 10, 4, 10);
    });
  const across = text.length * 4 - 1;
  const cell = Math.min(6, (width - 6) / across);
  c.fillStyle = "#fff3b8";
  [...text].forEach((letter, i) => [...letters[letter]].forEach((on, j) => {
    const y = 2 + Math.floor(j / 3);
    if (on === "1" && row(y))
      c.fillRect((width - across * cell) / 2 + (i * 4 + j % 3) * cell, y * 10 + 1, cell, 8.5);
  }));
}
function tower(key, x, levels) {
  const walls = [];
  const lights = [];
  const g = group(city, x, -1, -11);
  const willis = key === "tower";
  landmarks.push([g, x, willis ? -2.25 : 1.2]);
  g.rotation.y = willis ? -0.29 : 0.31;
  const height = levels.reduce((sum, tier) => sum + tier.h, 0);
  let y = 0;
  for (const level of levels) {
    const { h, cols, rows, planned = cols } = level;
    const stone = willis ? "#1e2639" : "#222a40";
    if (planned !== cols) skipFacade(planned, rows, 0.18);
    const wall = planned === cols ? facade(cols, rows, stone, 0.18)
      : apart(300 + cols, () => facade(cols, rows, stone, 0.18));
    walls.push(wall);
    towerTier(g, wall, level, y);
    const lit = wall.emissiveMap.image,
      ctx = lit.getContext("2d"),
      base = document.createElement("canvas");
    base.width = lit.width;
    base.height = lit.height;
    base.getContext("2d").drawImage(lit, 0, 0);
    // The rest of the city was laid out from what follows these draws.
    for (let i = 0; i < rows * planned; i++) random();
    const text = [, "LOLLA", "SAFE", "STAY"][walls.length - 1];
    // Sweep up from the street, leaving the geometry untouched.
    const floor = y, above = levels.slice(levels.indexOf(level) + 1).reduce((sum, { rows }) => sum + rows, 0);
    let previous = -1;
    // One floor of the second tier works late.
    if (willis) officeLights.board(base, cols, walls.length === 2 ? 4 : -1, () => (previous = null));
    if (willis) lights.push((time) => {
      const on = time >= 0 && time < messageTime;
      const proud = holiday === "pride" || holiday === "code";
      if (on || proud) wall.emissiveIntensity = 1.4;
      else wall.emissiveIntensity = windowGlow;
      const count = Math.max(
        0,
        Math.min(
          rows,
          time < 0
            ? 0
            : Math.ceil(((climb(time) - floor) * rows) / h),
        ),
      );
      const state = on ? count : proud ? holiday + windowGlow + (holiday === "code" ? rainStep() : "") : -1;
      if (state === previous) return;
      previous = state;
      // Turn the other windows down, so that only the message stands out.
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, lit.width, lit.height);
      ctx.globalAlpha = on ? 0.3 * Math.min(1, windowGlow / 1.4)
        : holiday === "code" ? 0 : proud ? Math.min(1, windowGlow / 1.4) ** (1 / 2.2) : 1;
      ctx.drawImage(base, 0, 0);
      ctx.globalAlpha = 1;
      if (on && text) paintMessage(ctx, text, cols, rows, count);
      else if (holiday === "code") rainWindows(ctx, cols, rows, above, elapsed);
      else if (proud) paintBands(ctx, cols, rows, above);
      wall.emissiveMap.needsUpdate = true;
    });
    y += h;
  }
  const masts = [-0.51, 0.51].map((x) => x + (willis ? -0.1 : 0));
  for (const x of masts) {
    box(g, trim, x, y + 0.46, 0, 0.13, 0.92, 0.13);
    box(g, mast, x, y + 1, 0, 0.056, 1.94, 0.056);
  }
  const beacon = beacons(g, masts, y, height);
  if (willis) lights.push(beacon.update);
  else {
    const tiers = levels.map((level, i) => ({ ...level, wall: walls[i] }));
    lights.push(marquee(tiers.slice(2).reverse(), tiers.slice(0, 2), beacon));
  }
  target(
    "[data-effect=" + key + "]",
    group(g, 0, y * 0.67, 0),
    2.9,
    y * 0.8,
    true,
  );
  packTower(walls);
  merge(g, [beacon.wave]);
  for (const part of g.children) {
    if (!part.isMesh || part === beacon.wave) continue;
    // The trim shares its material with the bridge, so give the tower a copy.
    if (!walls.includes(part.material)) part.material = part.material.clone();
    part.material.clippingPlanes = [underDeck];
  }
  return lights;
}
const towers = {
  tower: tower("tower", -6.8, [
    // Front columns, floors, horizontal offset, side columns.
    [18, 19, 0, 16],
    [16, 10, -0.2, 13],
    [12, 7, 0.2, 11],
    [9, 8, -0.1, 8],
  ].map(([cols, rows, shift, sideCols]) => ({
    cols, rows, shift, sideCols, h: rows * 0.26 + 0.2,
  }))),
  // The upper three tiers have an even number of columns, so that a game ten
  // windows wide lines up from one to the next. planned is the number the rest
  // of the city was laid out around.
  hancock: tower("hancock", 10.1, [[3.05], [2.78], [2.51, 12], [2.24, 10], [1.97]].map(
    ([w, cols]) => ({
      w, h: 2.16, shift: 0, taper: 0.27, rows: 8,
      cols: cols ?? Math.round(w * 5), planned: Math.round(w * 5), sideCols: 8,
    }))),
};
const water = texture(1024, 768, (c) => {
  // The far reach under the bridge. It has its own sequence, so the water in
  // front keeps its pattern.
  let state = 233;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "#735973";
  c.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 7500; i++) {
    c.fillStyle = rand() > 0.5 ? "#b3ebff21" : "#15123844";
    c.fillRect(rand() * 1024, rand() * 256, rand() * 9 + 1, 1 + rand() * 2);
  }
  c.translate(0, 256);
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#735973");
  g.addColorStop(0.42, "#275576");
  g.addColorStop(1, "#101e37");
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 15000; i++) {
    let x = random() * 1024,
      y = random() * 512;
    c.fillStyle = random() > 0.5 ? "#b3ebff21" : "#15123844";
    if (Math.sin(x * 0.066 + random()) > 0.81 && random() > 0.55 + y / 950)
      c.fillStyle = random() > 0.45 ? "#ffbc69ae" : "#ff864d69";
    c.fillRect(x, y, random() * 9 + 1, 1 + random() * 2);
  }
});
// Paint a broken path of light below the sun or moon. The existing UV
// animation moves the glints with the current without another render pass.
const riverPaint = water.map.image.getContext("2d");
riverPaint.resetTransform();
const baseRiver = riverPaint.getImageData(0, 0, 1024, 768);
// The channel under the bridge is dark at night and open water by day.
const channel = new T.Color();
function reflectSky({ skyX, day, night, clouds, moonlight, holiday }) {
  riverPaint.putImageData(baseRiver, 0, 0);
  const dyed = holiday === "patrick";
  if (dyed) {
    // The plumbers' dye, kept to the ripples that are already there.
    riverPaint.save();
    for (const [blend, color] of [["color", "#1fd451"], ["screen", "#06501c"], ["overlay", "#45e06a40"]]) {
      riverPaint.globalCompositeOperation = blend;
      riverPaint.fillStyle = color;
      riverPaint.fillRect(0, 0, 1024, 768);
    }
    riverPaint.restore();
  }
  // The texture runs from z = -25 to 23, at 16 pixels to the unit.
  const open = day + 0.4 * (1 - day - night);
  channel.set(dyed ? 0x0c2a1a : 0x141729).lerp(new T.Color(dyed ? 0x1f9a4c : 0x3f7695), open);
  const shade = riverPaint.createLinearGradient(0, 0, 0, 464);
  for (const [at, alpha] of [
    [0, 1 - 0.25 * open], [0.6, 1 - 0.38 * open], [0.7, 0.94 - 0.45 * open],
    [0.87, 0.63 - 0.4 * open], [1, 0],
  ])
    shade.addColorStop(at, channel.getStyle().replace("rgb(", "rgba(").replace(")", "," + alpha + ")"));
  riverPaint.fillStyle = shade;
  riverPaint.fillRect(0, 0, 1024, 464);
  const tint = night > 0.5 ? "#c3dbff" : day > 0.5 ? "#fff9e0" : "#ffb45b";
  const shine = night > 0.5 ? 0.2 + 0.8 * moonlight : 1;
  const slope = (skyX - 0.5) * 0.85 * innerWidth / innerHeight;
  const scale = cityScale();
  let state = 719;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  riverPaint.save();
  riverPaint.fillStyle = tint;
  for (let i = 0; i < 390; i++) {
    const z = 1.2 + rand() * 17;
    const dx = (rand() + rand() - 1) * (1.9 + z * 0.055);
    const x = slope * (27 / scale - z) + dx;
    riverPaint.globalAlpha = shine * (1 - clouds) * Math.min(1, (z - 1.2) / 3) *
      (0.1 + rand() * 0.54) / (1 + dx * dx * 2);
    riverPaint.fillRect(512 + x * 1024 / 60, (z + 25) * 16, 1 + rand() * 8, 1.5);
  }
  river.reflections(riverPaint, rand, 1 - day);
  if (dyed) {
    // What the banks and lamps throw on the water takes up the dye as well.
    riverPaint.globalCompositeOperation = "color";
    riverPaint.globalAlpha = 0.65 + 0.35 * day;
    riverPaint.fillStyle = "#1fd451";
    riverPaint.fillRect(0, 0, 1024, 768);
  }
  riverPaint.restore();
  water.map.needsUpdate = true;
}
// Ripple the reflections in texture space so the waterline stays fixed.
// Only the center eight columns of the original 60-unit grid can be seen
// between the banks. Keep the original spacing and reflection coordinates.
const riverSurface = new T.PlaneGeometry(20, 48, 8, 144);
const riverMesh = mesh(city, riverSurface, water, 0, -1.15, -1);
riverMesh.rotation.x = -Math.PI / 2;
const riverUV = riverSurface.attributes.uv;
for (let i = 0; i < riverUV.count; i++)
  riverUV.setX(i, (8 + i % 9) / 24);
const stillUV = riverUV.clone();
riverUV.setUsage(T.DynamicDrawUsage);
function rippleWater(time) {
  for (let i = 0; i < riverUV.count; i++) {
    const u = stillUV.getX(i),
      v = stillUV.getY(i);
    const current = Math.sin(189 * v + 19 * u + time * 1.35);
    const ripple = Math.sin(303 * v - 43 * u + time * 1.9);
    riverUV.setXY(
      i,
      u + 0.0013 * current + 0.0006 * ripple,
      v + 0.0012 * ripple,
    );
  }
  riverUV.needsUpdate = true;
}
const riverTarget = group(city);
target("[data-effect=river]", riverTarget, 9, 2.65, true);
const taxi = group(city, 0, -1, 3);
// A little wider than the model, for a proper beam.
taxi.scale.set(0.87, 0.87, 1.32);
const yellow = new T.MeshLambertMaterial({
    color: 0xffb716,
    flatShading: true,
  }),
  rail = basic(0xffefb4);
function hull(points, m, z) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  mesh(
    taxi,
    new T.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false }),
    m,
    0,
    0,
    z,
  );
}
hull(
  [
    [-1.81, 0],
    [1.4, 0],
    [1.95, 0.45],
    [-1.93, 0.45],
  ],
  yellow,
  -0.4,
);
hull(
  [
    [-1.84, 0.09],
    [1.5, 0.09],
    [1.61, 0.19],
    [-1.86, 0.19],
  ],
  dark,
  -0.41,
);
box(taxi, dark, -0.22, 0.74, 0, 2.7, 0.6, 0.72);
const cabinLight = basic(0xffc65b);
for (const side of [-1, 1])
  for (let i = 0; i < 9; i++)
    box(taxi, i % 3 ? rail : cabinLight, i * 0.29 - 1.39, 0.75, side * 0.37, 0.222, 0.39, 0.03);
// Windows across the bow end of the cabin.
for (const z of [-0.23, 0, 0.23]) box(taxi, rail, 1.135, 0.77, z, 0.03, 0.34, 0.185);
box(taxi, yellow, -0.2, 1.04, 0, 3.02, 0.12, 0.91);
box(taxi, yellow, 0.73, 1.25, 0, 0.62, 0.42, 0.6);
box(taxi, dark, 0.73, 1.26, 0.31, 0.49, 0.24, 0.03);
box(taxi, yellow, 0.73, 1.49, 0, 0.79, 0.08, 0.72);
box(taxi, rail, 0.05, 1.43, 0, 0.033, 0.77, 0.04);
box(taxi, basic(0xe63f30), -0.11, 1.7, 0, 0.32, 0.2, 0.04);
for (let i = 0; i < 4; i++)
  mesh(
    taxi,
    new T.TorusGeometry(0.117, 0.042, 5, 10),
    dark,
    i * 0.85 - 1.47,
    0.34,
    0.45,
  );
box(taxi, dark, 1.05, 1.26, 0, 0.033, 0.238, 0.49);
box(taxi, yellow, 1.07, 1.26, 0, 0.024, 0.24, 0.045);
for (const side of [-1, 1]) {
  box(taxi, rail, 1.28, 0.57, side * 0.36, 1.11, 0.035, 0.035);
  for (let j = 0; j < 5; j++)
    box(taxi, rail, 1 + j * 0.2, 0.5, side * 0.36, 0.024, 0.17, 0.024);
}
// Isolate the boat's materials from the shared rails and city lights.
const taxiMaterials = new Map();
for (const part of taxi.children) {
  const source = part.material;
  if (!taxiMaterials.has(source)) {
    const material = source.clone();
    // Hidden above the underside of the deck, it comes out from beneath the
    // bridge. Everything nearer than that is below the line already.
    material.clippingPlanes = [aboveDeck];
    taxiMaterials.set(source, material);
  }
  part.material = taxiMaterials.get(source);
}
merge(taxi);
// Foam stays where the boat left it, spreading and thinning out behind.
const wake = new T.InstancedMesh(cube, new T.MeshBasicMaterial({
  color: 0xeaf6ff, transparent: true, opacity: 0.72, depthWrite: false, clippingPlanes: [aboveDeck],
}), 150);
wake.frustumCulled = wake.visible = false;
city.add(wake);
const foam = new T.Object3D();
await officeLoading.stage(1);
const river = buildRiver({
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
});
cues.gust = wind.blow;
cues.dog = river.walkDog;
cues.lamps = river.lamps;
cues.operator = river.operator;
// CTA 5000-series cars. Paint the fluting, glazing and legends at the same
// scale on each car, with separate geometry for the roof, trucks and cab.
// Wheel centers sit 0.11 above the car origin with a radius of 0.13.
const trainScale = 0.8;
const train = group(city, 0, river.railTop + 0.02 * trainScale, 0);
train.scale.setScalar(trainScale);
const steel = new T.MeshLambertMaterial({ color: 0xb2b5c0 }),
  roofMetal = new T.MeshLambertMaterial({ color: 0x808595 }),
  cabBlue = new T.MeshLambertMaterial({ color: 0x124693 });
const runningLight = fixed(basic(0xfffbc2)),
  marker = fixed(basic(0xe74224));
const carPitch = 5.74;
// Only the passenger windows emit light. The shell and doors reflect the sky.
const cabinMap = texture(1024, 192, (c) => {
  c.fillStyle = "black";
  c.fillRect(0, 0, 1024, 192);
  for (const x of [19, 121, 353, 464, 575, 828, 928]) {
    const w = x === 19 || x === 928 ? 77 : 96;
    c.fillStyle = "#fff";
    c.fillRect(x + 5, 47, w - 10, 29);
    c.fillStyle = "#aaa";
    c.fillRect(x + 5, 29, w - 10, 12);
    c.fillStyle = "#777";
    c.fillRect(x + 5, 76, w - 10, 16);
  }
  c.fillStyle = "white";
  for (const x of [233, 690])
    for (let j = 0; j < 2; j++) c.fillRect(x + 13 + j * 49, 30, 30, 67);
}).map;
function carSide(number, reverse) {
  const material = texture(
    1024,
    192,
    (c) => {
      // The train is mirrored to run the other way, so its paint is drawn
      // mirrored too, which leaves the lettering the right way round.
      if (reverse) {
        c.translate(1024, 0);
        c.scale(-1, 1);
      }
      const body = c.createLinearGradient(0, 0, 0, 192);
      for (const [stop, color] of [
        [0, "#979bab"],
        [0.12, "#f1e9dd"],
        [0.64, "#c5c5c7"],
        [1, "#777e8b"],
      ])
        body.addColorStop(stop, color);
      c.fillStyle = body;
      c.fillRect(0, 0, 1024, 192);
      for (let y = 103; y < 180; y += 9) {
        c.fillStyle = "#7a8088";
        c.fillRect(0, y, 1024, 3);
        c.fillStyle = "#eeece2";
        c.fillRect(0, y + 3, 1024, 3);
      }
      function rect(x, y, w, h, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fill();
      }
      function windowPane(x, w) {
        rect(x, 23, w, 76, 9, "#242633");
        rect(x + 5, 29, w - 10, 64, 6, "#65859d");
        rect(x + 5, 29, w - 10, 12, 3, "#374653");
        rect(x + 5, 43, w - 10, 4, 0, "#2e2e3a");
        rect(x + 7, 76, w - 14, 16, 2, "#354451");
      }
      for (const x of [19, 121, 353, 464, 575, 828, 928])
        windowPane(x, x === 19 || x === 928 ? 77 : 96);
      for (const x of [233, 690]) {
        rect(x, 12, 106, 170, 8, "#303440");
        for (let j = 0; j < 2; j++) {
          const left = x + 5 + j * 49;
          rect(left, 16, 46, 161, 5, "#b6babe");
          rect(left + 4, 24, 38, 79, 7, "#202534");
          rect(left + 8, 30, 30, 67, 4, "#526a82");
        }
      }
      for (const x of [number % 2 ? 89 : 936]) {
        for (const [r, color] of [
          [68, "#bd163b"],
          [62, "white"],
          [55, "#0862aa"],
        ]) {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x, 172, r, 0, 7);
          c.fill();
        }
        c.save();
        c.translate(x, 164);
        c.fillStyle = "white";
        c.textAlign = "center";
        c.font = "italic bold 53px Arial";
        c.fillText("cta", 0, 0);
        c.restore();
      }
      rect(450, 108, 126, 32, 2, "#161a22");
      c.save();
      c.translate(513, 132);
      c.fillStyle = "#fdb740";
      c.font = "bold 24px monospace";
      c.textAlign = "center";
      c.fillText("LOOP", 0, 0);
      c.restore();
      c.fillStyle = "#24272e";
      c.font = "bold 18px Arial";
      c.fillText(String(number), 354, 18);
    },
    true,
  );
  material.emissiveMap = cabinMap;
  material.emissive.set(0xffcb83);
  return material;
}
const trainSides = [];
// One car on each train wears a livery. A single pair of textures is repainted
// between trains, while the track is empty.
const wrap = texture(1024, 192, () => {}, true);
wrap.emissiveMap = texture(1024, 192, () => {}).map;
wrap.emissive.set(0xffffff);
// Allocate the six panels only when the whole-train wrap first appears.
// The drawing is the same every time, so it is only made once. way is how the
// cars are mirrored, which also puts the slices in order when the train is on
// its roof.
let dogPanels, dogSlice;
function dressChicagoDog(way) {
  const count = trainSides.length;
  dogSlice ??= chicagoDog(count, 1024 * carPitch / 5.56);
  dogPanels ??= trainSides.map(() => {
    const side = texture(1024, 192, () => {}, true);
    side.emissiveMap = texture(1024, 192, () => {}).map;
    side.emissive.set(0xffffff);
    return side;
  });
  trainSides.forEach(({ face }, i) => {
    const side = dogPanels[i];
    const panel = (c) => dogSlice(c, way === 1 ? count - 1 - i : i);
    for (const map of [side.map, side.emissiveMap]) {
      const c = map.image.getContext("2d");
      c.save();
      if (way < 0) {
        c.translate(1024, 0);
        c.scale(-1, 1);
      }
      if (map === side.map) paintLivery(c, "hotdog", 0, 5010 + i, panel);
      else paintGlow(c, "hotdog", 0, panel);
      c.restore();
      map.needsUpdate = true;
    }
    face.material = side;
  });
}
let queue = [], wrapped = -1, lastPass = null;
// The next train can be sent early, wearing a livery picked in advance.
let nextWrap = null, trainSoon = false, headStart = 0;
// On April Fools' Day it crosses on its roof.
let overturned = false;
const trainHeight = train.position.y;
cues.train = (name) => {
  nextWrap = name || null;
  trainSoon = true;
};
// Now and then one car runs with its cabin lights out.
let darkCar = -1, darkNext = false, blinkAt = null;
// How its lights stutter over the river, as seconds and brightness.
const stutter = [[0.07, 0.5], [0.1, 0], [0.06, 0.8], [0.22, 0], [0.5, 1], [0.06, 0.25], [0.12, 0.9], [0.05, 0]];
const stutterTime = stutter.reduce((sum, [time]) => sum + time, 0);
function stutterAt(age) {
  for (const [time, bright] of stutter) if ((age -= time) < 0) return bright;
  return 0;
}
cues.darkCar = () => (darkNext = true);
function darkenCar(direction) {
  const before = darkCar;
  darkCar = -1;
  // The hot dog stays whole, unless a dark car was asked for.
  if (darkNext || (wrap.name !== "hotdog" && chance() < 1 / 7)) {
    // Not the wrapped car, and seldom the first.
    const others = [1, 2, 3, 4, 5].filter((i) => i !== wrapped);
    darkCar = wrapped !== 0 && chance() < 0.05
      ? 0 : others[Math.floor(chance() * others.length)];
  }
  darkNext = false;
  // Its lights try to catch once on the bridge. This is where, across it.
  blinkAt = darkCar >= 0 ? -6 + 3 * chance() : null;
  lightCars();
  if (darkCar >= 0 || before >= 0)
    trainReflection.userData.paint(darkCar < 0 ? -1 : direction === 1 ? 5 - darkCar : darkCar);
}
function lightCars(blink = 0) {
  trainSides.forEach(({ sides }, i) => {
    for (const side of dogPanels ? [...sides, dogPanels[i]] : sides)
      side.emissiveIntensity = wrap.emissiveIntensity * (i === darkCar ? blink : 1);
  });
}
function dressTrain(pass, way, direction) {
  // Show every livery once, in a new order each round, before any repeats.
  if (!queue.length) {
    const shown = wrap.name;
    queue = [...liveries];
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    // The first of a round is taken from the end, and is never the last one seen.
    if (queue[queue.length - 1] === shown) queue.unshift(queue.pop());
  }
  if (holiday === "pride" && !nextWrap) wrap.name = "pride";
  else if (nextWrap) {
    wrap.name = nextWrap;
    queue = queue.filter((name) => name !== nextWrap);
    nextWrap = null;
  } else wrap.name = queue.pop();
  if (wrap.name === "hotdog") {
    dressChicagoDog(way);
    darkenCar(direction);
    lastPass = pass;
    return;
  }
  // Any car but the one that carried it last time.
  wrapped = (wrapped + 1 + Math.floor(Math.random() * (trainSides.length - 1))) % trainSides.length;
  const { season } = weather.exterior;
  for (const [map, paint] of [
    [wrap.map, (c) => paintLivery(c, wrap.name, season, 5010 + wrapped)],
    [wrap.emissiveMap, (c) => paintGlow(c, wrap.name, season)],
  ]) {
    const c = map.image.getContext("2d");
    c.save();
    // Mirrored for a train running the other way, as in carSide().
    if (way < 0) {
      c.translate(1024, 0);
      c.scale(-1, 1);
    }
    paint(c);
    c.restore();
    map.needsUpdate = true;
  }
  trainSides.forEach(({ face, sides }, i) => {
    face.material = i === wrapped ? wrap : sides[way === 1 ? 0 : 1];
  });
  darkenCar(direction);
  lastPass = pass;
}
for (const m of [steel, roofMetal, cabBlue]) fixed(m);
for (let j = 0; j < 6; j++) {
  const car = group(train, -j * carPitch);
  box(car, steel, 0, 0.73, 0, 5.57, 1.03, 1.05);
  box(car, roofMetal, 0, 1.264, 0, 5.48, 0.096, 0.91);
  box(car, steel, 0, 1.319, 0, 5.32, 0.054, 0.71);
  box(car, dark, 0, 0.16, 0, 5.36, 0.14, 0.89);
  box(car, roofMetal, 0, 0.11, 0, 1.59, 0.21, 0.87);
  box(car, dark, -2.85, 0.28, 0, 0.22, 0.15, 0.24);
  const sides = [carSide(5010 + j, false), carSide(5010 + j, true)];
  const face = panel(car, sides[0], 0, 0.733, 0.53, 5.56, 1.03);
  trainSides.push({ face, sides });
  for (const x of [-1.84, 1.84]) {
    box(car, dark, x, 0.12, 0, 0.97, 0.17, 0.94);
    for (const dx of [-0.34, 0.34])
      for (const z of [-0.44, 0.44])
        cyl(car, dark, x + dx, 0.11, z, 0.13, 0.13, 0.17, 12).rotation.x =
          Math.PI / 2;
  }
  for (const x of [-2.8, 2.8]) {
    box(car, cabBlue, x, 0.7, 0, 0.075, 0.96, 1.034);
    box(car, dark, x, 0.965, 0, 0.09, 0.41, 0.95);
    box(car, steel, x, 0.745, 0, 0.102, 0.99, 0.288);
    for (const z of [-0.39, 0.39]) {
      box(car, j === 0 ? runningLight : marker, x, 0.49, z, 0.13, 0.124, 0.125);
      box(car, marker, x, 1.21, z, 0.111, 0.06, 0.074);
    }
  }
}
// Reflect the lit windows in the channel. The window map travels with the
// train while the ripples that break it up stay with the water. The banks
// are taller than this plane, so they trim its ends.
let trainGlow = 0;
const trainLength = (5 * carPitch + 5.6) * trainScale;
const reflectionWidth = 20;
const trainReflection = (() => {
  // One band to a car, from the left. The car with its lights out has none.
  const paint = (c, missing) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 1024, 32);
    const pitch = (carPitch * trainScale * 1024) / trainLength;
    // Moving water blurs each car's windows into a single warm band.
    for (let j = 0; j < 6; j++) {
      if (j === missing) continue;
      const band = c.createLinearGradient(j * pitch, 0, (j + 1) * pitch, 0);
      band.addColorStop(0.03, "#000");
      band.addColorStop(0.22, "#ff9a42");
      band.addColorStop(0.78, "#ff9a42");
      band.addColorStop(0.97, "#000");
      c.fillStyle = band;
      c.fillRect(j * pitch, 0, pitch, 32);
    }
    const fade = c.createLinearGradient(0, 0, 0, 32);
    fade.addColorStop(0, "#000");
    fade.addColorStop(0.3, "#0000");
    fade.addColorStop(1, "#000");
    c.fillStyle = fade;
    c.fillRect(0, 0, 1024, 32);
  };
  const windows = texture(1024, 32, (c) => paint(c, -1));
  const ripples = document.createElement("canvas");
  ripples.width = 512;
  ripples.height = 128;
  const c = ripples.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 128);
  // Use a separate sequence so the rest of the city keeps its layout.
  let state = 91;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1000; i++) {
    const tone = Math.round(90 + rand() * 165);
    c.fillStyle = "rgb(" + [tone, tone, tone] + ")";
    c.fillRect(rand() * 512, Math.floor(rand() * 128), 5 + rand() * 20, 1);
  }
  windows.alphaMap = new T.CanvasTexture(ripples);
  windows.alphaMap.wrapS = windows.alphaMap.wrapT = T.RepeatWrapping;
  windows.alphaMap.magFilter = T.NearestFilter;
  windows.map.repeat.x = reflectionWidth / trainLength;
  Object.assign(windows, {
    transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending,
  });
  const o = panel(group(city), windows, 0, -1.135, 6.2, reflectionWidth, 7);
  o.rotation.x = -Math.PI / 2;
  o.renderOrder = -1;
  o.userData.paint = (missing) => {
    paint(windows.map.image.getContext("2d"), missing);
    windows.map.needsUpdate = true;
  };
  return o;
})();
function reflectTrain(direction) {
  trainReflection.visible = train.visible && trainGlow > 0.02;
  if (!trainReflection.visible) return;
  const nose = 2.8 * trainScale;
  const left = train.position.x - (direction === 1 ? trainLength - nose : nose);
  const { map, alphaMap } = trainReflection.material;
  map.offset.x = (-reflectionWidth / 2 - left) / trainLength;
  alphaMap.offset.set(0.004 * Math.sin(elapsed * 1.3), (elapsed * 0.012) % 1);
  trainReflection.material.opacity = trainGlow;
}
// A dusting along the roofs. The camera sits level with them, so most of it
// has to show as an uneven lip over the near edge.
const trainSnow = group(train);
{
  const snow = new T.MeshLambertMaterial({
    color: 0xf1f5ff, emissive: 0x9aa6cf, emissiveIntensity: 0.22,
  });
  for (let j = 0; j < 6; j++) {
    const x = -j * carPitch;
    box(trainSnow, snow, x, 1.374, 0, 5.3, 0.06, 0.73);
    box(trainSnow, snow, x, 1.322, 0, 5.46, 0.04, 0.95);
    for (let i = 0; i < 17; i++) {
      const lump = Math.sin(i * 2.3 + j * 1.9) + 0.6 * Math.sin(i * 5.1 + j);
      const h = 0.13 + 0.045 * lump;
      box(trainSnow, snow, x - 2.6 + i * 0.325, 1.33 - h / 2, 0.525, 0.325, h, 0.06);
      box(trainSnow, snow, x - 2.6 + i * 0.325, 1.41 + 0.018 * lump, 0.14, 0.325, 0.07, 0.42);
    }
  }
}
merge(trainSnow);
// Two instanced layers beyond the original blocks. Keep the central sky open.
const officeSeed = seed;
[-46, -62].forEach((z, layer) => {
  const row = group(city, 0, 0, z);
  const glass = ["#455475", "#394362", "#585370"].map((color, i) => {
    skipFacade(14, 42, 0.085);
    return apart(90 + i + layer * 7, () => facade(44, 60, color, 0.085));
  });
  const crowns = [0x434762, 0x484c66];
  for (let x = -94; x < 94;) {
    const w = 2.4 + random() * 4.3;
    const center = x + w / 2;
    const gap = T.MathUtils.smoothstep(Math.abs(center - 3), 4, 18);
    const h = 6.8 + layer * 1.9 + random() ** 2 * (2.1 + 7.6 * gap);
    const depth = -random() * 5;
    const wall = glass[Math.floor(random() * glass.length)];
    const tower = mesh(row, new T.BoxGeometry(), wall, center, h / 2 - 1, depth);
    tower.scale.set(w, h, 3.6);
    glaze(tower, w, h, 3.6, 44, 60);
    random();
    roofline(row, ++plot, center, h - 1.02, depth, w, 3.2, crowns);
    x += w + 0.28;
  }
});
seed = officeSeed;

function updateLighting() {
  const exterior = weather.exterior;
  const { season, day, night, hour, clouds, snow, rain, holiday } = exterior;
  river.frame(innerWidth / innerHeight);
  reflectSky(exterior);
  const dusk = 1 - day - night;
  const tint = [0xd4e7ff, 0xe1f0ff, 0xfff5e3, 0xffdeae][season];
  const twilight = hour < 12 ? 0xf5adb5 : 0xff823d;
  const diffuse = new T.Color(0x8194cc)
    .lerp(new T.Color(tint), day)
    .lerp(new T.Color(0xbacbde), clouds)
    .lerp(new T.Color(0x8097dc), night);
  // Cooler sky fill keeps the shadowed sides distinct from the low sun.
  skylight.color.copy(diffuse).lerp(new T.Color(0x829fdd),
    (0.22 * day + 0.42 * dusk) * (1 - clouds));
  skylight.groundColor
    .set(season === 0 ? 0xc0cde6 : 0x8e8493)
    .lerp(new T.Color(0x5c5683), night);
  skylight.intensity = (1.15 + day * 1.34) * (1 - night) + night * 0.58;
  directLight.color
    .set(twilight)
    .lerp(new T.Color(tint), day)
    .lerp(new T.Color(0x839ede), night);
  const azimuth = (hour - 12.5) * 0.21;
  directLight.position.set(azimuth, 0.24 + day, 0.78);
  directLight.color.lerp(new T.Color(0xffcf98), day * (1 - clouds) * 0.38);
  directLight.intensity =
    (1.95 + 0.2 * day) * (1 - 0.82 * clouds) * (1 - night) + 0.2 * night;
  const glow = night + 0.66 * dusk + 0.18 * clouds * day;
  windowGlow = 0.055 + 1.22 * glow;
  for (const wall of facades) wall.emissiveIntensity = windowGlow;
  skyline.fog.color.set(hour < 12 ? 0xe0a39d : 0xd08a82)
    .lerp(haze, day).lerp(new T.Color(0x282c51), night);
  // Match the apparent depth on phones where the city is scaled down.
  const scale = cityScale();
  skyline.fog.near = cityCam.position.z + 6 * scale;
  skyline.fog.far = cityCam.position.z + scale * (78 - 13 * clouds - 6 * dusk);
  water.color.set(0xffdbcb).lerp(new T.Color(0xe5f4ff), day)
    .lerp(new T.Color(holiday === "patrick" ? 0x9ab89a : 0x727eac), night);
  river.light(glow, day, night, water.color, snow, season, rain, holiday,
    holiday === "marathon" && hour >= 7 && night < 0.3, exterior.sun);
  cloudShade.value.z = 0.17 * day * (1 - clouds);
  ledgeSnow.visible = trainSnow.visible = snow;
  snowCover.value = pane.uniforms.frost.value = snow ? 1 : 0;
  pane.uniforms.rain.value = rain ? 1 : 0;
  trainGlow = night + 0.45 * dusk;
  ambient.color.set(0xffe3d0).lerp(diffuse, 0.52 + 0.38 * night);
  ambient.groundColor.set(0xad7770).lerp(new T.Color(0x705471), night);
  ambient.intensity = 2.36 - 0.24 * day - 0.78 * night + 0.3 * clouds * day;
  sun.position.set(azimuth * 6, 3 + 5 * day, -7);
  sun.color.copy(directLight.color);
  sun.intensity = directLight.intensity * (1 + day * 0.23);
  sun.shadow.intensity = 0.75 - clouds * 0.46;
  sun.shadow.needsUpdate = true;
  requestDraw();
  wrap.emissiveIntensity =
    0.07 +
    0.8 * night +
    0.36 * (1 - day - night) +
    0.18 * clouds * (1 - night);
  lightCars();
}

await officeLoading.stage(2);
// Keep the window in its own group so batching preserves its shadow casters.
const windowFrame = group(room);
for (let x of [-5.8, 5.8]) {
  box(windowFrame, black, x, 3, -1.75, 0.15, 13, 0.27);
  box(windowFrame, wood, x - 0.08, 3, -1.64, 0.032, 13, 0.08);
}
box(windowFrame, black, 0, 1.29, -1.75, 22, 0.13, 0.34);
box(windowFrame, wood, 0, 1.18, -1.55, 22, 0.16, 0.7);
// The 'L', simplified. Each line is a path from its terminal, and shared track
// runs side by side as it does on the wall maps in the stations.
function trainMap(x, y, z) {
  box(room, 0xb9d3df, x + 0.52, y + 0.02, z - 0.003, 0.2, 1.58, 0.006);
  let layer = 0;
  function route(color, points, width = 0.03) {
    layer += 0.0015;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const run = Math.hypot(bx - ax, by - ay);
      box(room, color, x + (ax + bx) / 2, y + (ay + by) / 2, z + layer,
        run + width * 0.8, width, 0.004).rotation.z = Math.atan2(by - ay, bx - ax);
    }
  }
  const red = 0xc60c30, blue = 0x00a1de, brown = 0x62361b, green = 0x009b3a,
    orange = 0xf9461c, purple = 0x522398, pink = 0xe27ea6, yellow = 0xf9e300;
  // Howard is where Red, Purple and Yellow meet.
  route(yellow, [[-0.16, 0.6], [0.02, 0.6], [0.1, 0.55]]);
  route(purple, [[0.06, 0.76], [0.06, 0.68], [0.14, 0.58], [0.14, 0.26], [0.17, 0.2], [0.17, 0.02]], 0.022);
  // Brown swings in from Kimball to run beside Red, then circles the Loop.
  route(brown, [[-0.24, 0.43], [-0.24, 0.36], [-0.04, 0.36], [0.075, 0.27], [0.075, 0.2],
    [0.14, 0.14], [0.14, 0.02]]);
  route(blue, [[-0.56, 0.4], [-0.44, 0.4], [-0.02, 0.08], [0.2, 0.08], [0.2, -0.2], [-0.56, -0.2]]);
  route(green, [[-0.56, 0.02], [0.14, 0.02], [0.32, 0.02], [0.32, -0.16], [0.29, -0.22],
    [0.29, -0.52], [0.08, -0.52]]);
  route(green, [[0.29, -0.52], [0.38, -0.52]]);
  // Pink turns north to join Green over Lake Street.
  route(pink, [[-0.56, -0.34], [-0.1, -0.34], [-0.1, -0.012], [0.16, -0.012]]);
  route(orange, [[-0.36, -0.58], [-0.36, -0.52], [-0.14, -0.42], [0.14, -0.36], [0.26, -0.26], [0.29, -0.14]]);
  // The Loop, with the lines that circle it.
  for (const [color, inset] of [[brown, 0], [orange, 0.02], [pink, 0.04]])
    route(color, [[0.14 + inset, 0.02 - inset], [0.32 - inset, 0.02 - inset],
      [0.32 - inset, -0.14 + inset], [0.14 + inset, -0.14 + inset], [0.14 + inset, 0.02 - inset]], 0.018);
  route(red, [[0.105, 0.58], [0.105, 0.24], [0.25, 0.12], [0.25, -0.74]]);
}
// The office carries on past the window. On wide screens its walls and
// curtains frame the view, so the ends of the city stay out of sight.
for (const side of [-1, 1]) {
  const at = (x) => side * x;
  const paint = 0x4a5564, shade = 0x3b4452;
  box(room, paint, at(11), 4.9, -1.8, 10.1, 8, 0.1);
  box(room, shade, at(10.7), 4.9, 3.5, 0.1, 8, 10.8);
  // Paneling to the height of the monitor, with a rail along the top.
  for (let i = 0; i < 9; i++)
    box(room, i % 2 ? 0x53301f : 0x4b2a1c, at(6.4 + i * 0.52), 1.7, -1.73, 0.5, 1.3, 0.06);
  box(room, wood, at(11), 2.39, -1.7, 10, 0.09, 0.12);
  box(room, wood, at(6.03), 4.9, -1.66, 0.24, 8, 0.12);
  // Drapes gathered back from the glass.
  for (let i = 0; i < 7; i++)
    cyl(room, i % 2 ? 0x8f7f6a : 0xa8967c, at(6.28 + i * 0.17), 4.9, -1.5 + (i % 2) * 0.07,
      0.12, 0.13 + (i % 3) * 0.012, 7.1, 6);
  // A frame on each side: the city's flag, and its trains.
  const x = at(8.85), y = 3.95, z = -1.72;
  const [w, h] = side < 0 ? [1.7, 1.1] : [1.24, 1.62];
  box(room, 0x2a1b17, x, y, z, w + 0.16, h + 0.16, 0.07);
  box(room, 0xe9e2d2, x, y, z + 0.03, w, h, 0.03);
  if (side < 0) {
    for (const dy of [-0.31, 0.31]) box(room, 0x7fb4d6, x, y + dy, z + 0.047, 1.7, 0.18, 0.01);
    for (let i = 0; i < 4; i++)
      for (const turn of [0, Math.PI])
        mesh(room, new T.CircleGeometry(0.125, 3), 0xc0282d, x + (i - 1.5) * 0.36, y, z + 0.055)
          .rotation.z = Math.PI / 2 + turn;
  } else {
    trainMap(x, y, z + 0.047);
  }
}
// The pane itself. One draw holds the glare, the lamp's reflection after dark,
// rain running down in wet weather and frost in the corners in winter.
const pane = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    night: { value: 0 }, lampOn: { value: 1 }, lampAt: { value: new T.Vector2(2, 2.8) },
    lampTint: { value: new T.Vector3(1, 0.62, 0.3) },
    frost: { value: 0 }, rain: { value: 0 }, time: { value: 0 },
  },
  vertexShader: `
    varying vec2 at;
    void main() {
      at = position.xy + vec2(0.0, 11.35);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform float night, lampOn, frost, rain, time;
    uniform vec2 lampAt;
    uniform vec3 lampTint;
    varying vec2 at;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 437.58); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f *= f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    vec4 over(vec4 top, vec4 under) {
      float a = top.a + under.a * (1.0 - top.a);
      return vec4((top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 0.0001), a);
    }
    float streak(float d, float from, float to) {
      return smoothstep(from, from + 0.015, d) * smoothstep(to, to - 0.015, d);
    }
    void main() {
      vec4 c = vec4(0.62, 0.8, 0.8, 0.035);
      // Slanted glare in the two outer thirds, clear of the middle.
      float d = at.x + at.y * 0.55;
      float glare = streak(d, -2.75, -1.75) + 0.8 * streak(d, -1.6, -1.42)
        + 0.9 * streak(d, 5.25, 6.0) + 0.7 * streak(d, 6.15, 6.3);
      glare *= smoothstep(1.4, 3.6, at.y);
      c = over(vec4(0.93, 0.97, 1.0, glare * mix(0.13, 0.065, night)), c);
      // The frame shades the edge of the glass.
      float edge = min(5.72 - abs(at.x), at.y - 1.36);
      c = over(vec4(0.03, 0.03, 0.06, 0.3 * (1.0 - smoothstep(0.0, 0.3, edge))), c);
      // The lamp's glow, caught in the dark glass around it.
      vec2 l = (at - lampAt) * vec2(0.7, 1.0);
      c = over(vec4(lampTint, 0.3 * exp(-dot(l, l) * 1.1) * night * lampOn), c);
      if (rain > 0.0) {
        // Beads that sit still, and a few that gather and run.
        vec2 g = at * 5.5;
        vec2 cell = floor(g), f = fract(g) - 0.5;
        f -= (vec2(hash(cell), hash(cell + 7.0)) - 0.5) * 0.6;
        float r = 0.05 + 0.09 * hash(cell + 3.0);
        float bead = step(0.62, hash(cell + 11.0)) * smoothstep(r, r * 0.6, length(f * vec2(1.0, 0.85)));
        float lit = smoothstep(-r, r, f.y - f.x * 0.4);
        float lane = floor(at.x * 2.4);
        float speed = 0.25 + 0.5 * hash(vec2(lane, 2.0));
        // In thousandths, to come out even when the clock starts over. See wind.js.
        float fall = fract(at.y * 0.16 + time * floor(speed * 160.0 + 0.5) / 1000.0 + hash(vec2(lane, 5.0)));
        float wobble = 0.05 * sin(at.y * 5.0 + lane * 3.0);
        float off = abs(fract(at.x * 2.4) - 0.3 - 0.4 * hash(vec2(lane, 9.0)) - wobble);
        float live = step(0.5, hash(vec2(lane, 13.0)));
        float trail = live * smoothstep(0.035, 0.012, off) * smoothstep(0.55, 0.0, fall);
        float drop = live * smoothstep(0.08, 0.04, length(vec2(off, fall * 6.0 / 1.2 - 0.05)));
        c = over(vec4(mix(vec3(0.3, 0.4, 0.5), vec3(0.95, 0.98, 1.0), lit), 0.42 * bead * rain), c);
        c = over(vec4(0.88, 0.94, 1.0, (0.16 * trail + 0.5 * drop) * rain), c);
      }
      if (frost > 0.0) {
        // Ice creeps in from the corners and along the sill.
        vec2 corner = vec2(5.72 - abs(at.x), at.y - 1.36);
        float reach = 1.0 / (0.35 + corner.x) + 0.8 / (0.45 + corner.y) - 1.15;
        float grain = 0.6 * noise(at * 3.0) + 0.4 * noise(vec2(at.x + at.y, at.x - at.y) * 9.0);
        float ice = smoothstep(0.45, 1.5, reach * (0.55 + grain));
        float fern = 0.7 + 0.3 * step(0.5, noise(vec2(at.x * 2.0 + at.y, at.y * 2.0 - at.x) * 7.0));
        c = over(vec4(mix(vec3(0.86, 0.93, 1.0), vec3(0.42, 0.5, 0.72), night), 0.62 * ice * fern * frost), c);
      }
      gl_FragColor = c;
    }`,
});
// Tall enough for a phone, which sees much further up.
const glazing = panel(room, pane, 0, 11.35, -1.7, 11.44, 20);
// Snow gathers on the outer half of the frame, a little unevenly.
const ledgeSnow = group(windowFrame);
const settled = new T.MeshLambertMaterial({ color: 0xf1f5ff });
const snowDepth = (i) => 0.034 + 0.012 * Math.sin(i * 1.7) + 0.009 * Math.sin(i * 0.6);
for (let i = 0; i < 40; i++) {
  const h = snowDepth(i);
  box(ledgeSnow, settled, (i - 19.5) * 0.55, 1.355 + h / 2, -1.85, 0.55, h, 0.13);
}
merge(ledgeSnow);
// Solid backing under the seams and behind the sill, including grazing views.
const underside = box(room, 0x351b1b, 0, 0.78, 3.5, 22, 0.4, 10.7);
// The wall below the sill, seen only while the desk is dropping away.
box(room, 0x3a2016, 0, -3.4, -1.55, 22, 8.4, 0.4);
box(room, 0x371d1b, 0, 0.93, -1.53, 22, 0.45, 0.52);
for (let i = 0; i < 28; i++)
  box(room, wood, 0, 0.89, -1.18 + i * 0.35, 22, 0.22, 0.344);
// Computer
function shadowPaint(rectangular = false) {
  const material = texture(64, 64, (c) => {
    if (rectangular) {
      for (let i = 1; i <= 11; i++) {
        c.fillStyle = "rgba(23, 13, 26," + i * 0.016 + ")";
        c.fillRect(i, i, 64 - 2 * i, 64 - 2 * i);
      }
      return;
    }
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0.48, "#150817ac");
    g.addColorStop(0, "#150817ef");
    g.addColorStop(1, "#18071700");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  material.transparent = true;
  material.depthWrite = false;
  return material;
}
// These fade on their own, so each needs its own material.
function shadow(x, z, w, d) {
  const o = panel(table, shadowPaint(), x, 1.003, z, w, d);
  o.rotation.x = -Math.PI / 2;
  return o;
}
const roundContact = shadowPaint(),
  squareContact = shadowPaint(true);
// Attach contact shadows to the object so they follow responsive transforms.
function contact(parent, w, d, rectangular = false, y = 0.004) {
  const paint = rectangular ? squareContact : roundContact;
  panel(parent, paint, 0, y, 0, w, d).rotation.x = -Math.PI / 2;
}
const pc = group(room, -1.54, 1, -0.04);
pc.rotation.y = 0.31;
const graphite = grain("#444050"),
  edge = grain("#827880"),
  shell = grain("#beb19a");
function bevel(g, m, x, y, z, w, h, d, r) {
  const shape = new T.Shape();
  const a = w / 2 - r,
    b = h / 2 - r;
  shape.moveTo(-a, -b);
  shape.lineTo(a, -b);
  shape.lineTo(a, b);
  shape.lineTo(-a, b);
  shape.closePath();
  return mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: d - 2 * r,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 1,
    }),
    m,
    x,
    y,
    z - d / 2 + r,
  );
}
bevel(pc, graphite, 0, 0.109, 0, 2.12, 0.21, 1.16, 0.035);
cyl(pc, black, 0, 0.25, 0, 0.73, 0.86, 0.22);
bevel(pc, shell, 0, 1.19, -0.36, 2.24, 1.58, 1.48, 0.12);
bevel(pc, graphite, 0, 1.19, 0.25, 2.5, 1.8, 0.31, 0.065);
bevel(pc, cream, 0, 1.19, 0.46, 2.55, 1.87, 0.39, 0.072);
bevel(pc, metal, 0, 1.27, 0.67, 2.29, 1.45, 0.086, 0.036);
bevel(pc, black, 0, 1.27, 0.724, 2.21, 1.39, 0.068, 0.031);
for (let i = 0; i < 15; i++)
  box(pc, graphite, -1.13 + i * 0.039, 0.416, 0.664, 0.019, 0.106, 0.023);
for (let i = 0; i < 4; i++)
  box(pc, metal, 0.44 + i * 0.117, 0.42, 0.67, 0.086, 0.06, 0.047);
box(pc, graphite, 1.039, 0.42, 0.67, 0.222, 0.136, 0.04);
box(pc, basic(0x8bff7a), 1.039, 0.42, 0.697, 0.114, 0.041, 0.02);
for (let i = 0; i < 10; i++)
  box(pc, graphite, 1.122, 1.56, -0.73 + i * 0.073, 0.025, 0.49, 0.034);
const screen = texture(768, 468, () => {});
let backdrop = null, backdropAt = 0;
function lightScreen(c) {
  const g = c.createRadialGradient(388, 189, 8, 388, 219, 451);
  g.addColorStop(0, "#124354");
  g.addColorStop(1, "#061522");
  c.fillStyle = g;
  c.fillRect(0, 0, 768, 468);
}
function writeScreen(c, note, command, scroll) {
  c.save();
  c.translate(0, -scroll);
  c.fillStyle = "#fff5ca";
  c.shadowColor = "#49efee";
  c.shadowBlur = 7;
  if (note) {
    c.font = "bold 41px monospace";
    const lines = [""];
    for (const word of note.split(" ")) {
      if (c.measureText(lines.at(-1) + word).width > 660) lines.push("");
      lines[lines.length - 1] += word + " ";
    }
    lines.forEach((line, i) =>
      c.fillText(line, 46, 188 + (i - (lines.length - 1) / 2) * 53, 670),
    );
  } else {
    c.font = "bold 126px Arial";
    c.fillText("Tyler Gibbs", 44, 229, 677);
  }
  c.shadowBlur = 0;
  c.fillStyle = "#90fcdc";
  c.font = "bold 43px monospace";
  const prompt = "> " + (command || "projects/");
  const promptX = 47;
  c.fillText(prompt, promptX, 344);
  const cursorX = promptX + c.measureText(prompt).width + 5;
  if (command) {
    c.fillStyle = "#f7f3d4";
    c.fillRect(cursorX, 312, 21, 37);
  } else {
    // Align the blinking mesh's left edge with the typed command cursor.
    cursor.position.x = (cursorX / c.canvas.width - 0.5) * crt.geometry.parameters.width
      + cursor.geometry.parameters.width / 2;
  }
  c.restore();
  c.fillStyle = "#0002";
  for (let j = 0; j < 468; j += 5) c.fillRect(0, j, 768, 2);
}
// With something running behind the name, the glass and the writing are each
// painted once and laid under and over it.
const layers = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: 768, height: 468 }));
let written = null;
function runScreen(note) {
  const [under, over] = layers.map((layer) => layer.getContext("2d"));
  if (written === null) lightScreen(under);
  if (written !== note) {
    over.clearRect(0, 0, 768, 468);
    writeScreen(over, note, "", 0);
    written = note;
  }
  const c = screen.map.image.getContext("2d");
  c.drawImage(layers[0], 0, 0);
  c.save();
  backdrop(c, elapsed);
  c.restore();
  c.drawImage(layers[1], 0, 0);
}
function displayScreen(note = "", command = "", scroll = 0) {
  // Smooth the letters while they move, and keep them crisp otherwise.
  screen.map.magFilter = backdrop ? T.LinearFilter : T.NearestFilter;
  if (backdrop && !command && !scroll) runScreen(note);
  else {
    const c = screen.map.image.getContext("2d");
    lightScreen(c);
    writeScreen(c, note, command, scroll);
  }
  screen.map.needsUpdate = true;
}
const monitorGlow = new T.PointLight(0x64deff, 0.4, 2.7);
monitorGlow.position.set(0, 1.08, 1.04);
pc.add(monitorGlow);
screen.map.minFilter = T.LinearMipmapNearestFilter;
const crt = panel(pc, screen, 0, 1.27, 0.762, 2.12, 1.29);
const cursor = panel(crt, basic(0xf7f3d4), 0, -0.266, 0.002, 0.057, 0.1);
displayScreen();
const keyboard = group(pc, 0.06, 0.072, 1.32);
bevel(keyboard, shell, 0, 0, 0, 2.36, 0.135, 0.75, 0.031);
box(keyboard, black, 0, 0.062, 0, 2.26, 0.034, 0.64);
for (let j = 0; j < 5; j++)
  for (let i = 0; i < 16; i++) {
    if (j === 4 && i > 3 && i < 10) continue;
    const space = j === 4 && i === 3;
    box(
      keyboard,
      j === 0 && i === 0
        ? 0xb13825
        : i === 0 || i > 13 || j === 0
          ? metal
          : cream,
      ((space ? 6 : i) - 7.5) * 0.14,
      0.117,
      (j - 2) * 0.126,
      space ? 0.95 : 0.122,
      0.082,
      0.105,
    );
  }
const deskLamp = group(room, 2.58, 1, -0.58);
const brass = new T.MeshPhongMaterial({
  color: 0xc38332,
  specular: 0xffdfa5,
  shininess: 13,
  flatShading: true,
});
const bronze = 0x6a391d;
for (const [y, t, b, h, m] of [
  [0.045, 0.45, 0.47, 0.09, bronze],
  [0.102, 0.411, 0.45, 0.041, brass],
  [0.15, 0.24, 0.4, 0.062, bronze],
  [0.23, 0.101, 0.23, 0.116, brass],
  [0.87, 0.048, 0.065, 1.32, brass],
  [1.41, 0.082, 0.086, 0.16, bronze],
  [1.53, 0.064, 0.108, 0.121, brass],
])
  cyl(deskLamp, m, 0, y, 0, t, b, h, 16);
for (const y of [0.19, 0.31, 0.36, 1.36, 1.46])
  cyl(deskLamp, brass, 0, y, 0, 0.102, 0.102, 0.029, 12);
box(deskLamp, brass, -0.44, 1.44, 0, 1.34, 0.049, 0.052);
const shade = group(deskLamp, -0.44, 1.745, 0.03);
shade.rotation.x = 0.13;
for (const side of [-1, 1]) {
  box(deskLamp, brass, -0.44 + side * 0.65, 1.59, 0, 0.05, 0.31, 0.05);
  cyl(shade, brass, side * 0.668, 0, 0, 0.078, 0.08, 0.126).rotation.z =
    Math.PI / 2;
}
const glassShade = texture(64, 256, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 256);
  for (const [n, v] of [
    [0, "#073829"],
    [0.16, "#156555"],
    [0.29, "#5fb395"],
    [0.34, "#257e62"],
    [0.48, "#115446"],
    [0.74, "#0d4538"],
    [0.92, "#0a7750"],
    [1, "#71c34c"],
  ])
    g.addColorStop(n, v);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 256);
});
for (const [y, r, h] of [
  [0.176, 0.12, 0.062],
  [0.12, 0.21, 0.071],
  [0.03, 0.303, 0.113],
  [-0.106, 0.355, 0.16],
  [-0.204, 0.37, 0.045],
]) {
  const w = 1.16 - Math.max(0, y) * 0.5;
  const piece = bevel(shade, glassShade, 0, y, 0, w, h, r * 2, 0.018);
  const geo = piece.geometry,
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5, (geo.attributes.position.getY(i) + y + 0.23) / 0.46);
}
const bulb = basic(0xffec9a);
bevel(shade, brass, 0, -0.238, 0, 1.205, 0.043, 0.76, 0.013);
bevel(shade, bulb, 0, -0.269, 0, 1.111, 0.037, 0.677, 0.012);
cyl(shade, brass, 0.48, -0.58, 0.072, 0.008, 0.008, 0.64, 6);
cyl(shade, brass, 0.48, -0.905, 0.072, 0.019, 0.049, 0.08, 6);
const light = new T.PointLight(0xffbe63, 6, 4);
light.position.set(-0.49, 1.35, 0.21);
deskLamp.add(light);
target(".lamp", shade, 1.26, 0.79);
const lampTarget = targets[targets.length - 1];


const mug = group(room, 1.99, 1, 0.49);
const porcelain = new T.MeshPhongMaterial({
  color: 0xffecd4,
  specular: 0x6e5849,
  shininess: 22,
  flatShading: true,
});
const dinerBlue = 0x134476;
// An open cup, with the inside wall showing above the coffee.
const cupWall = new T.CylinderGeometry(0.28, 0.262, 0.524, 8, 1, true);
mesh(mug, cupWall, porcelain, 0, 0.3, 0);
const cupInside = new T.CylinderGeometry(0.262, 0.25, 0.2, 8, 1, true);
cupInside.index.array.reverse();
mesh(mug, cupInside, porcelain, 0, 0.462, 0);
cyl(mug, dinerBlue, 0, 0.038, 0, 0.258, 0.23, 0.066, 8);
for (const y of [0.12, 0.46, 0.49])
  // Open rings, since the coffee can sink below them.
  mesh(mug, new T.CylinderGeometry(0.264 + y * 0.035, 0.264 + y * 0.035, 0.014, 8, 1, true), dinerBlue, 0, y, 0);
mesh(
  mug,
  new T.TorusGeometry(0.275, 0.021, 4, 8),
  porcelain,
  0,
  0.566,
  0,
).rotation.x = Math.PI / 2;
// Flat shapes in a few browns. The surface sinks as the coffee goes down.
const brew = group(mug);
for (const [geometry, color, x, y, z] of [
  [new T.CircleGeometry(0.256, 8), 0x7a4522, 0, 0.5, 0],
  [new T.CircleGeometry(0.218, 8), 0x42200f, 0, 0.504, 0],
  [new T.RingGeometry(0.11, 0.155, 3, 1, 1.75, 1.15), 0x7d4a28, 0, 0.508, 0],
  [new T.CircleGeometry(0.024, 5), 0x9c6334, 0.1, 0.508, -0.09],
])
  mesh(brew, geometry, color, x, y, z).rotation.x = -Math.PI / 2;
mesh(mug, new T.TorusGeometry(0.159, 0.047, 4, 7), porcelain, 0.309, 0.32, 0);
target(".coffee", group(mug, 0, 0.33, 0), 0.75, 0.67);
const steam = Array.from({ length: 6 }, () =>
  mesh(
    mug,
    new T.OctahedronGeometry(0.04),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    0,
    0,
    0,
  ),
);
const journal = group(room, 0.69, 1.054, 1.25);
journal.rotation.y = -0.24;
box(journal, 0x632921, 0, 0, 0, 1.56, 0.09, 1.17);
for (const side of [-1, 1]) {
  box(journal, cream, 0.37 * side, 0.06, 0, 0.736, 0.075, 1.13);
  for (let j = 0; j < 3; j++)
    box(
      journal,
      0x926947,
      0.37 * side,
      0.041 + j * 0.017,
      0.566,
      0.735,
      0.004,
      0.002,
    );
}
// A plain ribbon marks the place, folded over the edge of the cover.
{
  const path = [[0.5, 0.074, 0], [0.59, 0.07, 0], [0.606, -0.044, 0.004], [0.79, -0.047, 0.035]];
  const ribbon = new T.BufferGeometry();
  ribbon.setAttribute("position", new T.Float32BufferAttribute(path.flatMap(([z, y, drift]) =>
    [-0.128 - drift, y, z, -0.072 - drift, y, z]), 3));
  ribbon.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7]);
  ribbon.computeVertexNormals();
  mesh(journal, ribbon, 0xa3222c, 0, 0, 0);
}
await officeLoading.stage(3);
const paper = texture(
  1024,
  768,
  (c) => {
    const g = c.createLinearGradient(0, 0, 1024, 0);
    for (const [n, v] of [
      [0, "#e7ce9b"],
      [0.37, "#ffedc5"],
      [0.47, "#f7e6bb"],
      [0.5, "#9b7955"],
      [0.54, "#fff1c9"],
      [1, "#f6dcaf"],
    ])
      g.addColorStop(n, v);
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 768);
    for (let j = 0; j < 16; j++) {
      c.fillStyle = "#88774961";
      c.fillRect(26, 70 + j * 43, 973, 2);
    }
  },
  true,
);
paper.map.anisotropy = 8;
const journalPage = panel(journal, paper, 0, 0.101, 0, 1.47, 1.13);
journalPage.rotation.x = -Math.PI / 2;
Promise.allSettled([
  new FontFace("Notebook", "url(fonts/caveat.ttf)").load(),
  ...["coyote", "mouse"].map((name) => {
    const image = new Image();
    image.src = "projects/sim/img/" + name + ".png";
    return image.decode().then(() => image);
  }),
]).then(([font, ...faces]) => {
  if (font.value) document.fonts.add(font.value);
  const hand = font.value ? "Notebook" : "cursive";
  paintPage(paper.map.image.getContext("2d"), hand);
  paintScraps(scrapArt.map.image.getContext("2d"), hand, faces.map(({ value }) => value));
  paintNotes(noteArt.map.image.getContext("2d"), hand);
  paper.map.needsUpdate = scrapArt.map.needsUpdate = noteArt.map.needsUpdate = true;
  requestDraw();
});
const penNudge = group(journal);
const journalPen = group(penNudge, 0.605, 0.144, 0.015);
journalPen.rotation.y = 0.126;
for (const [z, r, b, h, m] of [
  [-0.006, 0.03, 0.03, 0.74, 0x103553],
  [0.396, 0.029, 0.005, 0.083, brass],
  [-0.34, 0.037, 0.037, 0.236, 0x102237],
  [-0.23, 0.038, 0.038, 0.028, brass],
  [-0.46, 0.032, 0.032, 0.026, brass],
])
  cyl(journalPen, m, 0, 0, z, r, b, h, 8).rotation.x = -Math.PI / 2;
box(journalPen, brass, 0, 0.037, -0.35, 0.017, 0.009, 0.175);
const pass = group(room, 1.78, 1.032, 1.58);
pass.rotation.y = 0.29;
const card = texture(768, 480, (c) => {
  const g = c.createLinearGradient(0, 0, 660, 460);
  g.addColorStop(0, "#042565");
  g.addColorStop(0.53, "#026fbe");
  g.addColorStop(1, "#023372");
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(0, 0, 768, 480, 32);
  c.fill();
  c.clip();
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ["#71b83d", "#b8dc46", "#ffffff", "#1bb9db"][i];
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(107, 536 - i * 19, 522, 439 - i * 28, 768, 130 - i * 26);
    c.lineTo(768, 480);
    c.lineTo(0, 480);
    c.fill();
  }
  c.fillStyle = "#fff";
  c.font = "italic bold 153px Arial";
  c.fillText("Ventra", 57, 212);
  c.font = "bold 35px Arial";
  c.fillText("®", 534, 129);
  c.font = "italic bold 62px Arial";
  c.fillText("cta", 538, 441);
  c.font = "bold 35px Arial";
  c.fillText("pace", 643, 439);
  c.strokeStyle = "#fff";
  c.lineWidth = 8;
  c.lineCap = "round";
  for (let i = 1; i <= 4; i++) {
    c.beginPath();
    c.arc(637, 99, i * 19, -0.62, 0.62);
    c.stroke();
  }
  c.strokeStyle = "#a5dbff";
  c.lineWidth = 7;
  c.beginPath();
  c.roundRect(0, 0, 768, 480, 32);
  c.stroke();
}, true);
card.alphaTest = 0.5;
card.map.anisotropy = 8;
const ventra = panel(pass, card, 0, 0, 0, 0.93, 0.581);
ventra.rotation.x = -Math.PI / 2;
// Walnut grain runs along the length of each board.
box(room, 0x3a1814, 0, 1.06, -1.39, 22, 0.13, 0.19);
const woodGrain = texture(
  2048,
  64,
  (c) => {
    c.fillStyle = "#79402d";
    c.fillRect(0, 0, 2048, 64);
    for (let i = 0; i < 1150; i++) {
      const x = random() * 2048,
        y = random() * 64;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + 80,
        y + 4 * Math.sin(0.01 * x),
        x + 60 + random() * 135,
        y + 2 * Math.sin(0.02 * x),
      );
      c.strokeStyle = random() > 0.55 ? "#e68b522c" : "#320d132d";
      c.stroke();
    }
  },
  true,
);
const walnut = new T.MeshPhongMaterial({
  map: woodGrain.map,
  specular: 0x38231a,
  shininess: 15,
});
walnut.map.anisotropy = 8;
contact(pc, 2.76, 1.64, true);
contact(keyboard, 2.98, 1.04, true, -0.069);
contact(deskLamp, 1.55, 1.55);
const mugShadow = shadow(0, 0, 0.86, 0.86);
contact(journal, 2.04, 1.55, true, -0.05);
for (const plank of room.children)
  if (plank.material === wood && plank.scale.z === 0.344)
    plank.material = walnut;
function plant(x, z, s) {
  const pot = group(room, x, 1, z);
  pot.scale.setScalar(s);
  contact(pot, 1.19, 1.19);
  cyl(pot, 0xbe5633, 0, 0.35, 0, 0.44, 0.307, 0.7);
  cyl(pot, 0x732b20, 0, 0.574, 0, 0.432, 0.432, 0.052);
  cyl(pot, 0xdf7742, 0, 0.679, 0, 0.486, 0.476, 0.147);
  cyl(pot, 0x382125, 0, 0.756, 0, 0.431, 0.43, 0.014);
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4,
      r = 0.19 + random() * 0.81;
    const branch = group(pot, 0, 0.746, 0);
    branch.rotation.y = a;
    const length = 0.72 + random() * 0.6;
    const t = (1.6 - r) * length;
    const pts = [
      [0, 0, 0],
      [0.54 * r, 0.79 * t, -0.167],
      [0.54 * r, 0.79 * t, 0.167],
      [0.66 * r, t, 0],
      [1.02 * r, 0.73 * t, 0],
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
    geo.setIndex([0, 1, 3, 0, 3, 2, 1, 4, 3, 3, 4, 2]);
    geo.computeVertexNormals();
    const leaf = mesh(
      branch,
      geo,
      [0x418343, 0x4e9c44, 0x315d31, 0x839537][i % 4],
      0,
      0,
      0,
    );
    leaf.material.side = T.DoubleSide;
  }
}
plant(-3.96, 0.52, 0.89);
plant(3.88, 0.3, 0.88);
const covers = [];
for (let i = 0; i < 4; i++) {
  const book = group(room, 3.68, 1.115 + i * 0.231, 1.52);
  contact(book, 1.59, 1.13, true, -0.112);
  book.rotation.y = (random() - 0.5) * 0.34;
  const cover = grain(["#17605d", "#9b4821", "#283f5b", "#7c1e26"][i]);
  covers.push(cover);
  for (const sign of [-1, 1])
    box(book, cover, 0, sign * 0.1, 0, 1.34, 0.028, 0.95);
  box(book, cream, 0, 0, 0, 1.261, 0.173, 0.895);
  box(book, cover, 0, 0, 0.461, 1.35, 0.219, 0.055);
  for (const x of [-0.57, -0.528, 0.528, 0.57])
    box(book, brass, x, 0, 0.492, 0.014, 0.21, 0.008);
}
const haze = new T.Color(0xb4d7ed);
const active = new Map();
for (const button of document.querySelectorAll(".secret"))
  button.onclick = () => {
    const key = button.dataset.effect;
    if (active.has(key)) return;
    // A reduced-motion call shows the boat in the channel. Resume from there.
    const still = key === "river" && document.body.classList.contains("paused");
    active.set(key, still ? elapsed - taxiStill : elapsed);
    requestDraw();
  };
// Objects that open respond a little to the pointer or keyboard focus.
// They also sparkle now and then, on every visit.
const hints = { projects: 0, about: 0, stats: 0 };
const pointed = new Set();
// Places on each object that could catch the light, in percent.
const facets = {
  projects: [[84, 14], [16, 20], [82, 76]],
  about: [[20, 24], [72, 22], [82, 72]],
  stats: [[78, 22], [22, 30], [66, 74]],
};
const between = (low, high) => low + Math.random() * (high - low);
let lastGlint = "";
function sparkle() {
  const waiting = [...document.querySelectorAll(".sparkle")];
  // Take turns in no fixed order, one object at a time.
  const ready = waiting.filter(({ dataset: { prop } }) =>
    !pointed.has(prop) && prop !== lastGlint);
  const button = ready[Math.floor(Math.random() * ready.length)];
  if (button && !flight && !document.hidden) {
    const { prop } = button.dataset;
    const [x, y] = facets[prop][Math.floor(Math.random() * 3)];
    const time = between(0.75, 1.15);
    const side = Math.random() < 0.5 ? -1 : 1;
    for (const [name, value] of Object.entries({
      x: x + between(-5, 5) + "%",
      y: y + between(-5, 5) + "%",
      size: between(14, 23) + "px",
      time: time + "s",
      turn: side * between(15, 40) + "deg",
      // The smaller companion sits out about a third of the time.
      echo: Math.random() < 0.35 ? 0 : between(0.4, 0.65),
      dx: side * between(8, 14) + "px",
      dy: between(5, 12) + "px",
    })) button.style.setProperty("--" + name, value);
    button.classList.add("glint");
    setTimeout(() => button.classList.remove("glint"), time * 1000 + 250);
    lastGlint = prop;
  }
}
cues.sparkle = sparkle;
function glint() {
  sparkle();
  setTimeout(glint, between(1700, 4200));
}
document.addEventListener("sceneready", () => setTimeout(glint, 1200));
function hint(dt, still) {
  for (const id in hints) {
    const on = !flight && pointed.has(id);
    hints[id] += (on - hints[id]) * (still ? 1 : 1 - Math.exp(-dt * 13));
  }
  screen.color.setScalar(1 + 0.28 * hints.projects);
  penNudge.position.set(0.035 * hints.about, 0.03 * hints.about, -0.045 * hints.about);
  cardFaces.position.y = 0.06 * hints.stats * cardFaces.scale.x;
}
function prop(g, id, w, h, y) {
  const b = document.createElement("button");
  b.className = "spot";
  b.dataset.prop = id;
  b.classList.add("sparkle");
  b.title = {
    projects: "Projects",
    stats: "My Chicago train rides",
    about: "About Tyler",
  }[id];
  b.setAttribute("aria-label", b.title);
  b.onclick = () => navigate(id);
  const point = (on) => {
    pointed[on ? "add" : "delete"](id);
    requestDraw();
  };
  b.onpointerenter = (event) => event.pointerType !== "touch" && point(true);
  b.onpointerleave = () => point(false);
  b.onfocus = () => b.matches(":focus-visible") && point(true);
  b.onblur = () => point(false);
  document.querySelector("main").append(b);
  target(b, group(g, 0, y, 0), w, h);
}

prop(pc, "projects", 2.45, 2, 1.14);
prop(journal, "about", 1.42, 0.52, 0.1);
prop(pass, "stats", 0.95, 0.34, 0);
room.traverse((o) => {
  if (!o.isMesh || o.material.transparent) return;
  if (o.material === walnut) o.receiveShadow = true;
  else if (o.parent !== room && !o.material.isMeshBasicMaterial)
    o.castShadow = true;
});
// Merge from the inside out, after the shadow flags above are settled.
merge(train, trainSides.map(({ face }) => face));
packFacades(city);
merge(city, [riverMesh, trainReflection]);
const nightlife = buildNightlife({ T, city, lights: officeLights, cues });
nightlife.washes(washable[13], washable[19]);
// Keep these batches in creation order where opaque surfaces touch.
packGrains([wood, metal, cream]);
packGrains([graphite, edge, shell]);
packGrains(covers);
covers.length = 0;
merge(keyboard);
merge(pc, [crt]);
merge(journalPen);
merge(journal, [journalPage]);
merge(deskLamp);
const lampParts = deskLamp.children.filter((o) => o.isMesh);
merge(brew);
merge(mug, steam);
for (const o of [...room.children])
  if ((o.isGroup && o !== windowFrame && o !== table) || o.material === walnut || o === underside) table.add(o);
merge(table, [pass, mugShadow]);
merge(room, [glazing, table]);
// Built after the merge, since the bird moves on its own.
const pigeon = buildPigeon({
  T, renderer, world, room, cam, requestDraw,
  shadow: shadow(0, 0, 1, 1),
  ledge: (x) => 1.355 + (ledgeSnow.visible ? snowDepth(Math.round(x / 0.55 + 19.5)) : 0),
  busy: () => Boolean(flight),
  fair: () => !guest && !weather.exterior.rain && weather.exterior.night < 0.6,
});
cues.pigeon = () => guest || pigeon.come();
// Some days have their own lamp, or something else on the desk.
const decorations = {};
let holiday = "", stand = null, treat = null, fireworks = null, guest = null, lanterns = null, ship = null,
  prank = null;
const treatButton = document.querySelector(".treat");
treatButton.onclick = () => {
  treat.press();
  treatButton.ariaLabel = treat.name;
  requestDraw();
};
const treats = {
  pi: buildPiPie, code: buildDeskDuck, lunar: buildTangerines, newyear: buildFlute, july4: buildFlags, valentine: buildChocolates, thanksgiving: buildPie, birthday: buildCake,
};
const usualLamp = {
  name: "Desk lamp", glow: light.color.getHex(), bulb: light.position.toArray(), power: 1,
  object: lampTarget.object, size: [lampTarget.w, lampTarget.h],
};
function decorate() {
  if (weather.exterior.holiday === holiday) return false;
  ({ holiday } = weather.exterior);
  for (const o of Object.values(decorations)) (o.object ?? o).visible = false;
  const build = { halloween: buildPumpkin, christmas: buildTree, may4: buildSword, hanukkah: buildMenorah }[holiday];
  stand = null;
  if (build) {
    stand = decorations[holiday] ??= build({ T, texture, nightOf: () => almanac.hanukkahNight(weather.now) });
    const { object, middle } = stand;
    if (!object.parent) {
      deskLamp.add(object);
      contact(object, 1.75, 1.75);
      stand.middle = group(object, 0, middle, 0);
    }
    object.visible = true;
  }
  for (const part of lampParts) part.visible = !stand;
  const { name, glow, bulb, size } = stand ?? usualLamp;
  lamp.ariaLabel = name;
  light.color.set(glow);
  light.position.fromArray(bulb);
  lampTarget.object = stand ? stand.middle : usualLamp.object;
  [lampTarget.w, lampTarget.h] = size;
  treat = null;
  // The lanterns stay up between the two days with fireworks.
  const festive = holiday === "lanterns" ? "lunar" : holiday;
  if (treats[festive]) {
    treat = decorations[festive] ??= treats[festive]({ T, texture });
    const { object, wide, size, middle } = treat;
    if (!object.parent) {
      table.add(object);
      contact(object, wide, wide);
      if (size) target(treatButton, group(object, 0, middle, 0), ...size);
    }
    object.visible = true;
  }
  // Something to eat or drink takes the place of the coffee.
  mug.visible = mugShadow.visible = !treat?.food;
  coffee.hidden = !mug.visible;
  treatButton.hidden = !treat?.press;
  if (treat?.press) treatButton.ariaLabel = treat.name;
  lanterns = festive === "lunar" ? decorations.lanterns ??= buildLanterns({ T, city }) : null;
  if (lanterns) lanterns.object.visible = true;
  // On April Fools' Day everything has googly eyes, with a note to own up to it
  // and a very large duck in the river.
  decorations.prank?.eyes.show(false);
  prank = null;
  if (holiday === "fools") {
    if (!decorations.prank) {
      const object = buildNote({ T, texture });
      object.position.set(1.02, 1.86, 0.785);
      object.rotation.z = -0.09;
      pc.add(object);
      decorations.prank = {
        object,
        duck: decorations.duck = buildDuck({ T, city, clip: aboveDeck }),
        eyes: buildEyes({ T, world, cam, spots: [
          [pc, -0.12, 2.2, 0.73, 0.3, 0.26],
          [mug, -0.05, 0.36, 0.275, 0.105, 0.09, 0, -0.18],
          [shade, 0, -0.05, 0.385, 0.17, 0.14, 0.05],
          [table, -3.76, 1.36, 0.89, 0.14, 0.12, 0.17, 0.48],
          [table, 3.5, 1.7, 2.06, 0.2, 0.17],
        ] }),
      };
    }
    prank = decorations.prank;
    prank.object.visible = prank.duck.object.visible = true;
    prank.eyes.show(true);
  }
  // Some days another animal has the windowsill, and the pigeon stays away.
  const visitor = { friday13: buildCat, leap: buildFrog }[holiday];
  guest = null;
  if (visitor) {
    if (!decorations[holiday]) {
      guest = decorations[holiday] = visitor({ T, gather, room, cam });
      contact(guest.object, guest.wide, guest.deep);
    }
    guest = decorations[holiday];
    guest.object.visible = true;
    pigeon.vanish();
  }
  backdrop = backdrops[holiday] ?? null;
  displayScreen(screen.name);
  pigeon.wear(holiday === "fools" ? decorations.tiny ??= buildHat({ T }) : null);
  if (holiday === "newyear" || holiday === "birthday") {
    const hat = decorations.hat ??= buildHat({ T });
    // Perched on the corner of the monitor.
    hat.scale.setScalar(0.8);
    hat.position.set(0.86, 2.127, 0.46);
    pc.add(hat);
    hat.visible = true;
  }
  return true;
}
const setOff = () => (fireworks ??= buildFireworks({ T, city, chance }));
cues.fireworks = () => setOff().show();
// Where the moon is painted, as a place at some distance in the city.
const sightLine = new T.Vector3();
function moonAt(far) {
  const { zoom, focus } = nearness;
  sightLine.set(2 * 0.06 * zoom, 1 - 2 * (focus + (0.177 - focus) * zoom), 0.5).unproject(cityCam).sub(cityCam.position);
  sightLine.multiplyScalar((far * city.scale.x - cityCam.position.z) / sightLine.z).add(cityCam.position);
  return sightLine.sub(city.position).divideScalar(city.scale.x);
}
const launchShip = () => (ship ??= buildShip({ T, city, chance, moonAt }));
cues.ship = () => launchShip().pass();
let bounce = -1;
// Coffee is hot for a few minutes and goes down over ten. A tap tops it up.
let heat = 1, level = 1, pouring = false;
coffee.addEventListener("coffeestart", () => {
  bounce = elapsed;
  pouring = true;
});
cues.coffee = () => {
  heat = 0;
  level = 0.12;
  pouring = false;
};
function cool(dt) {
  if (pouring) {
    level = Math.min(1, level + dt * 1.1);
    heat = Math.min(1, heat + dt * 1.6);
    pouring = level < 1 || heat < 1;
  } else {
    heat = Math.max(0, heat - dt / 240);
    level = Math.max(0.12, level - dt / 680);
  }
  // Only as low as can still be seen from the chair.
  brew.position.y = -0.066 * (1 - level);
  brew.scale.x = brew.scale.z = 1 - 0.025 * (1 - level);
}
const outside = document.querySelector("#outside"),
  ctx = outside.getContext("2d");
// Each reading view is aligned to the actual surface, including its local tilt.
const surfaces = { projects: crt, about: journalPage, stats: ventra };

// Each action is driven by a single reversible playhead. Its first frame is
// the same surface seen from the desk, with no material swap at arrival.
const smooth = T.MathUtils.smoothstep;
const actionDuration = { projects: 1120, about: 1120, stats: 1280 };
const projectRows = [...dialog.querySelectorAll("#projects li")];
let lastCommand = "";
function terminal(t) {
  const command = "open projects";
  const typed =
    t < 0.14
      ? "projects/".slice(0, Math.ceil(9 * (1 - t / 0.14)))
      : command.slice(0, Math.floor(smooth(t, 0.14, 0.47) * command.length)) ||
        " ";
  const scroll = Math.round(smooth(t, 0.49, 0.69) * 468);
  const key = t === 0 ? "idle" : typed + scroll;
  if (key !== lastCommand) {
    lastCommand = key;
    displayScreen(screen.name, t === 0 ? "" : typed, scroll);
  }
  dialog.style.visibility = t >= 0.69 ? "visible" : "hidden";
  // The desktop opens out from a line across the middle of the tube.
  const shut = 50 * (1 - smooth(t, 0.69, 0.82));
  dialog.style.clipPath = shut ? "inset(" + shut + "% 0)" : "";
  const lines = Math.floor(smooth(t, 0.8, 1) * (projectRows.length + 1));
  projectRows.forEach(
    (row, i) => (row.style.visibility = i < lines ? "" : "hidden"),
  );
}

// A ruled sheet pivots on the spine. Integrating the tangent of each strip
// keeps the length of the paper fixed as the outer edge curls over.
const leafWidth = 0.735,
  segments = 36;
const ruled = texture(512, 768, (c) => {
  c.fillStyle = "#ffe9bb";
  c.fillRect(0, 0, 512, 768);
  c.fillStyle = "#ac956c60";
  for (let i = 0; i < 768; i += 38) c.fillRect(0, i, 512, 2);
});
const leftPage = panel(
  journal,
  paper,
  -leafWidth / 2,
  0.101,
  0,
  leafWidth,
  1.13,
);
leftPage.rotation.x = -Math.PI / 2;
const rightPage = panel(
  journal,
  ruled,
  leafWidth / 2,
  0.101,
  0,
  leafWidth,
  1.13,
);
rightPage.rotation.x = -Math.PI / 2;
const sheetGeometry = new T.PlaneGeometry(leafWidth, 1.13, segments, 1);
for (const [geometry, start] of [
  [leftPage.geometry, 0],
  [sheetGeometry, 0.5],
]) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, start + uv.getX(i) / 2);
}
const front = mesh(journal, sheetGeometry, paper, 0, 0.104, 0);
const reversePaper = ruled.clone();
reversePaper.side = T.BackSide;
const back = mesh(journal, sheetGeometry, reversePaper, 0, 0.104, 0);
front.frustumCulled = back.frustumCulled = false;
// The scraps are little sheets of their own. Each vertex keeps its place on the
// page and its height above it, so they bend and travel with the page. A few
// flat facets are enough for the fold.
const folds = [0, 0.42, 0.74, 1];
const foldHeight = [0, 0, 0.36, 1];
const scrapArt = texture(1024, 512, () => {}, true);
scrapArt.alphaTest = 0.5;
scrapArt.flatShading = true;
scrapArt.map.magFilter = T.LinearFilter;
scrapArt.map.anisotropy = 8;
const scrapSheet = new T.BufferGeometry();
const onPage = [];
{
  const uvs = [], index = [], steps = 4;
  for (const { x, z, w, h, turn, lift, raise = 0, art } of scraps) {
    const first = onPage.length;
    for (let j = 0; j < folds.length; j++)
      for (let i = 0; i <= steps; i++) {
        const u = i / steps, v = folds[j];
        const a = (u - 0.5) * w, b = (v - 0.5) * h;
        // Held down along the top. One corner has come up further than the other.
        const curl = foldHeight[j] * lift * (0.55 + 0.9 * u);
        onPage.push([x + a * Math.cos(turn) - b * Math.sin(turn),
          z + a * Math.sin(turn) + b * Math.cos(turn), 0.004 + raise + curl]);
        uvs.push((art[0] + u * art[2]) / 1024, 1 - (art[1] + v * art[3]) / 512);
        if (i < steps && j < folds.length - 1) {
          const k = first + j * (steps + 1) + i;
          index.push(k, k + steps + 1, k + 1, k + 1, k + steps + 1, k + steps + 2);
        }
      }
  }
  scrapSheet.setAttribute("position", new T.BufferAttribute(new Float32Array(onPage.length * 3), 3));
  scrapSheet.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  scrapSheet.setIndex(index);
}
const loose = mesh(journal, scrapSheet, scrapArt, 0, 0.104, 0);
loose.frustumCulled = false;
function layScraps(bend) {
  const { position } = scrapSheet.attributes;
  onPage.forEach(([across, down, height], i) => {
    const at = Math.min(segments - 0.001, Math.max(0, (across / leafWidth) * segments));
    const [x, y, angle] = bend[Math.floor(at)], [nextX, nextY] = bend[Math.floor(at) + 1];
    const part = at % 1;
    position.setXYZ(i, x + (nextX - x) * part - Math.sin(angle) * height,
      y + (nextY - y) * part + Math.cos(angle) * height, down);
  });
  position.needsUpdate = true;
}
layScraps(Array.from({ length: segments + 1 }, (_, i) => [(i * leafWidth) / segments, 0, 0]));
leftPage.visible = rightPage.visible = front.visible = back.visible = false;
// The links on the page beneath are sticky notes, each laid over its element.
const noteArt = texture(1536, 512, () => {}, true);
noteArt.flatShading = true;
// The page beneath is always bright enough to read, so the notes keep up with it.
noteArt.emissiveMap = noteArt.map;
noteArt.emissive.set(0xffffff);
noteArt.map.magFilter = T.LinearFilter;
noteArt.map.anisotropy = 8;
const notes = [...dialog.querySelectorAll("#about .note")].map((link, i) => ({
  link, turn: [-0.055, 0.05, -0.03][i], x: 0, z: 0, w: 0.3, h: 0.3, lift: 0.03, raised: 0,
}));
const noteSheet = new T.BufferGeometry();
{
  const uvs = [], index = [];
  notes.forEach((_, n) => folds.forEach((v, j) => {
    for (let i = 0; i < 3; i++) {
      const at = uvs.length / 2;
      uvs.push((n + i / 2) / notes.length, 1 - v);
      if (i < 2 && j < folds.length - 1)
        index.push(at, at + 3, at + 1, at + 1, at + 3, at + 4);
    }
  }));
  noteSheet.setAttribute("position",
    new T.BufferAttribute(new Float32Array(notes.length * folds.length * 9), 3));
  noteSheet.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  noteSheet.setIndex(index);
}
const noteMesh = mesh(journal, noteSheet, noteArt, 0, 0.1025, 0);
noteMesh.frustumCulled = noteMesh.visible = false;
// open springs the notes up as the page above lifts off them. Returns whether
// any are still moving, as they do when the pointer comes or goes.
let noteOpen = 0;
function layNotes(settle = false) {
  const { position } = noteSheet.attributes;
  let k = 0, moving = false;
  for (const note of notes) {
    const { link, x, z, w, h, turn, lift } = note;
    const goal = link.matches(":hover, :focus-visible") ? 1 : 0;
    note.raised = settle || Math.abs(goal - note.raised) < 0.02
      ? goal : note.raised + (goal - note.raised) * 0.22;
    moving ||= note.raised !== goal;
    folds.forEach((v, j) => {
      for (let i = 0; i < 3; i++) {
        const u = i / 2;
        const a = (u - 0.5) * w, b = (v - 0.5) * h;
        const curl = foldHeight[j] * (0.6 + 0.8 * u) * (lift + 0.05 * note.raised);
        position.setXYZ(k++, x + a * Math.cos(turn) - b * Math.sin(turn),
          curl * noteOpen, z + a * Math.sin(turn) + b * Math.cos(turn));
      }
    });
  }
  position.needsUpdate = true;
  return moving;
}
// Opposite are two polaroids, different ones each time the notebook opens. They
// are stuck to the back of the turning page, so they swing over with it.
const photoCount = 7;
const photoArt = texture(1024, 604, () => {}, true);
photoArt.flatShading = true;
photoArt.map.magFilter = T.LinearFilter;
photoArt.map.anisotropy = 8;
photoArt.emissiveMap = photoArt.map;
photoArt.emissive.set(0xffffff);
const polaroids = [...dialog.querySelectorAll(".photo")].map((link, i) => ({
  link, turn: [-0.09, 0.075][i], x: -0.4, z: 0.2, w: 0.27, h: 0.32, lift: [0.012, 0.026][i],
  // The one on top rests clear of the one beneath.
  raise: 0.004 + i * 0.02,
}));
const photoSheet = new T.BufferGeometry();
{
  const uvs = [], index = [];
  polaroids.forEach((_, slot) => folds.forEach((v, j) => {
    for (let i = 0; i < 5; i++) {
      const at = uvs.length / 2;
      uvs.push((slot + i / 4) / 2, 1 - v);
      if (i < 4 && j < folds.length - 1)
        index.push(at, at + 5, at + 1, at + 1, at + 5, at + 6);
    }
  }));
  photoSheet.setAttribute("position", new T.BufferAttribute(new Float32Array(uvs.length * 1.5), 3));
  photoSheet.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  photoSheet.setIndex(index);
}
const photoMesh = mesh(journal, photoSheet, photoArt, 0, 0.104, 0);
photoMesh.frustumCulled = photoMesh.visible = false;
function layPhoto(bend) {
  const { position } = photoSheet.attributes;
  let k = 0;
  for (const { x, z, w, h, turn, lift, raise } of polaroids) folds.forEach((v, j) => {
    for (let i = 0; i < 5; i++) {
      const u = i / 4, a = (u - 0.5) * w, b = (v - 0.5) * h;
      const across = -(x + a * Math.cos(turn) - b * Math.sin(turn));
      const at = Math.min(segments - 0.001, Math.max(0, (across / leafWidth) * segments));
      const [px, py, angle] = bend[Math.floor(at)], [nextX, nextY] = bend[Math.floor(at) + 1];
      const part = at % 1;
      // Off the back of the sheet, which faces up once it has turned.
      const height = raise + foldHeight[j] * lift * (0.6 + 0.8 * u);
      position.setXYZ(k++, px + (nextX - px) * part + Math.sin(angle) * height,
        py + (nextY - py) * part - Math.cos(angle) * height,
        z + a * Math.sin(turn) + b * Math.cos(turn));
    }
  });
  position.needsUpdate = true;
}
// Go through every photo in a random order before any repeats. The next two are
// fetched ahead, and the last two seen are remembered between visits.
let photoQueue = [], recentPhotos = [], nextPhotos = null, shownPhotos = null;
try {
  recentPhotos = (localStorage.getItem("polaroids") || "").split(" ").map(Number);
} catch {
  // Without storage, a new visit may open on the same photos.
}
function fetchPhotos() {
  const pair = [];
  while (pair.length < polaroids.length) {
    if (!photoQueue.length) {
      photoQueue = Array.from({ length: photoCount }, (_, i) => i + 1);
      for (let i = photoCount - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [photoQueue[i], photoQueue[j]] = [photoQueue[j], photoQueue[i]];
      }
      // Send any seen a moment ago to the back of the new round.
      const fresh = (id) => !recentPhotos.includes(id) && !pair.some((photo) => photo.id === id);
      photoQueue.sort((a, b) => fresh(a) - fresh(b));
    }
    const id = photoQueue.pop();
    const image = new Image();
    image.src = "img/polaroids/" + id + ".webp";
    pair.push({ id, image, ready: image.decode().catch(() => {}) });
  }
  recentPhotos = pair.map(({ id }) => id);
  return pair;
}
document.addEventListener("inspect", ({ detail }) => {
  if (detail !== "about") return;
  const pair = shownPhotos = nextPhotos ?? fetchPhotos();
  pair.forEach(({ image, ready }, slot) => {
    const develop = (photo) => {
      paintPolaroid(photoArt.map.image.getContext("2d"), photo, slot);
      photoArt.map.needsUpdate = true;
      requestDraw();
    };
    if (image.complete && image.naturalWidth) develop(image);
    else {
      develop(null);
      ready.then(() => shownPhotos === pair && image.naturalWidth && develop(image));
    }
    polaroids[slot].link.src = image.src;
  });
  try {
    localStorage.setItem("polaroids", pair.map(({ id }) => id).join(" "));
  } catch {
    // They still change during this visit.
  }
  nextPhotos = fetchPhotos();
});
document.addEventListener("sceneready", () => (nextPhotos ??= fetchPhotos()));
// The DOM lays out the accessible links. Both halves of the spread sample
// the same printed texture throughout the turn and at rest.
const ink = texture(1536, 1180, () => {});
const leftInk = ink.map.clone(),
  rightInk = ink.map;
rightInk.repeat.x = 0.5;
rightInk.offset.x = 0.5;
leftInk.repeat.x = -1;
leftInk.offset.x = 1;
rightInk.needsUpdate = leftInk.needsUpdate = true;
let inkReady = false;
function printPages() {
  const canvas = ink.map.image,
    c = canvas.getContext("2d");
  c.fillStyle = "#ffe9bb";
  c.fillRect(0, 0, canvas.width, canvas.height);
  const crease = c.createLinearGradient(653, 0, 883, 0);
  for (const [stop, tone] of [
    [0, "#72462500"],
    [0.36, "#72462535"],
    [0.49, "#522d1699"],
    [0.5, "#351e11cc"],
    [0.55, "#72462560"],
    [0.94, "#72462500"],
  ])
    crease.addColorStop(stop, tone);
  c.fillStyle = crease;
  c.fillRect(653, 0, 230, canvas.height);
  // Measure against the final page, even while the camera is approaching it.
  const { pageWidth: width, pageHeight: height } = flight.path.to;
  c.save();
  c.scale(canvas.width / width, canvas.height / height);
  c.translate(width / 2, height / 2);
  c.translate(-innerWidth / 2, -innerHeight / 2);
  const bounds = dialog.getBoundingClientRect();
  // Use the same CSS line boxes for the ruling and the ink. Anchor the
  // grid to the scrolling content so both stay together through a turn.
  const about = dialog.querySelector("#about");
  const pitch = parseFloat(getComputedStyle(about).lineHeight);
  const top = about.getBoundingClientRect().top;
  const baseline = top + pitch * 0.82;
  const pageTop = (innerHeight - height) / 2;
  const first = Math.ceil((pageTop - baseline) / pitch);
  c.fillStyle = "#ac956c68";
  for (let y = baseline + first * pitch; y < pageTop + height; y += pitch)
    c.fillRect((innerWidth - width) / 2, y, width, Math.max(1, pitch * 0.045));
  // Put the notes where the links are, with their shadows on the page.
  for (const note of [...notes, ...polaroids]) {
    const r = note.link.getBoundingClientRect();
    note.x = ((r.left + r.width / 2 - innerWidth / 2) / width) * 1.47;
    note.z = ((r.top + r.height / 2 - innerHeight / 2) / height) * 1.13;
    note.w = (r.width / width) * 1.47;
    note.h = (r.height / height) * 1.13;
    c.save();
    c.resetTransform();
    shadeUnder(c, note, [canvas.width / 2, canvas.height / 2],
      [canvas.width / 1.47, canvas.height / 1.13]);
    c.restore();
  }
  layNotes();
  const back = closeButton.getBoundingClientRect();
  paintTab(c, back.left, Math.min(innerWidth, (innerWidth + width) / 2),
    back.top + back.height * 0.08, Math.min(back.height * 0.84, pitch * 1.15),
    closeButton.matches(":focus-visible"));
  c.beginPath();
  c.rect(bounds.x, bounds.y, bounds.width, bounds.height);
  c.clip();
  const range = document.createRange();
  const walker = document.createTreeWalker(dialog, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim() || node.parentElement.closest("[hidden], .note"))
      continue;
    const style = getComputedStyle(node.parentElement);
    c.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    c.fillStyle = style.color;
    for (const match of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const r = range.getBoundingClientRect();
      const row = Math.floor((r.top + r.height / 2 - top) / pitch);
      const y = baseline + row * pitch;
      c.fillText(match[0], r.left, y);
      if (style.textDecorationLine.includes("underline"))
        c.fillRect(r.left, y + 2, r.width, 1);
    }
  }
  const focused = dialog.querySelector(":focus-visible");
  if (focused && focused !== closeButton) {
    const box = focused.getBoundingClientRect();
    if (focused.matches(".note")) {
      // Clear of the note, which would cover it.
      box.x -= 7;
      box.y -= 7;
      box.width += 14;
      box.height += 14;
    }
    c.strokeStyle = "#863426";
    c.lineWidth = 2;
    c.strokeRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2);
  }
  c.restore();
  rightInk.needsUpdate = leftInk.needsUpdate = true;
  inkReady = true;
}
function refreshInk() {
  if (flight?.id === "about" && flight.progress > 0) {
    printPages();
    requestDraw();
  }
}
document.fonts.ready.then(refreshInk);
document.fonts.addEventListener("loadingdone", refreshInk);
dialog.addEventListener("scroll", refreshInk);
for (const event of ["pointerover", "pointerout", "focusin", "focusout"]) {
  dialog.addEventListener(event, () => requestAnimationFrame(refreshInk));
}
function turnPage(t) {
  const pen = smooth(t, 0, 0.16);
  journalPen.position.x = 0.605 + 0.236 * pen;
  journalPen.position.y = 0.144 + 0.16 * Math.sin(Math.PI * pen) - 0.106 * pen;
  journalPen.rotation.y = 0.126 * (1 - pen);
  const p = smooth(t, 0, 1);
  journalPage.visible = p === 0;
  leftPage.visible = rightPage.visible = front.visible = back.visible = p > 0;
  loose.visible = p < 1;
  noteMesh.visible = p > 0;
  noteOpen = smooth(p, 0.04, 0.5);
  const bend = [];
  let x = 0,
    y = 0;
  const pos = sheetGeometry.attributes.position;
  for (let i = 0; i <= segments; i++) {
    if (i) {
      const angle =
        p * Math.PI +
        0.73 * Math.sin(p * Math.PI) * (1 - (2 * (i - 0.5)) / segments);
      x += (leafWidth / segments) * Math.cos(angle);
      y += (leafWidth / segments) * Math.sin(angle);
      bend[i - 1].push(angle);
    }
    bend.push([x, y]);
    pos.setXYZ(i, x, y, -0.565);
    pos.setXYZ(i + segments + 1, x, y, 0.565);
  }
  pos.needsUpdate = true;
  sheetGeometry.computeVertexNormals();
  layScraps(bend);
  photoMesh.visible = p > 0.2;
  if (p > 0 && !inkReady) printPages();
  layPhoto(bend);
  reversePaper.color.setScalar(1 - 0.48 * Math.sin(Math.PI * p));
  const turning = p > 0;
  if (turning && !inkReady) printPages();
  if (turning) layNotes();
  photoArt.emissiveIntensity = noteArt.emissiveIntensity = 0.12 + 0.5 * weather.exterior.night +
    0.25 * (1 - weather.exterior.day - weather.exterior.night);
  rightPage.material = turning ? ink : ruled;
  reversePaper.map = turning ? leftInk : ruled.map;
  dialog.style.visibility = p === 1 ? "visible" : "hidden";
}

// Rigid, rounded plastic with a thin edge. Keep the reference plane stationary
// so resizing and hit testing always use the resting position.
const cardShadow = shadow(0, pass.position.z, 1.45, 0.94);
// Use an unscaled pivot so a narrow layout can't shear the card mid-turn.
const cardPivot = group();
const cardHinge = group(cardPivot);
const cardFaces = group(cardHinge);
const cardFront = ventra.clone();
cardFaces.add(cardFront);
ventra.visible = false;
const outline = new T.Shape();
const halfW = 0.465,
  halfH = 0.2905,
  cornerRadius = 0.037;
outline.moveTo(-halfW + cornerRadius, -halfH);
for (const [x, y, angle] of [
  [1, -1, -Math.PI / 2],
  [1, 1, 0],
  [-1, 1, Math.PI / 2],
  [-1, -1, Math.PI],
]) {
  outline.absarc(
    x * (halfW - cornerRadius),
    y * (halfH - cornerRadius),
    cornerRadius,
    angle,
    angle + Math.PI / 2,
    false,
  );
}
outline.closePath();
const plastic = mesh(
  cardFaces,
  new T.ExtrudeGeometry(outline, {
    depth: 0.012,
    curveSegments: 4,
    bevelEnabled: false,
  }),
  new T.MeshLambertMaterial({ color: 0x122036 }),
  0,
  0.006,
  0,
);
plastic.rotation.x = Math.PI / 2;
plastic.material = [
  plastic.material,
  new T.MeshLambertMaterial({ color: 0x79a4b6 }),
];
cardFront.receiveShadow = plastic.receiveShadow = true;
cardFront.position.y = 0.007;
const cardBack = group(cardFaces, 0, -0.007, 0);
cardBack.rotation.set(Math.PI / 2, Math.PI, 0, "YXZ");
// Project the interactive board through the same model and camera matrices
// as the reverse face. This keeps its corners attached during the entire turn.
const projection = new T.Matrix4();
function projectBoard() {
  cam.updateMatrixWorld();
  cardBack.updateWorldMatrix(true, false);
  const { pageWidth, pageHeight, portraitCard } = flight.path.to;
  projection
    .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    .multiply(cardBack.matrixWorld)
    .scale(
      new T.Vector3(
        (portraitCard ? 0.581 : 0.93) / pageWidth,
        -(portraitCard ? 0.93 : 0.581) / pageHeight,
        1,
      ),
    );
  const e = projection.elements;
  const css = [];
  for (let i = 0; i < 16; i += 4) {
    css.push(
      (innerWidth * 0.5 * e[i]) / e[15],
      (-innerHeight * 0.5 * e[i + 1]) / e[15],
      0,
      e[i + 3] / e[15],
    );
  }
  css[10] = 1;
  dialog.style.transform = "matrix3d(" + css.join(",") + ")";
}
// One move: the card lifts off the desk as the camera comes in, turns over in
// the air toward the viewer, catches the light and settles.
const boardFacing = new T.Vector3(), boardPlace = new T.Vector3();
// How far the lowest corner of the card hangs below its middle, at a tilt.
function cardDrop(angle, turn, tilt) {
  let low = 0;
  for (const x of [-halfW, halfW])
    for (const z of [-halfH, halfH]) {
      const across = x * Math.cos(angle), deep = z * Math.cos(turn) - across * Math.sin(turn);
      low = Math.min(low, x * Math.sin(angle) * Math.cos(tilt) - deep * Math.sin(tilt));
    }
  return -low / Math.cos(tilt);
}
const boardRows = document.querySelector("#taps");
function turnCard(t) {
  const { portraitCard } = flight.path.to;
  const turn = smooth(t, 0.06, 0.74);
  // It rocks a little past flat, and is still before it touches down.
  const rock = t > 0.74 ? 0.075 * Math.sin((t - 0.74) * 24) * (1 - smooth(t, 0.74, 0.97)) : 0;
  const angle = Math.PI * turn + rock;
  const air = smooth(t, 0, 0.3) * (1 - smooth(t, 0.6, 0.98));
  // On a tall page it swings upright during the same turn.
  const roll = (portraitCard ? Math.PI / 2 : 0) * smooth(t, 0.04, 0.7);
  // Tipped toward the viewer, so that the turn is seen in depth.
  const tilt = 0.2 * air * (1 - turn) - 0.12 * air * turn, swing = roll - 0.1 * air;
  // Picked up first, and always high enough for its lower edge to clear the desk.
  const lift = cardDrop(angle, swing, tilt) + 0.1 * air;
  cardHinge.position.y = lift * cardFaces.scale.x;
  cardBack.rotation.z = portraitCard ? -Math.PI / 2 : 0;
  cardFaces.rotation.z = angle;
  cardHinge.rotation.y = swing;
  cardPivot.rotation.x = tilt;
  cardShadow.position.x = pass.position.x + 0.3 * lift;
  cardShadow.rotation.z = roll;
  cardShadow.scale.x = 1 + 0.45 * Math.abs(Math.cos(angle)) + 0.3 * lift;
  cardShadow.material.opacity = Math.max(0.2, 0.87 - 1.1 * lift);
  // The front glints as it tilts into the window light.
  card.color.setScalar(1 + 0.22 * Math.sin(Math.PI * Math.min(1, turn * 2)));
  cardBack.updateWorldMatrix(true, false);
  boardFacing.setFromMatrixColumn(cardBack.matrixWorld, 2);
  boardPlace.setFromMatrixPosition(cardBack.matrixWorld).sub(cam.position);
  const showing = boardFacing.dot(boardPlace) < 0;
  dialog.style.visibility = showing ? "visible" : "hidden";
  if (!showing) return;
  projectBoard();
  // Light crosses the board as it comes level, and the rides fill in below it.
  dialog.style.setProperty("--glare", smooth(t, 0.42, 0.92));
  [...boardRows.children].forEach((row, i) =>
    row.style.setProperty("--in", smooth(t, 0.46 + i * 0.045, 0.72 + i * 0.045)));
}
const actions = { projects: terminal, about: turnPage, stats: turnCard };
const home = cam.clone();
let flight = null;
// Leaning in to the window. lean runs from 0 at the desk to 1 up close, toward
// leaning. The whole view is enlarged about one point, so the room, the city
// and the painted sky stay lined up, and the desk drops out of the frame.
let lean = 0, leaning = 0, full = { zoom: 1, focus: 0 }, drop = 3, cardRest = 0;
const nearness = { zoom: 1, focus: 0 };
const skyLayers = [document.querySelector("#sky"), clouds.layer];
const deskButton = document.querySelector("#desk");
function aimRain() {
  const { zoom, focus } = nearness;
  ctx.setTransform(density * zoom, 0, 0, density * zoom,
    density * innerWidth * 0.5 * (1 - zoom), density * innerHeight * focus * (1 - zoom));
}
// Point both cameras and the painted layers. panned is for views of the desk.
function aim() {
  const near = T.MathUtils.smootherstep(lean, 0, 1);
  const zoom = nearness.zoom = 1 + (full.zoom - 1) * near, { focus } = full;
  nearness.focus = focus;
  const w = innerWidth, h = innerHeight, x = w * 0.5 * (1 - 1 / zoom), y = h * focus * (1 - 1 / zoom);
  cityCam.setViewOffset(w, h, x, h * (0.235 + panned) + y, w / zoom, h / zoom);
  if (zoom > 1) cam.setViewOffset(w, h, x, y, w / zoom, h / zoom);
  else if (cam.view?.enabled) cam.clearViewOffset();
  const down = h * (focus * (1 - zoom) - panned * zoom);
  for (const { style } of skyLayers)
    style.transform = zoom > 1 || panned
      ? `translate(${w * 0.5 * (1 - zoom)}px, ${down}px) scale(${zoom})` : "";
  outside.style.transform = panned ? `translateY(${-panned * zoom * 100}%)` : "";
  aimRain();
  table.position.set(0, -drop * near, 2 * near);
  cardPivot.position.y = cardRest - drop * near * room.scale.x;
  for (const { button, exterior, spot } of targets)
    if (exterior && spot)
      Object.assign(button.style, {
        left: w * 0.5 + (spot.x - w * 0.5) * zoom + "px", top: h * focus + (spot.y - h * focus) * zoom + "px",
        width: spot.w * zoom + "px", height: spot.h * zoom + "px",
      });
}
function leanTo(goal) {
  if (goal && (flight || dialog.open)) return;
  if (leaning === goal) return;
  leaning = goal;
  document.body.classList.toggle("leaning", goal === 1);
  deskButton.hidden = !goal;
  requestDraw();
}
function moveIn(dt, paused) {
  if (lean === leaning) return;
  lean = paused ? leaning : leaning ? Math.min(1, lean + dt / 1.05) : Math.max(0, lean - dt / 0.85);
  aim();
  sun.shadow.needsUpdate = true;
  if (lean !== leaning) return;
  // The animals on the sill keep an eye on where they are on the screen.
  world.updateMatrixWorld();
  pigeon.place(...proportions);
  guest?.aim?.();
}
cues.window = () => leanTo(leaning ? 0 : 1);
function destination(id) {
  const plane = surfaces[id],
    m = plane.matrixWorld;
  const right = new T.Vector3().setFromMatrixColumn(m, 0);
  const up = new T.Vector3().setFromMatrixColumn(m, 1);
  const normal = new T.Vector3().crossVectors(right, up).normalize();
  let width = right.length() * plane.geometry.parameters.width;
  let height = up.length() * plane.geometry.parameters.height;
  const portraitCard = id === "stats" && home.aspect < 0.86;
  if (portraitCard) [width, height] = [height, width];
  // On short displays, fill more of the height so both pages stay readable.
  const pageFit = id === "about" && home.aspect > 1.2
    ? T.MathUtils.clamp(300 / innerHeight, 0.8, 0.94)
    : 0.8;
  const visibleH =
    id === "stats"
      ? Math.max(
          height / 0.8,
          width / (home.aspect * (portraitCard ? 0.835 : 0.89)),
        )
      : Math.max(
          height / pageFit,
          Math.min(width / home.aspect / 0.84, height / 0.7),
        );
  const fov = id === "stats" ? 20 : id === "about" ? 23 : 46;
  const position = plane
    .getWorldPosition(new T.Vector3())
    .addScaledVector(
      normal,
      visibleH / (2 * Math.tan(T.MathUtils.degToRad(fov / 2))),
    );
  const rotation = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(
      right.normalize(),
      up.crossVectors(normal, right).normalize(),
      normal,
    ),
  );
  dialog.style.width =
    Math.min(innerWidth * 0.92, ((innerHeight * width) / visibleH) * 0.87) +
    "px";
  dialog.style.height = ((innerHeight * height) / visibleH) * 0.9 + "px";
  if (id === "projects") {
    dialog.style.width = Math.min(innerWidth, (innerHeight * width) / visibleH) + "px";
    dialog.style.height = (innerHeight * height) / visibleH + "px";
  }
  if (id === "stats") {
    dialog.style.width =
      ((innerHeight * width) / visibleH) * (portraitCard ? 0.902 : 0.934) +
      "px";
    dialog.style.height =
      ((innerHeight * height) / visibleH) * (portraitCard ? 0.934 : 0.902) +
      "px";
  }
  return {
    position,
    quaternion: rotation,
    fov,
    portraitCard,
    pageWidth: (innerHeight * width) / visibleH,
    pageHeight: (innerHeight * height) / visibleH,
  };
}
const travel = 990,
  // The card is already on its way up as the camera leaves.
  actionStart = (id) => travel * (id === "stats" ? 0.34 : 0.6);
// How far the exterior has panned up out of sight, for views looking down.
let panned = 0;
function framePath(id, from = home, to = destination(id)) {
  const anchor = surfaces[id].getWorldPosition(new T.Vector3());
  const offset = (pose) =>
    pose.position
      .clone()
      .sub(anchor)
      .applyQuaternion(pose.quaternion.clone().invert());
  const start = offset(from),
    end = offset(to);
  return {
    to,
    anchor,
    from: { quaternion: from.quaternion.clone(), fov: from.fov },
    panFrom: from === home ? 0 : panned,
    panTo: id === "projects" ? 0 : 0.8,
    startDistance: start.length(),
    endDistance: end.length(),
    start: start.normalize(),
    end: end.normalize(),
  };
}
// Keep wide surfaces in frame until their opening action finishes.
function standBack(id, to, f, progress) {
  // Give the card room to turn over without leaving the frame.
  if (id === "stats") return 1 + 0.6 * smooth(progress, 0, 0.36) * (1 - smooth(progress, 0.46, 0.98));
  const fit = Math.max(1, to.pageWidth / (innerWidth * 0.91));
  // Leave room for the name and command until they scroll off the CRT.
  // Then move closer as the desktop opens to its full reading size.
  if (id === "projects") return fit ** (f * (1 - smooth(progress, 0.69, 1)));
  return fit ** (f * (1 - smooth(progress, 0.48, 1)));
}
// Point the way back at the desk, for a flight that began somewhere else.
function headHome() {
  const { id, path } = flight;
  const progress = flight.progress ?? 0;
  const to = { ...path.to, position: cam.position.clone(), quaternion: cam.quaternion.clone(), fov: cam.fov };
  flight.path = framePath(id, home, to);
  flight.path.endDistance /= standBack(id, to, 1, progress);
  flight.path.panTo = panned;
  flight.returnFrom = travel;
  flight.time = travel + progress * actionDuration[id];
  flight.apart = true;
}
function requestView(id) {
  if (id) {
    inkReady = false;
    // Coming from another object, start from wherever the camera is.
    const from = flight ? cam.clone() : home;
    // Work out the way there from where the desk belongs.
    leanTo(0);
    const { x, y, z } = table.position;
    table.position.set(0, 0, 0);
    table.updateWorldMatrix(true, true);
    flight = {
      id,
      path: framePath(id, from),
      direct: from === home,
      time: 0,
      last: performance.now(),
      opening: true,
      total: actionStart(id) + actionDuration[id],
    };
    table.position.set(x, y, z);
    table.updateWorldMatrix(true, true);
    document.body.classList.add("inspecting");
    dialog.style.visibility = "hidden";
  } else if (flight) {
    if (!flight.opening && !flight.next) return;
    // Reverse the prop first, then back the camera out from its current pose.
    if (flight.next || !flight.direct) headHome();
    else {
      flight.returnFrom = Math.min(travel, flight.time);
      if (flight.id !== "stats")
        flight.time = flight.returnFrom + Math.max(0, flight.time - actionStart(flight.id));
    }
    flight.next = null;
    flight.opening = false;
    flight.last = performance.now();
  } else return;
  dialog.classList.add("moving");
  dialog.inert = true;
  requestDraw();
}
document.addEventListener("inspect", (event) => requestView(event.detail));
// Put this object away with the camera held still, then go on to the next.
document.addEventListener("switchview", ({ detail: id }) => {
  if (!flight) return;
  if (!flight.next) {
    flight.returnFrom = Math.min(travel, flight.time);
    flight.time = flight.returnFrom + (flight.progress ?? 0) * actionDuration[flight.id];
    flight.apart = true;
    flight.opening = false;
    flight.last = performance.now();
  }
  flight.next = id;
  dialog.classList.add("moving");
  dialog.inert = true;
  requestDraw();
});
function fly(now) {
  if (!flight || (!dialog.inert && flight.progress === 1)) return;
  const { id, opening, total, path } = flight;
  const dt = Math.max(0, now - flight.last);
  flight.last = now;
  const paused = document.body.classList.contains("paused");
  flight.time = paused
    ? opening
      ? total
      : flight.next ? flight.returnFrom : 0
    : opening
      ? Math.min(total, flight.time + dt)
      : Math.max(flight.next ? flight.returnFrom : 0,
        flight.time - (flight.next ? 1.6 : 1.28) * dt);
  const t =
    Math.min(opening ? travel : flight.returnFrom, flight.time) / travel;
  const f = t * t * t * (10 + t * (6 * t - 15));
  const { anchor, start, end, to, startDistance, endDistance } = path;
  let distance = startDistance * (endDistance / startDistance) ** f;
  const progress = Math.max(
    0,
    (flight.time -
      (opening || (id === "stats" && !flight.apart) ? actionStart(id) : flight.returnFrom)) /
      actionDuration[id],
  );
  const setback = standBack(id, to, f, progress);
  distance *= setback;
  // Match the desktop overlay to the zoom without stretching its text.
  if (id === "projects")
    dialog.style.transform = setback > 1 ? `scale(${1 / setback})` : "";
  cam.quaternion.slerpQuaternions(path.from.quaternion, to.quaternion, f);
  cam.position
    .lerpVectors(start, end, f)
    .setLength(distance)
    .applyQuaternion(cam.quaternion)
    .add(anchor);

  // Track the view down toward the desk rather than leaving sky at the
  // top of the frame while the windowsill moves up.
  {
    const { panFrom, panTo } = path;
    panned = panTo >= panFrom
      ? Math.max(panFrom, Math.min(panTo, f * 1.2))
      : Math.max(panTo, Math.min(panFrom, (1 - f) * 1.2));
    aim();
  }
  const zoom = to.portraitCard ? smooth(t, 0.03, 1) : f;
  cam.fov = T.MathUtils.lerp(path.from.fov, to.fov, zoom);
  cam.updateProjectionMatrix();
  if (progress !== flight.progress) {
    actions[id](progress);
    flight.progress = progress;
  }
  if (flight.next) {
    if (flight.time > flight.returnFrom) return;
    dialog.style.transform = dialog.style.clipPath = "";
    fillView(flight.next);
    inspect(flight.next);
  } else if (opening && flight.time === total) {
    if (dialog.inert) {
      dialog.inert = false;
      dialog.classList.remove("moving");
      closeButton.focus({ preventScroll: true });
    }
  } else if (!opening && flight.time === 0) {
    flight = null;
    dialog.inert = false;
    dialog.classList.remove("moving");
    dialog.style.visibility = "";
    dialog.style.transform = "";
    dialog.style.clipPath = "";
    document.body.classList.remove("inspecting");
    dialog.close();
  }
}
// Render at up to twice the CSS resolution. If frames run slow, step the
// resolution down, but only while doing so makes a difference.
let quality = 2,
  density = 1;
function resizeCanvases() {
  density = Math.min(devicePixelRatio, quality);
  renderer.setPixelRatio(density);
  renderer.setSize(innerWidth, innerHeight);
  outside.width = innerWidth * density;
  outside.height = innerHeight * density;
  aimRain();
}
// Target a 60 Hz frame. A trimmed mean catches regularly missed frames
// without treating a single shader compile or GC pause as sustained load.
const intervals = [];
let warmup = 12, trial = null, retryAt = 0;
function pace(interval, now) {
  if (flight || interval <= 0 || interval > 250 || now < retryAt) return;
  if (warmup > 0) {
    warmup--;
    return;
  }
  if (intervals.push(interval) < 30) return;
  intervals.sort((a, b) => a - b);
  let total = 0;
  for (let i = 1; i < 29; i++) total += intervals[i];
  const typical = total / 28;
  intervals.length = 0;
  if (trial && typical > trial.typical * 0.9 && typical > 18) {
    // Frame caps and CPU stalls won't improve with a smaller canvas.
    // Restore sharpness and allow a new trial if the load changes later.
    quality = trial.quality;
    retryAt = now + 30000;
    trial = null;
  } else if (typical > 18 && density > 1.25) {
    trial = { typical, quality };
    quality = density > 1.5 ? 1.5 : 1.25;
  } else {
    trial = null;
    return;
  }
  resizeCanvases();
  warmup = 4;
}
// Write depth only inside opaque foreground silhouettes. The exterior
// pass can then reject hidden fragments before shading the skyline.
const monitorClip = new T.Matrix4();
const mask = new T.Mesh(new T.PlaneGeometry(2.45, 1.78), new T.ShaderMaterial({
  colorWrite: false,
  uniforms: { monitorClip: { value: monitorClip } },
  vertexShader: `
    uniform mat4 monitorClip;
    void main() {
      gl_Position = monitorClip * vec4(position, 1.0);
      gl_Position.z = -0.9 * gl_Position.w;
    }`,
  fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
}));
mask.frustumCulled = false;
mask.renderOrder = -1;
skyline.add(mask);
let coveredRows = 0, coveredSides = 0, proportions = [false, false], windowFoot = 0.65;
function resize() {
  intervals.length = 0;
  trial = null;
  retryAt = 0;
  if (cam.view) cam.clearViewOffset();
  table.position.set(0, 0, 0);
  cam.position.copy(home.position);
  cam.quaternion.copy(home.quaternion);
  const a = innerWidth / innerHeight,
    s = Math.min(1, a / 1.52);
  const portrait = a < 1.05;
  const tall = a < 0.65;
  proportions = [tall, portrait];
  const zoom = portrait ? Math.min(1.8, 1.05 / a) : 1;
  cam.fov = (2 * Math.atan(0.425 * zoom) * 180) / Math.PI;
  cam.aspect = a;
  cam.updateProjectionMatrix();
  home.copy(cam);
  cityCam.aspect = a;
  cityCam.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    innerHeight * 0.235,
    innerWidth,
    innerHeight,
  );
  cityCam.updateMatrixWorld();
  city.scale.setScalar(cityScale());
  city.position.y = city.scale.y - 1;
  riverTarget.position.set(tall ? 1.6 : 2.95, -1, tall ? -3 : 4.7);
  frameBuildings(a);
  nightlife.resize(landmarks[0][0]);
  // Pass a plane through the eye and the underside of the bridge deck. The
  // towers stop there, which leaves open water beneath the arch.
  const edge = new T.Vector3(0, 1.47, 1.76).multiplyScalar(city.scale.x).add(city.position);
  const sight = edge.clone().sub(cityCam.position);
  underDeck.setFromNormalAndCoplanarPoint(
    new T.Vector3(0, -sight.z, sight.y).normalize(), edge);
  aboveDeck.copy(underDeck).negate();
  skyline.updateMatrixWorld();
  river.cull(cityCam);

  // Fit the desk uniformly, keeping the tabletop (local y = 1) in place.
  room.scale.setScalar(s * zoom);
  room.position.y = 0.08 - 0.64 * (zoom - 1) - room.scale.y;
  pc.scale.setScalar(tall ? 1.62 : portrait ? 1.28 : 1);
  pc.position.x = tall ? -1.58 : portrait ? -1.32 : -1.76;
  keyboard.position.x = portrait ? -0.55 : -0.12;
  keyboard.scale.setScalar(portrait ? 0.86 : 1);
  // Stagger the controls in depth so each has room for a finger.
  keyboard.position.y = 0.072 * keyboard.scale.y;
  journal.scale.setScalar(tall ? 1.38 : 1);
  journal.position.set(
    tall ? 1.12 : portrait ? 0.97 : 0.59,
    1 + 0.054 * journal.scale.y,
    tall ? 2.55 : 1.25,
  );
  journal.rotation.y = -0.025 - 0.215 * smooth(room.scale.x, 0.8, 1);
  pass.rotation.y = room.scale.x === 1 ? 0.29 : 0;
  pass.scale.setScalar(tall ? 1.65 : portrait ? 1.12 : 1);

  deskLamp.scale.setScalar(tall ? 1.42 : 1);
  deskLamp.position.x = portrait ? 2.94 : 2.58;
  mug.scale.setScalar(tall ? 1.65 : 1);
  mug.position.set(tall ? 1.87 : portrait ? 2.24 : 1.68, 1, tall ? 0.82 : 0.49);
  // Where the mug was, or else between it and the monitor. A phone only has
  // room for that in front.
  if (treat?.food) {
    treat.object.position.set(mug.position.x + (tall ? -0.1 : 0.15), 1, mug.position.z - (tall ? 0.05 : 0.2));
    treat.object.scale.setScalar(tall ? 1.3 : 1.12);
  } else if (treat) {
    treat.object.position.set(tall ? -0.85 : portrait ? 0.62 : 0.72, 1, tall ? 3.3 : portrait ? 0.1 : -0.22);
    treat.object.scale.setScalar(tall ? 1.1 : 1);
  }
  // Make room for the grin where the desk is narrow.
  if (holiday === "halloween") mug.position.x -= tall ? 0.42 : portrait ? 0.3 : 0;
  mugShadow.position.set(mug.position.x, 1.003, mug.position.z);
  mugShadow.scale.setScalar(mug.scale.x);
  pass.position.set(
    tall ? 1.45 : portrait ? 2.39 : 1.97,
    1.032,
    tall ? 4.35 : 1.58,
  );
  cardShadow.position.z = pass.position.z;
  cardShadow.position.x = pass.position.x;
  pass.getWorldPosition(cardPivot.position);
  cardRest = cardPivot.position.y;
  cardPivot.rotation.y = pass.rotation.y;
  cardFaces.scale.setScalar(room.scale.x * pass.scale.x);

  sun.shadow.needsUpdate = true;
  resizeCanvases();
  world.updateMatrixWorld();
  cam.updateMatrixWorld();
  pigeon.place(tall, portrait);
  guest?.place(tall, portrait);
  // Inset the mask within the opaque monitor bezel and clip below the sill.
  monitorClip.makeTranslation(0, 1.19, 0.64)
    .premultiply(pc.matrixWorld)
    .premultiply(cam.matrixWorldInverse)
    .premultiply(cam.projectionMatrix);
  const back = new T.Vector3(11, 1.34, -1.87)
    .applyMatrix4(room.matrixWorld).project(cam);
  coveredRows = back.x >= 1
    ? Math.max(0, Math.floor((back.y + 1) * innerHeight / 2) - 2)
    : 0;
  // Up close the sill is near the foot of the frame and the antennas at the top.
  const sill = (1 - back.y) / 2, top = new T.Box3().setFromObject(landmarks[0][0]).max;
  top.set(landmarks[0][1] * city.scale.x, top.y, -11 * city.scale.x).project(cityCam);
  const peak = Math.max(0.02, (1 - top.y) / 2);
  const foot = portrait ? 0.95 : 0.91;
  const nearer = T.MathUtils.clamp((foot - (portrait ? 0.07 : 0.004)) / (sill - peak), 1.25, 1.9);
  full = { zoom: nearer, focus: T.MathUtils.clamp((sill * nearer - foot) / (nearer - 1), 0, 1) };
  windowFoot = sill;
  drop = 2.2 * pc.scale.y + 1.1;
  // The walls hide the city beyond the window, so leave that undrawn too.
  const reach = Math.max(...[1.3, 7.5].map((y) =>
    new T.Vector3(6.1, y, -1.75).applyMatrix4(room.matrixWorld).project(cam).x));
  coveredSides = Math.max(0, Math.floor((1 - reach) * innerWidth / 2) - 2);
  // Mirror the lamp in the glass and find where the desk view meets it.
  const { x: lampX } = deskLamp.position, lampSize = deskLamp.scale.x;
  const eye = cam.position.clone().applyMatrix4(room.matrixWorld.clone().invert());
  const [aside, above] = stand ? stand.bulb : [-0.44, 1.6];
  const bulbY = 1 + above * lampSize, bulbX = lampX + aside * lampSize;
  const toGlass = (eye.z + 1.7) / (eye.z + 1.7 + deskLamp.position.z + 1.7);
  pane.uniforms.lampAt.value.set(eye.x + (bulbX - eye.x) * toGlass, eye.y + (bulbY - eye.y) * toGlass);
  for (const place of targets) {
    const { button, object, w, h, exterior } = place;
    const p = object
      .getWorldPosition(new T.Vector3())
      .project(exterior ? cityCam : cam);
    const scale = exterior
      ? innerHeight / (0.85 * (27 - object.getWorldPosition(new T.Vector3()).z))
      : innerHeight /
        zoom /
        (0.85 * (7 - object.getWorldPosition(new T.Vector3()).z));
    const size = object.getWorldScale(new T.Vector3());
    place.spot = {
      x: (p.x + 1) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2,
      w: Math.max(48, w * scale * size.x), h: Math.max(48, h * scale * size.y),
    };
    Object.assign(button.style, {
      left: place.spot.x + "px", top: place.spot.y + "px",
      width: place.spot.w + "px", height: place.spot.h + "px",
    });
  }
  if (flight) {
    inkReady = false;
    flight.path = framePath(flight.id);
    flight.direct = true;
    flight.progress = null;
  }
  aim();
  if (lean) {
    world.updateMatrixWorld();
    pigeon.place(tall, portrait);
    guest?.aim?.();
  }
  requestDraw();
}
await officeLoading.stage(4);
// Coalesce redraws, including font loads and notebook scrolling while idle.
let pendingFrame = null;
function requestDraw() {
  if (sceneBuilt && !document.hidden && pendingFrame === null)
    pendingFrame = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    intervals.length = 0;
  } else {
    if (flight) flight.last = performance.now();
    requestDraw();
  }
});
document.addEventListener("motionchange", requestDraw);
document.addEventListener("deskchange", requestDraw);
updateLighting();
decorate();
resize();
document.addEventListener("scenechange", () => {
  updateLighting();
  if (decorate()) resize();
});
addEventListener("resize", resize);
motion.hidden = false;
let painted = false;
// Skip the exterior only when all four camera rays meet the solid desk
// backing. This also handles portrait rotations and halfway reversals.
const ray = new T.Vector3();
function deskFillsView() {
  if (!flight || flight.id === "projects") return false;
  const y = room.position.y + 0.98 * room.scale.y;
  for (let x = -1; x <= 1; x += 2) {
    for (let v = -1; v <= 1; v += 2) {
      ray.set(x, v, 0).applyMatrix4(cam.projectionMatrixInverse)
        .applyQuaternion(cam.quaternion);
      if (ray.y >= 0) return false;
      ray.multiplyScalar((y - cam.position.y) / ray.y).add(cam.position);
      if (Math.abs(ray.x) > 11 * room.scale.x ||
          ray.z < -1.85 * room.scale.z || ray.z > 8.85 * room.scale.z)
        return false;
    }
  }
  return true;
}
function frame(now) {
  pendingFrame = null;
  if (document.hidden) return;
  const paused = document.body.classList.contains("paused");
  fly(now);
  const resting = paused || (flight && !dialog.inert && flight.progress === 1);
  const exterior = !deskFillsView();
  if (!resting && previous) pace(now - previous, now);
  const dt = previous ? Math.min((now - previous) / 1000, 0.08) : 0;
  previous = resting ? 0 : now;
  if (!paused) elapsed += dt;
  moveIn(dt, paused);
  if (exterior) {
    if (!paused) rippleWater(elapsed);
    river.walk(elapsed);
  }
  hint(dt, resting);
  const night = weather.lighting(dt, paused || !elapsed);
  const lit = lamp.ariaPressed === "true";
  // With the lamp off, the screen carries further across the desk.
  const spread = lit ? 0 : night;
  monitorGlow.intensity = (0.18 + night * 0.46) * (1 + 1.3 * spread) *
    (1 + 0.5 * hints.projects) * (pc.scale.x * room.scale.x) ** 2;
  monitorGlow.distance = (2.7 + 2.8 * spread) * room.scale.x * pc.scale.x;
  const lampScale = room.scale.x * deskLamp.scale.x;
  light.distance = 4 * lampScale;
  const flame = stand ? stand.power * stand.light(lit, elapsed, paused) : 1;
  // The sword changes color, and the window catches it.
  if (stand) light.color.set(stand.glow);
  if (stand?.name === "Laser sword") pane.uniforms.lampTint.value.set(...light.color.toArray().map((n) => n ** (1 / 2.2)));
  else pane.uniforms.lampTint.value.set(1, 0.62, 0.3);
  light.intensity = lit ? (5 + night * 3) * lampScale ** 2 * flame : 0;
  glassShade.color.set(lit ? 0xffffff : 0x94a4ab);
  bulb.color.set(lit ? 0xffec9a : 0x544134);
  pane.uniforms.night.value = night;
  pane.uniforms.lampOn.value = lit ? 1 - lean : 0;
  pane.uniforms.time.value = elapsed % 1000;
  const note = message.classList.contains("revealed")
    ? message.textContent
    : "";
  // Move it with every frame, up to about sixty a second.
  if (backdrop && !flight && !paused && elapsed - backdropAt > 0.012) {
    backdropAt = elapsed;
    displayScreen(note);
    screen.name = note;
  }
  if (
    screen.name !== note &&
    !(flight?.id === "projects" && flight.progress > 0)
  ) {
    displayScreen(note);
    screen.name = note;
  }
  cursor.visible =
    !(flight?.id === "projects" && flight.progress > 0) &&
    (paused || elapsed % 1.08 < 0.59);
  pigeon.update(paused ? 0 : dt);
  treat?.update?.(elapsed, paused);
  guest?.update(dt, paused);
  if (prank) {
    prank.eyes.update(dt, paused);
    // The desktop opens over the corner that the note is on.
    prank.object.visible = !(flight?.id === "projects" && flight.progress > 0.6);
  }
  const lift = paused
    ? 0
    : Math.sin(Math.PI * Math.min(1, (elapsed - bounce) / 0.52));
  mugShadow.material.opacity = 1 - 0.55 * lift;
  mug.position.y = 1 + lift * 0.09;
  mug.rotation.z = 0.07 * lift;
  cool(paused ? 0 : dt);
  // Less steam as it cools, and lower, until there is none.
  const vapor = smooth(heat, 0.05, 0.75);
  for (let i = 0; i < steam.length; i++) {
    steam[i].visible = vapor > 0.02;
    const p = (elapsed * 0.48 + i / 6) % 1;
    steam[i].position.set(0.095 * Math.sin(8 * p + i), 0.62 + p * (0.25 + 0.37 * vapor), 0);
    steam[i].material.opacity = 0.19 * vapor * Math.sin(p * Math.PI);
  }
  // Trains take turns to run each way, with a pause between them. In seconds.
  const crossing = 15, every = 23;
  let timetable = elapsed + 2 + headStart;
  if (trainSoon && timetable % every >= crossing) {
    headStart += every - (timetable % every);
    timetable = elapsed + 2 + headStart;
    trainSoon = false;
  }
  const pass = Math.floor(timetable / every),
    progress = (timetable % every) / crossing;
  const direction = pass % 2 ? -1 : 1;
  const run = Math.max(31, 14 * home.aspect + 4);
  if (pass !== lastPass) {
    // Half a turn puts the wheels up and the last car first, so mirror it back.
    overturned = holiday === "fools";
    const way = overturned ? -direction : direction;
    train.scale.x = way * trainScale;
    train.rotation.z = overturned ? Math.PI : 0;
    train.position.y = trainHeight + (overturned ? 1.35 * trainScale : 0);
    dressTrain(pass, way, direction);
  }
  train.position.x = (progress * (2 * run + carPitch * 6 * trainScale) - run) * direction;
  train.visible = progress < 1;
  if (blinkAt !== null) {
    const across = train.position.x * direction - darkCar * carPitch * trainScale;
    const age = (across - blinkAt) * crossing / (2 * run + carPitch * 6 * trainScale);
    if (age > 0) lightCars(stutterAt(age));
    if (age > stutterTime) blinkAt = null;
  }
  reflectTrain(direction);
  if (volume && audio.state === "running")
    volume.gain.setTargetAtTime(
      resting
        ? 0
        : 0.048 *
            Math.max(0, Math.min(1, progress * 5, (1 - progress) * 5)) *
            (1 + 0.09 * Math.cos(elapsed * 17)),
      audio.currentTime,
      0.09,
    );
  renderer.clear();
  if (exterior) {
    if (!paused) {
      clouds.drift(dt);
      cloudShade.value.x = (cloudShade.value.x + dt * 0.028) % 512;
      cloudShade.value.y = (cloudShade.value.y + dt * 0.009) % 512;
    }
    ice.update(elapsed, dt, paused, weather.exterior.frozen, taxi.visible ? taxi.position.z : null);
    nightlife.update(dt, paused, weather.exterior, coveredSides);
    // Down the open water between the monitor and the lamp.
    prank?.duck.update(paused ? 0 : dt, elapsed,
      (z) => (home.aspect < 0.65 ? 2.5 + 0.02 * z : home.aspect < 1.05 ? 1.5 + 0.05 * z : 0.55 + 0.1 * z), active.has("river"));
    lanterns?.update(elapsed, weather.exterior.night, wind);
    // What half the window measures out where the airplanes fly.
    const half = 0.425 * innerWidth / innerHeight * (27 + 78 * city.scale.x) / city.scale.x;
    if (holiday === "may4") launchShip();
    ship?.update(dt, paused, holiday === "may4" && weather.exterior.night > 0.6, half);
    if (["newyear", "july4", "lunar"].includes(holiday)) setOff();
    if (fireworks) {
      const { night, rain, hour } = weather.exterior;
      // Not in the small hours of the 31st, when the party is still to come.
      const eve = weather.now.getMonth() === 11;
      const style = { july4: "july", lunar: "lunar" }[holiday];
      const on = (style || holiday === "newyear") && night > 0.6 && !rain && !(eve && hour < 12);
      fireworks.update(dt, paused, on, on && !eve && (style ? hour >= 21.5 && hour < 22 : hour < 0.5),
        half, style);
    }
    drawExterior(paused);
    mask.visible = !flight && !lean;
    const clip = !flight && !lean && coveredRows + coveredSides > 0;
    if (clip) {
      renderer.setScissor(coveredSides, coveredRows,
        innerWidth - 2 * coveredSides, innerHeight - coveredRows);
      renderer.setScissorTest(true);
    }
    renderer.render(skyline, cityCam);
    if (clip) renderer.setScissorTest(false);
    renderer.clearDepth();
  }
  renderer.render(world, cam);
  if (!document.body.classList.contains("ready")) {
    document.body.classList.add("ready");
    officeLoading.finish();
    document.dispatchEvent(new Event("sceneready"));
  }
  const lifting = flight?.id === "about" && noteOpen > 0 && layNotes(paused);
  if (!resting || lifting) requestDraw();
}

// Ways in to the window and back: the wheel, a click on bare glass, or a pinch.
{
  const main = document.querySelector("main");
  let rolled = 0, rolledAt = 0;
  main.addEventListener("wheel", ({ deltaX, deltaY, deltaMode, ctrlKey, metaKey, timeStamp }) => {
    // With Ctrl held, or a pinch on a trackpad, the page itself zooms.
    if (ctrlKey || metaKey || Math.abs(deltaX) > Math.abs(deltaY)) return;
    // Add up small steps, so that a trackpad coasting to a stop does nothing.
    if (timeStamp - rolledAt > 250 || rolled * deltaY < 0) rolled = 0;
    rolledAt = timeStamp;
    rolled += deltaY * [1, 30, 300][deltaMode];
    if (Math.abs(rolled) > 55) leanTo(rolled < 0 ? 1 : 0);
  }, { passive: true });
  const line = new T.Raycaster(), point = new T.Vector2();
  const shown = (o) => !o || (o.visible && shown(o.parent));
  main.addEventListener("click", ({ clientX, clientY, pointerType, target }) => {
    if (pointerType !== "mouse" || leaning || flight || target.closest("button")) return;
    line.setFromCamera(point.set((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2), cam);
    const first = line.intersectObject(world, true).find(({ object }) => object === glazing ||
      (![object.material].flat()[0].transparent && shown(object)));
    if (first?.object === glazing) leanTo(1);
  });
  let apart = 0;
  const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  main.addEventListener("touchstart", ({ touches }) => {
    // Only on the window, and not while the page itself is zoomed.
    const foot = innerHeight * (leaning ? 1 : windowFoot);
    apart = touches.length === 2 && (window.visualViewport?.scale ?? 1) < 1.01 &&
      [...touches].every(({ clientY }) => clientY < foot) ? spread(touches) : 0;
  }, { passive: true });
  main.addEventListener("touchmove", (event) => {
    if (event.touches.length < 2) return;
    // A pinch that began on the desk must never zoom the browser viewport.
    if (event.cancelable) event.preventDefault();
    if (!apart || event.touches.length !== 2) return;
    const by = spread(event.touches) / apart;
    if (by > 1.12) leanTo(1);
    else if (by < 0.89) leanTo(0);
  }, { passive: false });
  main.addEventListener("touchend", ({ touches }) => {
    if (touches.length < 2) apart = 0;
  });
  main.addEventListener("touchcancel", () => { apart = 0; });
  deskButton.onclick = () => leanTo(0);
  document.addEventListener("keydown", ({ key, target }) => {
    if (key === "Escape" && leaning && !dialog.open && !target.closest?.(".panel")) leanTo(0);
  });
}

// The Konami code opens a panel that can bring on anything in the scene. On a
// touch screen, swipe the eight directions. It loads the first time it is used.
{
  const code = "up up down down left right left right".split(" ");
  const keys = [...code.map((way) => "arrow" + way), "b", "a"];
  let typed = 0, swiped = 0, from = null;
  const open = () => import("./panel.js?v=12").then(({ toggle }) => toggle(cues, liveries));
  document.addEventListener("keydown", ({ key, repeat }) => {
    if (repeat || !key) return;
    const pressed = key.toLowerCase();
    // A third press of up still counts as the second.
    if (pressed === keys[typed]) typed++;
    else if (!(typed === 2 && pressed === keys[0])) typed = pressed === keys[0] ? 1 : 0;
    if (typed < keys.length) return;
    typed = 0;
    if (!dialog.open) open();
  });
  const main = document.querySelector("main");
  main.addEventListener("touchstart", ({ touches }) => {
    from = touches.length === 1 ? touches[0] : null;
  }, { passive: true });
  // Partway into the code, keep a swipe down from reloading the page.
  main.addEventListener("touchmove", (event) => {
    if (swiped > 1 && event.cancelable) event.preventDefault();
  }, { passive: false });
  main.addEventListener("touchend", ({ changedTouches: [to] }) => {
    if (!from) return;
    const x = to.clientX - from.clientX, y = to.clientY - from.clientY;
    from = null;
    if (Math.max(Math.abs(x), Math.abs(y)) < 30) return;
    const way = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up";
    if (way === code[swiped]) swiped++;
    else if (!(swiped === 2 && way === "up")) swiped = way === "up" ? 1 : 0;
    if (swiped < code.length) return;
    swiped = 0;
    open();
  });
}

const towerEntries = Object.entries(towers);
function drawExterior(paused) {
  for (const [key, parts] of towerEntries) {
    const game = key === "hancock";
    const age = active.has(key)
      ? (paused ? (game ? 26 : 4.1) : elapsed - active.get(key)) : -1;
    for (const update of parts) update(age);
    if (age >= (game ? gameLength : messageTime)) active.delete(key);
  }
  const age = active.has("river") ? elapsed - active.get("river") : -1;
  if (age >= taxiTime) active.delete("river");
  taxi.visible = wake.visible = age >= 0 && age < taxiTime;
  if (taxi.visible) updateTaxi(age);

  // On a clear day there is nothing to draw, so leave the canvas alone.
  if (weather.falling || painted) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    weather.draw(ctx, elapsed);
    painted = weather.falling;
  }
}
// The trip, worked out ahead at 20 steps a second: throttled back beneath the
// bridge, then opening up once it is clear.
const taxiStep = 0.05;
const trip = [];
for (let z = -18.5; z < 22.5;) {
  trip.push(z);
  const slow = smooth(z, -17, -10) * (1 - smooth(z, 0.5, 8));
  z += taxiStep * (2.9 - 1.35 * slow);
}
const taxiTime = (trip.length - 1) * taxiStep;
const taxiStill = trip.findIndex((z) => z > 6) * taxiStep;
// Where the taxi keeps to across the river, at a distance along it.
function laneAt(z) {
  const p = (z + 5) / 27;
  // Work down the channel in easy curves, toward the gap beside the monitor.
  const weave = 0.62 * Math.sin(z * 0.34 + 0.6) * smooth(z, -6, 3);
  return home.aspect < 1.05
    ? home.aspect * (3.5 + p - 3 * p ** 2) + 0.5 * weave
    : -0.65 + 6 * p - 2 * p ** 2 + weave;
}
const ice = buildIce({ T, city, gather, clip: aboveDeck, path: laneAt, shore: river.shore, chance });
// Where the boat is, and which way it points, at any moment of the trip.
function taxiAt(age) {
  const at = Math.max(0, Math.min(trip.length - 1.001, age / taxiStep));
  const from = trip[Math.floor(at)];
  const z = from + (trip[Math.floor(at) + 1] - from) * (at % 1);
  const x = laneAt(z);
  return { x, z, heading: Math.atan2(laneAt(z + 0.4) - laneAt(z - 0.4), 0.8) };
}
function updateTaxi(age) {
  const { x, z, heading } = taxiAt(age);
  const speed = (taxiAt(age + 0.2).z - taxiAt(age - 0.2).z) / 0.4;
  const push = (taxiAt(age + 0.7).z - 2 * z + taxiAt(age - 0.7).z) / 0.49;
  const turning = (taxiAt(age + 0.5).heading - taxiAt(age - 0.5).heading);
  // Sit in the water and ride the chop, lean into the turns, and lift the bow
  // when the throttle opens.
  taxi.position.set(x, -1.17 + 0.03 * Math.sin(elapsed * 1.7) + 0.018 * Math.sin(elapsed * 2.9 + 1), z);
  taxi.rotation.set(
    0.035 * Math.sin(elapsed * 1.3) - 0.32 * turning,
    heading - Math.PI / 2,
    0.022 * Math.sin(elapsed * 2.1 + 0.7) + 0.05 * push + 0.008 * speed,
    "YXZ",
  );
  // Two arms open out from the bow and a line of churn follows the propeller.
  const every = 0.085, newest = Math.floor(age / every);
  for (let i = 0; i < wake.count; i++) {
    const arm = i % 3 - 1;
    const birth = (newest - Math.floor(i / 3)) * every;
    const old = age - birth;
    const from = taxiAt(birth);
    // A roll that belongs to this fleck for as long as it lasts.
    const noise = Math.sin((newest - Math.floor(i / 3)) * 127.1 + arm * 311.7) * 43758.5453;
    const chance = noise - Math.floor(noise);
    const life = 1 - old / (every * wake.count / 3);
    const along = arm ? 0.9 - 0.5 * chance : -1.75 - 0.4 * chance;
    const out = arm ? arm * (0.62 + 0.34 * old) + 0.5 * (chance - 0.5) : 1.3 * (chance - 0.5) * (0.6 + 0.4 * old);
    const sin = Math.sin(from.heading), cos = Math.cos(from.heading);
    foam.position.set(from.x + along * sin + out * cos, -1.13, from.z + along * cos - out * sin);
    foam.rotation.y = from.heading - arm * 0.3;
    const size = birth < 0 ? 0 : life ** 0.7 * (0.55 + 0.45 * chance) * Math.min(1, speed / 2.6);
    foam.scale.set((arm ? 0.2 : 0.34) * size, 0.004, (arm ? 0.62 : 0.4) * size);
    foam.updateMatrix();
    wake.setMatrixAt(i, foam.matrix);
  }
  wake.instanceMatrix.needsUpdate = true;
}

// Asset callbacks can request frames while construction yields to the loader.
await officeLoading.stage(5);
sceneBuilt = true;
requestDraw();
