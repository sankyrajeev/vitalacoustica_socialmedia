// Point source vs line array. Point source: −20·log10(r/r0). Line array: a straight line of
// many in-phase points, pressure summed coherently, energy averaged over 1–4 kHz; level relative
// to the value at r0, on axis.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, L = P.line_m, N = P.points;
const FS = Array.from({ length: 24 }, (_, i) => P.f_lo_hz * (P.f_hi_hz / P.f_lo_hz) ** (i / 23));
function lineE(r) {
  let e = 0;
  for (const f of FS) { const k = 2 * Math.PI * f / P.speed_of_sound; let re = 0, im = 0;
    for (let i = 0; i < N; i++) { const z = -L / 2 + L * i / (N - 1), d = Math.hypot(r, z); re += Math.cos(k * d) / d; im += Math.sin(k * d) / d; }
    e += (re * re + im * im) / (N * N); }
  return e / FS.length;
}
const R0 = P.r_ref_m, R1 = P.r_max_m, E0 = lineE(R0);
const ptDB = r => -20 * Math.log10(r / R0), lnDB = r => 10 * Math.log10(lineE(r) / E0);
const NS = 60, RS = Array.from({ length: NS + 1 }, (_, i) => R0 * (R1 / R0) ** (i / NS)), LN = RS.map(lnDB);

const G = { x0: 170, x1: 920, y0: 1040, y1: 1330, d0: 0, d1: -26 };
const gx = r => lerp(G.x0, G.x1, Math.log(r / R0) / Math.log(R1 / R0)), gy = d => lerp(G.y0, G.y1, d / G.d1);
const path = f => RS.map((r, i) => `${i ? 'L' : 'M'}${gx(r).toFixed(1)} ${gy(f(r, i)).toFixed(1)}`).join(' ');
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="cl"><rect x="150" y="560" width="800" height="340"/></clipPath></defs>
 <g id="all">
  <g clip-path="url(#cl)"><g id="wP"></g><g id="wL"></g></g>
  <g transform="translate(220 730)"><rect x="-22" y="-28" width="44" height="56" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/></g>
  <g id="col">${Array.from({ length: 12 }, (_, i) => `<rect x="${600 + Math.max(0, i - 7) * 3}" y="${594 + i * 23}" width="40" height="20" rx="4" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="2.5"/>`).join('')}</g>
  ${[0, -6, -12, -18, -24].map(d => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(d)}" y2="${gy(d)}" stroke="${C.grey}" stroke-opacity="0.3" stroke-width="2"/><text x="${G.x0 - 12}" y="${gy(d) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">${d}</text>`).join('')}
  ${[2, 4, 8, 16, 32].map(r => `<text x="${gx(r)}" y="${G.y1 + 34}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${r} m</text>`).join('')}
  <path id="cP" d="${path(ptDB)}" fill="none" stroke="${C.ivory}" stroke-width="4"/>
  <path id="cL" d="${path((r, i) => LN[i])}" fill="none" stroke="${C.brass}" stroke-width="5"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
for (let i = 0; i < 4; i++) { $s('wP').insertAdjacentHTML('beforeend', `<circle cx="220" cy="730" fill="none" stroke="${C.ivory}" stroke-width="3"/>`); $s('wL').insertAdjacentHTML('beforeend', `<path fill="none" stroke="${C.brass}" stroke-width="4"/>`); }
const wP = [...$s('wP').children], wL = [...$s('wL').children];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagP"><span class="va-label">Single box, 2 → 32 m</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagL"><span class="va-label">Line array, 2 → 32 m</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nP" style="text-align:center;border-left:none;padding:6px 10px">Single box</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">6 m line array</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Level (dB) against distance</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const ph = (t * 0.6) % 1, pOn = ramp(t, beats.point.start, beats.point.start + 0.6), lOn = ramp(t, beats.line.start, beats.line.start + 0.6);
  wP.forEach((c, i) => { const r = (i + ph) * 70; c.setAttribute('r', r); c.setAttribute('opacity', pOn * (1 - (i + ph) / 4)); });
  wL.forEach((c, i) => { const r = (i + ph) * 70, x = 640 + r, h = 140 + r * 0.12; c.setAttribute('d', `M ${x - 14} ${730 - h} Q ${x + 10} 730 ${x - 14} ${730 + h}`); c.setAttribute('opacity', lOn * (1 - (i + ph) / 4)); });
  $s('col').setAttribute('opacity', lOn);
  $s('cP').setAttribute('opacity', pOn); $s('cL').setAttribute('opacity', ramp(t, beats.compare.start, beats.compare.start + 0.8));
  $('tagP').style.opacity = pOn * end; $('tagL').style.opacity = ramp(t, beats.compare.start, beats.compare.start + 0.6) * end;
  $('tagP').querySelector('.val').textContent = `−${Math.abs(ptDB(R1)).toFixed(0)} dB`; $('tagP').querySelector('i').style.width = Math.abs(ptDB(R1)) / 30 * 100 + '%';
  $('tagL').querySelector('.val').textContent = `−${Math.abs(LN[NS]).toFixed(0)} dB`; $('tagL').querySelector('i').style.width = Math.abs(LN[NS]) / 30 * 100 + '%';
  at($('nP'), 220, 600); at($('nL'), 620, 570); at($('nG'), 540, G.y0 - 40);
  $('nP').style.opacity = pOn * end; $('nL').style.opacity = lOn * end; $('nG').style.opacity = pOn * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
