// Keystone: a projector tilted up by β throws its picture onto a vertical screen.
// Ray for picture row v (v = ±tan α at the top and bottom edges), after the tilt, meets the
// screen plane at t = D/(cos β − v sin β); the row there is 2·tan φ·t wide. So the top edge is
// (1 + tan α tan β)/(1 − tan α tan β) times as wide as the bottom: α = 15°, β = 20° → 1.22.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, rad = d => d * Math.PI / 180;
const TA = Math.tan(rad(P.half_angle_deg)), TPHI = TA * 16 / 9;

const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const tilt = t => {
  let b = 0;
  b = lerp(b, P.tilt_deg, ease(t, wordAt(beats.rays, /^tilt/, beats.rays.start + 2), wordAt(beats.rays, /^tilt/, beats.rays.start + 2) + 1.4));
  b = lerp(b, 0, ease(t, wordAt(beats.takeaway, /^straight/, beats.takeaway.start + 0.6), wordAt(beats.takeaway, /^straight/, beats.takeaway.start + 0.6) + 1.4));
  return b;
};
// rows in screen units (D = 1): returns {y, half-width} for v
const row = (v, b) => { const tt = 1 / (Math.cos(rad(b)) - v * Math.sin(rad(b))); return { y: (v * Math.cos(rad(b)) + Math.sin(rad(b))) * tt, w: TPHI * tt }; };

// side view
const PX = 320, PY = 830, D = 500, SX = PX + D;
// front view
const FX = 540, FY = 1190, FS = 480;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text x="540" y="430" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">FROM THE SIDE</text>
  <line x1="${SX}" x2="${SX}" y1="450" y2="${PY + 170}" stroke="${C.ivory}" stroke-width="6"/>
  <text x="${SX + 20}" y="${PY + 160}" font-family="Manrope" font-size="22" fill="${C.grey}">Screen</text>
  <polygon id="cone" fill="${C.brass}" fill-opacity="0.18" stroke="${C.brass}" stroke-width="2"/>
  <line id="axis" stroke="${C.ivory}" stroke-opacity="0.4" stroke-dasharray="6 8"/>
  <g id="proj"><rect x="-60" y="-26" width="80" height="52" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle cx="20" cy="0" r="14" fill="${C.ivory}"/></g>
  <text x="${PX}" y="${PY + 70}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Projector</text>
  <text x="540" y="${FY - 230}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">THE PICTURE ON THE SCREEN</text>
  <polygon id="img" fill="${C.ivory}" fill-opacity="0.1" stroke="${C.ivory}" stroke-width="3"/>
  <rect id="fix" fill="none" stroke="${C.brass}" stroke-width="3" stroke-dasharray="10 8"/>
  <text id="fixT" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.brass}">Corrected picture</text>
  <text x="540" y="${FY + 230}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Example lens: 15° either side of centre, 16:9 picture</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagB"><span class="va-label">Tilt</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagW"><span class="va-label"></span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const b = tilt(t);
  const yTop = PY - D * Math.tan(rad(b) + Math.atan(TA)), yBot = PY - D * Math.tan(rad(b) - Math.atan(TA));
  $s('cone').setAttribute('points', `${PX + 20},${PY} ${SX},${yTop} ${SX},${yBot}`);
  $s('axis').setAttribute('x1', PX + 20); $s('axis').setAttribute('y1', PY);
  $s('axis').setAttribute('x2', SX); $s('axis').setAttribute('y2', PY - D * Math.tan(rad(b)));
  $s('proj').setAttribute('transform', `translate(${PX},${PY}) rotate(${-b})`);
  const top = row(TA, b), bot = row(-TA, b), mid = (top.y + bot.y) / 2;
  const Y = y => FY - (y - mid) * FS;
  $s('img').setAttribute('points', `${FX - top.w * FS},${Y(top.y)} ${FX + top.w * FS},${Y(top.y)} ${FX + bot.w * FS},${Y(bot.y)} ${FX - bot.w * FS},${Y(bot.y)}`);
  const fixOn = ramp(t, beats.fix.start + 0.3, beats.fix.start + 0.8) * (1 - ramp(t, beats.takeaway.start, beats.takeaway.start + 0.4));
  const fr = $s('fix');
  fr.setAttribute('x', FX - bot.w * FS); fr.setAttribute('width', 2 * bot.w * FS);
  fr.setAttribute('y', Y(top.y)); fr.setAttribute('height', Y(bot.y) - Y(top.y)); fr.setAttribute('opacity', fixOn);
  $s('fixT').setAttribute('x', FX); $s('fixT').setAttribute('y', FY + 8); $s('fixT').setAttribute('opacity', fixOn);
  const ratio = top.w / bot.w;
  const show = ramp(t, beats.rays.start, beats.rays.start + 0.6) * end;
  $('tagB').style.opacity = show; $('tagW').style.opacity = show;
  $('tagB').querySelector('.val').textContent = Math.round(b) + '°';
  $('tagB').querySelector('i').style.width = b / P.tilt_deg * 100 + '%';
  const fixing = fixOn > 0.5;
  $('tagW').querySelector('.va-label').textContent = fixing ? 'Top row of pixels used' : 'Top edge wider by';
  $('tagW').querySelector('.val').textContent = fixing ? Math.round(100 / ratio) + '%' : '+' + Math.round((ratio - 1) * 100) + '%';
  $('tagW').querySelector('i').style.width = (fixing ? 100 / ratio : (ratio - 1) / 0.25 * 100) + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
