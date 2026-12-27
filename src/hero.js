/* Hero: gradient descent on a 3D loss surface, with one floating chart per project.
   After editing, rebuild assets/js/hero.js (see README). */
import {
  AdditiveBlending, BufferAttribute, CanvasTexture, CatmullRomCurve3, Color, DoubleSide,
  Group, LinearFilter, Mesh, MeshBasicMaterial,
  PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShaderMaterial,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector2, Vector3,
  WebGLRenderer,
} from "three";
import { chromeFor, floatStars } from "./stars.js";

const stage = document.getElementById("heroStage");
const canvas = document.getElementById("heroCanvas");
const readout = document.getElementById("heroReadout");
const toggle = document.getElementById("heroToggle");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = matchMedia("(max-width: 860px)").matches;
const isLight = () => document.documentElement.dataset.theme === "light";

/* ---------- The loss function ---------- */
const bump = (x, z, a, cx, cz, s) => a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s);

function rawLoss(x, z) {
  return 0.05 * (x * x + z * z)
    + bump(x, z, 2.1, -2.7, 0.6, 2.6)
    + bump(x, z, 1.7, 3.6, -2.4, 2.4)
    + bump(x, z, 0.7, -1.4, 4.4, 2.4)
    + bump(x, z, -1.5, 1.1, 0.2, 3.4)
    + bump(x, z, -1.2, -3.4, -3.6, 2.6)
    + 0.13 * Math.sin(1.9 * x + 0.4) * Math.cos(1.6 * z);
}

const EPS = 1e-3;
const grad = (x, z) => [
  (rawLoss(x + EPS, z) - rawLoss(x - EPS, z)) / (2 * EPS),
  (rawLoss(x, z + EPS) - rawLoss(x, z - EPS)) / (2 * EPS),
];

// Plain gradient descent with a little momentum. Returns every point it visits.
function descend(x, z, { rate = 0.16, momentum = 0.55, maxSteps = 80 } = {}) {
  const path = [[x, z]];
  let vx = 0, vz = 0;
  for (let i = 0; i < maxSteps; i++) {
    const [gx, gz] = grad(x, z);
    if (Math.hypot(gx, gz) < 0.015 && Math.hypot(vx, vz) < 0.01) break;
    vx = momentum * vx - rate * gx;
    vz = momentum * vz - rate * gz;
    x += vx; z += vz;
    path.push([x, z]);
  }
  return path;
}

const [minX, minZ] = descend(1.1, 0.2, { maxSteps: 400 }).at(-1);
const MIN = rawLoss(minX, minZ);
const loss = (x, z) => rawLoss(x, z) - MIN;

// Starting points that reach the lowest point by an interesting route
const STARTS = [[-3.4, 1.2], [3.6, -3.0], [-3, 5.4], [4.2, -4.2], [3.2, 4.4]];

/* ---------- Scene ---------- */
let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch {
  stage.classList.add("no-webgl");
}
if (renderer) start();

