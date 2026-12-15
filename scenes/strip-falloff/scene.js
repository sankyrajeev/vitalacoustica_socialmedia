// Light at each doubling of distance, relative to 25 cm, for a small source (inverse square)
// and an evenly lit strip of length L seen face-on from its middle. For a line of isotropic
// emitters, illuminance on a surface facing it: E ∝ (2/d)·sin(atan((L/2)/d)).
// 0.25 → 0.5 m keeps 46%; far away each doubling keeps close to 25%, like a small source.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const D = Array.from({ length: P.steps + 1 }, (_, i) => P.d0 * 2 ** i);
const Ept = d => 1 / d ** 2;
const Eln = d => (2 / d) * Math.sin(Math.atan(P.strip_m / 2 / d));
const relP = D.map(d => Ept(d) / Ept(P.d0)), relL = D.map(d => Eln(d) / Eln(P.d0));
const fmtPct = v => { const p = v * 100; return p >= 10 ? Math.round(p) + '%' : p >= 1 ? p.toFixed(1) + '%' : p.toFixed(1) + '%'; };
const fmtD = d => d < 1 ? Math.round(d * 100) + ' cm' : d + ' m';

const BX = i => 270 + i * 125, BW = 74, H = 230;
const ROWS = [{ y: 790, name: 'ONE SMALL LIGHT', rel: relP, col: C.ivory }, { y: 1200, name: 'A TWO-METRE STRIP, FACING ITS MIDDLE', rel: relL, col: C.brass }];

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  ${ROWS.map((r, ri) => `
  <g id="row${ri}">
   <text x="140" y="${r.y - H - 60}" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">${r.name}</text>
   ${ri === 0 ? `<circle cx="165" cy="${r.y - 60}" r="16" fill="${C.ivory}"/>` : `<rect x="157" y="${r.y - H + 10}" width="16" height="${H - 20}" rx="4" fill="${C.brass}"/>`}
   <line x1="${BX(0) - 50}" x2="${BX(P.steps) + 50}" y1="${r.y}" y2="${r.y}" stroke="${C.ivory}" stroke-opacity="0.3"/>
   ${D.map((d, i) => `
    <rect id="b${ri}_${i}" x="${BX(i) - BW / 2}" width="${BW}" fill="${r.col}"/>
    <text id="v${ri}_${i}" x="${BX(i)}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">${fmtPct(r.rel[i])}</text>
    <text x="${BX(i)}" y="${r.y + 34}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${fmtD(d)}</text>`).join('')}
  </g>`).join('')}
  <path id="hl" fill="none" stroke="${C.ivory}" stroke-width="2"/>
  <text x="540" y="1310" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Light landing at each distance, vs at 25 cm · each step doubles the distance</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagP"><span class="va-label">Small light, per doubling</span><span class="val">25%</span><div class="bar"><i style="width:25%"></i></div></div>
  <div class="va-tag right" id="tagL"><span class="va-label">Strip, per doubling</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

// when each bar appears, and which strip step is highlighted
const appear = (ri, i) => {
  if (ri === 0) return beats.point.start + 0.4 + i * 0.45;
  if (i <= 1) return beats.strip.start + 0.4 + i * 0.8;
  return beats.far.start + 0.2 + (i - 2) * 0.45;
};
const step = t => {
  if (t < beats.far.start + 0.6) return 0;
  return Math.min(P.steps - 1, Math.floor((t - beats.far.start - 0.6) / 0.7) + 1);
};

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  ROWS.forEach((r, ri) => {
    $s('row' + ri).setAttribute('opacity', ri === 0 ? 1 : ramp(t, beats.strip.start, beats.strip.start + 0.4));
    D.forEach((d, i) => {
      const g = ramp(t, appear(ri, i), appear(ri, i) + 0.4);
      const h = Math.max(1.5, H * r.rel[i]) * g;
      const b = $s(`b${ri}_${i}`); b.setAttribute('y', r.y - h); b.setAttribute('height', h);
      const v = $s(`v${ri}_${i}`); v.setAttribute('y', r.y - h - 14); v.setAttribute('opacity', g);
    });
  });
  // bracket over the highlighted pair of strip bars
  const k = step(t), hOn = ramp(t, beats.strip.start + 1.6, beats.strip.start + 2.0);
  const y = ROWS[1].y + 56;
  $s('hl').setAttribute('d', `M${BX(k)},${y - 10}V${y}H${BX(k + 1)}V${y - 10}`);
  $s('hl').setAttribute('opacity', hOn * (k <= 1 || t >= appear(1, k + 1) ? 1 : 0));
  const show = ramp(t, beats.point.start, beats.point.start + 0.6) * end;
  $('tagP').style.opacity = show;
  $('tagL').style.opacity = ramp(t, beats.strip.start + 1.6, beats.strip.start + 2.0) * end;
  const ratio = relL[k + 1] / relL[k];
  $('tagL').querySelector('.val').textContent = Math.round(ratio * 100) + '%';
  $('tagL').querySelector('i').style.width = ratio * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
