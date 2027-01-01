// Event walkthrough: one 3D wedding hall (16 × 26 m), built up step by step.
// spec.params.mode = 'sound' | 'light'; spec.params.steps = a title for each beat s1, s2, …
// Sound: the floor map is the direct sound from each speaker (−6 dB per doubling of distance, powers
// added, no room echo). Light: uplights, pools and beams are additive shapes placed by geometry.
import * as THREE from 'three';
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = Object.fromEntries(['obsidian', 'charcoal', 'ivory', 'brass', 'grey'].map(k => [k, new THREE.Color(css('--va-' + k))]));
const P = spec.params, SOUND = P.mode === 'sound', S = P.steps.map((_, i) => beats['s' + (i + 1)]);
const on = (i, t, d = 0.9) => ramp(t, S[i].start + 0.15, S[i].start + 0.15 + d);

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1080, 1920); renderer.setClearColor(C.obsidian); stage.appendChild(renderer.domElement);
renderer.clippingPlanes = [[1, 0, 0, 8.3], [-1, 0, 0, 8.3], [0, 0, 1, 13.3], [0, 0, -1, 13.3]].map(([x, y, z, d]) => new THREE.Plane(new THREE.Vector3(x, y, z), d));   // nothing is drawn outside the walls
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 1, 200);
const amb = new THREE.AmbientLight(0xffffff, 1), sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(6, 20, 14); scene.add(amb, sun);

const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const glowMat = (c, map) => new THREE.MeshBasicMaterial({ color: c, map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const add = (geo, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const soft = tex(g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#999'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
const flame = tex(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const im = g.getImageData(0, 0, 256, 256);   // uplight on a wall: bright at the foot, wider and fainter above
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const h = (255 - y) / 255, w = 0.1 + 0.38 * h, u = (x - 128) / 128 / w / 2, v = 255 * Math.exp(-u * u * 2.2) * (1 - h) ** 1.4; const k = (y * 256 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; } g.putImageData(im, 0, 0); });

// the hall
const W = 16, LZ = 26, WALL = 5;
const wallM = mat(C.grey.clone().multiplyScalar(0.55), { side: THREE.DoubleSide });
add(new THREE.PlaneGeometry(W, LZ).rotateX(-Math.PI / 2), mat(C.charcoal.clone().lerp(C.grey, 0.25)), 0, -0.02, 0);
add(new THREE.PlaneGeometry(W, WALL), wallM, 0, WALL / 2, -LZ / 2);
for (const s of [-1, 1]) add(new THREE.PlaneGeometry(LZ, WALL).rotateY(s * Math.PI / 2), wallM, s * W / 2, WALL / 2, 0);
add(new THREE.BoxGeometry(8, 0.8, 4), mat(C.grey.clone().multiplyScalar(0.8)), 0, 0.4, -10.8);
const backdrop = add(new THREE.BoxGeometry(6.4, 3.2, 0.15), mat(C.brass.clone().multiplyScalar(0.75)), 0, 2.4, -12.5);
add(new THREE.PlaneGeometry(7, 4.6).rotateX(-Math.PI / 2), mat(C.ivory.clone().multiplyScalar(0.42)), 0, 0.01, -5.9);      // dance floor
const body = new THREE.CapsuleGeometry(0.2, 0.75, 4, 10), head = new THREE.SphereGeometry(0.17, 12, 10);
const person = (x, y, z, m, h = 1) => { const g = new THREE.Group(); add(body, m, 0, 0.62 * h, 0, g); add(head, m, 0, 1.35 * h, 0, g); g.position.set(x, y, z); scene.add(g); return g; };
const guestM = mat(C.ivory.clone().multiplyScalar(0.72)), coupleM = mat(C.ivory);
person(-0.45, 0.8, -11, coupleM, 1.1); person(0.45, 0.8, -11, coupleM, 1.1);
const TABLES = []; for (const z of [0, 3.8, 7.6]) for (const x of [-5.4, -1.8, 1.8, 5.4]) TABLES.push([x, z]);
const N = TABLES.length * 8, gB = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.5, 4, 8), guestM, N), gH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), guestM, N), M4 = new THREE.Matrix4();
TABLES.forEach(([x, z], i) => {
  add(new THREE.CylinderGeometry(0.85, 0.85, 0.74, 28), mat(C.ivory.clone().multiplyScalar(0.9)), x, 0.37, z);
  add(new THREE.SphereGeometry(0.2, 12, 8), mat(C.brass), x, 0.9, z);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI + 0.2, px = x + 1.25 * Math.cos(a), pz = z + 1.25 * Math.sin(a); gB.setMatrixAt(i * 8 + k, M4.makeTranslation(px, 0.55, pz)); gH.setMatrixAt(i * 8 + k, M4.makeTranslation(px, 1.15, pz)); }
});
scene.add(gB, gH);

