// A slow fade on one 8-bit channel (256 levels) against a 16-bit coarse+fine pair (65,536).
// Both axes are in 8-bit level units, so the fade is a diagonal: the 8-bit output is
// floor(level), the 16-bit output is floor(level·257)/257 (steps of 1/257, drawn as a line).
// Relative size of the next step: 1/n (8-bit at n), 1/(n·257) (16-bit at the same brightness).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const TOP = spec.params.top_level, LOW = spec.params.low_level;
const X0 = 190, X1 = 930, Y0 = 560, Y1 = 1240;

const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const zoomT = t => { const z = wordAt(beats.bottom, /^bottom/, beats.bottom.start + 0.8); return ease(t, z - 0.6, z + 0.8); };
const ymax = t => 10 ** lerp(Math.log10(255), Math.log10(20), zoomT(t));
const mark = t => lerp(TOP, LOW, zoomT(t));

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="gc"><rect x="${X0}" y="${Y0 - 6}" width="${X1 - X0}" height="${Y1 - Y0 + 12}"/></clipPath></defs>
 <g id="all">
  <text x="560" y="${Y0 - 40}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">A SLOW FADE UP: BRIGHTNESS SENT, OVER TIME</text>
  <line x1="${X0}" x2="${X1}" y1="${Y1}" y2="${Y1}" stroke="${C.ivory}" stroke-opacity="0.3"/>
  <line x1="${X0}" x2="${X0}" y1="${Y0}" y2="${Y1}" stroke="${C.ivory}" stroke-opacity="0.3"/>
  <g id="ticks"></g>
  <g clip-path="url(#gc)">
   <path id="p16" fill="none" stroke="${C.ivory}" stroke-width="3"/>
   <path id="p8" fill="none" stroke="${C.brass}" stroke-width="4"/>
  </g>
  <circle id="dot" r="10" fill="${C.ivory}"/>
  <g id="br"><line id="brL" stroke="${C.ivory}" stroke-width="2"/><text id="brT" font-family="Manrope" font-size="24" fill="${C.ivory}">+10%</text></g>
  <g id="leg">
   <line x1="${X0 + 30}" x2="${X0 + 60}" y1="${Y0 + 30}" y2="${Y0 + 30}" stroke="${C.brass}" stroke-width="4"/>
   <text x="${X0 + 72}" y="${Y0 + 38}" font-family="Manrope" font-size="22" fill="${C.brass}">One channel: 256 steps</text>
   <g id="leg16"><line x1="${X0 + 30}" x2="${X0 + 60}" y1="${Y0 + 72}" y2="${Y0 + 72}" stroke="${C.ivory}" stroke-width="3"/>
   <text x="${X0 + 72}" y="${Y0 + 80}" font-family="Manrope" font-size="22" fill="${C.ivory}">Two channels: 65,536 steps</text></g>
  </g>
  <text x="560" y="${Y1 + 44}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Time →</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagL"><span class="va-label">Level</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Next step brighter by</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const ym = ymax(t), sx = (X1 - X0) / ym, sy = (Y1 - Y0) / ym;
  const px = v => X0 + v * sx, py = v => Y1 - v * sy;
  let d8 = `M${px(0)},${py(0)}`;
  for (let k = 0; k <= Math.ceil(ym); k++) d8 += `H${px(k + 1).toFixed(1)}V${py(k + 1).toFixed(1)}`;
  $s('p8').setAttribute('d', d8);
  $s('p16').setAttribute('d', `M${px(0)},${py(0)}L${px(ym + 1)},${py(ym + 1)}`);
  // axis ticks in 8-bit level units
  const step = ym > 100 ? 50 : 5;
  let tk = '';
  for (let v = 0; v <= ym + 0.01; v += step) tk += `<text x="${X0 - 14}" y="${py(v) + 7}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.grey}">${v}</text>`;
  $s('ticks').innerHTML = tk;
  const fineOn = ramp(t, beats.fine.start + 0.4, beats.fine.start + 1.0);
  $s('p16').setAttribute('opacity', 0.25 + 0.75 * fineOn);
  $s('p8').setAttribute('opacity', 1 - 0.55 * fineOn);
  $s('leg16').setAttribute('opacity', 0.35 + 0.65 * fineOn);
  const m = mark(t), n = Math.round(m);
  const markOn = ramp(t, beats.top.start, beats.top.start + 0.5);
  $s('dot').setAttribute('cx', px(n + 0.5)); $s('dot').setAttribute('cy', py(n)); $s('dot').setAttribute('opacity', markOn);
  // bracket on the 10 → 11 jump
  const bOn = ramp(t, wordAt(beats.bottom, /^ten/, beats.bottom.start + 2), wordAt(beats.bottom, /^ten/, beats.bottom.start + 2) + 0.4) * (1 - fineOn);
  const bx = px(LOW + 1) + 26;
  const L = $s('brL'); L.setAttribute('x1', bx); L.setAttribute('x2', bx); L.setAttribute('y1', py(LOW)); L.setAttribute('y2', py(LOW + 1));
  $s('brT').setAttribute('x', bx + 14); $s('brT').setAttribute('y', (py(LOW) + py(LOW + 1)) / 2 + 8);
  $s('br').setAttribute('opacity', bOn);
  const show = ramp(t, beats.steps.start, beats.steps.start + 0.6) * end;
  $('tagL').style.opacity = show; $('tagS').style.opacity = show * markOn;
  const fine = fineOn > 0.5;
  $('tagL').querySelector('.va-label').textContent = fine ? 'Level, two channels' : 'Level, one channel';
  $('tagL').querySelector('.val').textContent = markOn < 0.01 ? '0 to 255' : fine ? `${(n * 257).toLocaleString('en-GB')}` : `${n} of 255`;
  $('tagL').querySelector('i').style.width = (markOn < 0.01 ? 100 : n / 255 * 100) + '%';
  const rel = fine ? 1 / (n * 257) : 1 / n;
  $('tagS').querySelector('.val').textContent = '+' + (rel * 100 >= 1 ? Math.round(rel * 100) : (rel * 100).toFixed(rel * 100 >= 0.1 ? 1 : 2)) + '%';
  $('tagS').querySelector('i').style.width = clamp(rel / 0.1) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
