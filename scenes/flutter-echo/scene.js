// Flutter echo between two parallel walls, clap and listener in the middle.
// Image sources sit at ±k·W (k = 1, 2, …), so echoes arrive every W/c (6 m → 17.5 ms, 57 a second).
// Echo k from each side has k reflections, alternating walls, and 1/(k·W) spreading.
// Covering the right wall (pressure reflection r_soft) kills every echo that touches it.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, W = P.width_m, GAP = W / P.c * 1000;      // ms between echoes
const SLOW = 40;                                                  // slow motion for the drawing
const WL = 200, WR = 880, MX = 540, RY0 = 470, RY1 = 820, PXM = (WR - WL) / W;

// echo amplitude k (both images), relative; rr = right-wall reflection
const echo = (k, rr) => {
  const rl = P.r_hard;
  const a = rl ** Math.floor(k / 2) * rr ** Math.ceil(k / 2);   // image that hits the right wall first
  const b = rl ** Math.ceil(k / 2) * rr ** Math.floor(k / 2);   // image that hits the left wall first
  return (a + b) / k;
};
const E1 = echo(1, P.r_hard);
const KMAX = 11;
const G = { x0: 170, x1: 930, base: 1230, h: 240, ms: 200 };
const gx = ms => G.x0 + (G.x1 - G.x0) * ms / G.ms;

const clap1 = () => beats.bounce.start + 0.3;
const clap2 = () => wordAt(beats.takeaway, /^soft/, beats.takeaway.start + 2) + 0.2;
const cover = t => ramp(t, wordAt(beats.takeaway, /^cover/, beats.takeaway.start + 0.3), wordAt(beats.takeaway, /^cover/, beats.takeaway.start + 0.3) + 0.5);

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="${C.brass}" stroke-width="4"/></pattern></defs>
 <g id="all">
  <text x="540" y="${RY0 - 30}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">TWO HARD, PARALLEL WALLS, SEEN FROM ABOVE</text>
  <rect x="${WL - 16}" y="${RY0}" width="16" height="${RY1 - RY0}" fill="${C.ivory}"/>
  <rect x="${WR}" y="${RY0}" width="16" height="${RY1 - RY0}" fill="${C.ivory}"/>
  <rect id="soft" x="${WR - 26}" y="${RY0}" width="26" height="${RY1 - RY0}" fill="url(#hatch)"/>
  <text id="softT" x="${WR - 36}" y="${RY0 + 30}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.brass}">Soft cover</text>
  <line id="fR" y1="${RY0}" y2="${RY1}" stroke="${C.brass}" stroke-width="4"/>
  <line id="fL" y1="${RY0}" y2="${RY1}" stroke="${C.brass}" stroke-width="4"/>
  <circle cx="${MX}" cy="${(RY0 + RY1) / 2}" r="14" fill="${C.ivory}"/>
  <text x="${MX}" y="${(RY0 + RY1) / 2 + 50}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">You</text>
  <line x1="${WL}" x2="${WR}" y1="${RY1 + 40}" y2="${RY1 + 40}" stroke="${C.grey}" stroke-width="2"/>
  <text x="540" y="${RY1 + 74}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">6 m</text>
  <g id="graph">
   <text x="540" y="${G.base - G.h - 40}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">ECHOES REACHING YOU, AFTER THE CLAP</text>
   <line x1="${G.x0}" x2="${G.x1}" y1="${G.base}" y2="${G.base}" stroke="${C.ivory}" stroke-opacity="0.3"/>
   ${[0, 50, 100, 150, 200].map(ms => `<text x="${gx(ms)}" y="${G.base + 34}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${ms} ms</text>`).join('')}
   ${Array.from({ length: KMAX }, (_, i) => `<line id="s${i + 1}" x1="${gx((i + 1) * GAP)}" x2="${gx((i + 1) * GAP)}" y1="${G.base}" stroke="${C.brass}" stroke-width="6" stroke-linecap="round"/>`).join('')}
   <line id="ph" y1="${G.base - G.h - 10}" y2="${G.base}" stroke="${C.ivory}" stroke-opacity="0.5" stroke-width="2"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagW"><span class="va-label">Walls apart</span><span class="val">${W} m</span><div class="bar"><i style="width:60%"></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label"></span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

// position (m, from the middle) and reflection product of the front that set off rightwards
const front = (s, rFirst, rSecond) => {
  const u = s + W / 2, p = ((u % (2 * W)) + 2 * W) % (2 * W);
  const pos = (p <= W ? p : 2 * W - p) - W / 2;
  const n = Math.floor(u / W);                       // reflections so far
  return { pos, amp: rFirst ** Math.ceil(n / 2) * rSecond ** Math.floor(n / 2) };   // spreading left out of the drawing
};

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const cv = cover(t), rr = lerp(P.r_hard, P.r_soft, cv);
  $s('soft').setAttribute('opacity', cv); $s('softT').setAttribute('opacity', cv);
  const second = t >= clap2();
  const t0 = second ? clap2() : clap1();
  const tau = Math.max(0, t - t0) / SLOW;              // real seconds since the clap
  const s = tau * P.c;
  const on = t >= clap1() ? 1 : 0;
  const r = front(s, rr, P.r_hard), l = front(s, P.r_hard, rr);
  $s('fR').setAttribute('x1', MX + r.pos * PXM); $s('fR').setAttribute('x2', MX + r.pos * PXM); $s('fR').setAttribute('opacity', on * clamp(r.amp));
  $s('fL').setAttribute('x1', MX - l.pos * PXM); $s('fL').setAttribute('x2', MX - l.pos * PXM); $s('fL').setAttribute('opacity', on * clamp(l.amp));
  const ms = tau * 1000;
  $s('graph').setAttribute('opacity', ramp(t, beats.rate.start, beats.rate.start + 0.6));
  for (let k = 1; k <= KMAX; k++) {
    const h = G.h * echo(k, rr) / E1;
    const el = $s('s' + k);
    el.setAttribute('y2', G.base - h);
    el.setAttribute('opacity', on && ms >= k * GAP ? 1 : 0);
  }
  $s('ph').setAttribute('x1', gx(Math.min(ms, G.ms))); $s('ph').setAttribute('x2', gx(Math.min(ms, G.ms)));
  $s('ph').setAttribute('opacity', on);
  const show = ramp(t, beats.bounce.start, beats.bounce.start + 0.6) * end;
  $('tagW').style.opacity = show; $('tagR').style.opacity = show * ramp(t, beats.rate.start, beats.rate.start + 0.5);
  const perSec = t >= beats.buzz.start;
  $('tagR').querySelector('.va-label').textContent = perSec ? 'Echoes per second' : 'Gap between echoes';
  $('tagR').querySelector('.val').textContent = perSec ? Math.round(P.c / W) : GAP.toFixed(1) + ' ms';
  $('tagR').querySelector('i').style.width = (perSec ? 57 : 35) + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
