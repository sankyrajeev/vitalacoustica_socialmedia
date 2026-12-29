// Spot the mistake: a floor light throws a giant shadow on the backdrop.
// Light at height h, d metres in front of the presenter; backdrop b metres behind. A point at height y
// lands on the backdrop at h + (y − h)·(d + b)/d. Low (0.3 m, 2 m away): 1.75 m → 3.2 m tall.
// High (5 m, 3 m away): the ray over the head meets the floor 1.6 m behind, before the backdrop.
import { loadPost, Frame, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, B = P.backdrop_behind_m, H = P.person_m, G = 1280;
const F = 168, FX = 480, LX = -0.7;                            // front view: px per metre, presenter x, light offset (m)
const S = 125, SX = 610;                                       // side view: px per metre, presenter x
// a 1.75 m figure in metres, feet at (0,0), y up
const person = `<circle cx="0" cy="1.62" r="0.13"/><path d="M-0.24,1.36 Q-0.24,1.44 -0.14,1.44 H0.14 Q0.24,1.44 0.24,1.36 V0.85 H0.15 V0 H0.02 V0.75 H-0.02 V0 H-0.15 V0.85 H-0.24 Z"/>`;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="bd"><rect x="120" y="${G - 4 * F}" width="840" height="${4 * F}"/></clipPath>
  <radialGradient id="glow"><stop offset="0" stop-color="${C.brass}" stop-opacity="0.9"/><stop offset="1" stop-color="${C.brass}" stop-opacity="0"/></radialGradient></defs>
 <g id="all">
  <g id="front">
   <rect x="120" y="${G - 4 * F}" width="840" height="${4 * F}" fill="${C.brass}" fill-opacity="0.42"/>
   <g clip-path="url(#bd)"><g id="shadow" fill="${C.obsidian}" fill-opacity="0.82">${person}</g></g>
   <line x1="80" x2="1000" y1="${G}" y2="${G}" stroke="${C.ivory}" stroke-width="4"/>
   <g transform="translate(${FX},${G}) scale(${F},${-F})" fill="${C.ivory}">${person}</g>
   <g id="floorL" transform="translate(${FX + LX * F},${G - P.low.h * F})"><circle r="80" fill="url(#glow)"/><rect x="-26" y="-22" width="52" height="44" rx="8" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="13" fill="${C.brass}"/><path d="M-20,24 L-28,50 M20,24 L28,50" stroke="${C.ivory}" stroke-width="4"/></g>
   <circle id="ring" cx="${FX + LX * F}" cy="${G - P.low.h * F}" r="76" fill="none" stroke="${C.ivory}" stroke-width="5"/>
   <text id="count" x="250" y="880" text-anchor="middle" font-family="Instrument Serif" font-size="260" fill="${C.ivory}"></text>
   <g id="dim"><path stroke="${C.ivory}" stroke-width="3" d="M905,${G - 3.2 * F} H935 M920,${G - 3.2 * F} V${G} "/><text x="908" y="${G - 3.2 * F - 18}" text-anchor="middle" font-family="Manrope" font-size="28" fill="${C.ivory}">3.2 m</text></g>
  </g>
  <g id="side">
   <text x="540" y="500" text-anchor="middle" font-family="Manrope" font-size="22" letter-spacing="3" fill="${C.grey}">SAME STAGE FROM THE SIDE</text>
   <polygon id="beam" fill="${C.brass}" fill-opacity="0.22"/>
   <polygon id="umbra" fill="${C.obsidian}" fill-opacity="0.85"/>
   <line id="edge" stroke="${C.brass}" stroke-width="3" stroke-dasharray="10 8"/>
   <line x1="80" x2="1000" y1="${G}" y2="${G}" stroke="${C.ivory}" stroke-width="4"/>
   <line x1="${SX + B * S}" x2="${SX + B * S}" y1="${G - 4 * S}" y2="${G}" stroke="${C.ivory}" stroke-width="8"/>
   <text x="${SX + B * S}" y="${G - 4 * S - 20}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.ivory}">Backdrop</text>
   <line id="cast" stroke="${C.grey}" stroke-width="16"/>
   <text id="castT" font-family="Manrope" font-size="26" fill="${C.ivory}">Shadow</text>
   <g transform="translate(${SX},${G}) scale(${S * 0.8},${-S})" fill="${C.ivory}">${person}</g>
   <g id="sL"><circle r="60" fill="url(#glow)"/><circle r="17" fill="${C.brass}" stroke="${C.ivory}" stroke-width="4"/></g>
  </g>
  <text x="540" y="${G + 60}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Drawn to scale: presenter 1.75 m tall, backdrop 2 m behind</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagH"><span class="va-label">Light height</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Backdrop shadow</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const u = ramp(t, beats.fix.start + 0.2, beats.fix.start + 2.4);
  const h = lerp(P.low.h, P.high.h, u), d = lerp(P.low.d, P.high.d, u), k = (d + B) / d;
  const top = Math.max(0, h + (H - h) * k);                     // shadow height on the backdrop
  // front view: the shadow is the figure scaled by k about the light's position
  $s('shadow').setAttribute('transform', `translate(${FX + LX * F * (1 - k)},${G - h * (1 - k) * F}) scale(${k * F},${-k * F})`);
  const n = t - (beats.look.end - 3.05);
  $s('count').textContent = n >= 0 && n < 3 ? 3 - Math.floor(n) : '';
  $s('count').setAttribute('opacity', 1 - 0.7 * (Math.max(0, n) % 1));
  const on = ramp(t, beats.reveal.start + 0.2, beats.reveal.start + 0.9);
  $s('ring').setAttribute('opacity', on); $s('dim').setAttribute('opacity', on * (1 - Math.min(1, u * 5)));
  $s('floorL').setAttribute('opacity', u > 0 ? 0 : 1); if (u > 0) $s('ring').setAttribute('opacity', 0);
  const side = ramp(t, beats.why.start - 0.2, beats.why.start + 0.4) * (1 - ramp(t, beats.takeaway.start, beats.takeaway.start + 0.6));
  $s('side').setAttribute('opacity', Math.max(0, 2 * side - 1)); $s('front').setAttribute('opacity', Math.max(0, 1 - 2 * side));
  // side view
  const lx = SX - d * S, ly = G - h * S, wx = SX + B * S, hy = G - H * S;
  const floorX = h > H ? SX + H * d / (h - H) * S : Infinity;   // where the ray over the head meets the floor
  const hit = floorX < wx ? [floorX, G] : [wx, G - top * S];
  $s('beam').setAttribute('points', `${lx},${ly} ${wx},${G - 4 * S} ${wx},${G} ${lx},${G}`);
  $s('umbra').setAttribute('points', `${SX},${hy} ${hit} ${hit[1] < G ? `${wx},${G} ` : ''}${SX},${G}`);
  const e = { x1: lx, y1: ly, x2: hit[0], y2: hit[1] }; for (const q in e) $s('edge').setAttribute(q, e[q]);
  const wall = hit[1] < G - 1;
  const c = wall ? { x1: wx, x2: wx, y1: G, y2: hit[1] } : { x1: SX, x2: hit[0], y1: G + 6, y2: G + 6 };
  for (const q in c) $s('cast').setAttribute(q, c[q]);
  $s('castT').setAttribute('x', wall ? wx + 22 : SX + 40); $s('castT').setAttribute('y', wall ? (G + hit[1]) / 2 : G - 24);
  $s('sL').setAttribute('transform', `translate(${lx},${ly})`);
  $('tagH').style.opacity = on * end; $('tagS').style.opacity = on * end;
  $('tagH').querySelector('.val').textContent = h.toFixed(1) + ' m';
  $('tagH').querySelector('i').style.width = h / P.high.h * 100 + '%';
  $('tagS').querySelector('.val').textContent = top > 0.05 ? top.toFixed(1) + ' m' : 'None';
  $('tagS').querySelector('i').style.width = top / 4 * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
