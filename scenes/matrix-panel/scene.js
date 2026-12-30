// LED matrix panel: n lamps that are each on or off make 2^n pictures. 2^25 = 33,554,432; at one a
// second that is 388 days. Example panel 5 × 5. Every change is a slow cross-fade: nothing flashes.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const N = spec.params.side, ALL = N * N, D = 134, CX = 540, CY = 950, HALF = N * D / 2;
const pos = i => [CX + (i % N - (N - 1) / 2) * D, CY + (Math.floor(i / N) - (N - 1) / 2) * D];
const pic = s => [...s.replace(/\s/g, '')].map(c => c === '#' ? 1 : 0);
const SHAPES = {
  3: pic('####. ....# .###. ....# ####.'), 2: pic('####. ....# .###. #.... #####'), 1: pic('..#.. .##.. ..#.. ..#.. .###.'),
  V: pic('#...# #...# #...# .#.#. ..#..'), A: pic('.###. #...# ##### #...# #...#'),
};
// a repeatable scramble, so picture k is the same on every render
const scramble = k => Array.from({ length: ALL }, (_, i) => { let x = Math.imul(k * 31 + i + 7, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x >>> 13) & 1; });

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><radialGradient id="glow"><stop offset="0.3" stop-color="${C.brass}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.brass}" stop-opacity="0"/></radialGradient></defs>
 <g id="all">
  <text id="big" x="540" y="440" text-anchor="middle" font-family="Instrument Serif" font-size="150" fill="${C.ivory}"></text>
  <text id="sub" x="540" y="510" text-anchor="middle" font-family="Manrope" font-size="32" fill="${C.brass}"></text>
  <rect x="${CX - HALF - 18}" y="${CY - HALF - 18}" width="${2 * HALF + 36}" height="${2 * HALF + 36}" rx="18" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="4"/>
  ${Array.from({ length: ALL }, (_, i) => { const [x, y] = pos(i); return `<circle cx="${x}" cy="${y}" r="52" fill="${C.obsidian}" stroke="${C.grey}" stroke-width="2"/><circle id="g${i}" cx="${x}" cy="${y}" r="84" fill="url(#glow)"/><circle id="l${i}" cx="${x}" cy="${y}" r="46" fill="${C.brass}"/>`; }).join('')}
  <text x="540" y="1370" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Example panel: five rows of five, each lamp on or off</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const frame = new Frame(document.getElementById('ui'), post);
const mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));

function lamps(t) {
  const { what, double, year, takeaway } = beats;
  const wave = Array.from({ length: ALL }, (_, i) => 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.4 * t - (i % N + Math.floor(i / N)) * 0.7));
  if (t < double.start) return wave;
  const n = count(t), use = Array.from({ length: ALL }, (_, i) => clamp(n - i));
  if (t < double.start + 0.4) return mix(wave, use, ramp(t, double.start, double.start + 0.4));
  if (t < year.start) return use;
  if (t < takeaway.start) { const s = t - year.start, k = Math.floor(s); return mix(k ? scramble(k) : use, scramble(k + 1), ramp(s - k, 0, 0.5)); }
  // countdown, letters, then a pulse
  const c0 = wordAt(takeaway, /^count/, takeaway.start + 2) - 0.9, l0 = wordAt(takeaway, /^spell/, c0 + 2), p0 = wordAt(takeaway, /^pulse/, l0 + 1.5);
  const step = (l0 - c0) / 3, pulse = Array.from({ length: ALL }, (_, i) => { const r = Math.hypot(i % N - 2, Math.floor(i / N) - 2); return 0.5 + 0.5 * Math.cos(2 * Math.PI * 0.8 * (t - p0) - r * 1.3); });
  const seq = [[takeaway.start, scramble(Math.floor(takeaway.start - year.start) + 1)], [c0, SHAPES[3]], [c0 + step, SHAPES[2]], [c0 + 2 * step, SHAPES[1]], [l0, SHAPES.V], [p0, pulse]];
  let i = seq.length - 1; while (i > 0 && t < seq[i][0]) i--;
  return i ? mix(seq[i - 1][1], seq[i][1], ramp(t, seq[i][0], seq[i][0] + 0.3)) : seq[0][1];
}
const count = t => clamp(1 + 24 * ramp(t, beats.double.start + 0.8, beats.double.end - 0.7), 1, ALL);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  lamps(t).forEach((b, i) => { $s('l' + i).setAttribute('opacity', (0.06 + 0.94 * b).toFixed(3)); $s('g' + i).setAttribute('opacity', b.toFixed(3)); });
  let big = '25 lamps', sub = 'each one controlled on its own';
  if (t >= beats.double.start) { const n = Math.floor(count(t) + 1e-6); big = (2 ** n).toLocaleString('en-GB'); sub = `pictures from ${n} lamp${n > 1 ? 's' : ''}`; }
  if (t >= beats.year.start) { const days = Math.floor(2 ** ALL / 86400 * ramp(t, beats.year.start + 0.6, beats.year.end - 1)); big = days + ' days'; sub = 'to show every picture, one a second'; }
  if (t >= beats.takeaway.start) { big = (2 ** ALL).toLocaleString('en-GB'); sub = 'pictures from 25 lamps'; }
  $s('big').textContent = big; $s('sub').textContent = sub;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
