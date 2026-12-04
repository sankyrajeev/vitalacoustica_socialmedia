// Sampling a tone. A sine at frequency f is measured fs times a second (dots). The playback
// curve is rebuilt from those samples alone by band-limited (sinc) interpolation, summed over
// many samples either side, so it is computed, not copied from the true wave. A staircase
// (what the samples would look like if held) is shown first, then gives way to the rebuilt curve.
// Below: an axis from 0 to fs/2 with the 20 kHz top of hearing and the current tone marked.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, fs = P.fs, Ts = 1 / fs, WIN = P.window_ms / 1000;

const tRise = wordAt(beats.hear, /^human/i);
const tRiseEnd = wordAt(beats.hear, /^tops/i) + 1.2;
const tSteps = beats.rebuild.start;
const tSmooth = wordAt(beats.rebuild, /^smooth/i);
const freq = t => P.f_start * (P.f_end / P.f_start) ** ramp(t, tRise, tRiseEnd);

const G = { x0: 150, x1: 930, yc: 860, a: 170 };
const gx = s => lerp(G.x0, G.x1, s / WIN), gy = v => G.yc - G.a * v;
const NS = Math.round(WIN * fs);                       // samples visible in the window
const K = 2400;                                        // samples summed either side for the rebuild
const sinc = x => x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
const rebuild = (f, s) => {                            // value at time s from the samples only
  const n0 = Math.round(s / Ts); let v = 0;
  for (let n = n0 - K; n <= n0 + K; n++) { const w = 0.5 + 0.5 * Math.cos(Math.PI * (n - n0) / (K + 1)); v += Math.sin(2 * Math.PI * f * n * Ts) * sinc(s / Ts - n) * w; }
  return v;
};
const A = { x0: 150, x1: 930, y: 1200, top: fs / 2 };
const ax = f => lerp(A.x0, A.x1, f / A.top);

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="win"><rect x="${G.x0 - 14}" y="${G.yc - G.a - 30}" width="${G.x1 - G.x0 + 28}" height="${2 * G.a + 60}"/></clipPath></defs>
 <g id="all">
  <rect x="${G.x0 - 30}" y="${G.yc - G.a - 40}" width="${G.x1 - G.x0 + 60}" height="${2 * G.a + 80}" rx="18" fill="${C.charcoal}" fill-opacity="0.55" stroke="${C.grey}" stroke-opacity="0.4" stroke-width="2"/>
  <line x1="${G.x0}" x2="${G.x1}" y1="${G.yc}" y2="${G.yc}" stroke="${C.grey}" stroke-opacity="0.4" stroke-width="2"/>
  <g clip-path="url(#win)">
   <path id="true" fill="none" stroke="${C.ivory}" stroke-opacity="0.35" stroke-width="3"/>
   <path id="steps" fill="none" stroke="${C.grey}" stroke-width="3"/>
   <path id="smooth" fill="none" stroke="${C.brass}" stroke-width="5"/>
   <g id="stems"></g>
  </g>
  <g id="axis">
   <line x1="${A.x0}" x2="${A.x1}" y1="${A.y}" y2="${A.y}" stroke="${C.grey}" stroke-width="3"/>
   <rect x="${ax(20)}" y="${A.y - 16}" width="${ax(P.hearing_top) - ax(20)}" height="32" rx="6" fill="${C.brass}" fill-opacity="0.22"/>
   ${[0, 5000, 10000, 15000, 20000, 24000].map(f => `<line x1="${ax(f)}" x2="${ax(f)}" y1="${A.y + 20}" y2="${A.y + 32}" stroke="${C.grey}" stroke-width="2"/><text x="${ax(f)}" y="${A.y + 62}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${f / 1000}k</text>`).join('')}
   <line x1="${ax(A.top)}" x2="${ax(A.top)}" y1="${A.y - 44}" y2="${A.y + 18}" stroke="${C.ivory}" stroke-width="4"/>
   <g id="mark"><path d="M 0 -26 L 12 -46 L -12 -46 Z" fill="${C.ivory}"/></g>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