let tagValue = () => ['', 0], setLook;
if (SOUND) {
  const black = mat(C.obsidian.clone().lerp(C.charcoal, 0.6)), edge = new THREE.LineBasicMaterial({ color: C.ivory, transparent: true });
  const box = (w, h, d, x, y, z, ry = 0, stand = false) => {
    const g = new THREE.Group(), geo = new THREE.BoxGeometry(w, h, d); add(geo, black, 0, 0, 0, g); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge));
    add(new THREE.CircleGeometry(w * 0.32, 24), mat(C.brass), 0, 0, d / 2 + 0.02, g);
    if (stand) add(new THREE.CylinderGeometry(0.05, 0.05, y - h / 2, 8), mat(C.grey), 0, -h / 2 - (y - h / 2) / 2, 0, g);
    g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g;
  };
  const sets = [
    [box(0.8, 1.3, 0.8, -5.2, 2.9, -9.2, 0.18, true), box(0.8, 1.3, 0.8, 5.2, 2.9, -9.2, -0.18, true)],
    [box(1.3, 1, 1, -4.7, 0.5, -7.9), box(1.3, 1, 1, 4.7, 0.5, -7.9)],
    [box(0.5, 0.9, 0.5, -7.4, 2.7, 2.2, 0.35, true), box(0.5, 0.9, 0.5, 7.4, 2.7, 2.2, -0.35, true)],
    [(() => { const g = new THREE.Group(); add(new THREE.BoxGeometry(2.2, 0.9, 0.8), mat(C.grey), 0, 0.45, 0, g); const d = add(new THREE.BoxGeometry(1.5, 0.12, 0.7), mat(C.brass), 0, 1, 0, g); d.rotation.x = -0.2; const m = mat(C.brass); add(body, m, 0, 0.62, 0.9, g); add(head, m, 0, 1.35, 0.9, g); g.position.set(0, 0, 11); scene.add(g); return g; })()],
  ];
  const rest = sets.map(s => s.map(g => g.position.y));
  const mains = [[-5.2, 2.9, -9.2], [5.2, 2.9, -9.2]], delays = [[-7.4, 2.7, 2.2], [7.4, 2.7, 2.2]], DG = 10 ** (-7 / 10);   // delay pair runs 7 dB lower and points to the back
  const pw = (x, z, k) => { let p = 0; for (const [a, h, b] of mains) p += 1 / ((x - a) ** 2 + (h - 1.2) ** 2 + (z - b) ** 2); if (k) for (const [a, h, b] of delays) p += k * DG * clamp((z - b + 1) / 2.5) / ((x - a) ** 2 + (h - 1.2) ** 2 + (z - b) ** 2); return 10 * Math.log10(p); };
  const row = (z, k) => TABLES.filter(q => q[1] === z).reduce((s, q) => s + pw(q[0], z, k), 0) / 4;
  const geo = new THREE.PlaneGeometry(W, LZ, 40, 64).rotateX(-Math.PI / 2), pos = geo.attributes.position, col = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3); geo.setAttribute('color', col);
  const map = add(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.03, 0);
  const rings = []; const ring = (x, z, i, c) => { for (let k = 0; k < 3; k++) { const m = glowMat(c); rings.push({ o: add(new THREE.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2), m, x, 0.06, z), i, k }); } };
  ring(-5.2, -9.2, 0, C.ivory); ring(5.2, -9.2, 0, C.ivory); ring(-4.7, -7.9, 1, C.brass); ring(4.7, -7.9, 1, C.brass); ring(-7.4, 2.2, 2, C.ivory); ring(7.4, 2.2, 2, C.ivory);
  setLook = t => {
    amb.intensity = 1; sun.intensity = 1.3;
    sets.forEach((s, i) => s.forEach((g, j) => { const a = on(i, t); g.visible = a > 0; g.position.y = rest[i][j] + (1 - a) * 5; }));
    const kd = on(2, t, 1.6);
    for (let v = 0; v < pos.count; v++) { const b = clamp((pw(pos.getX(v), pos.getZ(v), kd) + 27) / 17) ** 1.5; col.setXYZ(v, C.brass.r * b, C.brass.g * b, C.brass.b * b); }
    col.needsUpdate = true; map.material.opacity = 0.42 * on(0, t, 1.4);
    rings.forEach(({ o, i, k }) => { const cur = i === 2 ? on(2, t) : on(i, t), nxt = S[i + 1] ? on(i + 1, t) : 0, u = (t * 0.45 + k / 3) % 1, r = 0.6 + u * (i === 1 ? 4 : 7); o.scale.set(r, 1, r); o.material.opacity = 0.75 * (1 - u) * cur * (1 - nxt); });
  };
  tagValue = t => { const d = row(0, on(2, t, 1.6)) - row(7.6, on(2, t, 1.6)); return [d.toFixed(1) + ' dB', d / 6]; };
} else {
  const ups = [], UX = W / 2 - 0.06;
  for (const z of [-10, -5.5, -1, 3.5, 8]) for (const s of [-1, 1]) ups.push(add(new THREE.PlaneGeometry(4.6, WALL).rotateY(-s * Math.PI / 2), glowMat(C.brass, flame), s * UX, WALL / 2, z));
  for (const x of [-5.6, 5.6]) ups.push(add(new THREE.PlaneGeometry(4.6, WALL), glowMat(C.brass, flame), x, WALL / 2, -LZ / 2 + 0.06));
  const truss = new THREE.Group(); for (const y of [0, 0.35]) for (const z of [0, 0.35]) add(new THREE.BoxGeometry(12, 0.07, 0.07), mat(C.grey), 0, y, z, truss); for (let i = 0; i <= 16; i++) add(new THREE.BoxGeometry(0.05, 0.35, 0.35), mat(C.grey), -6 + i * 0.75, 0.17, 0.17, truss); for (const x of [-6, 6]) add(new THREE.BoxGeometry(0.3, 5.3, 0.3), mat(C.grey), x, -2.65, 0.17, truss); truss.position.set(0, 5.3, -5.2); scene.add(truss);
  // a beam: open cone from a to b with end radius r, plus the pool it makes
  const beam = (c) => { const g = new THREE.ConeGeometry(1, 1, 36, 1, true).translate(0, -0.5, 0), o = new THREE.Mesh(g, glowMat(c)); scene.add(o); const pool = add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowMat(c, soft)); return { o, pool }; };
  const aim = ({ o, pool }, a, b, r, op, pop) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = d.length(); o.position.set(...a); o.scale.set(r, L, r); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); o.material.opacity = op; pool.position.set(b[0], b[1] + 0.05, b[2]); pool.scale.set(r * 1.35, 1, r * 1.35 / Math.max(0.4, -d.y)); pool.material.opacity = pop; };
  const key = [beam(C.ivory), beam(C.ivory)], spots = TABLES.map(() => beam(C.ivory)), movers = [0, 1, 2, 3].map(() => beam(C.brass));
  const wash = add(new THREE.PlaneGeometry(7.5, 3.8), glowMat(C.ivory, soft), 0, 2.4, -12.4);
  setLook = t => {
    const house = lerp(1, 0.13, on(0, t, 2.2)), dance = on(4, t, 1.2), u = on(1, t, 1.6), k = on(2, t, 1.2);
    amb.intensity = 1.9 * house + 0.12 * u; sun.intensity = 2 * house; coupleM.emissive.copy(C.ivory).multiplyScalar(0.75 * k); guestM.emissive.copy(C.brass).multiplyScalar(0.07 * u + 0.1 * on(3, t));
    ups.forEach((m, i) => { m.material.opacity = 0.95 * ramp(t, S[1].start + 0.2 + i * 0.09, S[1].start + 0.9 + i * 0.09); });
    key.forEach((b, i) => aim(b, [i ? 3 : -3, 5.3, -5], [i ? 0.5 : -0.5, 0.8, -10.9], 1.9, 0.1 * k, 0.28 * k)); wash.material.opacity = 0.16 * k;
    spots.forEach((b, i) => { const a = ramp(t, S[3].start + 0.2 + i * 0.07, S[3].start + 0.8 + i * 0.07); aim(b, [TABLES[i][0], 5.2, TABLES[i][1]], [TABLES[i][0], 0.76, TABLES[i][1]], 0.95, 0.10 * a * (1 - 0.35 * dance), 0.34 * a * (1 - 0.35 * dance)); });
    movers.forEach((b, i) => { const w = 2 * Math.PI * 0.14 * t + i * 1.4; aim(b, [-4.5 + 3 * i, 5.3, -5], [-2.4 + 1.6 * i + 1.3 * Math.sin(w), 0.02, -5.9 + 1.5 * Math.cos(w * 0.8)], 0.62, 0.3 * dance, 0.8 * dance); });
  };
}

