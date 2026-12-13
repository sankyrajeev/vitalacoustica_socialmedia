// Zoom as one equivalent thin lens with the light source in its focal plane.
// Every ray from a source point leaves the lens parallel, at slope −y/f, so the full beam
// angle is 2·atan((d/2)/f): 30 mm at 42.5 mm → 38.9°, at 85 mm → 20.0°, at 170 mm → 10.1°.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const SC = 2.5, SX = 130, AX = 840, H = 95, XE = 1000, HD = P.source_mm / 2;
const angle = f => 2 * Math.atan(HD / f) * 180 / Math.PI;

const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const focal = t => {
  let f = P.f_wide;
  const i = beats.inside, ph = clamp((t - i.start - 0.3) / (i.end - i.start - 0.3));
  f += (80 - P.f_wide) * Math.sin(Math.PI * ph) ** 2;
  const d = wordAt(beats.rule, /^double/, beats.rule.start + 3);
  f = lerp(f, P.f_double, ease(t, d, d + 1.0));
  const w = wordAt(beats.takeaway, /^wash/, beats.takeaway.start + 1), p = wordAt(beats.takeaway, /^pick/, beats.takeaway.start + 3);
  f = lerp(f, P.f_wide, ease(t, w - 0.6, w + 0.4));
  f = lerp(f, P.f_narrow, ease(t, p - 0.3, p + 0.9));
  return f;
};

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <line x1="${SX}" x2="${XE}" y1="${AX}" y2="${AX}" stroke="${C.ivory}" stroke-opacity="0.15" stroke-dasharray="4 8"/>
  <polygon id="beam" fill="${C.brass}" fill-opacity="0.16"/>
  <g id="raysIn"></g><g id="raysOut"></g>
  <rect x="${SX - 7}" y="${AX - HD * SC}" width="14" height="${2 * HD * SC}" fill="${C.ivory}"/>
  <text x="${SX - 7}" y="${AX - H - 30}" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LIGHT SOURCE</text>
  <ellipse id="lens" cy="${AX}" rx="14" ry="${H}" fill="${C.ivory}" fill-opacity="0.12" stroke="${C.ivory}" stroke-width="3"/>
  <line x1="${SX + 90}" x2="${SX + 450}" y1="${AX + H + 40}" y2="${AX + H + 40}" stroke="${C.grey}" stroke-width="4" stroke-linecap="round"/>
  <rect id="car" y="${AX + H + 32}" width="40" height="16" rx="3" fill="${C.ivory}"/>
  <text x="${SX + 450}" y="${AX + H + 80}" text-anchor="end" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LENS TRACK</text>
  <g id="fb">
   <line id="fbL" y1="${AX + H + 120}" y2="${AX + H + 120}" x1="${SX}" stroke="${C.brass}" stroke-width="2"/>
   <line x1="${SX}" x2="${SX}" y1="${AX + H + 110}" y2="${AX + H + 130}" stroke="${C.brass}" stroke-width="2"/>
   <line id="fbR" y1="${AX + H + 110}" y2="${AX + H + 130}" stroke="${C.brass}" stroke-width="2"/>
   <text id="fbT" y="${AX + H + 160}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.brass}">Focal length</text>
  </g>
  <text id="nB" x="540" y="1330" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Example: 30 mm source · the lenses drawn as one equivalent lens</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Focal length</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagA"><span class="va-label">Beam angle</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = focal(t), fp = f * SC, LX = SX + fp, k = HD / f;          // k = exit slope for an edge point
  $s('lens').setAttribute('cx', LX);
  $s('car').setAttribute('x', LX - 20);
  const top = AX - H - (XE - LX) * k, bot = AX + H + (XE - LX) * k;
  $s('beam').setAttribute('points', `${LX},${AX - H} ${XE},${top} ${XE},${bot} ${LX},${AX + H}`);
  let rin = '', rout = '';
  for (const ys of [-HD * SC, 0, HD * SC]) for (const yl of [-H, 0, H]) {
    rin += `<line x1="${SX}" y1="${AX + ys}" x2="${LX}" y2="${AX + yl}" stroke="${C.ivory}" stroke-opacity="0.22" stroke-width="1.5"/>`;
    const sl = -ys / fp;
    rout += `<line x1="${LX}" y1="${AX + yl}" x2="${XE}" y2="${AX + yl + sl * (XE - LX)}" stroke="${ys === 0 ? C.ivory : C.brass}" stroke-opacity="${ys === 0 ? 0.25 : 0.6}" stroke-width="1.5"/>`;
  }
  $s('raysIn').innerHTML = rin; $s('raysOut').innerHTML = rout;
  $s('fbL').setAttribute('x2', LX); $s('fbR').setAttribute('x1', LX); $s('fbR').setAttribute('x2', LX);
  $s('fbT').setAttribute('x', (SX + LX) / 2);
  $s('fb').setAttribute('opacity', ramp(t, beats.focal.start + 1.5, beats.focal.start + 2.1));
  const show = ramp(t, beats.inside.start, beats.inside.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagA').style.opacity = show;
  $('tagF').querySelector('.val').textContent = (Math.abs(f - Math.round(f)) < 0.05 ? Math.round(f) : f.toFixed(1)) + ' mm';
  $('tagF').querySelector('i').style.width = clamp(f / P.f_narrow) * 100 + '%';
  $('tagA').querySelector('.val').textContent = Math.round(angle(f)) + '°';
  $('tagA').querySelector('i').style.width = clamp(angle(f) / 40) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
