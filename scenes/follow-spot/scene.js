// A follow spot, seen from above. The fixture is 30 m from the stage with a 5° beam; the
// pool on stage is 2·d·tan(2.5°) wide. A performer walks across at 1.2 m/s; the spot's
// pan rate is the time derivative of atan(x / d).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, D = P.throw_m, HB = P.beam_deg / 2 * Math.PI / 180;
const POOL = 2 * D * Math.tan(HB);
const tWalk = wordAt(beats.track, /^walks/i) - 0.4, TW = P.walk_m / P.walk_speed_mps;
const px = t => -P.walk_m / 2 + P.walk_speed_mps * clamp(t - tWalk, 0, TW) - (t > beats.takeaway.start ? 0 : 0);
const rate = t => { const x = px(t), v = (t > tWalk && t < tWalk + TW) ? P.walk_speed_mps : 0; return v * D / (D * D + x * x) * 180 / Math.PI; };

const S = 22, SX = 540, SY = 1290, STY = SY - D * S;            // spot position; stage line
const sx = x => SX + x * S;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${sx(-8)}" y="${STY - 6 * S}" width="${16 * S}" height="${6 * S + 20}" rx="8" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="2"/>
  <polygon id="beam" fill="${C.ivory}" fill-opacity="0.12"/>
  <ellipse id="pool" fill="${C.ivory}" fill-opacity="0.55"/>
  <g id="perf"><circle r="10" fill="${C.ivory}"/></g>
  <g transform="translate(${SX} ${SY})"><rect id="body" x="-16" y="-30" width="32" height="54" rx="6" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3"/><circle cy="40" r="11" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/></g>
  <line x1="${SX + 120}" y1="${STY}" x2="${SX + 120}" y2="${SY}" stroke="${C.grey}" stroke-width="2" stroke-dasharray="6 8"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagP"><span class="va-label">Circle on stage</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label">Spot turning</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nSt" style="text-align:center;border-left:none;padding:6px 10px">Stage</div>
  <div class="va-note va-label" id="nSp" style="text-align:center;border-left:none;padding:6px 10px">Follow spot and operator</div>
  <div class="va-note va-label" id="nD" style="text-align:center;border-left:none;padding:6px 10px">30 m</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const on = ramp(t, beats.spot.start + 0.5, beats.spot.start + 1.2);
  const x = px(t), a = Math.atan2(x, D);
  const l = Math.tan(a - HB) * D, r = Math.tan(a + HB) * D;
  $s('beam').setAttribute('points', `${SX},${SY - 30} ${sx(l)},${STY} ${sx(r)},${STY}`); $s('beam').setAttribute('opacity', on);
  $s('pool').setAttribute('cx', sx(x)); $s('pool').setAttribute('cy', STY - 2 * S); $s('pool').setAttribute('rx', (r - l) / 2 * S); $s('pool').setAttribute('ry', (r - l) / 2 * S * 0.55); $s('pool').setAttribute('opacity', on);
  $s('perf').setAttribute('transform', `translate(${sx(x)} ${STY - 2 * S})`);
  $s('body').setAttribute('transform', `rotate(${a * 180 / Math.PI})`);
  const show = ramp(t, beats.narrow.start, beats.narrow.start + 0.6) * end;
  $('tagP').style.opacity = show; $('tagR').style.opacity = ramp(t, beats.track.start, beats.track.start + 0.6) * end;
  $('tagP').querySelector('.val').textContent = `${POOL.toFixed(1)} m`; $('tagP').querySelector('i').style.width = POOL / 16 * 100 + '%';
  const rr = rate(t);
  $('tagR').querySelector('.val').textContent = rr < 0.05 ? 'Still' : `${rr.toFixed(1)}° a second`; $('tagR').querySelector('i').style.width = clamp(rr / 5) * 100 + '%';
  at($('nSt'), sx(-6.6), STY - 6 * S + 22); at($('nSp'), SX, SY + 90); at($('nD'), SX + 160, (STY + SY) / 2);
  for (const id of ['nSt', 'nSp', 'nD']) $(id).style.opacity = ramp(t, beats.spot.start, beats.spot.start + 0.6) * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
