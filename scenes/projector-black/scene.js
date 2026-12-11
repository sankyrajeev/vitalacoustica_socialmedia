// A projected slide with room light spilling onto the screen. Each element's intended linear
// value v (from its sRGB colour) is shown as: L = W·(b + v·(1 − b)) + A, where W = white_lux,
// b = 1/native_contrast and A = spill lux (added everywhere). The eye adapts to the white, so the
// display shows L / (W + A), gamma-encoded. Contrast = (W + A) / (W·b + A).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, W = P.white_lux, b = 1 / P.native_contrast;
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const enc = c => c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
const shown = (rgb, A) => 'rgb(' + rgb.map(c => Math.round(255 * enc((W * (b + lin(c) * (1 - b)) + A) / (W + A)))).join(',') + ')';

const lg = Math.log;
const spill = t => {
  let a = lg(0.01);
  a = lerp(a, lg(3), ramp(t, beats.spill.start + 0.3, beats.spill.end));
  a = lerp(a, lg(P.spill_max_lux), ramp(t, beats.numbers.start + 0.2, beats.numbers.start + 2.5));
  a = lerp(a, lg(P.spill_end_lux), ramp(t, beats.takeaway.start + 0.2, beats.takeaway.start + 2.2));
  const v = Math.exp(a); return v < 0.02 ? 0 : v;
};

const S = { x: 110, y: 640, w: 860, h: 484 };
const STEPS = 8;
const els = [];   // [id, rgb]
const black = hex('#000000'), ivory = hex(C.ivory), brass = hex(C.brass), obs = hex(C.obsidian);
const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
let wedge = '';
for (let i = 0; i < STEPS; i++) { const col = mix(obs, ivory, i / (STEPS - 1)); els.push(['w' + i, col]); wedge += `<rect id="w${i}" x="${S.x + 40 + i * (S.w - 80) / STEPS}" y="${S.y + S.h - 150}" width="${(S.w - 80) / STEPS}" height="100"/>`; }
els.push(['bg', obs], ['tx', ivory], ['ln', brass]);
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <path id="cone" d="M 930 572 L ${S.x + S.w * 0.35} ${S.y} L ${S.x + S.w} ${S.y + S.h * 0.7} Z" fill="${C.ivory}"/>
  <rect id="bg" x="${S.x}" y="${S.y}" width="${S.w}" height="${S.h}"/>
  <text id="tx" x="${S.x + 60}" y="${S.y + 150}" font-family="Instrument Serif, serif" font-size="96">Welcome</text>
  <rect id="ln" x="${S.x + 60}" y="${S.y + 190}" width="200" height="6"/>
  ${wedge}
  <rect x="${S.x}" y="${S.y}" width="${S.w}" height="${S.h}" fill="none" stroke="${C.grey}" stroke-width="3"/>
  <g transform="translate(930 552) rotate(35)"><rect x="-34" y="-22" width="68" height="44" rx="6" fill="${C.obsidian}" stroke="${C.ivory}" stroke-width="4"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Room light on screen</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagC"><span class="va-label">Brightest ÷ darkest</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Room light</div>
  <div class="va-note va-label" id="nP" style="text-align:center;border-left:none;padding:6px 10px">Projector: 300 lux for white, 2000:1 in a dark room</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const A = spill(t);
  for (const [id, rgb] of els) $s(id).setAttribute('fill', shown(rgb, A));
  $s('cone').setAttribute('fill-opacity', 0.22 * clamp(Math.log10(1 + A) / Math.log10(1 + P.spill_max_lux)));
  const ratio = (W + A) / (W * b + A);
  const show = ramp(t, beats.black.start, beats.black.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagC').style.opacity = show;
  $('tagA').querySelector('.val').textContent = A < 0.05 ? '0 lux' : A < 10 ? `${A.toFixed(1)} lux` : `${Math.round(A)} lux`;
  $('tagA').querySelector('i').style.width = clamp(Math.log10(1 + A) / Math.log10(1 + P.spill_max_lux)) * 100 + '%';
  $('tagC').querySelector('.val').textContent = `${ratio >= 100 ? Math.round(ratio) : ratio.toFixed(ratio < 20 ? 1 : 0)} : 1`;
  $('tagC').querySelector('i').style.width = clamp(Math.log10(ratio) / Math.log10(P.native_contrast)) * 100 + '%';
  at($('nL'), 860, 552, 'translate(-100%, -50%)'); $('nL').style.opacity = show;
  at($('nP'), 540, S.y + S.h + 50); $('nP').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