for (let i = 0; i <= NS; i++) $s('stems').insertAdjacentHTML('beforeend', `<g class="st"><line stroke="${C.ivory}" stroke-opacity="0.5" stroke-width="2"/><circle r="9" fill="${C.ivory}"/></g>`);
const stems = [...stage.querySelectorAll('.st')];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Tone</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Samples per cycle</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Half a millisecond of sound, 48,000 samples a second</div>
  <div class="va-note va-label" id="nH" style="text-align:center;border-left:none;padding:6px 10px">Human hearing</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Limit 24 kHz</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = freq(t);
  const samp = ramp(t, wordAt(beats.sample, /^measures/i), wordAt(beats.sample, /^sample\.?$/i) + 0.3);   // dots appear left to right
  const steps = ramp(t, tSteps - 0.2, tSteps + 0.5) * (1 - ramp(t, tSmooth, tSmooth + 0.8));
  const smooth = ramp(t, tSmooth, tSmooth + 0.8);
  const tru = 1 - 0.6 * smooth;

  const M = 260; let dt = '', dr = '';
  for (let i = 0; i <= M; i++) {
    const s = WIN * i / M;
    dt += (i ? 'L' : 'M') + gx(s).toFixed(1) + ' ' + gy(Math.sin(2 * Math.PI * f * s)).toFixed(1) + ' ';
    if (smooth > 0) dr += (i ? 'L' : 'M') + gx(s).toFixed(1) + ' ' + gy(rebuild(f, s)).toFixed(1) + ' ';
  }
  $s('true').setAttribute('d', dt); $s('true').setAttribute('stroke-opacity', 0.45 * tru);
  $s('smooth').setAttribute('d', dr); $s('smooth').setAttribute('opacity', smooth);
  let ds = '';
  for (let n = 0; n <= NS; n++) {
    const v = Math.sin(2 * Math.PI * f * n * Ts), x = gx(n * Ts), y = gy(v);
    const st = stems[n]; st.setAttribute('opacity', clamp(samp * (NS + 3) - n));
    st.querySelector('line').setAttribute('x1', x); st.querySelector('line').setAttribute('x2', x);
    st.querySelector('line').setAttribute('y1', G.yc); st.querySelector('line').setAttribute('y2', y);
    st.querySelector('circle').setAttribute('cx', x); st.querySelector('circle').setAttribute('cy', y);
    ds += (n ? `L${x.toFixed(1)} ${y.toFixed(1)} ` : `M${x.toFixed(1)} ${y.toFixed(1)} `) + `L${gx(Math.min(WIN, (n + 1) * Ts)).toFixed(1)} ${y.toFixed(1)} `;
  }
  $s('steps').setAttribute('d', ds); $s('steps').setAttribute('opacity', steps);

  const axShow = ramp(t, beats.rule.start, beats.rule.start + 0.6) * end;
  $s('axis').setAttribute('opacity', axShow);
  $s('mark').setAttribute('transform', `translate(${ax(f)} ${A.y})`);

  const show = ramp(t, beats.sample.start, beats.sample.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagS').style.opacity = show;
  $('tagF').querySelector('.val').textContent = `${(f / 1000).toFixed(1)} kHz`; $('tagF').querySelector('i').style.width = (f / A.top) * 100 + '%';
  const spc = fs / f;
  $('tagS').querySelector('.val').textContent = spc >= 10 ? String(Math.round(spc)) : spc.toFixed(1); $('tagS').querySelector('i').style.width = clamp(spc / 24) * 100 + '%';
  at($('nW'), 540, G.yc - G.a - 80); $('nW').style.opacity = show;
  at($('nH'), (ax(20) + ax(P.hearing_top)) / 2, A.y - 50); $('nH').style.opacity = axShow;
  at($('nL'), ax(A.top) - 40, A.y - 86); $('nL').style.opacity = axShow;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