function start() {
  let pixelRatio = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 2);
  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 80);
  const world = new Group();
  scene.add(world);

  /* Surface */
  const SIZE = 12, SEG = SMALL ? 100 : 170, FLOOR = -2.1;
  const geo = new PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    heights[i] = loss(pos.getX(i), pos.getZ(i));
    pos.setY(i, heights[i]);
  }
  geo.setAttribute("aLoss", new BufferAttribute(heights, 1));
  geo.computeVertexNormals();

  // Julia's soft gradient: low loss is yellow, then green, turquoise, sky blue, violet and pink, up to red-pink
  const RAMP = `
    vec3 ramp(float t) {
      vec3 c = mix(vec3(0.99, 0.97, 0.22), vec3(0.50, 0.95, 0.38), smoothstep(0.0, 0.15, t));
      c = mix(c, vec3(0.30, 0.88, 0.80), smoothstep(0.12, 0.28, t));
      c = mix(c, vec3(0.47, 0.76, 0.98), smoothstep(0.24, 0.42, t));
      c = mix(c, vec3(0.76, 0.60, 0.98), smoothstep(0.38, 0.56, t));
      c = mix(c, vec3(0.96, 0.50, 0.86), smoothstep(0.52, 0.72, t));
      c = mix(c, vec3(0.96, 0.27, 0.44), smoothstep(0.62, 0.95, t));
      return pow(c, vec3(2.1));
    }
    float lines(float v, float width) {
      float d = abs(fract(v - 0.5) - 0.5) / fwidth(v);
      return 1.0 - smoothstep(width - 0.6, width + 0.6, d);
    }`;
  const uniforms = { uBall: { value: new Vector3() }, uPulse: { value: -1 }, uLight: { value: 0 } };
  const vertexShader = `
    attribute float aLoss;
    varying float vLoss;
    varying vec3 vPos, vNormal2, vEye;
    void main() {
      vLoss = aLoss;
      vPos = position;
      vNormal2 = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vEye = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`;
  const surface = new Mesh(geo, new ShaderMaterial({
    uniforms, vertexShader, side: DoubleSide,
    fragmentShader: `
      uniform vec3 uBall;
      uniform float uPulse, uLight;
      varying float vLoss;
      varying vec3 vPos, vNormal2, vEye;
      ${RAMP}
      void main() {
        vec3 n = normalize(vNormal2), e = normalize(vEye);
        if (dot(n, e) < 0.0) n = -n;
        vec3 col = ramp(clamp(vLoss / 4.3, 0.0, 1.0));

        float light = 0.5 + 0.6 * max(0.0, dot(n, normalize(vec3(-0.45, 0.8, 0.5))));
        col *= light;
        // Pink glow along the edges
        float rim = pow(1.0 - max(0.0, dot(n, e)), 2.4);
        col += rim * 0.2 * vec3(1.0, 0.42, 0.58);
        float spec = pow(max(0.0, dot(reflect(-e, n), normalize(vec3(-0.35, 0.85, 0.4)))), 26.0);
        col += spec * 0.22;

        float grid = max(lines(vPos.x * 2.5, 0.55), lines(vPos.z * 2.5, 0.55));
        col = mix(col, col * mix(0.16, 0.42, uLight), grid * 0.8);

        float d = distance(vPos, uBall);
        col += vec3(1.0, 0.92, 0.88) * 0.4 * exp(-d * d * 3.0);
        if (uPulse >= 0.0)
          col += vec3(1.0) * exp(-pow((d - uPulse * 5.0) * 3.4, 2.0)) * 0.55 * (1.0 - uPulse);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  world.add(surface);

  /* Contour map of the same surface, projected on the floor */
  const flat = geo.clone();
  for (let i = 0; i < pos.count; i++) flat.attributes.position.setY(i, FLOOR);
  world.add(new Mesh(flat, new ShaderMaterial({
    uniforms, vertexShader, transparent: true, depthWrite: false, side: DoubleSide,
    fragmentShader: `
      uniform float uLight;
      varying float vLoss;
      varying vec3 vPos, vNormal2, vEye;
      ${RAMP}
      void main() {
        float line = lines(vLoss * 3.5, 0.7);
        float frame = step(5.96, max(abs(vPos.x), abs(vPos.z)));
        gl_FragColor = vec4(ramp(clamp(vLoss / 4.3, 0.0, 1.0)) * mix(1.15, 0.6, uLight), max(line * 0.75, frame * 0.5) + 0.05);
        #include <colorspace_fragment>
      }`,
  })));

  const chrome = chromeFor(renderer);

  /* The point */
  const ball = new Mesh(new SphereGeometry(0.2, 32, 20), chrome);
  const glow = glowSprite();
  ball.add(glow);
  world.add(ball);

  /* Runs: the current descent plus a few faded earlier ones */
  const runs = [];
  let run = null;
  let nextStart = 0;

  function beginRun(x, z) {
    if (run) run.fade = 1;
    const steps = descend(x, z);
    const curve = new CatmullRomCurve3(
      steps.map(([px, pz]) => new Vector3(px, loss(px, pz) + 0.06, pz)), false, "centripetal");
    const segs = Math.min(260, steps.length * 5);
    const tube = (radius, opacity, color) => {
      const m = new Mesh(new TubeGeometry(curve, segs, radius, 6), new MeshBasicMaterial({
        color, transparent: true, opacity, depthWrite: false,
      }));
      m.userData.opacity = opacity;
      world.add(m);
      return m;
    };
    const dotGeo = new SphereGeometry(0.062, 10, 8);
    const dots = steps.map(([px, pz]) => {
      const m = new Mesh(dotGeo, new MeshBasicMaterial({ color: "#ffffff", transparent: true }));
      m.position.set(px, loss(px, pz) + 0.06, pz);
      m.userData.opacity = 0.95;
      m.visible = false;
      world.add(m);
      return m;
    });
    run = { steps, segs, parts: [tube(0.055, 1, "#1b1014")], dots, dotGeo, at: 0, rest: 0, fade: 0 };
    runs.push(run);
    while (runs.length > 3) dispose(runs.shift());
    placeBall(0);
  }

  function dispose(old) {
    for (const m of [...old.parts, ...old.dots]) { world.remove(m); m.material.dispose(); }
    old.parts.forEach((m) => m.geometry.dispose());
    old.dotGeo.dispose();
  }

  function placeBall(at) {
    const last = run.steps.length - 1;
    const i = Math.min(Math.floor(at), last), j = Math.min(i + 1, last), k = at - i;
    // Ease inside each step so you can see the individual updates
    const e = k * k * (3 - 2 * k);
    const x = run.steps[i][0] + (run.steps[j][0] - run.steps[i][0]) * e;
    const z = run.steps[i][1] + (run.steps[j][1] - run.steps[i][1]) * e;
    const y = loss(x, z);
    ball.position.set(x, y + 0.2, z);
    uniforms.uBall.value.set(x, y, z);
    const shown = Math.min(1, (i + e) / last);
    for (const t of run.parts) t.geometry.setDrawRange(0, Math.floor(shown * run.segs) * 36);
    run.dots.forEach((d, n) => { d.visible = n <= at; });
    readout.textContent = i < last ? `step ${i}   loss ${y.toFixed(3)}`
      : y < 0.02 ? `minimum found in ${last} steps` : "stuck in a local minimum";
  }

  /* Floating charts */
  // Where each chart sits on screen (x, y from -1 to 1) and how far away (1 = middle of the surface)
  const SPOTS = SMALL
    ? [[-0.62, 0.62, 0.95], [0.6, 0.6, 0.9]]
    : [[0.2, 0.74, 1.0], [0.86, 0.62, 0.92], [0.52, 0.84, 1.1], [0.84, -0.42, 0.78], [0.08, -0.5, 0.84], [0.46, -0.68, 0.8]];
  const charts = window.PROJECTS.slice(0, SPOTS.length).map((p, i) => {
    const m = new Mesh(new PlaneGeometry(SMALL ? 2.9 : 2.1, SMALL ? 2.29 : 1.655), new MeshBasicMaterial({
      map: chartTexture(p), transparent: true, depthWrite: false, depthTest: false, side: DoubleSide,
    }));
    m.renderOrder = 5;
    m.userData = { project: p, home: new Vector3(), depth: SPOTS[i][2], phase: i * 1.7, on: true, shown: 1, size: 1 };
    world.add(m);
    return m;
  });

  function placeCharts() {
    const keep = eased.clone();
    eased.set(0, 0);
    aim(0);
    camera.updateMatrixWorld();
    charts.forEach((m, i) => {
      const [x, y, depth] = SPOTS[i];
      const p = new Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      m.userData.home.copy(camera.position).addScaledVector(p, depth * radius);
      m.position.copy(m.userData.home);
    });
    eased.copy(keep);
  }

  function chartTexture(p) {
    const c = document.createElement("canvas");
    c.width = 624; c.height = 492;
    const paint = () => {
      const x = c.getContext("2d");
      x.clearRect(0, 0, c.width, c.height);
      // Glass panel with a pink edge
      const glass = x.createLinearGradient(0, 0, c.width, c.height);
      const [top, end] = isLight() ? ["rgba(255,255,255,.94)", "rgba(255,246,248,.9)"] : ["rgba(38,38,42,.86)", "rgba(12,12,14,.86)"];
      glass.addColorStop(0, top); glass.addColorStop(1, end);
      x.beginPath(); x.roundRect(6, 6, c.width - 12, c.height - 12, 44);
      x.fillStyle = glass; x.fill(); x.strokeStyle = "#f77fa0"; x.lineWidth = 4; x.stroke();
      window.ProjectCharts.draw(x, p.id, 72, SMALL ? 80 : 58, 480, SMALL ? 332 : 300);
      if (SMALL) return; // too small to read on a phone
      x.fillStyle = isLight() ? "#1b1014" : "#f5f5f3";
      x.textAlign = "center";
      x.font = '500 33px "Funnel Sans", sans-serif';
      x.fillText(p.name.replace(/ for Instacart$/, ""), c.width / 2, 428);
    };
    paint();
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    tex.generateMipmaps = false;
    tex.userData.paint = () => { paint(); tex.needsUpdate = true; };
    document.fonts?.load('500 33px "Funnel Sans"').then(() => { paint(); tex.needsUpdate = true; if (REDUCED) draw(0); });
    return tex;
  }

  function glowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,244,240,.95)");
    g.addColorStop(0.18, "rgba(247,127,160,.55)");
    g.addColorStop(0.5, "rgba(247,127,160,.12)");
    g.addColorStop(1, "rgba(247,127,160,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), blending: AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(1.7);
    return s;
  }

  /* Light theme: paler panels, softer grid, and no glow, which needs a dark page */
  function applyTheme() {
    uniforms.uLight.value = isLight() ? 1 : 0;
    glow.visible = !isLight();
    charts.forEach((m) => m.material.map.userData.paint());
  }
  window.addEventListener("themechange", () => { applyTheme(); draw(clock); });

  /* Charts of projects hidden by the filter dim down */
  function applyFilter(ids) {
    charts.forEach((m) => { m.userData.on = !ids || ids.includes(m.userData.project.id); });
    if (REDUCED) { charts.forEach((m) => { m.userData.shown = m.userData.on ? 1 : 0.16; }); draw(0); }
  }
  window.addEventListener("projects:filtered", (e) => applyFilter(e.detail.ids));

  /* ---------- Size and camera ---------- */
  const look = new Vector3();
  let radius = 19, clock = 0, paused = false;

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Wide screens: surface sits on the right, next to the headline
    const wide = w > 860;
    // and a little below the middle, so the charts have room above it
    camera.setViewOffset(w, h, wide ? -w * 0.215 : 0, -h * (wide ? 0.13 : 0.06), w, h);
    radius = wide ? Math.max(17.4, 27 / Math.max(camera.aspect, 1.1)) : 12 + 8 / camera.aspect;
    look.set(0, wide ? 0.5 : 0.9, 0);
    camera.updateProjectionMatrix();
    placeCharts();
    draw(clock);
  }

  const mouse = new Vector2(), eased = new Vector2();
  function aim(time) {
    const a = 0.36 + eased.x * 0.22 + Math.sin(time * 0.13) * 0.1;
    const e = (SMALL ? 0.6 : 0.52) - eased.y * 0.12;
    camera.position.set(
      look.x + Math.sin(a) * Math.cos(e) * radius,
      look.y + Math.sin(e) * radius,
      look.z + Math.cos(a) * Math.cos(e) * radius);
    camera.lookAt(look);
  }

  /* ---------- Mouse ---------- */
  const ray = new Raycaster(), ndc = new Vector2(9, 9);
  let hovered = null;

  function toNdc(e) {
    const b = stage.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
  }
  function chartAt() {
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(charts.filter((m) => m.userData.on))[0]?.object || null;
  }
  if (!REDUCED) {
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    }, { passive: true });
  }
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    toNdc(e);
    hovered = chartAt();
    stage.style.cursor = hovered ? "pointer" : "";
  });
  stage.addEventListener("pointerleave", () => { hovered = null; });
  stage.addEventListener("click", (e) => {
    toNdc(e);
    const chart = chartAt();
    if (chart) {
      window.trackEvent?.("project_open", { content_id: chart.userData.project.slug, content_type: "hero" });
      location.href = `projects/${chart.userData.project.slug}.html`;
      return;
    }
    const hit = ray.intersectObject(surface)[0];
    if (!hit) return;
    const p = world.worldToLocal(hit.point);
    if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 5.9) return;
    beginRun(p.x, p.z);
    window.trackEvent?.("hero_descent", { content_id: "surface click" });
    if (REDUCED || paused) { finishRun(); draw(0); }
  });

  /* ---------- Animation ---------- */
  const finishRun = () => { run.at = run.steps.length - 1; placeBall(run.at); };
  const label = new Vector3();

  function advance(dt, time) {
    eased.lerp(mouse, 1 - Math.exp(-dt * 3.2));

    const last = run.steps.length - 1;
    if (run.at < last) {
      // Slow at first so each step reads, quicker near the minimum
      run.at = Math.min(last, run.at + dt * (4.2 + run.at * 0.32));
      placeBall(run.at);
    } else {
      run.rest += dt;
      uniforms.uPulse.value = run.rest < 1.8 ? run.rest / 1.8 : -1;
      if (run.rest > 3.4) beginRun(...STARTS[nextStart++ % STARTS.length]);
    }
    if (run.rest === 0) uniforms.uPulse.value = -1;

    for (const r of runs) {
      if (!r.fade) continue;
      r.fade += (0.2 - r.fade) * Math.min(1, dt * 1.5);
      for (const m of [...r.parts, ...r.dots]) m.material.opacity = m.userData.opacity * r.fade;
    }
    for (const m of charts) {
      const u = m.userData, k = Math.min(1, dt * 5);
      u.shown += ((u.on ? 1 : 0.16) - u.shown) * k;
      u.size += ((m === hovered ? 1.14 : 1) - u.size) * k;
      m.position.set(
        u.home.x + Math.sin(time * 0.31 + u.phase) * 0.16 + eased.x * (1 - u.depth) * 1.6,
        u.home.y + Math.sin(time * 0.55 + u.phase) * 0.17,
        u.home.z);
    }
  }

  function draw(time) {
    aim(time);
    for (const m of charts) {
      const u = m.userData;
      m.quaternion.copy(camera.quaternion);
      m.rotateY(Math.sin(time * 0.4 + u.phase) * 0.16);
      m.scale.setScalar(u.size);
      m.material.opacity = u.shown * Math.min(1, 1.55 - 0.65 * u.depth);
    }
    renderer.render(scene, camera);
    label.copy(ball.position).project(camera);
    const lx = Math.min(((label.x + 1) / 2) * stage.clientWidth + 18, stage.clientWidth - 200);
    readout.style.transform = `translate(${lx}px, ${((1 - label.y) / 2) * stage.clientHeight - 38}px)`;
  }

  let onScreen = true, frame = 0, before = 0, slow = 0, seen = 0;

  function loop(now) {
    frame = requestAnimationFrame(loop);
    const real = (now - before) / 1000;
    before = now;
    const dt = Math.max(0, Math.min(real, 0.05)); // the first frame can be stamped before "before"
    clock += dt;
    advance(dt, clock);
    draw(clock);
    // Drop resolution once or twice on machines that can't keep up
    if (++seen > 30 && pixelRatio > 0.8) {
      slow = real > 0.045 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40) { pixelRatio *= 0.7; slow = 0; seen = 0; resize(); }
    }
  }
  function sync() {
    const play = !REDUCED && !paused && onScreen && !document.hidden;
    if (play && !frame) { before = performance.now(); frame = requestAnimationFrame(loop); }
    if (!play && frame) { cancelAnimationFrame(frame); frame = 0; }
  }

  beginRun(...STARTS[nextStart++]);
  if (REDUCED) finishRun();
  applyTheme();
  aim(0);
  new ResizeObserver(resize).observe(stage);
  resize();
  applyFilter(window.visibleProjects || null);
  draw(0);
  stage.classList.add("is-ready");

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(stage);
  document.addEventListener("visibilitychange", sync);
  if (REDUCED) toggle.hidden = true;
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? "Play motion" : "Pause motion";
    sync();
  });
  sync();
}

// Stars in the About section: across (0 to 1), pixels from the top, size in pixels
const starCanvas = document.getElementById("aboutStars");
if (starCanvas) floatStars(starCanvas, [
  { wide: [0.87, 125, 100], small: [0.84, 100, 62] },
  { wide: [0.045, 470, 62] },
  { wide: [0.952, 600, 44] },
]);
