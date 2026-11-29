// Off-axis response of a single round cone (rigid piston in a baffle): D(θ) = 2·J1(ka·sinθ)/(ka·sinθ).
// The polar curves show level in dB against angle for a low and a high frequency. A listener
// walks off axis; the tag gives treble minus bass at their angle.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const J1 = x => { let s = 0; const n = 400; for (let i = 0; i < n; i++) { const t = Math.PI * (i + 0.5) / n; s += Math.cos(t - x * Math.sin(t)); } return s / n; };
const D = (f, th) => { const x = 2 * Math.PI * f / P.speed_of_sound * P.radius_m * Math.sin(th); return Math.abs(x) < 1e-9 ? 1 : Math.abs(2 * J1(x) / x); };
const dB = (f, th) => 20 * Math.log10(Math.max(1e-3, D(f, th)));

const CX = 540, CY = 640, R = 520, FLOOR = -30;
const rad = d => Math.max(0, (d - FLOOR) / -FLOOR) * R;
const pt = (th, r) => [CX + r * Math.sin(th), CY + r * Math.cos(th)];
const polar = f => { let s = ''; for (let i = 0; i <= 180; i++) { const th = (i / 180 - 0.5) * Math.PI; const [x, y] = pt(th, rad(dB(f, th))); s += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' '; } return s; };
const tWalk = wordAt(beats.side, /^walk/i);
const ang = t => P.max_deg * Math.PI / 180 * ramp(t, tWalk, tWalk + 2.2);
const LR = 420;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  ${[0, -10, -20].map(d => `<path d="M ${CX - rad(d)} ${CY} A ${rad(d)} ${rad(d)} 0 0 0 ${CX + rad(d)} ${CY}" fill="none" stroke="${C.grey}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="4 8"/>`).join('')}
  <path id="lo" d="${polar(P.f_low_hz)}" fill="${C.ivory}" fill-opacity="0.06" stroke="${C.ivory}" stroke-width="4"/>
  <path id="hi" d="${polar(P.f_high_hz)}" fill="${C.brass}" fill-opacity="0.18" stroke="${C.brass}" stroke-width="5"/>
  <line id="ray" x1="${CX}" y1="${CY}" stroke="${C.grey}" stroke-width="2" stroke-dasharray="8 8"/>
  <rect x="${CX - 60}" y="${CY - 40}" width="120" height="40" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/>
  <g id="you"><circle r="20" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle r="5" fill="${C.ivory}"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">You, off to the side</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagT"><span class="va-label">Treble vs bass</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nSp" style="text-align:center;border-left:none;padding:6px 10px">One 30 cm cone, seen from above</div>
  <div class="va-note va-label" id="nHi" style="text-align:center;border-left:none;padding:6px 10px"><b>4,000 Hz</b></div>
  <div class="va-note va-label" id="nLo" style="text-align:center;border-left:none;padding:6px 10px"><b>250 Hz</b></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Dashed rings: 0, −10, −20 dB</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const hiOn = ramp(t, wordAt(beats.beam, /^narrow/i) - 0.3, wordAt(beats.beam, /^narrow/i) + 0.6), loOn = ramp(t, beats.bass.start, beats.bass.start + 0.6);
  $s('hi').setAttribute('opacity', hiOn); $s('lo').setAttribute('opacity', loOn);
  const th = ang(t), [yx, yy] = pt(th, LR);
  $s('you').setAttribute('transform', `translate(${yx} ${yy})`); $s('ray').setAttribute('x2', yx); $s('ray').setAttribute('y2', yy);
  const diff = dB(P.f_high_hz, th) - dB(P.f_low_hz, th);
  const show = ramp(t, beats.beam.start, beats.beam.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagT').style.opacity = ramp(t, beats.bass.start, beats.bass.start + 0.6) * end;
  $('tagA').querySelector('.val').textContent = `${Math.round(th * 180 / Math.PI)}°`; $('tagA').querySelector('i').style.width = th / (Math.PI / 2) * 100 + '%';
  $('tagT').querySelector('.val').textContent = Math.abs(diff) < 0.5 ? 'Even' : `−${Math.abs(diff).toFixed(0)} dB`; $('tagT').querySelector('i').style.width = clamp(1 + diff / 30) * 100 + '%';
  const [hx, hy] = pt(0, rad(0)); at($('nHi'), hx + 70, hy - 40); at($('nLo'), CX - 300, CY + 330);
  at($('nSp'), CX, CY - 70); at($('nS'), CX, CY + R + 40);
  $('nHi').style.opacity = hiOn * end; $('nLo').style.opacity = loOn * end; $('nSp').style.opacity = show; $('nS').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
