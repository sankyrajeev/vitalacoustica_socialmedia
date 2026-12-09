// A raised speaker seen from the side. Its pattern is modelled as power ∝ cos^n(off-axis angle),
// with n chosen so the level is 6 dB down at the spec's angle. Rays are traced in metres to the
// floor, ceiling, back wall or the audience's ear height; the wall rays get one mirror bounce.
// "Sound aimed at people" is the share of the pattern's power (vertical plane) whose direction
// lands on the audience between the front and back rows.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, H = P.speaker_height_m, E = P.ear_height_m, SX = 0.6;
const N = Math.log(10 ** (-6 / 20) * 10 ** (-6 / 20)) / Math.log(Math.cos(P.minus6_at_deg * Math.PI / 180)); // power exponent
const pw = a => Math.abs(a) >= 90 ? 0 : Math.cos(a * Math.PI / 180) ** N;
const DEG = Math.PI / 180;
const target = Math.atan((H - E) / (P.back_row_m - SX)) / DEG;
const a0 = Math.atan((H - E) / (P.back_row_m - SX)) / DEG, a1 = Math.atan((H - E) / (P.front_row_m - SX)) / DEG;
const share = tilt => { let tot = 0, aud = 0; for (let a = -89.95; a < 90; a += 0.1) { const w = pw(a); tot += w; const d = tilt + a; if (d >= a0 && d <= a1) aud += w; } return aud / tot; };

const tTilt = beats.tilt.start;
const tilt = t => target * ramp(t, tTilt + 0.3, tTilt + 2.6);

const FL = 1200, SC = 70, X0 = 100, SXp = 31.4;
const px = x => X0 + x * SXp, py = y => FL - y * SC;
const stage = document.getElementById('stage');
let heads = '';
for (let x = P.front_row_m; x <= P.back_row_m; x += 1.1) heads += `<circle cx="${px(x)}" cy="${py(1.55)}" r="9" fill="${C.grey}"/><line x1="${px(x)}" x2="${px(x)}" y1="${py(1.4)}" y2="${py(0.1)}" stroke="${C.grey}" stroke-width="7" stroke-linecap="round"/>`;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${px(0)}" y="${py(P.ceiling_m)}" width="${px(P.back_wall_m) - px(0)}" height="${P.ceiling_m * SC}" fill="${C.charcoal}" fill-opacity="0.45"/>
  <g id="rays"></g>
  <g id="echo"></g>
  ${heads}
  <line x1="${px(0)}" x2="${px(P.back_wall_m)}" y1="${py(0)}" y2="${py(0)}" stroke="${C.grey}" stroke-width="4"/>
  <line x1="${px(0)}" x2="${px(P.back_wall_m)}" y1="${py(P.ceiling_m)}" y2="${py(P.ceiling_m)}" stroke="${C.grey}" stroke-width="4"/>
  <line id="bw" x1="${px(P.back_wall_m)}" x2="${px(P.back_wall_m)}" y1="${py(0)}" y2="${py(P.ceiling_m)}" stroke="${C.grey}" stroke-width="8"/>
  <line x1="${px(SX)}" x2="${px(SX)}" y1="${py(0)}" y2="${py(H)}" stroke="${C.grey}" stroke-width="5"/>
  <g id="spk"><rect x="-22" y="-34" width="44" height="68" rx="6" fill="${C.obsidian}" stroke="${C.ivory}" stroke-width="4"/><circle cx="10" cy="0" r="14" fill="none" stroke="${C.brass}" stroke-width="4"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

