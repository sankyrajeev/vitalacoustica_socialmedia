// Interaural time difference, Woodworth's spherical-head model: Δt = (r/c)·(θ + sin θ),
// θ = angle of the source from straight ahead. r = 8.75 cm, c = 343 m/s:
// 90° → 656 µs (about two-thirds of a millisecond); 1° → 8.9 µs.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const itd = deg => P.head_radius_m / P.c * (deg * Math.PI / 180 + Math.sin(deg * Math.PI / 180)) * 1e6;   // µs

const HX = 540, HY = 850, HR = 110, SR = 280;
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const angle = t => {
  let a = 0;
  a = lerp(a, 90, ease(t, beats.ears.start + 0.5, wordAt(beats.ears, /^first/, beats.ears.end - 0.5)));
  a = lerp(a, 0, ease(t, beats.small.start, beats.small.start + 1.2));
  a = lerp(a, 1, ease(t, wordAt(beats.small, /^one/, beats.small.start + 2), wordAt(beats.small, /^one/, beats.small.start + 2) + 0.3));
  a = lerp(a, 60, ease(t, beats.takeaway.start + 0.3, beats.takeaway.end - 0.5));
  return a;
};
const G = { x0: 170, x1: 930, base: 1330, h: 170 };
const gx = d => G.x0 + (G.x1 - G.x0) * d / 90, gy = us => G.base - G.h * us / 700;
let curve = ''; for (let d = 0; d <= 90; d += 1) curve += (d ? 'L' : 'M') + gx(d).toFixed(1) + ',' + gy(itd(d)).toFixed(1);

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text x="540" y="${HY - SR - 40}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">A HEAD SEEN FROM ABOVE, FACING UP</text>
  <path d="M${HX - SR},${HY} A${SR},${SR} 0 0 1 ${HX + SR},${HY}" fill="none" stroke="${C.ivory}" stroke-opacity="0.12" stroke-dasharray="4 8"/>
  <g id="waves"></g>
  <circle cx="${HX}" cy="${HY}" r="${HR}" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <path d="M${HX - 16},${HY - HR + 4} L${HX},${HY - HR - 22} L${HX + 16},${HY - HR + 4}" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <ellipse id="eL" cx="${HX - HR}" cy="${HY}" rx="10" ry="24" fill="${C.ivory}"/>
  <ellipse id="eR" cx="${HX + HR}" cy="${HY}" rx="10" ry="24" fill="${C.ivory}"/>
  <text x="${HX - HR - 24}" y="${HY + 60}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">Far ear</text>
  <text x="${HX + HR + 24}" y="${HY + 60}" font-family="Manrope" font-size="22" fill="${C.grey}">Near ear</text>
  <circle id="src" r="16" fill="${C.brass}"/>
  <g id="graph">
   <text x="540" y="${G.base - G.h - 40}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">GAP BETWEEN THE EARS, BY DIRECTION</text>
   <line x1="${G.x0}" x2="${G.x1}" y1="${G.base}" y2="${G.base}" stroke="${C.ivory}" stroke-opacity="0.3"/>
   ${[0, 30, 60, 90].map(d => `<text x="${gx(d)}" y="${G.base + 34}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${d}°</text>`).join('')}
   ${[0, 0.25, 0.5].map(ms => `<text x="${G.x0 - 14}" y="${gy(ms * 1000) + 7}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.grey}">${ms} ms</text><line x1="${G.x0}" x2="${G.x1}" y1="${gy(ms * 1000)}" y2="${gy(ms * 1000)}" stroke="${C.ivory}" stroke-opacity="0.08"/>`).join('')}
   <path d="${curve}" fill="none" stroke="${C.brass}" stroke-width="4"/>
   <circle id="dot" r="10" fill="${C.ivory}"/>
  </g>
  <text x="540" y="${G.base + 76}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Round-head model, 17.5 cm across, sound at 343 m/s</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Direction</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagT"><span class="va-label">Far ear later by</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const a = angle(t), r = a * Math.PI / 180;
  const sx = HX + SR * Math.sin(r), sy = HY - SR * Math.cos(r);
  $s('src').setAttribute('cx', sx); $s('src').setAttribute('cy', sy);
  // straight wavefronts travelling from the source towards the head (illustrative spacing)
  let w = '';
  const ux = -Math.sin(r), uy = Math.cos(r), px = -uy, py = ux;
  for (let k = 0; k < 4; k++) {
    const d = ((t * 90 + k * 75) % 300);
    const cx = sx + ux * d, cy = sy + uy * d, L = 150;
    w += `<line x1="${cx - px * L}" y1="${cy - py * L}" x2="${cx + px * L}" y2="${cy + py * L}" stroke="${C.brass}" stroke-width="3" stroke-opacity="${(0.55 * (1 - d / 300)).toFixed(2)}"/>`;
  }
  $s('waves').innerHTML = w;
  $s('waves').setAttribute('opacity', ramp(t, beats.ears.start, beats.ears.start + 0.6));
  const us = itd(a);
  $s('graph').setAttribute('opacity', ramp(t, beats.gap.start - 0.5, beats.gap.start));
  $s('dot').setAttribute('cx', gx(a)); $s('dot').setAttribute('cy', gy(us));
  const show = ramp(t, beats.ears.start, beats.ears.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagT').style.opacity = show;
  $('tagA').querySelector('.val').textContent = a < 0.5 ? 'Ahead' : (a < 9.95 ? a.toFixed(1) : Math.round(a)) + '° right';
  $('tagA').querySelector('i').style.width = a / 90 * 100 + '%';
  $('tagT').querySelector('.val').textContent = us >= 100 ? (us / 1000).toFixed(2) + ' ms' : Math.round(us) + ' µs';
  $('tagT').querySelector('i').style.width = us / 656 * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
