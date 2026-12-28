// Beam width against height, both to the same scale. Laser: 5 mm + 1 mrad × h → 10.5 cm at 100 m.
// Spotlight: 2·h·tan(2.5°) → 8.73 m at 100 m. Area ratio ≈ (8.73 / 0.105)² ≈ 6,900.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const laser = h => P.laser_start_mm / 1000 + h * P.laser_mrad / 1000;
const spot = h => 2 * h * Math.tan(P.spot_deg / 2 * Math.PI / 180);
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const G = 1240, M = 7.6, LX = 380, SX = 720;                 // 7.6 px per metre
const D = P.distance_m, R = 300, PXM = R / (spot(D) / 2);     // end-on view scale

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <g id="side">
   ${[0, 25, 50, 75, 100].map(h => `<line x1="190" x2="930" y1="${G - h * M}" y2="${G - h * M}" stroke="${C.ivory}" stroke-opacity="${h ? 0.1 : 0.7}" stroke-width="${h ? 2 : 4}"/><text x="172" y="${G - h * M + 8}" text-anchor="end" font-family="Manrope" font-size="24" fill="${C.grey}">${h} m</text>`).join('')}
   <polygon id="spot" fill="${C.ivory}" fill-opacity="0.5"/>
   <polygon id="laser" fill="${C.brass}" stroke="${C.brass}" stroke-width="2.5"/>
   <rect x="${LX - 26}" y="${G - 14}" width="52" height="28" rx="5" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3"/>
   <rect x="${SX - 26}" y="${G - 14}" width="52" height="28" rx="5" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
   <text x="${LX}" y="${G + 50}" text-anchor="middle" font-family="Manrope" font-size="28" fill="${C.brass}">Laser</text>
   <text x="${SX}" y="${G + 50}" text-anchor="middle" font-family="Manrope" font-size="28" fill="${C.ivory}">Spotlight</text>
   <g id="ang"><text x="${LX + 36}" y="${G - 100}" font-family="Instrument Serif" font-size="58" fill="${C.brass}">0.06°</text><text x="${LX + 36}" y="${G - 64}" font-family="Manrope" font-size="24" fill="${C.grey}">of spread</text>
    <text x="${SX + 60}" y="${G - 100}" font-family="Instrument Serif" font-size="58" fill="${C.ivory}">5°</text><text x="${SX + 60}" y="${G - 64}" font-family="Manrope" font-size="24" fill="${C.grey}">of spread</text></g>
  </g>
  <g id="end">
   <text x="540" y="490" text-anchor="middle" font-family="Manrope" font-size="22" letter-spacing="3" fill="${C.grey}">BOTH BEAMS SEEN END ON, 100 M AWAY</text>
   <circle cx="540" cy="830" r="${R}" fill="${C.ivory}" fill-opacity="0.85"/>
   <text x="540" y="850" text-anchor="middle" font-family="Instrument Serif" font-size="76" fill="${C.charcoal}">Spotlight</text>
   <circle cx="540" cy="1215" r="${laser(D) / 2 * PXM}" fill="${C.brass}"/>
   <circle id="ring" cx="540" cy="1215" r="26" fill="none" stroke="${C.brass}" stroke-width="2"/>
   <text x="590" y="1225" font-family="Instrument Serif" font-size="54" fill="${C.brass}">Laser</text>
  </g>
  <text x="540" y="1352" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">Same scale. Examples: 1 milliradian laser, 5 degree spotlight</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagL"><span class="va-label">Laser width</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Spotlight width</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const poly = (x, w0, w1, h) => `${x - w0 / 2},${G} ${x + w0 / 2},${G} ${x + w1 / 2},${G - h * M} ${x - w1 / 2},${G - h * M}`;

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const hl = D * ease(t, beats.hook.end - 0.3, beats.hook.end + 1.2);
  const hs = D * ease(t, beats.race.start + 1.2, wordAt(beats.race, /^nine/, beats.race.end - 1.5));
  $s('laser').setAttribute('points', poly(LX, laser(0) * M, laser(hl) * M, hl));
  $s('spot').setAttribute('points', poly(SX, 0, spot(hs) * M, hs));
  $s('ang').setAttribute('opacity', ramp(t, beats.why.start + 0.6, beats.why.start + 1.2));
  // end-on view for the area beat, back to the sky for the takeaway
  const e = ease(t, beats.area.start - 0.2, beats.area.start + 0.5) * (1 - ease(t, beats.takeaway.start, beats.takeaway.start + 0.7));
  $s('side').setAttribute('opacity', clamp(1 - 2 * e)); $s('end').setAttribute('opacity', clamp(2 * e - 1));
  $('tagL').style.opacity = ramp(t, beats.race.start, beats.race.start + 0.5) * end;
  $('tagS').style.opacity = ramp(t, beats.race.start + 1.2, beats.race.start + 1.7) * end;
  $('tagL').querySelector('.val').textContent = Math.floor(laser(hl) * 100) + ' cm';
  $('tagL').querySelector('i').style.width = Math.max(1.2, laser(hl) / spot(D) * 100) + '%';
  $('tagS').querySelector('.val').textContent = spot(hs).toFixed(1) + ' m';
  $('tagS').querySelector('i').style.width = spot(hs) / spot(D) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
