/* Services 3D object: a soft, extruded six-lobed star in pale ice blue, slowly turning and
   tilting with scroll, drawn with three.js (MIT, vendored). */
import * as THREE from './vendor/three.module.min.js';

const cv = document.getElementById('blob');
const sec = document.getElementById('services');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, 0, 14);

// six-point star, corners rounded by Chaikin smoothing (soft tips, gently curved flanks)
let pts = [];
for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 1.08 : 1.62; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
for (let it = 0; it < 5; it++) {
  const q = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
  pts = q;
}
const shape = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
const geo = new THREE.ExtrudeGeometry(shape, { depth: .62, bevelEnabled: true, bevelThickness: .28, bevelSize: .2, bevelSegments: 14, curveSegments: 64, steps: 1 });
geo.center(); geo.computeVertexNormals();
const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#e2f7ff'), roughness: .62, metalness: 0 });
const mesh = new THREE.Mesh(geo, mat);
const pivot = new THREE.Group(); pivot.add(mesh); scene.add(pivot);

scene.add(new THREE.HemisphereLight(new THREE.Color('#ffffff'), new THREE.Color('#5d6fe0'), 1.25));
const key = new THREE.DirectionalLight(new THREE.Color('#ffffff'), 1.9); key.position.set(-.4, 1.2, 6); scene.add(key);
const rim = new THREE.DirectionalLight(new THREE.Color('#aab6ff'), .5); rim.position.set(3, -4, -1); scene.add(rim);

let W = 0, H = 0;
const size = () => {
  W = cv.clientWidth; H = cv.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  const phone = W < 810;
  // reference: centre ≈ (0.48 W, 0.59 H) desktop, star ≈ 640 px across at 1440×900
  const dist = 14, vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist, px = vh / H;
  const target = phone ? 260 : 640 * (H / 900);
  pivot.scale.setScalar((target * px) / 3.4);
  pivot.position.set(((phone ? .5 : .48) - .5) * W * px, -((phone ? .7 : .59) - .5) * H * px, 0);
};
size(); addEventListener('resize', size);

let vis = false; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(sec);
let mx = 0, my = 0, sx = 0, sy = 0;
addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
const t0 = performance.now();
const loop = (now) => {
  requestAnimationFrame(loop);
  if (!vis) return;
  const t = (now - t0) / 1000, r = sec.getBoundingClientRect(), q = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  sx += (mx - sx) * .05; sy += (my - sy) * .05;
  pivot.rotation.set(-0.62 + q * 0.55 + sy * .25, -0.18 + Math.sin(t * .35) * .12 + sx * .3, 0);
  mesh.rotation.z = 0.32 + t * 0.12 + q * 1.4;
  renderer.render(scene, cam);
};
requestAnimationFrame(loop);
