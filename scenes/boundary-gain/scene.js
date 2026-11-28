// Boundary gain, seen from above. A wall reflects the subwoofer's sound like a second "image"
// subwoofer the same distance behind the wall. At the listener, the level relative to the sub
// alone is |1/r1 + e^{ik(r2−r1)}/r2| / (1/r1), with r2 − r1 = 2d for a listener straight ahead.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, k = 2 * Math.PI * P.freq_hz / P.speed_of_sound, LAM = P.speed_of_sound / P.freq_hz, Lm = P.listener_m;
const gain = d => { const r1 = Lm, r2 = Lm + 2 * d; const re = 1 / r1 + Math.cos(k * 2 * d) / r2, im = Math.sin(k * 2 * d) / r2; return 20 * Math.log10(Math.hypot(re, im) * r1); };
const QW = LAM / 4;

const tPull = wordAt(beats.away, /^pull/i), tBack = beats.takeaway.start + 0.3;
const dist = t => QW * (ramp(t, tPull, tPull + 2.4) - ramp(t, tBack, tBack + 2));

const S = 80, WX = 330, CY = 820;
const sx = x => WX + x * S;
const G = { x0: 160, x1: 920, y0: 1120, y1: 1340, d1: P.max_d_m, g0: -15, g1: 8 };
const gx = d => lerp(G.x0, G.x1, d / G.d1), gy = g => lerp(G.y1, G.y0, (g - G.g0) / (G.g1 - G.g0));
let curve = ''; for (let i = 0; i <= 200; i++) { const d = G.d1 * i / 200; curve += (i ? 'L' : 'M') + gx(d).toFixed(1) + ' ' + gy(Math.max(G.g0, gain(d))).toFixed(1) + ' '; }

const NR = 4;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="room"><rect x="${WX}" y="${CY - 200}" width="${1000 - WX}" height="400"/></clipPath></defs>
 <g id="all">
  <rect x="${WX - 14}" y="${CY - 210}" width="14" height="420" fill="${C.ivory}"/>
  <g clip-path="url(#room)"><g id="rD"></g><g id="rI"></g></g>
  <g id="img" opacity="0.55"><rect x="-26" y="-26" width="52" height="52" rx="6" fill="none" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="6 6"/></g>
  <g id="sub"><rect x="-26" y="-26" width="52" height="52" rx="6" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3"/><circle r="15" fill="none" stroke="${C.brass}" stroke-width="3"/></g>
  <g transform="translate(${sx(Lm)} ${CY})"><circle r="18" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="5" fill="${C.ivory}"/></g>
  <line x1="${G.x0}" y1="${gy(0)}" x2="${G.x1}" y2="${gy(0)}" stroke="${C.grey}" stroke-width="2" stroke-dasharray="6 8"/>
  <line x1="${G.x0}" y1="${G.y0}" x2="${G.x0}" y2="${G.y1}" stroke="${C.grey}" stroke-width="2"/>
  <line x1="${G.x0}" y1="${G.y1}" x2="${G.x1}" y2="${G.y1}" stroke="${C.grey}" stroke-width="2"/>
  <path d="${curve}" fill="none" stroke="${C.brass}" stroke-width="4"/>
  <circle id="dot" r="11" fill="${C.ivory}"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
for (const g of ['rD', 'rI']) for (let i = 0; i < NR; i++) $s(g).insertAdjacentHTML('beforeend', `<circle fill="none" stroke="${g === 'rD' ? C.brass : C.ivory}" stroke-width="${g === 'rD' ? 4 : 3}" ${g === 'rI' ? 'stroke-dasharray="10 8"' : ''}/>`);
const rD = [...$s('rD').children], rI = [...$s('rI').children];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Subwoofer to wall</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagG"><span class="va-label">Bass at 50 Hz</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Wall</div>
  <div class="va-note va-label" id="nI" style="text-align:center;border-left:none;padding:6px 10px">Its reflection</div>
  <div class="va-note va-label" id="nY" style="text-align:center;border-left:none;padding:6px 10px">You, 8 m away</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Bass level vs distance from the wall · dashed = sub on its own</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const d = dist(t), g = gain(d);
  $s('sub').setAttribute('transform', `translate(${sx(d) + 30} ${CY})`); $s('img').setAttribute('transform', `translate(${sx(-d) - 30} ${CY})`);
  const imgOn = ramp(t, wordAt(beats.wall, /^reflection/i) - 0.2, wordAt(beats.wall, /^reflection/i) + 0.6);
  $s('img').setAttribute('opacity', 0.6 * imgOn);
  const LP = LAM * S, ph = (t * 0.45) % 1;                    // wave crests, one wavelength apart (slowed)
  rD.forEach((c, i) => { const r = (i + ph) * LP / 1; c.setAttribute('cx', sx(d)); c.setAttribute('cy', CY); c.setAttribute('r', r); c.setAttribute('opacity', 0.6 * (1 - (i + ph) / NR)); });
  rI.forEach((c, i) => { const r = (i + ph) * LP / 1 - 2 * d * S; c.setAttribute('cx', sx(-d)); c.setAttribute('cy', CY); c.setAttribute('r', Math.max(0, r + 2 * d * S)); c.setAttribute('opacity', imgOn * 0.5 * (1 - (i + ph) / NR)); });
  $s('dot').setAttribute('cx', gx(d)); $s('dot').setAttribute('cy', gy(Math.max(G.g0, g)));
  const show = ramp(t, beats.wall.start, beats.wall.start + 0.6) * end;
  $('tagD').style.opacity = show; $('tagG').style.opacity = show;
  $('tagD').querySelector('.val').textContent = d < 0.02 ? 'Against it' : `${d.toFixed(1)} m`; $('tagD').querySelector('i').style.width = d / G.d1 * 100 + '%';
  $('tagG').querySelector('.val').textContent = `${g >= 0 ? '+' : '−'}${Math.abs(g).toFixed(1)} dB`; $('tagG').querySelector('i').style.width = clamp((g + 15) / 23) * 100 + '%';
  at($('nW'), WX - 7, CY - 236); at($('nI'), Math.min(sx(-d) - 30, WX - 90), CY + 62); at($('nY'), sx(Lm) - 20, CY + 50);
  at($('nG'), 540, G.y0 - 40);
  for (const id of ['nW', 'nY', 'nG']) $(id).style.opacity = show;
  $('nI').style.opacity = imgOn * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
