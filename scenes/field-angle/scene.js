// Beam angle vs field angle for a smooth (Gaussian) beam: I(θ) = exp(−θ²/2σ²). Beam angle is
// the full width at 50 % of the centre, field angle the full width at 10 %.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const BEAM = spec.params.beam_deg, SIG = BEAM / 2 / Math.sqrt(2 * Math.log(2)), FIELD = 2 * SIG * Math.sqrt(2 * Math.log(10));
const I = th => Math.exp(-th * th / (2 * SIG * SIG));
const FX = 540, FY = 600, FL = 980, H = FL - FY, rad = d => d * Math.PI / 180;
const G = { x0: 160, x1: 920, y0: 1090, y1: 1330, a: 40 };
const gx = a => lerp(G.x0, G.x1, (a + G.a) / (2 * G.a)), gy = v => lerp(G.y1, G.y0, v);
let prof = ''; for (let i = 0; i <= 200; i++) { const a = -G.a + 2 * G.a * i / 200; prof += (i ? 'L' : 'M') + gx(a).toFixed(1) + ' ' + gy(I(a)).toFixed(1) + ' '; }
const NSL = 80;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <g id="sl">${Array.from({ length: NSL }, (_, i) => { const a0 = -G.a + 2 * G.a * i / NSL, a1 = a0 + 2 * G.a / NSL, am = (a0 + a1) / 2; return `<polygon points="${FX},${FY} ${FX + H * Math.tan(rad(a0))},${FL} ${FX + H * Math.tan(rad(a1))},${FL}" fill="${C.ivory}" fill-opacity="${(0.32 * I(am)).toFixed(3)}"/>`; }).join('')}</g>
  <line x1="120" y1="${FL}" x2="960" y2="${FL}" stroke="${C.grey}" stroke-width="2"/>
  <g transform="translate(${FX} ${FY})"><rect x="-34" y="-44" width="68" height="44" rx="8" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/></g>
  <g id="bL">${[-1, 1].map(s => `<line x1="${FX}" y1="${FY}" x2="${FX + H * Math.tan(rad(s * BEAM / 2))}" y2="${FL}" stroke="${C.brass}" stroke-width="4"/><line x1="${gx(s * BEAM / 2)}" y1="${G.y1}" x2="${gx(s * BEAM / 2)}" y2="${gy(0.5)}" stroke="${C.brass}" stroke-width="3" stroke-dasharray="6 6"/>`).join('')}<line x1="${gx(-BEAM / 2)}" x2="${gx(BEAM / 2)}" y1="${gy(0.5)}" y2="${gy(0.5)}" stroke="${C.brass}" stroke-width="3"/></g>
  <g id="fL">${[-1, 1].map(s => `<line x1="${FX}" y1="${FY}" x2="${FX + H * Math.tan(rad(s * FIELD / 2))}" y2="${FL}" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="10 8"/><line x1="${gx(s * FIELD / 2)}" y1="${G.y1}" x2="${gx(s * FIELD / 2)}" y2="${gy(0.1)}" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="6 6"/>`).join('')}<line x1="${gx(-FIELD / 2)}" x2="${gx(FIELD / 2)}" y1="${gy(0.1)}" y2="${gy(0.1)}" stroke="${C.ivory}" stroke-width="3"/></g>
  <line x1="${G.x0}" y1="${G.y1}" x2="${G.x1}" y2="${G.y1}" stroke="${C.grey}" stroke-width="2"/>
  <path d="${prof}" fill="none" stroke="${C.brass}" stroke-width="4"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagB"><span class="va-label">Beam angle · 50%</span><span class="val">${Math.round(BEAM)}°</span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagF"><span class="va-label">Field angle · 10%</span><span class="val">${Math.round(FIELD)}°</span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Brightness across the beam</div>
  <div class="va-note va-label" id="n50" style="text-align:center;border-left:none;padding:6px 10px"><b>Half</b></div>
  <div class="va-note va-label" id="n10" style="text-align:center;border-left:none;padding:6px 10px"><b>A tenth</b></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };
$('tagB').querySelector('i').style.width = BEAM / 60 * 100 + '%'; $('tagF').querySelector('i').style.width = FIELD / 60 * 100 + '%';

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const bOn = ramp(t, beats.beam.start, beats.beam.start + 0.6), fOn = ramp(t, beats.field.start, beats.field.start + 0.6);
  $s('bL').setAttribute('opacity', bOn); $s('fL').setAttribute('opacity', fOn);
  $('tagB').style.opacity = bOn * end; $('tagF').style.opacity = fOn * end;
  at($('nG'), 540, G.y0 - 40); at($('n50'), gx(BEAM / 2) + 80, gy(0.5)); at($('n10'), gx(FIELD / 2) + 90, gy(0.1) - 6);
  $('nG').style.opacity = ramp(t, beats.centre.start, beats.centre.start + 0.6) * end; $('n50').style.opacity = bOn * end; $('n10').style.opacity = fOn * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
