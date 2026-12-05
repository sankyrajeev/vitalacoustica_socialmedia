// Haze scattering is strongly forward. Model: Henyey–Greenstein phase function with asymmetry g,
// p(θ) = (1−g²) / (1 + g² − 2g·cosθ)^1.5, θ = angle between the beam's direction and the
// direction to the viewer. A viewer walks around the beam; the beam is drawn with a brightness
// set by p(θ) (log-mapped), and a polar plot of p(θ) (log radius) marks the current angle.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, g = P.g, rad = d => d * Math.PI / 180;
const p = th => (1 - g * g) / (1 + g * g - 2 * g * Math.cos(rad(th))) ** 1.5;
const rel = th => p(th) / p(90);

const tBack = wordAt(beats.forward, /^back/i), tSide = wordAt(beats.look, /^side/i), tTurn = wordAt(beats.look, /^turn/i);
const theta = t => {
  let th = P.theta_start;
  th = lerp(th, P.theta_back, ramp(t, tBack - 0.5, tBack + 0.8));
  th = lerp(th, P.theta_start, ramp(t, tSide - 0.6, tSide + 0.4));
  th = lerp(th, P.theta_front, ramp(t, tTurn - 0.2, tTurn + 1.4));
  return th;
};

const O = [540, 690], FX = [150, 690], END = 960, ER = 230;
const PC = [540, 1190], LR = (th) => 36 + 64 * Math.log10(p(th) / p(180));

const stage = document.getElementById('stage');
let lobe = ''; for (let i = 0; i <= 360; i += 2) { const r = LR(i); lobe += (i ? 'L' : 'M') + (PC[0] + r * Math.cos(rad(i))).toFixed(1) + ' ' + (PC[1] + r * Math.sin(rad(i))).toFixed(1) + ' '; }
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs>
  <filter id="soft" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="10"/></filter>
 </defs>
 <g id="all">
  <circle cx="${O[0]}" cy="${O[1]}" r="${ER}" fill="none" stroke="${C.grey}" stroke-opacity="0.3" stroke-width="2" stroke-dasharray="6 10"/>
  <g id="beam"><polygon points="${FX[0] + 60},${O[1] - 14} ${END},${O[1] - 40} ${END},${O[1] + 40} ${FX[0] + 60},${O[1] + 14}" fill="${C.ivory}" filter="url(#soft)"/>
   <polygon points="${FX[0] + 60},${O[1] - 8} ${END},${O[1] - 26} ${END},${O[1] + 26} ${FX[0] + 60},${O[1] + 8}" fill="${C.ivory}"/></g>
  <g transform="translate(${FX[0]} ${FX[1]})"><rect x="-50" y="-44" width="110" height="88" rx="16" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><rect x="52" y="-22" width="14" height="44" rx="5" fill="${C.ivory}"/></g>
  <line id="sight" stroke="${C.brass}" stroke-width="3" stroke-dasharray="10 8"/>
  <g id="eye"><circle r="34" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="4"/><circle id="pupil" r="11" fill="${C.brass}"/></g>
  <g id="polar">
   <line x1="${PC[0] - 300}" x2="${PC[0] - 40}" y1="${PC[1]}" y2="${PC[1]}" stroke="${C.ivory}" stroke-width="4"/>
   <path d="M ${PC[0] - 40} ${PC[1]} l -22 -12 l 0 24 Z" fill="${C.ivory}"/>
   <path d="${lobe} Z" fill="${C.brass}" fill-opacity="0.25" stroke="${C.brass}" stroke-width="4"/>
   <line id="pl" stroke="${C.ivory}" stroke-width="3"/>
   <circle id="pd" r="11" fill="${C.ivory}"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Viewing angle</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagB"><span class="va-label">Beam vs side view</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nF" style="text-align:center;border-left:none;padding:6px 10px">Beam in haze</div>
  <div class="va-note va-label" id="nE" style="text-align:center;border-left:none;padding:6px 10px">You</div>
  <div class="va-note va-label" id="nP" style="text-align:center;border-left:none;padding:6px 10px">Where the light goes: model of fine droplets, log scale</div>
  <div class="va-note va-label" id="nM" style="text-align:center;border-left:none;padding:6px 10px">Model of fine droplets, log scale</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const th = theta(t), R = rel(th);
  const E = [O[0] + ER * Math.cos(rad(th)), O[1] + ER * Math.sin(rad(th))];
  $s('eye').setAttribute('transform', `translate(${E[0]} ${E[1]})`);
  const ux = (O[0] - E[0]) / ER, uy = (O[1] - E[1]) / ER;
  $s('pupil').setAttribute('cx', ux * 14); $s('pupil').setAttribute('cy', uy * 14);
  $s('sight').setAttribute('x1', E[0] + ux * 40); $s('sight').setAttribute('y1', E[1] + uy * 40);
  $s('sight').setAttribute('x2', O[0] - ux * 30); $s('sight').setAttribute('y2', O[1] - uy * 30);
  // Brightness as seen by this viewer: log-mapped so faint and bright both read.
  const b = clamp((Math.log10(R) + 0.6) / 2.4);
  $s('beam').setAttribute('opacity', lerp(0.1, 0.95, b));

  const pShow = ramp(t, beats.forward.start, beats.forward.start + 0.6) * end;
  $s('polar').setAttribute('opacity', pShow);
  const r = LR(th), D = [PC[0] + r * Math.cos(rad(th)), PC[1] + r * Math.sin(rad(th))];
  $s('pl').setAttribute('x1', PC[0]); $s('pl').setAttribute('y1', PC[1]); $s('pl').setAttribute('x2', D[0]); $s('pl').setAttribute('y2', D[1]);
  $s('pd').setAttribute('cx', D[0]); $s('pd').setAttribute('cy', D[1]);

  const show = ramp(t, beats.scatter.start, beats.scatter.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagB').style.opacity = show;
  $('tagA').querySelector('.val').textContent = `${Math.round(th)}°`; $('tagA').querySelector('i').style.width = (th / 180) * 100 + '%';
  $('tagB').querySelector('.val').textContent = R >= 10 ? `×${Math.round(R)}` : `×${R.toFixed(1)}`; $('tagB').querySelector('i').style.width = b * 100 + '%';
  at($('nF'), 700, O[1] - 90); $('nF').style.opacity = show;
  at($('nE'), E[0], E[1] + 62); $('nE').style.opacity = show;
  at($('nP'), PC[0], PC[1] - 150); $('nP').style.opacity = pShow;
  at($('nM'), PC[0], PC[1] + 140); $('nM').style.opacity = 0;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
