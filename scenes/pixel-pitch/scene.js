// LED pixel pitch vs viewing distance. The panel shows a fixed field of view of the eye
// (2.1° across). LED pixels are drawn at their true angular spacing (pitch ÷ distance), then
// blurred by the eye's resolution (1 arcminute). Below that spacing the dots merge.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const hex = s => s.match(/\w\w/g).map(h => parseInt(h, 16));
const P = spec.params, PITCH = P.pitch_mm / 1000, ACU = P.acuity_arcmin / 60 * Math.PI / 180;
const DMERGE = PITCH / Math.tan(ACU);
const tStep = wordAt(beats.far, /^step/i);
const dist = t => lerp(P.d_near_m, P.d_far_m, ramp(t, tStep, tStep + 4.5));

const FOV = 2.1 * Math.PI / 180, PW = 640, PX = 220, PY = 600;
const pxPerRad = PW / FOV, BLUR = ACU * pxPerRad;
const OB = hex(C.obsidian), BR = hex(C.brass), IV = hex(C.ivory);
// Screen content, in metres on the screen: soft diagonal bands.
const content = (x, y) => 0.5 + 0.5 * Math.sin(2 * Math.PI * (x * 0.8 + y * 0.5) / 0.35);

const stage = document.getElementById('stage');
stage.innerHTML = `
<canvas id="cv" width="${PW}" height="${PW}" style="position:absolute;left:${PX}px;top:${PY}px;width:${PW}px;height:${PW}px;border-radius:14px"></canvas>
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${PX}" y="${PY}" width="${PW}" height="${PW}" rx="14" fill="none" stroke="${C.grey}" stroke-width="2"/>
  <line x1="160" y1="1335" x2="920" y2="1335" stroke="${C.grey}" stroke-width="2"/>
  <line id="mLine" y1="1320" y2="1350" stroke="${C.brass}" stroke-width="3"/>
  <circle id="you" cy="1335" r="12" fill="${C.ivory}"/>
 </g>
</svg>`;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = PW; off.height = PW; const octx = off.getContext('2d');
const $s = id => stage.querySelector('#' + id);
const dx = d => lerp(160, 920, (d - P.d_near_m) / (P.d_far_m - P.d_near_m));
$s('mLine').setAttribute('x1', dx(DMERGE)); $s('mLine').setAttribute('x2', dx(DMERGE));

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Viewing distance</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagA"><span class="va-label">Gap between pixels</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nV" style="text-align:center;border-left:none;padding:6px 10px">What a sharp eye sees · 3.9 mm pitch screen</div>
  <div class="va-note va-label" id="nM" style="text-align:center;border-left:none;padding:6px 10px"></div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px">A sharp eye resolves about 1 arcminute (1′)</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  const base = ramp(t, beats.hook.end - 0.6, beats.hook.end) * end;
  $s('all').setAttribute('opacity', base); cv.style.opacity = base;
  const d = dist(t), s = (PITCH / d) * pxPerRad;             // pixel spacing on the panel, px
  octx.fillStyle = C.obsidian; octx.fillRect(0, 0, PW, PW);
  const n = Math.ceil(PW / s) + 1, r = s * 0.4;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * s, y = (j + 0.5) * s, v = content(x / pxPerRad * d, y / pxPerRad * d);
    const c = BR.map((b, k) => Math.round(b + (IV[k] - b) * v));
    octx.fillStyle = `rgb(${c.join(',')})`; octx.beginPath(); octx.arc(x, y, r, 0, Math.PI * 2); octx.fill();
  }
  ctx.filter = `blur(${(BLUR / 2.355).toFixed(2)}px)`; ctx.drawImage(off, 0, 0); ctx.filter = 'none';   // Gaussian with FWHM = 1 arcminute
  $s('you').setAttribute('cx', dx(d));
  const show = ramp(t, beats.made.start, beats.made.start + 0.6) * end;
  $('tagD').style.opacity = show; $('tagA').style.opacity = show;
  $('tagD').querySelector('.val').textContent = `${d.toFixed(1)} m`; $('tagD').querySelector('i').style.width = (d - 2) / 12 * 100 + '%';
  const am = (PITCH / d) * 180 / Math.PI * 60;
  $('tagA').querySelector('.val').textContent = `${am.toFixed(1)}′`; $('tagA').querySelector('i').style.width = clamp(am / 7) * 100 + '%';
  $('nM').innerHTML = `Dots merge at about <b>${DMERGE.toFixed(0)} m</b>`;
  at($('nV'), 540, PY - 30); at($('nA'), 540, PY + PW + 30); at($('nM'), dx(DMERGE), 1375);
  for (const id of ['nV', 'nA', 'nM']) $(id).style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
