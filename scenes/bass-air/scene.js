// Air a speaker must move per push for the same loudness. For a piston small next to the
// wavelength, far-field pressure p ∝ f²·Vd (Vd = volume moved per cycle), so at equal level
// Vd ∝ 1/f². Each square's AREA is Vd relative to f_ref (side ∝ f_ref/f).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const S0 = 20, CX = 540, CY = 880;
const side = f => S0 * P.f_ref / f;
const freq = t => {
  const o = beats.octave, steps = 4;
  let l = Math.log2(P.f_ref);
  for (let k = 0; k < steps; k++) {
    const t0 = lerp(o.start + 0.6, o.end, k / steps);
    l -= ramp(t, t0, t0 + 0.7);
  }
  l = lerp(l, Math.log2(P.f_low), ramp(t, beats.numbers.start + 0.3, beats.numbers.start + 1.4));
  return 2 ** l;
};
const GHOST = [1000, 500, 250, 125, 62.5, 50];
const lab = f => f >= 1000 ? '1 kHz' : f === 62.5 ? '63 Hz' : `${f} Hz`;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect id="cur" fill="${C.brass}" fill-opacity="0.35" stroke="${C.brass}" stroke-width="4"/>
  ${GHOST.map((f, i) => { const s = side(f); return `<g id="g${i}"><rect x="${CX - s / 2}" y="${CY - s / 2}" width="${s}" height="${s}" fill="none" stroke="${C.ivory}" stroke-width="2" stroke-opacity="0.6" stroke-dasharray="${f === 50 ? '0' : '8 8'}"/>${s >= 160 ? `<text x="${CX + s / 2 - 10}" y="${CY - s / 2 + 30}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.ivory}">${lab(f)}</text>` : ''}</g>`; }).join('')}
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Pitch</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagV"><span class="va-label">Air per push, vs 1 kHz</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px">Same loudness, same distance · area = air moved per push</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = freq(t), s = side(f) * (1 + 0.04 * Math.sin(2 * Math.PI * 1.2 * t));   // gentle "push" pulse, illustrative
  const r = $s('cur'); r.setAttribute('x', CX - s / 2); r.setAttribute('y', CY - s / 2); r.setAttribute('width', s); r.setAttribute('height', s);
  const gOn = ramp(t, beats.octave.start, beats.octave.start + 0.6);
  GHOST.forEach((g, i) => $s('g' + i).setAttribute('opacity', i === 0 ? 1 : gOn * clamp((Math.log2(P.f_ref / f) - Math.log2(P.f_ref / g) + 0.3) / 0.3)));
  const v = (P.f_ref / f) ** 2;
  const show = ramp(t, beats.push.start, beats.push.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagV').style.opacity = show;
  $('tagF').querySelector('.val').textContent = f >= 999 ? '1 kHz' : `${Math.round(f)} Hz`;
  $('tagF').querySelector('i').style.width = clamp(Math.log(f / 40) / Math.log(1000 / 40)) * 100 + '%';
  $('tagV').querySelector('.val').textContent = `×${v < 10 ? v.toFixed(1) : Math.round(v)}`;
  $('tagV').querySelector('i').style.width = clamp(Math.log10(v) / Math.log10(400)) * 100 + '%';
  at($('nA'), 540, CY + 250); $('nA').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
