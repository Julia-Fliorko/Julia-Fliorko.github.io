/* Liquid chrome, and the stars made of it. Used by the hero and the About section. */
import {
  BackSide, Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene, ShaderMaterial,
  SphereGeometry, WebGLRenderer,
} from "three";

// Chrome needs something to reflect: a dark room with a few colored lights
export function chromeFor(renderer) {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(10, 32, 16), new ShaderMaterial({
    side: BackSide,
    vertexShader: "varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec3 v;
      void main() {
        vec3 c = mix(vec3(0.05, 0.02, 0.03), vec3(0.86, 0.72, 0.76), smoothstep(-0.25, 0.75, v.y));
        c += vec3(3.2) * smoothstep(0.1, 0.0, abs(v.y - 0.62 + v.x * 0.15));
        c += vec3(2.4, 0.45, 0.95) * smoothstep(0.3, 0.0, distance(v, normalize(vec3(1.0, 0.0, 0.5))));
        c += vec3(0.6, 2.0, 1.55) * smoothstep(0.35, 0.0, distance(v, normalize(vec3(-1.0, -0.2, 0.6))));
        c += vec3(2.4, 1.5, 0.7) * smoothstep(0.3, 0.0, distance(v, normalize(vec3(0.2, -0.7, 0.8))));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })));
  const pmrem = new PMREMGenerator(renderer);
  const material = new MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.08, envMap: pmrem.fromScene(room).texture, envMapIntensity: 1.25 });
  pmrem.dispose();
  return material;
}

// A sphere pulled into four long points
function starGeometry() {
  const starGeo = new SphereGeometry(1, 128, 48);
  const sp = starGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const ring = Math.hypot(x, y) || 1e-6;
    const reach = (Math.abs(x / ring) ** 0.52 + Math.abs(y / ring) ** 0.52) ** (-1 / 0.52);
    sp.setXYZ(i, x * reach, y * reach, z * 0.24);
  }
  starGeo.computeVertexNormals();
  return starGeo;
}

/* Floating stars behind a section. The canvas covers the section and ignores the mouse. */
export function floatStars(canvas, spots) {
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  // One unit is one pixel at depth 0, so stars can be placed in page measurements
  const camera = new PerspectiveCamera(30, 1, 10, 9000);
  const geometry = starGeometry(), material = chromeFor(renderer);
  const stars = spots.map((spot, i) => {
    const mesh = new Mesh(geometry, material);
    mesh.userData = { spot, phase: i * 2.1 };
    scene.add(mesh);
    return mesh;
  });
  let w = 1, h = 1, frame = 0, visible = false, mouseX = 0, easedX = 0;

  function draw(time) {
    easedX += (mouseX - easedX) * 0.05;
    for (const m of stars) {
      const { phase, spot } = m.userData;
      const place = w > 860 ? spot.wide : spot.small;
      m.visible = !!place;
      if (!place) continue;
      const [x, y, size] = place;
      m.scale.setScalar(size);
      m.position.set((x - 0.5) * w + easedX * size * 0.12, h / 2 - y + Math.sin(time * 0.5 + phase) * size * 0.1, 0);
      m.rotation.set(0.15, 0.25 + Math.sin(time * 0.6 + phase) * 0.6 + easedX * 0.5, 0.2 + Math.sin(time * 0.23 + phase) * 0.15);
    }
    renderer.render(scene, camera);
  }
  const loop = (now) => { frame = requestAnimationFrame(loop); draw(now / 1000); };
  function sync() {
    const play = visible && !still && !document.hidden;
    if (play && !frame) frame = requestAnimationFrame(loop);
    if (!play && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  new ResizeObserver(() => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = h / 2 / Math.tan((15 * Math.PI) / 180);
    camera.updateProjectionMatrix();
    draw(0);
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (!still) addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") mouseX = (e.clientX / innerWidth) * 2 - 1; }, { passive: true });
}
