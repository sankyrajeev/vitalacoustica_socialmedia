// Critical distance: direct sound falls with distance, reverberant sound is roughly even across the
// hall; they are equal at Dc = 0.057·√(Q·V / RT60). V = 3000 m³, RT60 = 2 s: Q = 5 → 4.9 m,
// Q = 20 → 9.9 m. Share of the sound energy that comes straight from the speaker: 1 / (1 + (r/Dc)²).
// A second, equal speaker partway back adds its own direct sound for the rows beyond it and also
// doubles the echo: share = Σ(1/rᵢ²) / (Σ(1/rᵢ²) + n/Dc²).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const dc = q => 0.057 * Math.sqrt(q * P.volume_m3 / P.rt60_s);
const D2 = 14;                                              // second speaker, metres from the first
const share = (r, d, two = 0) => {                          // two: level of the second speaker, 0–1
  const direct = 1 / r ** 2 + (r > D2 ? two / Math.max(0.5, r - D2) ** 2 : 0);
  return direct / (direct + (1 + two) / d ** 2);
};
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };

const X0 = 210, X1 = 870, CX = 540, Y0 = 500, M = 34, Y1 = Y0 + P.hall_m * M;   // 34 px per metre
const ROWS = Array.from({ length: 18 }, (_, i) => 2 + i * 1.2), COLS = 13;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="hall"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/></clipPath></defs>
 <g id="all">
  <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="${C.ivory}" stroke-width="4"/>
  <g clip-path="url(#hall)">
   <path id="cone" fill="${C.brass}" fill-opacity="0.12"/>
   <g id="waves"></g>
   <polyline id="echo" fill="none" stroke="${C.ivory}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 8"/>
  </g>
  ${ROWS.map((r, i) => Array.from({ length: COLS }, (_, c) => `<circle class="d${i}" cx="${X0 + 50 + c * (X1 - X0 - 100) / (COLS - 1)}" cy="${Y0 + r * M}" r="9"/>`).join('')).join('')}
  <rect x="${CX - 34}" y="${Y0 - 22}" width="68" height="44" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <circle cx="${CX}" cy="${Y0}" r="12" fill="${C.brass}"/>
  <g id="line"><line x1="${X0 - 40}" x2="${X1}" stroke="${C.ivory}" stroke-width="5"/>
   <rect x="${CX - 190}" y="-50" width="380" height="42" rx="6" fill="${C.charcoal}"/>
   <text id="lineT" x="${CX}" y="-20" text-anchor="middle" font-family="Manrope" font-size="26" fill="${C.ivory}"></text></g>
  <g id="sp2"><path d="M${CX},${Y0 + D2 * M} l-500,1025 h1000 Z" clip-path="url(#hall)" fill="${C.brass}" fill-opacity="0.14"/><rect x="${CX - 34}" y="${Y0 + D2 * M - 22}" width="68" height="44" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle cx="${CX}" cy="${Y0 + D2 * M}" r="12" fill="${C.brass}"/></g>
  <circle id="you" cx="${CX}" r="17" fill="none" stroke="${C.ivory}" stroke-width="5"/>
  <text id="youT" x="${X1 + 24}" font-family="Manrope" font-size="26" fill="${C.ivory}">You</text>
  <text x="540" y="${Y1 + 44}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Example: 3,000 m³ hall, echoes last 2 seconds, straight ahead of the speaker</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const dots = ROWS.map((_, i) => [...stage.querySelectorAll('.d' + i)]);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Your distance</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">From the speaker</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const BOUNCE = [[540, 500], [870, 760], [470, 1316], [210, 1000], [700, 500], [870, 640], [210, 1180]];

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const aim = ease(t, beats.aim.start + 0.4, beats.aim.end - 0.6);
  const q = P.q_wide * (P.q_narrow / P.q_wide) ** aim, d = dc(q);
  const line = wordAt(beats.cross, /^line/, beats.cross.start + 5);
  let you = lerp(2, 14, ease(t, beats.cross.start, line - 0.8));
  you = lerp(you, dc(P.q_wide), ease(t, line - 0.6, line + 0.4));
  you = lerp(you, 18.8, ease(t, beats.takeaway.start, beats.takeaway.start + 1.4));
  // coverage narrows as the speaker is aimed more tightly (angle illustrative)
  const half = lerp(58, 26, aim) * Math.PI / 180, L = 3000;
  $s('cone').setAttribute('d', `M${CX},${Y0} L${CX - L * Math.sin(half)},${Y0 + L * Math.cos(half)} L${CX + L * Math.sin(half)},${Y0 + L * Math.cos(half)} Z`);
  let w = '';
  for (let k = 0; k < 4; k++) { const u = ((t * 0.28 + k / 4) % 1); w += `<circle cx="${CX}" cy="${Y0}" r="${u * 760}" fill="none" stroke="${C.brass}" stroke-width="4" stroke-opacity="${(0.55 * (1 - u) ** 1.5).toFixed(3)}"/>`; }
  $s('waves').innerHTML = w;
  const eOn = wordAt(beats.two, /^echo/, beats.two.start + 3), n = clamp((t - eOn) / 2.4) * (BOUNCE.length - 1);
  const pts = BOUNCE.slice(0, Math.floor(n) + 1).map(p => p.join(','));
  if (n % 1) { const a = BOUNCE[Math.floor(n)], b = BOUNCE[Math.floor(n) + 1]; pts.push(`${lerp(a[0], b[0], n % 1)},${lerp(a[1], b[1], n % 1)}`); }
  $s('echo').setAttribute('points', pts.join(' '));
  $s('echo').setAttribute('opacity', t < eOn ? 0 : 1 - ramp(t, beats.cross.start + 0.5, beats.cross.start + 1.5));
  const br = wordAt(beats.takeaway, /^bring/, beats.takeaway.start + 4.5), two = ease(t, br, br + 0.8);
  $s('sp2').setAttribute('opacity', two);
  const tint = ramp(t, beats.cross.start, beats.cross.start + 0.8);
  dots.forEach((row, i) => { const s = share(ROWS[i], d, two), on = s >= 0.5; row.forEach(c => { c.setAttribute('fill', tint > 0.5 && on ? C.brass : C.grey); c.setAttribute('fill-opacity', lerp(0.45, on ? 0.55 + 0.45 * s : 0.2 + 0.5 * s, tint)); }); });
  $s('line').setAttribute('transform', `translate(0,${Y0 + d * M})`);
  $s('line').setAttribute('opacity', ramp(t, line - 0.6, line - 0.1) * (1 - two));
  $s('lineT').textContent = `Half speaker, half echo: ${d.toFixed(1)} m`;
  const yOn = ramp(t, beats.cross.start - 0.3, beats.cross.start + 0.2);
  $s('you').setAttribute('cy', Y0 + you * M); $s('you').setAttribute('opacity', yOn);
  $s('youT').setAttribute('y', Y0 + you * M + 9); $s('youT').setAttribute('opacity', yOn);
  $('tagD').style.opacity = yOn * end; $('tagS').style.opacity = yOn * end;
  const s = share(you, d, two);
  $('tagD').querySelector('.val').textContent = you.toFixed(1) + ' m';
  $('tagD').querySelector('i').style.width = you / P.hall_m * 100 + '%';
  $('tagS').querySelector('.val').textContent = Math.round(s * 100) + '%';
  $('tagS').querySelector('i').style.width = s * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
