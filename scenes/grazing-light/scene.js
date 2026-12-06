// Grazing light. A gently ridged wall, h(x) with bump height bump_height × period, lit by a
// distant light at angle α from straight on. Brightness at each point is Lambert's cosine law,
// max(0, n·l), times a shadow test (a ray marched from the point towards the light against the
// true profile). The front view is shown at constant average exposure (divided by cos α, as a
// camera would adjust), so only the pattern changes; contrast is (max−min)/(max+min).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, rad = d => d * Math.PI / 180;

const tClose = wordAt(beats.graze, /^close/i);
const alpha = t => lerp(P.angle_front, P.angle_graze, ramp(t, tClose - 0.3, tClose + 2.2));

const X0 = 150, X1 = 930, LAM = 130, A = P.bump_height * LAM, K = 2 * Math.PI / LAM;
const h = x => A * (Math.sin(K * x) + 0.5 * Math.sin(2.3 * K * x + 1));
const dh = x => A * K * (Math.cos(K * x) + 1.15 * Math.cos(2.3 * K * x + 1));
const NX = 260;
const shade = (x, a) => {
  const lx = -Math.sin(rad(a)), ly = Math.cos(rad(a));              // towards the light (from the left)
  const nn = Math.hypot(dh(x), 1), nx = -dh(x) / nn, ny = 1 / nn;
  let I = Math.max(0, nx * lx + ny * ly);
  if (I > 0 && ly < 0.999) for (let d = 1; d < 400; d += 1) { if (h(x + lx * d) > h(x) + ly * d) { I = 0; break; } }
  return I;
};

const S = { y: 530, h: 220 }, PY = 1190, EX = 4, AR = 330;   // front strip, profile baseline, exaggeration, light arc
const stage = document.getElementById('stage');
let cols = ''; for (let i = 0; i < NX; i++) cols += `<rect class="c" x="${(X0 + (X1 - X0) * i / NX).toFixed(1)}" y="${S.y}" width="${((X1 - X0) / NX + 0.6).toFixed(2)}" height="${S.h}"/>`;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="above"><rect x="0" y="0" width="1080" height="${PY - 24}"/></clipPath><clipPath id="strip"><rect x="${X0}" y="${S.y}" width="${X1 - X0}" height="${S.h}" rx="14"/></clipPath></defs>
 <g id="all">
  <g clip-path="url(#strip)">${cols}</g>
  <rect x="${X0}" y="${S.y}" width="${X1 - X0}" height="${S.h}" rx="14" fill="none" stroke="${C.grey}" stroke-opacity="0.5" stroke-width="2"/>
  <path d="M ${540 - AR} ${PY} A ${AR} ${AR} 0 0 1 540 ${PY - AR}" fill="none" stroke="${C.grey}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="6 10"/>
  <g id="rays" clip-path="url(#above)"></g>
  <path id="prof" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <path id="lit" fill="none" stroke="${C.brass}" stroke-width="6"/>
  <g id="lamp"><circle r="26" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="10" fill="${C.ivory}"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const colEls = [...stage.querySelectorAll('.c')];
for (let i = 0; i < 5; i++) $s('rays').insertAdjacentHTML('beforeend', `<line class="ray" stroke="${C.ivory}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="4 8"/>`);
const rays = [...stage.querySelectorAll('.ray')];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Light angle</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagC"><span class="va-label">Texture contrast</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nF" style="text-align:center;border-left:none;padding:6px 10px">The wall, seen from the front</div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Seen from the side, bumps drawn 4× taller</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };
const hex = s => s.startsWith('#') ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : s.match(/\d+/g).slice(0, 3).map(Number);
const IV = hex(C.ivory), CH = hex(C.obsidian);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const a = alpha(t), ca = Math.cos(rad(a));
  let mx = 0, mn = Infinity, prof = `M ${X0} ${PY + 60} `, lit = '';
  const vals = [];
  for (let i = 0; i < NX; i++) {
    const x = X0 + (X1 - X0) * (i + 0.5) / NX, I = shade(x, a);
    vals.push(I); mx = Math.max(mx, I); mn = Math.min(mn, I);
    const v = clamp(0.62 * I / ca);                               // constant average exposure
    colEls[i].setAttribute('fill', `rgb(${CH.map((c0, k) => Math.round(lerp(c0, IV[k], v))).join(',')})`);
  }
  for (let i = 0; i <= 200; i++) { const x = X0 + (X1 - X0) * i / 200; prof += `L ${x.toFixed(1)} ${(PY - EX * h(x)).toFixed(1)} `; }
  prof += `L ${X1} ${PY + 60} Z`; $s('prof').setAttribute('d', prof);
  let on = false; for (let i = 0; i <= 260; i++) {
    const x = X0 + (X1 - X0) * i / 260, I = shade(x, a) / ca, yy = PY - EX * h(x);
    if (I > 0.9) { lit += (on ? 'L' : 'M') + x.toFixed(1) + ' ' + yy.toFixed(1) + ' '; on = true; } else on = false;
  }
  $s('lit').setAttribute('d', lit);
  const L = [540 - AR * Math.sin(rad(a)), PY - AR * Math.cos(rad(a))];
  $s('lamp').setAttribute('transform', `translate(${L[0]} ${L[1]})`);
  const dx = Math.sin(rad(a)), dy = Math.cos(rad(a));
  rays.forEach((r, k) => {
    const off = (k - 2) * 46, ox = L[0] + dy * off, oy = L[1] - dx * off;   // parallel rays, spread sideways
    r.setAttribute('x1', ox + dx * 40); r.setAttribute('y1', oy + dy * 40);
    r.setAttribute('x2', ox + dx * (AR - 30)); r.setAttribute('y2', oy + dy * (AR - 30));
  });
  const con = (mx - mn) / (mx + mn) * 100;
  const show = ramp(t, beats.front.start, beats.front.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagC').style.opacity = show;
  $('tagA').querySelector('.val').textContent = `${Math.round(a)}°`; $('tagA').querySelector('i').style.width = (a / 90) * 100 + '%';
  $('tagC').querySelector('.val').textContent = `${Math.round(con)}%`; $('tagC').querySelector('i').style.width = con + '%';
  at($('nF'), 540, S.y - 40); at($('nS'), 540, PY + 110);
  $('nF').style.opacity = show; $('nS').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