function trace(x, y, dx, dy) {          // world ray → first hit among floor, ceiling, back wall, front wall
  let best = 1e9, what = '';
  if (dy < 0) { const s = (0 - y) / dy; if (s < best) { best = s; what = 'floor'; } }
  if (dy > 0) { const s = (P.ceiling_m - y) / dy; if (s < best) { best = s; what = 'ceil'; } }
  if (dx > 0) { const s = (P.back_wall_m - x) / dx; if (s < best) { best = s; what = 'wall'; } }
  if (dx < 0) { const s = (0 - x) / dx; if (s < best) { best = s; what = 'front'; } }
  return { s: best, what };
}

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagT"><span class="va-label">Tilt down</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Sound aimed at people</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Speaker, 5 m up</div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Back wall</div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px">Audience, 3 to 25 m away</div>
  <div class="va-note va-label" id="nM" style="text-align:center;border-left:none;padding:6px 10px">Model speaker: 6 dB quieter at 40° off its axis</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const tl = tilt(t);
  const beamOn = ramp(t, beats.beam.start, beats.beam.start + 0.8);
  const echoOn = ramp(t, wordAt(beats.flat, /^bounces/i) - 0.2, wordAt(beats.flat, /^bounces/i) + 0.6);
  let rays = '', echo = '';
  for (let a = -78; a <= 78; a += 3) {
    const w = pw(a); if (w < 0.02) continue;
    const d = (tl + a) * DEG, dx = Math.cos(d), dy = -Math.sin(d);
    let { s, what } = trace(SX, H, dx, dy);
    let hitAud = false;
    if (dy < 0) { const sE = (E - H) / dy, xE = SX + sE * dx; if (xE >= P.front_row_m && xE <= P.back_row_m && sE < s) { s = sE; hitAud = true; } }
    const ex = SX + s * dx, ey = H + s * dy;
    const op = (0.12 + 0.75 * w) * beamOn;
    rays += `<line x1="${px(SX)}" y1="${py(H)}" x2="${px(ex).toFixed(1)}" y2="${py(ey).toFixed(1)}" stroke="${hitAud ? C.brass : C.ivory}" stroke-opacity="${(hitAud ? op : op * 0.55).toFixed(3)}" stroke-width="${(2 + 4 * w).toFixed(1)}"/>`;
    if (what === 'wall' && !hitAud) {
      const r = trace(ex - 1e-6, ey, -dx, dy), fx = ex - r.s * 0.55 * dx, fy = ey + r.s * 0.55 * dy;
      echo += `<line x1="${px(ex).toFixed(1)}" y1="${py(ey).toFixed(1)}" x2="${px(fx).toFixed(1)}" y2="${py(fy).toFixed(1)}" stroke="${C.ivory}" stroke-opacity="${(Math.min(1, op * 1.1) * echoOn).toFixed(3)}" stroke-width="${(2 + 3 * w).toFixed(1)}" stroke-dasharray="10 10"/>`;
    }
  }
  $s('rays').innerHTML = rays; $s('echo').innerHTML = echo;
  const sa = Math.atan2(SC * Math.sin(tl * DEG), SXp * Math.cos(tl * DEG)) / DEG;
  $s('spk').setAttribute('transform', `translate(${px(SX)} ${py(H)}) rotate(${sa})`);

  const show = ramp(t, beats.beam.start, beats.beam.start + 0.6) * end;
  const sh = share(tl);
  $('tagT').style.opacity = show; $('tagS').style.opacity = show;
  $('tagT').querySelector('.val').textContent = `${tl.toFixed(0)}°`;
  $('tagT').querySelector('i').style.width = clamp(tl / 15) * 100 + '%';
  $('tagS').querySelector('.val').textContent = `${Math.round(sh * 100)}%`;
  $('tagS').querySelector('i').style.width = sh * 100 + '%';
  at($('nS'), px(SX) + 20, py(P.ceiling_m) - 40, 'translate(0, -50%)');
  at($('nW'), px(P.back_wall_m) - 10, py(P.ceiling_m) - 40, 'translate(-100%, -50%)');
  at($('nA'), (px(P.front_row_m) + px(P.back_row_m)) / 2, py(0) + 44);
  at($('nM'), 540, py(0) + 110);
  for (const k of ['nS', 'nW', 'nA', 'nM']) $(k).style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
