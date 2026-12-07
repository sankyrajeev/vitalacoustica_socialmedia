// Silhouette. Luminance of a matte surface = reflectance × illuminance / π. The backdrop gets
// backdrop_lux (faded up from a dim level); the figure gets the front light plus a little spill.
// The front view is drawn at fixed exposure (the lit backdrop near white), so the figure's shade
// is its luminance relative to the backdrop; the tag shows the computed ratio.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;

const tBack = wordAt(beats.backdrop, /^brightly/i), tAway = wordAt(beats.front, /^away/i);
const eBack = t => lerp(30, P.backdrop_lux, ramp(t, tBack - 0.6, tBack + 1.0));
const eFront = t => lerp(P.front_lux_start, P.front_lux_end, ramp(t, tAway - 0.2, tAway + 1.8));
const lum = (rho, e) => rho * e / Math.PI;

const B = { x0: 140, x1: 940, y0: 520, y1: 1060 };
const SV = { y: 1300, x0: 180, x1: 900 };                 // side view floor
const stage = document.getElementById('stage');
const person = (cx, base, s) => `M ${cx - 30 * s} ${base} L ${cx - 22 * s} ${base - 190 * s} L ${cx - 60 * s} ${base - 330 * s} L ${cx - 40 * s} ${base - 345 * s} L ${cx - 12 * s} ${base - 260 * s} L ${cx - 14 * s} ${base - 300 * s} Q ${cx} ${base - 330 * s} ${cx + 14 * s} ${base - 300 * s} L ${cx + 12 * s} ${base - 260 * s} L ${cx + 40 * s} ${base - 345 * s} L ${cx + 60 * s} ${base - 330 * s} L ${cx + 22 * s} ${base - 190 * s} L ${cx + 30 * s} ${base} L ${cx + 8 * s} ${base} L ${cx} ${base - 120 * s} L ${cx - 8 * s} ${base} Z`;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs>
  <linearGradient id="bd" x1="0" y1="1" x2="0" y2="0"><stop id="s0" offset="0"/><stop id="s1" offset="1"/></linearGradient>
 </defs>
 <g id="all">
  <rect id="back" x="${B.x0}" y="${B.y0}" width="${B.x1 - B.x0}" height="${B.y1 - B.y0}" rx="10" fill="url(#bd)" stroke="${C.grey}" stroke-opacity="0.5" stroke-width="2"/>
  <rect x="${B.x0 - 20}" y="${B.y1}" width="${B.x1 - B.x0 + 40}" height="14" rx="4" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="2"/>
  <path id="fig" d="${person(540, B.y1, 1.05)}"/>
  <circle id="head" cx="540" cy="${B.y1 - 390}" r="40"/>
  <g id="side">
   <line x1="${SV.x0}" x2="${SV.x1}" y1="${SV.y}" y2="${SV.y}" stroke="${C.grey}" stroke-width="3"/>
   <line x1="${SV.x1}" x2="${SV.x1}" y1="${SV.y - 200}" y2="${SV.y}" stroke="${C.ivory}" stroke-width="6"/>
   <polygon id="bk" points="${SV.x1 - 40},${SV.y - 8} ${SV.x1 - 4},${SV.y - 200} ${SV.x1 - 4},${SV.y}" fill="${C.ivory}"/>
   <rect x="${SV.x1 - 64}" y="${SV.y - 26}" width="40" height="22" rx="5" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="2"/>
   <polygon id="fb" points="${SV.x0 + 50},${SV.y - 170} ${SV.x0 + 470},${SV.y - 160} ${SV.x0 + 470},${SV.y}" fill="${C.ivory}"/>
   <rect x="${SV.x0}" y="${SV.y - 190}" width="56" height="40" rx="8" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="2"/>
   <g transform="translate(${SV.x0 + 470} ${SV.y})"><rect x="-10" y="-120" width="20" height="120" rx="8" fill="${C.grey}"/><circle cy="-140" r="16" fill="${C.grey}"/></g>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Front light</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label">Backdrop vs figure</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nV" style="text-align:center;border-left:none;padding:6px 10px">What the audience sees</div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">From the side: front light, performer, lit backdrop</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };
const hex = s => s.startsWith('#') ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : s.match(/\d+/g).slice(0, 3).map(Number);
const OB = hex(C.obsidian), IV = hex(C.ivory), BR = hex(C.brass);
const shade = (v, tint = IV) => `rgb(${OB.map((c0, k) => Math.round(lerp(c0, tint[k], clamp(v)))).join(',')})`;

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const eb = eBack(t), ef = eFront(t);
  const Lb = lum(P.backdrop_reflect, eb), Lf = lum(P.figure_reflect, ef + P.spill_lux);
  const ref = lum(P.backdrop_reflect, P.backdrop_lux);         // fixed exposure: full backdrop = 0.92
  const vb = 0.92 * Lb / ref, vf = 0.92 * Lf / ref;
  $s('s0').setAttribute('stop-color', shade(vb, IV)); $s('s1').setAttribute('stop-color', shade(vb * 0.8, BR));
  $s('fig').setAttribute('fill', shade(vf, BR)); $s('head').setAttribute('fill', shade(vf, BR));
  $s('bk').setAttribute('opacity', 0.15 + 0.5 * (eb / P.backdrop_lux));
  $s('fb').setAttribute('opacity', 0.25 * (ef / P.front_lux_start));
  const sShow = ramp(t, beats.backdrop.start, beats.backdrop.start + 0.6) * end;
  $s('side').setAttribute('opacity', sShow);

  const ratio = Lb / Lf;
  $('tagF').style.opacity = sShow; $('tagR').style.opacity = sShow;
  $('tagF').querySelector('.val').textContent = `${Math.round(ef)} lux`; $('tagF').querySelector('i').style.width = (ef / P.front_lux_start) * 100 + '%';
  $('tagR').querySelector('.val').textContent = ratio < 10 ? `${ratio.toFixed(1)} : 1` : `${Math.round(ratio)} : 1`;
  $('tagR').querySelector('i').style.width = clamp(Math.log10(ratio) / Math.log10(150)) * 100 + '%';
  at($('nV'), 540, B.y0 - 40); at($('nS'), 540, SV.y + 50);
  $('nV').style.opacity = sShow; $('nS').style.opacity = sShow;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
