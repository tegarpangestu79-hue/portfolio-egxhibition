/* 3D eyeball for the "O" in PORT — follows the cursor.
   Rebuilt in Three.js to match the Figma render (white glossy ball, blue/cyan iris,
   purple pupil with star sparkles). If WebGL is unavailable or the visitor prefers
   reduced motion, the original image stays. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const host = document.querySelector('.ly[data-n="l038"] .in');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (host && !reduce) {
  try { init(); } catch (err) { console.warn('3D eye disabled:', err); }
}

function init() {
  const img = host.querySelector('img');

  // ---------- renderer / scene ----------
  const canvas = document.createElement('canvas');
  canvas.className = 'eye-3d';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // keep whites white and the iris saturated
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  // Framing measured from the Figma export: ball = 56.65% of the layer, centre 0.75% above middle.
  const FOV = 20;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const DIST = 1 / Math.sin(Math.atan(0.5665 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))));
  camera.position.set(0, 0, DIST);

  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(-2, 3, 4);
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcd8e6, 1.05));

  const material = new THREE.MeshPhysicalMaterial({
    map: paintEyeTexture(),
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.4,
    emissive: 0x2a2a30 // lifts the edge shading so the ball reads as bright white like the artwork
  });
  // Bright rim instead of the dark fresnel edge: grazing angles fade to soft white,
  // like the edge of the original render.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>
      {
        float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.2);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.93, 0.93, 0.95), rim * 0.85);
      }`
    );
  };
  const eye = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), material);
  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DIST;
  eye.position.y = 0.0075 * 2 * halfH;
  scene.add(eye);

  host.style.position = 'relative';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.appendChild(canvas);

  // The stylised glossy highlight from the artwork. It stays still while the eye turns,
  // like a real reflection of a light.
  const shine = document.createElement('span');
  shine.className = 'eye-shine';
  shine.setAttribute('aria-hidden', 'true');
  host.appendChild(shine);

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight || w;
    // supersample (2× the screen density, capped) so the small eye stays crisp
    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * 2, 4));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  // ---------- gaze ----------
  // Rest pose = the original artwork, which looks slightly up and to the right.
  const REST = new THREE.Vector3(0.12, 0.08, 1).normalize();
  const MAX_ANGLE = THREE.MathUtils.degToRad(55);
  const target = new THREE.Quaternion();
  const tmp = new THREE.Object3D();
  const look = (dir) => {
    const d = dir.clone().normalize();
    const ang = d.angleTo(new THREE.Vector3(0, 0, 1));
    if (ang > MAX_ANGLE) d.lerp(new THREE.Vector3(0, 0, 1), 1 - MAX_ANGLE / ang).normalize();
    tmp.position.set(0, 0, 0);
    tmp.lookAt(d);
    target.copy(tmp.quaternion);
  };
  look(REST);
  eye.quaternion.copy(target);

  let lastMove = 0;
  let pointer = null;
  const aim = () => {
    if (!pointer) return;
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * (0.5 - 0.0075);
    // the cursor is treated as a point floating in front of the screen
    const depth = Math.max(260, r.width * 2.2);
    look(new THREE.Vector3(pointer.x - cx, -(pointer.y - cy), depth));
  };
  window.addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY }; lastMove = performance.now(); aim(); }, { passive: true });
  window.addEventListener('scroll', aim, { passive: true });
  document.addEventListener('pointerleave', () => { pointer = null; look(REST); });
  window.addEventListener('blur', () => { pointer = null; look(REST); });

  // little glances around when the cursor has been still for a while
  let nextGlance = performance.now() + 4000;
  const glance = (now) => {
    if (now < nextGlance || now - lastMove < 3500) return;
    nextGlance = now + 1400 + Math.random() * 2200;
    const a = Math.random() * Math.PI * 2, m = 0.15 + Math.random() * 0.35;
    look(new THREE.Vector3(Math.cos(a) * m, Math.sin(a) * m * 0.7, 1));
  };

  // click the eye → it rolls once
  let spin = 0;
  host.parentElement.style.pointerEvents = 'auto';
  host.parentElement.style.cursor = 'pointer';
  host.addEventListener('click', () => { spin = Math.PI * 2; });

  // ---------- loop (only while visible) ----------
  let visible = true, raf = 0, prev = performance.now();
  const rollQ = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const frame = (now) => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    glance(now);
    eye.quaternion.slerp(target, 1 - Math.exp(-dt * 14));
    if (spin > 0.001) {
      const step = spin * (1 - Math.exp(-dt * 5));
      spin -= step;
      rollQ.setFromAxisAngle(zAxis, step);
      eye.quaternion.premultiply(rollQ);
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { prev = performance.now(); raf = requestAnimationFrame(frame); }
  }).observe(canvas);

  renderer.render(scene, camera);
  img.style.visibility = 'hidden'; // keep its box for layout; the 3D eye replaces it
  raf = requestAnimationFrame(frame);
  window.__eye = { eye, look, target, renderer, scene, camera }; // handy for tweaking in devtools
}

// ---------- iris texture, painted procedurally in equirectangular space ----------
function paintEyeTexture() {
  const W = 4096, H = 2048;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  const IRIS = THREE.MathUtils.degToRad(38);  // iris radius (angle from the front)
  const PUPIL = THREE.MathUtils.degToRad(20);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ramp = (stops, t) => {
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) { const [t0, c0] = stops[i - 1], [t1, c1] = stops[i]; return mix(c0, c1, (t - t0) / (t1 - t0)); }
    }
    return stops[stops.length - 1][1];
  };
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

  const SCLERA = hex('#fbfbfd'), SCLERA_SHADE = hex('#d3d4e6');
  const irisStops = [
    [0.00, hex('#06208f')], [0.14, hex('#0838c4')], [0.34, hex('#0a8cf5')],
    [0.55, hex('#14c6fb')], [0.74, hex('#1f9cff')], [0.88, hex('#1a4fe6')], [1.00, hex('#0d2bb0')]
  ];
  const pupilStops = [[0, hex('#1e0262')], [0.6, hex('#2a0d84')], [0.9, hex('#3a1a8f')], [1, hex('#160155')]];
  const SPARK = hex('#f4f0ff');
  // 4-point star (astroid) in front-plane coordinates
  const star = (x, y, sx, sy, s) => { const ax = Math.abs(x - sx) / s, ay = Math.abs(y - sy) / s; return Math.sqrt(ax) + Math.sqrt(ay); };

  // Only the front of the ball (iris + bevel) needs per-pixel painting; the rest is plain sclera.
  const R = IRIS + 0.12;
  const i0 = Math.floor((Math.PI / 2 - R / Math.cos(R)) / (Math.PI * 2) * W);
  const i1 = Math.ceil((Math.PI / 2 + R / Math.cos(R)) / (Math.PI * 2) * W);
  const j0 = Math.floor((Math.PI / 2 - R) / Math.PI * H);
  const j1 = Math.ceil((Math.PI / 2 + R) / Math.PI * H);
  ctx.fillStyle = `rgb(${SCLERA.join(',')})`;
  ctx.fillRect(0, 0, W, H);
  const im = ctx.createImageData(i1 - i0, j1 - j0);
  const px = im.data;
  const RW = i1 - i0;

  for (let j = j0; j < j1; j++) {
    const theta = (j + 0.5) / H * Math.PI;
    const st = Math.sin(theta), ct = Math.cos(theta);
    for (let i = i0; i < i1; i++) {
      const phi = (i + 0.5) / W * Math.PI * 2;
      const x = -Math.cos(phi) * st, y = ct, z = Math.sin(phi) * st;
      const a = Math.acos(Math.max(-1, Math.min(1, z)));  // angle from the front (+Z)
      let col;
      if (a > IRIS) {
        // sclera, with a soft bevel shadow hugging the iris
        col = mix(SCLERA_SHADE, SCLERA, smooth(IRIS, IRIS + 0.07, a));
      } else if (a > PUPIL) {
        const t = (a - PUPIL) / (IRIS - PUPIL);
        const b = Math.atan2(y, x);
        const streak = 0.5 + 0.5 * Math.sin(b * 22 + Math.sin(b * 5) * 1.6);
        col = ramp(irisStops, t);
        // broad radial fibres + brighter lower-right (light refracting through the iris, as in the artwork)
        const glow = Math.max(0, x * 0.5 - y * 0.7);
        const k = 0.84 + 0.22 * streak + 0.35 * glow * smooth(0.2, 0.7, t);
        col = [Math.min(255, col[0] * k), Math.min(255, col[1] * k), Math.min(255, col[2] * k)];
        col = mix(col, hex('#0a1f8c'), smooth(0.9, 1.0, t) * 0.55); // dark limbal ring
        col = mix(col, hex('#081c86'), (1 - smooth(0.0, 0.1, t)) * 0.6); // ring around the pupil
      } else {
        const t = a / PUPIL;
        col = ramp(pupilStops, t);
        // sparkles (big star lower-left, two small ones upper-right — like the artwork)
        const s1 = star(x, y, -0.04, -0.04, 0.23);
        const s2 = star(x, y, 0.15, 0.13, 0.1);
        const s3 = star(x, y, 0.18, -0.03, 0.065);
        const sp = Math.max(1 - smooth(0.94, 1.0, s1), 1 - smooth(0.93, 1.0, s2), 1 - smooth(0.92, 1.0, s3));
        col = mix(col, SPARK, sp);
      }
      const o = ((j - j0) * RW + (i - i0)) * 4;
      px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255;
    }
  }
  ctx.putImageData(im, i0, j0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
