// A limiter on a simplified signal. The envelope of each hit is known, so an ideal
// (look-ahead) limiter's gain is g = min(1, ceiling / envelope): the output peak sits exactly
// at the ceiling and the wave keeps its shape. Clipping is clamp(signal, ±ceiling).
// Levels are relative to the ceiling (1 = ceiling); the 2.0 hit is 20·log10(2) = +6.0 dB.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const BIG = 10 ** (spec.params.big_hit_db / 20);           // ≈ 2.0
const HITS = [[0.8, 0.55], [3.0, 0.8], [5.4, BIG], [8.2, 0.7]];
const RISE = 0.08, DECAY = 0.7, FLOOR = 0.12;
const env = x => Math.max(FLOOR, ...HITS.map(([x0, a]) => { const u = x - x0; return u < 0 ? 0 : a * (u < RISE ? u / RISE : Math.exp(-(u - RISE) / DECAY)); }));
const sig = x => env(x) * Math.cos(2 * Math.PI * 2 * (x - 5.4 - RISE));   // carrier slowed right down so it can be seen; crest on the big peak
const gain = x => Math.min(1, 1 / env(x));
const db = v => 20 * Math.log10(v);

const X0 = 140, X1 = 940, U = (X1 - X0) / 10, K = 90;      // 90 px = the ceiling
const IN = 690, OUT = 1170;
const px = x => X0 + x * U;
const path = (f, cy, upto) => { let d = ''; for (let x = 0; x <= upto + 1e-9; x += 0.025) d += (d ? 'L' : 'M') + px(x).toFixed(1) + ',' + (cy - K * f(x)).toFixed(1); return d || 'M0,0'; };
const PEAK = 5.4 + RISE;

const stage = document.getElementById('stage');
const panel = (cy, id, label) => `
  <text id="${id}L" x="${X0}" y="${cy - 205}" font-family="Manrope" font-size="22" letter-spacing="3" fill="${C.grey}">${label}</text>
  <line x1="${X0}" x2="${X1}" y1="${cy}" y2="${cy}" stroke="${C.ivory}" stroke-opacity="0.15"/>
  ${[-1, 1].map(s => `<line x1="${X0}" x2="${X1}" y1="${cy - s * K}" y2="${cy - s * K}" stroke="${C.brass}" stroke-width="2" stroke-dasharray="10 8"/>`).join('')}
  <text x="${X1}" y="${cy - K - 12}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.brass}">Ceiling</text>`;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  ${panel(IN, 'in', 'INTO THE LIMITER')}
  ${panel(OUT, 'out', 'OUT OF THE LIMITER')}
  <path id="wIn" fill="none" stroke="${C.ivory}" stroke-width="3"/>
  <path id="wClip" fill="none" stroke="${C.grey}" stroke-width="3"/>
  <path id="wOut" fill="none" stroke="${C.brass}" stroke-width="3"/>
  <line id="mk" y1="${IN - 200}" y2="${OUT + 190}" stroke="${C.ivory}" stroke-opacity="0.5" stroke-width="2"/>
  <g id="ann">
   <line x1="${px(PEAK) + 40}" x2="${px(PEAK) + 40}" y1="${IN - K}" y2="${IN - 2 * K}" stroke="${C.ivory}" stroke-width="2"/>
   <line x1="${px(PEAK) + 32}" x2="${px(PEAK) + 48}" y1="${IN - 2 * K}" y2="${IN - 2 * K}" stroke="${C.ivory}" stroke-width="2"/>
   <text x="${px(PEAK) + 56}" y="${IN - 1.5 * K + 8}" font-family="Manrope" font-size="24" fill="${C.ivory}">6 dB over</text>
   <text x="${px(PEAK) + 56}" y="${OUT - K - 40}" font-family="Manrope" font-size="24" fill="${C.brass}">turned down 6 dB</text>
  </g>
  <text id="nB" x="540" y="${OUT + 235}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Simplified signal, slowed down · ideal limiter</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagI"><span class="va-label">Peak vs ceiling</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagG"><span class="va-label">Turned down by</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

const reveal = t => 10 * ramp(t, beats.watch.start + 0.3, beats.ceiling.end);
const marker = t => lerp(reveal(t), PEAK, ramp(t, beats.numbers.start, beats.numbers.start + 1.0));
const fmt = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' dB';

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const r = reveal(t);
  // In the "shape" beat the top panel shows what clipping would have done instead.
  const clip = ramp(t, beats.shape.start, beats.shape.start + 0.5) * (1 - ramp(t, beats.takeaway.start, beats.takeaway.start + 0.5));
  $s('wIn').setAttribute('d', path(sig, IN, r)); $s('wIn').setAttribute('opacity', 1 - clip);
  $s('wClip').setAttribute('d', path(x => clamp(sig(x), -1, 1), IN, r)); $s('wClip').setAttribute('opacity', clip);
  $s('inL').textContent = clip > 0.5 ? 'IF IT HAD CLIPPED INSTEAD' : 'INTO THE LIMITER';
  $s('inL').setAttribute('fill', clip > 0.5 ? C.ivory : C.grey);
  $s('wOut').setAttribute('d', path(x => sig(x) * gain(x), OUT, r));
  const m = marker(t);
  $s('mk').setAttribute('x1', px(m)); $s('mk').setAttribute('x2', px(m));
  $s('mk').setAttribute('opacity', ramp(t, beats.watch.start + 0.3, beats.watch.start + 0.8) * (1 - clip));
  $s('ann').setAttribute('opacity', ramp(t, wordAt(beats.numbers, /^six/, beats.numbers.start + 1), wordAt(beats.numbers, /^six/, beats.numbers.start + 1) + 0.4) * (1 - clip));
  const e = env(m), over = db(e), red = Math.max(0, over);
  const show = ramp(t, beats.watch.start, beats.watch.start + 0.6) * end;
  $('tagI').style.opacity = show; $('tagG').style.opacity = show;
  $('tagI').querySelector('.val').textContent = fmt(over);
  $('tagI').querySelector('i').style.width = clamp((over + 18) / 24) * 100 + '%';
  $('tagG').querySelector('.val').textContent = red.toFixed(1) + ' dB';
  $('tagG').querySelector('i').style.width = clamp(red / 6.02) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
