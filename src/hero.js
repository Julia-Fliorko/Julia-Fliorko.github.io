/* Hero: gradient descent on a 3D loss surface, with one floating chart per project.
   After editing, rebuild assets/js/hero.js (see README). */
import {
  AdditiveBlending, BufferAttribute, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group,
  LinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, Scene,
  ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from "three";

const stage = document.getElementById("heroStage");
const canvas = document.getElementById("heroCanvas");
const readout = document.getElementById("heroReadout");
const toggle = document.getElementById("heroToggle");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = matchMedia("(max-width: 860px)").matches;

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
const STARTS = [[3.6, -3.0], [3.2, 4.4], [1.4, -4.6], [4.2, -4.2], [5.4, -2.4]];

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
  const SIZE = 17, SEG = SMALL ? 110 : 190;
  const geo = new PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    heights[i] = loss(pos.getX(i), pos.getZ(i));
    pos.setY(i, heights[i]);
  }
  geo.setAttribute("aLoss", new BufferAttribute(heights, 1));

  const uniforms = {
    uBall: { value: new Vector3() },
    uPulse: { value: -1 },
    uCool: { value: new Color("#4fe0b6") },
    uWarm: { value: new Color("#ffc46b") },
    uHot: { value: new Color("#ff6f4d") },
    uBase: { value: new Color("#0a1b22") },
  };
  const surface = new Mesh(geo, new ShaderMaterial({
    uniforms,
    transparent: true,
    side: DoubleSide,
    vertexShader: `
      attribute float aLoss;
      varying float vLoss;
      varying vec3 vPos;
      void main() {
        vLoss = aLoss;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uBall, uCool, uWarm, uHot, uBase;
      uniform float uPulse;
      varying float vLoss;
      varying vec3 vPos;

      float lines(float v, float width) {
        float d = abs(fract(v - 0.5) - 0.5) / fwidth(v);
        return 1.0 - smoothstep(width - 0.6, width + 0.6, d);
      }
      void main() {
        float r = length(vPos.xz);
        float edge = 1.0 - smoothstep(5.4, 8.3, r);
        if (edge < 0.01) discard;

        float t = clamp(vLoss / 4.4, 0.0, 1.0);
        vec3 tone = mix(uCool, uWarm, smoothstep(0.12, 0.5, t));
        tone = mix(tone, uHot, smoothstep(0.45, 0.85, t));

        float contour = lines(vLoss * 5.0, 0.8) * step(0.05, vLoss);
        float major = lines(vLoss, 1.3) * step(0.05, vLoss);
        float grid = max(lines(vPos.x * 1.5, 0.5), lines(vPos.z * 1.5, 0.5));

        vec3 col = uBase + tone * (0.05 + 0.1 * t);
        col += tone * (contour * 0.42 + major * 0.55 + grid * 0.07);

        float d = distance(vPos, uBall);
        col += uCool * (0.45 * exp(-d * d * 2.0) + 0.13 * exp(-d * 0.8));
        if (uPulse >= 0.0) {
          float ring = exp(-pow((d - uPulse * 5.0) * 3.2, 2.0));
          col += uCool * ring * 0.7 * (1.0 - uPulse);
        }
        gl_FragColor = vec4(col, edge);
        #include <colorspace_fragment>
      }`,
  }));
  world.add(surface);

  /* The point */
  const ball = new Mesh(new SphereGeometry(0.15, 24, 16), new MeshBasicMaterial({ color: "#f3fffb" }));
  ball.add(glowSprite());
  world.add(ball);

  /* Runs: the current descent plus a few faded earlier ones */
  const runs = [];
  let run = null;
  let nextStart = 0;

  function beginRun(x, z) {
    if (run) run.fade = 1;
    const steps = descend(x, z);
    const curve = new CatmullRomCurve3(
      steps.map(([px, pz]) => new Vector3(px, loss(px, pz) + 0.07, pz)), false, "centripetal");
    const segs = Math.min(260, steps.length * 5);
    const tube = (radius, opacity) => {
      const m = new Mesh(new TubeGeometry(curve, segs, radius, 6), new MeshBasicMaterial({
        color: "#7dffd8", transparent: true, opacity, blending: AdditiveBlending, depthWrite: false,
      }));
      m.userData.opacity = opacity;
      world.add(m);
      return m;
    };
    const dotGeo = new SphereGeometry(0.04, 8, 6);
    const dots = steps.map(([px, pz]) => {
      const m = new Mesh(dotGeo, new MeshBasicMaterial({ color: "#d8fff2", transparent: true }));
      m.position.set(px, loss(px, pz) + 0.07, pz);
      m.userData.opacity = 0.95;
      m.visible = false;
      world.add(m);
      return m;
    });
    run = { steps, segs, parts: [tube(0.028, 0.95), tube(0.1, 0.16)], dots, dotGeo, at: 0, rest: 0, fade: 0 };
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
    ball.position.set(x, y + 0.13, z);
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
    ? [[-0.6, 0.62, 0.95], [0.6, 0.56, 0.88], [0.04, 0.74, 1.1]]
    : [[0.1, 0.66, 1.0], [0.8, 0.5, 0.9], [0.45, 0.76, 1.12], [0.8, -0.56, 0.78], [0.42, 0.3, 0.94], [0.12, -0.6, 0.8]];
  const charts = window.PROJECTS.slice(0, SPOTS.length).map((p, i) => {
    const m = new Mesh(new PlaneGeometry(SMALL ? 4 : 3, SMALL ? 3.15 : 2.37), new MeshBasicMaterial({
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
      window.ProjectCharts.draw(x, p.id, 62, 46, 500, 330);
      if (SMALL) return; // too small to read on a phone
      x.fillStyle = "#e6f3f1";
      x.textAlign = "center";
      x.font = '500 31px "Funnel Sans", sans-serif';
      x.lineWidth = 9; x.lineJoin = "round"; x.strokeStyle = "rgba(8,21,26,.75)";
      x.strokeText(p.name.replace(/ for Instacart$/, ""), c.width / 2, 442);
      x.fillText(p.name.replace(/ for Instacart$/, ""), c.width / 2, 442);
    };
    paint();
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    tex.generateMipmaps = false;
    document.fonts?.load('500 31px "Funnel Sans"').then(() => { paint(); tex.needsUpdate = true; if (REDUCED) draw(0); });
    return tex;
  }

  function glowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(190,255,235,1)");
    g.addColorStop(0.18, "rgba(99,240,196,.55)");
    g.addColorStop(0.5, "rgba(99,240,196,.12)");
    g.addColorStop(1, "rgba(99,240,196,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), blending: AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(2);
    return s;
  }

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
    if (wide) camera.setViewOffset(w, h, -w * 0.19, 0, w, h);
    else camera.clearViewOffset();
    radius = wide ? Math.max(17.5, 27 / Math.max(camera.aspect, 1.1)) : 13 + 6 / camera.aspect;
    look.set(0, wide ? 1.1 : 1.8, 0);
    camera.updateProjectionMatrix();
    placeCharts();
    draw(clock);
  }

  const mouse = new Vector2(), eased = new Vector2();
  function aim(time) {
    const a = 0.35 + eased.x * 0.22 + Math.sin(time * 0.13) * 0.1;
    const e = (SMALL ? 0.66 : 0.6) - eased.y * 0.12;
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
    if (chart) { location.href = `projects/${chart.userData.project.slug}.html`; return; }
    const hit = ray.intersectObject(surface)[0];
    if (!hit) return;
    const p = world.worldToLocal(hit.point);
    if (Math.hypot(p.x, p.z) > 7) return;
    beginRun(p.x, p.z);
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
    const dt = Math.min(real, 0.05);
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