stage.insertAdjacentHTML('beforeend', `<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0"><g id="head">
  <text id="n" x="540" y="288" text-anchor="middle" font-family="Manrope" font-size="24" letter-spacing="4" fill="${css('--va-brass')}"></text>
  <text id="ttl" x="540" y="372" text-anchor="middle" font-family="Instrument Serif" font-size="84" fill="${css('--va-ivory')}"></text></g>
  <text id="note" x="540" y="1362" text-anchor="middle" font-family="Manrope" font-size="24" fill="${css('--va-grey')}"></text></svg>`);
const $s = id => stage.querySelector('#' + id);
const frame = new Frame(document.getElementById('ui'), post);
document.querySelector('.va-floor').style.display = 'none';   // the hall ends above the captions

function renderFrame(t) {
  const all = ramp(t, beats.hook.start, beats.hook.start + 0.01);
  let i = S.findIndex(b => t < b.end); const last = t >= beats.takeaway.start; if (i < 0) i = S.length - 1;
  const a0 = last ? beats.takeaway.start : S[i].start;
  $s('n').textContent = last ? (SOUND ? 'LAST STEP' : 'TOGETHER') : `${SOUND ? 'STEP' : 'LAYER'} ${i + 1} OF ${S.length}`;
  $s('ttl').textContent = last ? P.last : P.steps[i];
  $s('head').setAttribute('opacity', ramp(t, a0, a0 + 0.35) * (1 - ramp(t, beats.outro.start - 0.2, beats.outro.start)));
  const shown = SOUND ? ramp(t, S[0].start + 1, S[0].start + 1.6) : 0;
  $s('note').textContent = SOUND ? `Front tables to back tables: ${tagValue(t)[0]} quieter (direct sound only)` : '';
  $s('note').setAttribute('opacity', shown * (1 - ramp(t, beats.outro.start - 0.2, beats.outro.start)));
  const yaw = lerp(-0.24, 0.24, clamp(t / beats.outro.start)), R = 101, el = 0.86;
  cam.position.set(R * Math.cos(el) * Math.sin(yaw), R * Math.sin(el), R * Math.cos(el) * Math.cos(yaw));
  cam.lookAt(0, 0, 0); cam.setViewOffset(1080, 1920, 0, 85, 1080, 1920);
  setLook(t); renderer.render(scene, cam);
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
