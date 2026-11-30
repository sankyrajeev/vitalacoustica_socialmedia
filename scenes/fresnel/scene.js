// A plano-convex lens and its Fresnel version, in cross-section, with rays traced by Snell's
// law. The source sits where the thick lens sends its light out parallel (found numerically).
// The Fresnel version keeps the same surface angle at every height, stepped back in rings.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, N = P.n, R = P.radius_mm, H = P.aperture_mm / 2, BASE = 3, RINGS = 16;
const SAG = R - Math.sqrt(R * R - H * H), T0 = BASE + SAG, CX = T0 - R;
const xc = h => T0 - (R - Math.sqrt(R * R - h * h));                  // curved face
const ringIn = h => Math.floor(Math.abs(h) / (H / RINGS)) * (H / RINGS);
const DROP = xc(H - H / RINGS) - xc(H), TF = BASE + DROP;
const xf = h => xc(h) - xc(ringIn(h)) + TF;                            // stepped (Fresnel) face
const xs = (h, m) => lerp(xc(h), xf(h), m);
const normal = h => { const x = xc(h); return [(x - CX) / R, h / R]; };  // same angle in both
function refract(d, n, n1, n2) {                                       // d, n unit; n against d
  let c = -(d[0] * n[0] + d[1] * n[1]); if (c < 0) { n = [-n[0], -n[1]]; c = -c; }
  const r = n1 / n2, k = 1 - r * r * (1 - c * c); if (k < 0) return null;
  return [r * d[0] + (r * c - Math.sqrt(k)) * n[0], r * d[1] + (r * c - Math.sqrt(k)) * n[1]];
}
function trace(srcX, h0, m) {
  const d0 = [0 - srcX, h0]; const L0 = Math.hypot(...d0); let d = [d0[0] / L0, d0[1] / L0];
  d = refract(d, [-1, 0], 1, N);
  let x = 0, h = h0;
  for (let i = 0; i < 6; i++) { const tx = xs(h, m); h = h0 + (tx / d[0]) * d[1]; x = tx; }
  const out = refract(d, normal(h), N, 1);
  return { a: [0, h0], b: [x, h], out };
}
// Source distance: the thick lens sends a ray at 25 mm out parallel.
let lo = 100, hi = 400;
for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, o = trace(-m, 25, 0).out; if (o[1] > 0) lo = m; else hi = m; }
const SRC = -(lo + hi) / 2;

const S = 3.0, OX = 640, OY = 900;
const px = x => OX + x * S, py = h => OY - h * S;
const HS = [-72, -60, -48, -36, -24, -12, 12, 24, 36, 48, 60, 72];
const tCut = wordAt(beats.cut, /^cut/i);
const morph = t => ramp(t, tCut, tCut + 2.4);

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <path id="glass" fill="${C.ivory}" fill-opacity="0.16" stroke="${C.ivory}" stroke-width="3" stroke-linejoin="round"/>
  <path id="ghost" fill="none" stroke="${C.grey}" stroke-width="2" stroke-dasharray="6 8"/>
  <g id="rays">${HS.map(() => '<polyline fill="none" stroke-width="3" stroke-opacity="0.8"/>').join('')}</g>
  <circle cx="${px(SRC)}" cy="${OY}" r="16" fill="${C.ivory}"/><circle cx="${px(SRC)}" cy="${OY}" r="34" fill="${C.brass}" fill-opacity="0.3"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const rays = [...$s('rays').children];
const surfPath = m => { let s = `M ${px(0)} ${py(H)} `; for (let i = 0; i <= 400; i++) { const h = H - 2 * H * i / 400; s += `L ${px(xs(h, m)).toFixed(1)} ${py(h).toFixed(1)} `; } return s + `L ${px(0)} ${py(-H)} Z`; };
const ghostPath = (() => { let s = ''; for (let i = 0; i <= 200; i++) { const h = H - 2 * H * i / 200; s += (i ? 'L' : 'M') + px(xc(h)).toFixed(1) + ' ' + py(h).toFixed(1) + ' '; } return s; })();

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagT"><span class="va-label">Glass at the centre</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagB"><span class="va-label">Beam out, widest ray</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Lamp</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Lens, side view</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const m = morph(t);
  $s('glass').setAttribute('d', surfPath(m));
  $s('ghost').setAttribute('d', ghostPath); $s('ghost').setAttribute('opacity', m * 0.8);
  let worst = 0;
  HS.forEach((h, i) => {
    const r = trace(SRC, h, m); const endX = 120, k = (endX - r.b[0]) / r.out[0];
    rays[i].setAttribute('points', `${px(SRC)},${OY} ${px(r.a[0])},${py(r.a[1])} ${px(r.b[0])},${py(r.b[1])} ${px(endX)},${py(r.b[1] + k * r.out[1])}`);
    rays[i].setAttribute('stroke', C.brass);
    worst = Math.max(worst, Math.abs(Math.atan2(r.out[1], r.out[0])) * 180 / Math.PI);
  });
  $s('rays').setAttribute('opacity', ramp(t, beats.lens.start, beats.lens.start + 0.8));
  const show = ramp(t, beats.lens.start, beats.lens.start + 0.6) * end;
  $('tagT').style.opacity = show; $('tagB').style.opacity = show;
  const th = lerp(T0, TF, m);
  $('tagT').querySelector('.val').textContent = `${Math.round(th)} mm`; $('tagT').querySelector('i').style.width = th / T0 * 100 + '%';
  $('tagB').querySelector('.val').textContent = worst < 0.5 ? 'Parallel' : `within ${worst.toFixed(1)}°`; $('tagB').querySelector('i').style.width = clamp(1 - worst / 10) * 100 + '%';
  at($('nS'), px(SRC), OY + 64); at($('nL'), px(T0 / 2), OY + H * S + 40);
  $('nS').style.opacity = show; $('nL').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
