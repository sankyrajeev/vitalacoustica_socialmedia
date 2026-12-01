// A wall reflection, seen from above. The reflected path is found with the image-source method
// (mirror the speaker in the wall); equal angles in and out follow from it. The delay of the
// reflection is the extra path length ÷ c.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, W = P.wall_x_m, Sp = P.speaker, Li = P.listener, c = P.speed_of_sound;
const IM = [2 * W - Sp[0], Sp[1]];
const u = (W - Li[0]) / (IM[0] - Li[0]), HIT = [W, Li[1] + (IM[1] - Li[1]) * u];
const dDir = Math.hypot(Li[0] - Sp[0], Li[1] - Sp[1]), dRef = Math.hypot(HIT[0] - Sp[0], HIT[1] - Sp[1]) + Math.hypot(Li[0] - HIT[0], Li[1] - HIT[1]);
const DELAY = (dRef - dDir) / c * 1000;

const S = 80, X0 = 120, Y0 = 470;
const sx = x => X0 + x * S, sy = y => Y0 + y * S;
const tAbs = wordAt(beats.absorb, /^drapes/i);
const drape = t => ramp(t, tAbs, tAbs + 1.2);
const tStart = beats.mirror.start + 0.3, CYC = 4, VIS = 4.6;    // m per second of video
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${sx(0)}" y="${sy(0.5)}" width="${W * S}" height="${10 * S}" fill="${C.charcoal}" fill-opacity="0.35"/>
  <rect x="${sx(W)}" y="${sy(0.5)}" width="14" height="${10 * S}" fill="${C.ivory}"/>
  <path id="drape" fill="none" stroke="${C.brass}" stroke-width="16" stroke-linejoin="round"/>
  <line x1="${sx(Sp[0])}" y1="${sy(Sp[1])}" x2="${sx(Li[0])}" y2="${sy(Li[1])}" stroke="${C.ivory}" stroke-width="3" stroke-opacity="0.5"/>
  <polyline id="rp" points="${sx(Sp[0])},${sy(Sp[1])} ${sx(HIT[0])},${sy(HIT[1])} ${sx(Li[0])},${sy(Li[1])}" fill="none" stroke="${C.brass}" stroke-width="3" stroke-dasharray="10 8"/>
  <line x1="${sx(W) - 70}" y1="${sy(HIT[1])}" x2="${sx(W)}" y2="${sy(HIT[1])}" stroke="${C.grey}" stroke-width="2" stroke-dasharray="4 6"/>
  <circle id="pD" r="13" fill="${C.ivory}"/><circle id="pR" r="13" fill="${C.brass}"/>
  <g transform="translate(${sx(Sp[0])} ${sy(Sp[1])})"><rect x="-26" y="-34" width="52" height="68" rx="8" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="3"/><circle cy="8" r="15" fill="none" stroke="${C.brass}" stroke-width="3"/></g>
  <g transform="translate(${sx(Li[0])} ${sy(Li[1])})"><circle id="ring" r="34" fill="none" stroke="${C.ivory}" stroke-width="3"/><circle r="20" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="5" fill="${C.ivory}"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
let dp = `M ${sx(W) - 10} ${sy(0.5)} `; for (let i = 1; i <= 40; i++) dp += `L ${sx(W) - 10 - (i % 2 ? 12 : 0)} ${sy(0.5 + i * 10 / 40)} `;
$s('drape').setAttribute('d', dp);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Reflection arrives</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Sent back by the wall</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Hard wall</div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Speaker</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">You</div>
  <div class="va-note va-label" id="nDir" style="text-align:center;border-left:none;padding:6px 10px">Direct, ${dDir.toFixed(1)} m</div>
  <div class="va-note va-label" id="nRef" style="text-align:center;border-left:none;padding:6px 10px">Reflected, ${dRef.toFixed(1)} m</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };
const along = (pts, d) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L) return [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]; d -= L; } return null; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const dr = drape(t), refl = lerp(1, 0.3, dr);
  $s('drape').setAttribute('opacity', dr); $s('rp').setAttribute('opacity', refl);
  const tc = t < tStart ? -1 : (t - tStart) % CYC, d = tc * VIS;
  const pd = tc >= 0 ? along([Sp, Li], d) : null, pr = tc >= 0 ? along([Sp, HIT, Li], d) : null;
  $s('pD').setAttribute('opacity', pd ? 1 : 0); if (pd) { $s('pD').setAttribute('cx', sx(pd[0])); $s('pD').setAttribute('cy', sy(pd[1])); }
  $s('pR').setAttribute('opacity', pr ? refl : 0); if (pr) { $s('pR').setAttribute('cx', sx(pr[0])); $s('pR').setAttribute('cy', sy(pr[1])); }
  const hitD = Math.abs(d - dDir) < 0.6, hitR = Math.abs(d - dRef) < 0.6;
  $s('ring').setAttribute('opacity', hitD ? 1 : hitR ? refl : 0); $s('ring').setAttribute('stroke', hitR ? C.brass : C.ivory);
  const show = ramp(t, beats.mirror.start, beats.mirror.start + 0.6) * end;
  $('tagD').style.opacity = ramp(t, beats.late.start, beats.late.start + 0.6) * end; $('tagS').style.opacity = show;
  $('tagD').querySelector('.val').textContent = `${Math.round(DELAY)} ms later`; $('tagD').querySelector('i').style.width = clamp(DELAY / 50) * 100 + '%';
  $('tagS').querySelector('.val').textContent = dr > 0.5 ? 'Much less' : 'Nearly all'; $('tagS').querySelector('i').style.width = refl * 100 + '%';
  $('nW').innerHTML = dr > 0.5 ? '<b>Heavy drapes</b>' : 'Hard wall';
  at($('nW'), sx(W) - 10, sy(0.5) - 30); at($('nS'), sx(Sp[0]), sy(Sp[1]) - 64); at($('nL'), sx(Li[0]), sy(Li[1]) + 64);
  at($('nDir'), sx(Sp[0]) - 6, sy((Sp[1] + Li[1]) / 2), 'translate(-50%, -50%) rotate(-90deg)');
  at($('nRef'), sx((Sp[0] + HIT[0]) / 2) + 40, sy((Sp[1] + HIT[1]) / 2) - 30);
  for (const id of ['nW', 'nS', 'nL', 'nDir', 'nRef']) $(id).style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
