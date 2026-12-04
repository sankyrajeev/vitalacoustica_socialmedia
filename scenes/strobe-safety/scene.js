// Strobe flash rate, shown without any flashing. A chart of flash rate (0 to axis_max per second)
// with the band most linked to photosensitive seizures shaded, a marker for the strobe's rate,
// and a one-second strip where each mark is one flash (count = rate). Nothing in the frame
// changes brightness quickly; the marks slide smoothly as the rate changes.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;

const tBand = wordAt(beats.range, /^roughly/i);
const tSlow = wordAt(beats.practice, /^slow/i);
const tLim = wordAt(beats.limit, /^three/i);
const rate = t => lerp(P.rate_start, P.rate_end, ramp(t, tSlow - 0.2, tSlow + 1.4));

const A = { x0: 150, x1: 930, y: 1080 };
const ax = r => lerp(A.x0, A.x1, r / P.axis_max);
const S = { x0: 150, x1: 930, y: 720, h: 120 };     // one-second strip
const MAXM = 40;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${S.x0 - 30}" y="${S.y - S.h / 2 - 30}" width="${S.x1 - S.x0 + 60}" height="${S.h + 60}" rx="18" fill="${C.charcoal}" fill-opacity="0.55" stroke="${C.grey}" stroke-opacity="0.4" stroke-width="2"/>
  <line x1="${S.x0}" x2="${S.x1}" y1="${S.y + S.h / 2}" y2="${S.y + S.h / 2}" stroke="${C.grey}" stroke-width="2"/>
  <text x="${S.x0}" y="${S.y + S.h / 2 + 64}" font-family="Manrope" font-size="22" fill="${C.grey}">0 s</text>
  <text x="${S.x1}" y="${S.y + S.h / 2 + 64}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">1 s</text>
  <g id="marks"></g>
  <g id="chart">
   <rect id="band" x="${ax(P.band_low)}" y="${A.y - 60}" width="${ax(P.band_high) - ax(P.band_low)}" height="60" rx="6" fill="${C.brass}" fill-opacity="0.3" stroke="${C.brass}" stroke-width="2"/>
   <line x1="${A.x0}" x2="${A.x1}" y1="${A.y}" y2="${A.y}" stroke="${C.grey}" stroke-width="3"/>
   ${[0, 10, 20, 30, 40].map(r => `<line x1="${ax(r)}" x2="${ax(r)}" y1="${A.y}" y2="${A.y + 14}" stroke="${C.grey}" stroke-width="2"/><text x="${ax(r)}" y="${A.y + 46}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${r}</text>`).join('')}
   <g id="lim"><line x1="${ax(P.broadcast_limit)}" x2="${ax(P.broadcast_limit)}" y1="${A.y - 110}" y2="${A.y}" stroke="${C.ivory}" stroke-width="4" stroke-dasharray="10 8"/></g>
   <g id="mark"><path d="M 0 -4 L 14 -30 L -14 -30 Z" fill="${C.ivory}"/></g>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
for (let i = 0; i < MAXM; i++) $s('marks').insertAdjacentHTML('beforeend', `<rect class="m" width="10" height="${S.h}" rx="5" fill="${C.ivory}"/>`);
const marks = [...stage.querySelectorAll('.m')];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagR"><span class="va-label">Flash rate</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagZ"><span class="va-label">Riskiest range</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">One second of strobe. Each mark is one flash</div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px">Flashes per second</div>
  <div class="va-note va-label" id="nB" style="text-align:center;border-left:none;padding:6px 10px">Roughly 3 to 30 a second</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Broadcast limit: 3</div>
  <div class="va-note va-label" id="nN" style="text-align:center;border-left:none;padding:6px 10px">This video contains no flashing</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const r = rate(t);
  const mShow = ramp(t, beats.risk.start, beats.risk.start + 0.8);
  marks.forEach((m, k) => {
    // Marks at k/r seconds; as r falls they slide right and leave the strip at 1 s.
    const s = k / r, x = lerp(S.x0, S.x1, s);
    m.setAttribute('x', x - 5); m.setAttribute('y', S.y - S.h / 2);
    m.setAttribute('opacity', mShow * clamp((1.0 - s) * 40) * (k < Math.ceil(P.rate_start) + 1 ? 0.85 : 0));
  });
  const band = ramp(t, tBand - 0.2, tBand + 0.6) * end;
  $s('chart').setAttribute('opacity', ramp(t, beats.risk.start, beats.risk.start + 0.6) * end);
  $s('band').setAttribute('opacity', band);
  const lim = ramp(t, tLim - 0.1, tLim + 0.5) * end, bOut = ramp(t, tLim - 0.7, tLim - 0.2);
  $s('lim').setAttribute('opacity', lim);
  $s('mark').setAttribute('transform', `translate(${ax(r)} ${A.y - 62})`);

  const show = ramp(t, beats.risk.start, beats.risk.start + 0.6) * end;
  $('tagR').style.opacity = show; $('tagZ').style.opacity = show * Math.max(0.0, band);
  $('tagR').querySelector('.val').textContent = `${Math.round(r)} / s`; $('tagR').querySelector('i').style.width = (r / P.axis_max) * 100 + '%';
  $('tagZ').querySelector('.val').textContent = `${P.band_low}–${P.band_high} / s`; $('tagZ').querySelector('i').style.width = (P.band_high / P.axis_max) * 100 + '%';
  at($('nS'), 540, S.y - S.h / 2 - 70); $('nS').style.opacity = show;
  at($('nA'), 540, A.y + 96); $('nA').style.opacity = show;
  at($('nB'), (ax(P.band_low) + ax(P.band_high)) / 2, A.y - 150); $('nB').style.opacity = band * (1 - bOut);
  at($('nL'), ax(P.broadcast_limit) + 40, A.y - 150, 'translate(0, -50%)'); $('nL').style.opacity = lim;
  at($('nN'), 540, A.y + 160); $('nN').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
