// Digital latency compared with travel time in air: t = d / c, c = 343 m/s, so 1 ms ≈ 34.3 cm.
// 2 ms of processing ≈ 0.69 m; a wedge 2 m away ≈ 5.8 ms; 20 m out ≈ 58 ms.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, MPMS = P.c / 1000;          // metres per millisecond
const ROWS = [
  { name: `Digital processing, ${P.digital_ms} ms`, ms: P.digital_ms, col: C.brass },
  { name: `Wedge ${P.monitor_m} m from the singer`, ms: P.monitor_m / MPMS, col: C.ivory },
  { name: `${P.crowd_m} m out in the crowd`, ms: P.crowd_m / MPMS, col: C.ivory },
];
const RX0 = 230, RX1 = 950, RY = 640, PXM = (RX1 - RX0) / 2;     // ruler: 2 m
const BX0 = 160, PXMS = 760 / 60;                                 // bars: 60 ms → 760 px

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text x="540" y="${RY - 120}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">SOUND IN AIR, SLOWED DOWN</text>
  <rect x="${RX0 - 70}" y="${RY - 40}" width="50" height="80" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <circle cx="${RX0 - 45}" cy="${RY + 10}" r="16" fill="none" stroke="${C.ivory}" stroke-width="3"/>
  <line x1="${RX0}" x2="${RX1}" y1="${RY}" y2="${RY}" stroke="${C.ivory}" stroke-opacity="0.4" stroke-width="2"/>
  ${Array.from({ length: 6 }, (_, k) => { const x = RX0 + (k * MPMS) * PXM; return `<line x1="${x}" x2="${x}" y1="${RY - 14}" y2="${RY + 14}" stroke="${C.ivory}" stroke-width="2"/><text x="${x}" y="${RY + 46}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${k} ms</text>`; }).join('')}
  ${[0, 1, 2].map(m => `<text x="${RX0 + m * PXM}" y="${RY - 30}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.ivory}">${m} m</text>`).join('')}
  <circle id="pulse" cy="${RY}" r="14" fill="${C.brass}"/>
  <text x="540" y="920" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">HOW LATE THE SOUND ARRIVES</text>
  ${ROWS.map((r, i) => `<g id="r${i}"><text x="${BX0}" y="${990 + i * 120}" font-family="Manrope" font-size="24" fill="${C.ivory}">${r.name}</text>
   <rect id="b${i}" x="${BX0}" y="${1006 + i * 120}" height="40" fill="${r.col}" fill-opacity="${i ? 0.8 : 1}"/>
   <text id="t${i}" y="${1036 + i * 120}" font-family="Manrope" font-size="24" fill="${C.ivory}"></text></g>`).join('')}
  <text x="540" y="1390" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Sound at 343 m/s · example processing delay</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagT"><span class="va-label">Delay</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagD"><span class="va-label">Equals extra distance</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

const rowOn = (i, t) => [beats.same.start + 0.5, wordAt(beats.compare, /^wedge/, beats.compare.start + 0.3), wordAt(beats.compare, /^twenty/, beats.compare.start + 3)][i];

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  // pulse runs 0 → 2 m over 2.5 s, repeating (illustrative slow motion)
  const ph = ((t - beats.air.start) % 2.5 + 2.5) % 2.5 / 2.5;
  $s('pulse').setAttribute('cx', RX0 + ph * 2 * PXM);
  $s('pulse').setAttribute('opacity', ramp(t, beats.air.start, beats.air.start + 0.4) * (1 - ph * 0.6));
  let cur = { ms: 1, m: MPMS };
  ROWS.forEach((r, i) => {
    const g = ease(t, rowOn(i, t), rowOn(i, t) + 0.8);
    $s('r' + i).setAttribute('opacity', ramp(t, rowOn(i, t), rowOn(i, t) + 0.3));
    const w = Math.max(2, r.ms * PXMS * g);
    $s('b' + i).setAttribute('width', w);
    const tx = $s('t' + i); tx.setAttribute('x', BX0 + w + 14); tx.textContent = (r.ms < 10 ? r.ms.toFixed(1) : Math.round(r.ms)) + ' ms';
    if (t >= rowOn(i, t)) cur = { ms: r.ms, m: r.ms * MPMS };
  });
  const show = ramp(t, beats.air.start, beats.air.start + 0.6) * end;
  $('tagT').style.opacity = show; $('tagD').style.opacity = show;
  $('tagT').querySelector('.val').textContent = (cur.ms < 10 ? cur.ms.toFixed(1) : Math.round(cur.ms)) + ' ms';
  $('tagT').querySelector('i').style.width = clamp(cur.ms / 60) * 100 + '%';
  $('tagD').querySelector('.val').textContent = cur.m < 1 ? Math.round(cur.m * 100) + ' cm' : (cur.m < 10 ? cur.m.toFixed(1) : Math.round(cur.m)) + ' m';
  $('tagD').querySelector('i').style.width = clamp(cur.m / 20) * 100 + '%';
  frame.update(t);
}
function ease(t, a, b) { const u = ramp(t, a, b); return u * u * (3 - 2 * u); }

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
