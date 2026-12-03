// Proximity effect of an ideal cardioid microphone (half pressure, half pressure-gradient) for a
// point source at distance r: on-axis response relative to far field = |1 + 1/(2jkr)|, i.e. a
// bass lift of 10·log10(1 + 1/(2kr)²) dB.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, c = P.speed_of_sound;
const lift = (f, r) => { const k = 2 * Math.PI * f / c; return 10 * Math.log10(1 + 1 / (2 * k * r) ** 2); };
const tNear = wordAt(beats.curve, /^five/i);
const dist = t => P.d_far_m * (P.d_near_m / P.d_far_m) ** ramp(t, tNear - 0.3, tNear + 1.5);

const MX = 900, MY = 760;
const hx = r => MX - (60 + 600 * Math.log(r / P.d_near_m) / Math.log(P.d_far_m / P.d_near_m));
const G = { x0: 170, x1: 920, y0: 1020, y1: 1320, f0: 50, f1: 5000, d1: 25 };
const gx = f => lerp(G.x0, G.x1, Math.log(f / G.f0) / Math.log(G.f1 / G.f0)), gy = d => lerp(G.y1, G.y0, d / G.d1);
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <line x1="180" y1="${MY + 90}" x2="${MX}" y2="${MY + 90}" stroke="${C.grey}" stroke-width="2"/>
  ${[1, 0.5, 0.2, 0.1, 0.05].map(r => `<line x1="${hx(r)}" y1="${MY + 82}" x2="${hx(r)}" y2="${MY + 98}" stroke="${C.grey}" stroke-width="2"/><text x="${hx(r)}" y="${MY + 128}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${r >= 1 ? r + ' m' : Math.round(r * 100) + ' cm'}</text>`).join('')}
  <g transform="translate(${MX} ${MY})"><rect x="0" y="-12" width="110" height="24" rx="10" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="26" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><path d="M -14 -14 L 14 14 M -14 14 L 14 -14" stroke="${C.grey}" stroke-width="2"/></g>
  <g id="head"><circle r="46" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3"/><path d="M 40 -6 L 58 4 L 40 10" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3" stroke-linejoin="round"/></g>
  ${[0, 5, 10, 15, 20].map(d => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(d)}" y2="${gy(d)}" stroke="${C.grey}" stroke-opacity="0.3" stroke-width="2"/><text x="${G.x0 - 12}" y="${gy(d) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">+${d}</text>`).join('')}
  ${[100, 1000].map(f => `<text x="${gx(f)}" y="${G.y1 + 34}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz'}</text>`).join('')}
  <path id="curve" fill="none" stroke="${C.brass}" stroke-width="5"/>
  <circle id="dot" r="11" fill="${C.ivory}"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Mouth to mic</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagB"><span class="va-label">Bass lift at 100 Hz</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nM" style="text-align:center;border-left:none;padding:6px 10px">Directional (cardioid) mic</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Boost (dB) against pitch</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const r = dist(t);
  $s('head').setAttribute('transform', `translate(${hx(r) - 50} ${MY})`);
  let d = ''; for (let i = 0; i <= 120; i++) { const f = G.f0 * (G.f1 / G.f0) ** (i / 120); d += (i ? 'L' : 'M') + gx(f).toFixed(1) + ' ' + gy(Math.min(G.d1, lift(f, r))).toFixed(1) + ' '; }
  $s('curve').setAttribute('d', d);
  const b = lift(100, r); $s('dot').setAttribute('cx', gx(100)); $s('dot').setAttribute('cy', gy(b));
  const show = ramp(t, beats.effect.start, beats.effect.start + 0.6) * end;
  $('tagD').style.opacity = show; $('tagB').style.opacity = show;
  $('tagD').querySelector('.val').textContent = r >= 0.995 ? '1 m' : `${Math.round(r * 100)} cm`; $('tagD').querySelector('i').style.width = r * 100 + '%';
  $('tagB').querySelector('.val').textContent = `+${b.toFixed(1)} dB`; $('tagB').querySelector('i').style.width = clamp(b / 20) * 100 + '%';
  at($('nM'), MX - 90, MY - 74); at($('nG'), 540, G.y0 - 40);
  $('nM').style.opacity = show; $('nG').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
