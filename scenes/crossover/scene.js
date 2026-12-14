// Two-way crossover, 4th-order Linkwitz-Riley at fc. Magnitudes (outputs in phase):
// low L = 1/(1+x⁴), high H = x⁴/(1+x⁴), x = f/fc. Each is 0.5 (−6 dB) at fc and L + H = 1
// at every frequency. With one driver's polarity reversed the sum is |L − H|, 0 at fc.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const FC = spec.params.fc;
const Lo = f => 1 / (1 + (f / FC) ** 4), Hi = f => 1 - Lo(f);
const X0 = 150, X1 = 930, B = 1200, K = 400;
const fx = f => X0 + (X1 - X0) * Math.log10(f / 20) / 3;
const ay = a => B - K * a;
const curve = g => { let d = ''; for (let i = 0; i <= 300; i++) { const f = 20 * 1000 ** (i / 300); d += (i ? 'L' : 'M') + fx(f).toFixed(1) + ',' + ay(g(f)).toFixed(1); } return d; };
const lf = (t, a, b, f0, f1) => 10 ** lerp(Math.log10(f0), Math.log10(f1), ramp(t, a, b));
const tone = t => {
  const s = beats.split, h = beats.handoff, o = beats.overlap;
  let f = 50;
  const sm = wordAt(s, /^small/, s.start + 4);
  f = lf(t, sm - 0.2, sm + 0.6, 50, 8000);
  if (t >= h.start) f = lf(t, h.start + 0.2, h.end - 0.2, 40, 16000);
  if (t >= o.start) f = lf(t, o.start, o.start + 1.2, 16000, FC);
  return f;
};
const fmtF = f => f >= 1000 ? (f / 1000).toFixed(f >= 9950 ? 0 : 1) + ' kHz' : Math.round(f) + ' Hz';

const stage = document.getElementById('stage');
const TX = 540, TY = 470, WY = 575;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${TX - 95}" y="420" width="190" height="230" rx="10" fill="none" stroke="${C.ivory}" stroke-opacity="0.5" stroke-width="2"/>
  <circle cx="${TX}" cy="${TY}" r="22" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="2"/>
  <circle id="tw" cx="${TX}" cy="${TY}" r="22" fill="${C.ivory}"/>
  <circle cx="${TX}" cy="${WY}" r="58" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="2"/>
  <circle id="wf" cx="${TX}" cy="${WY}" r="58" fill="${C.brass}"/>
  <text x="${TX + 120}" y="${TY + 8}" font-family="Manrope" font-size="22" fill="${C.ivory}">Tweeter: highs</text>
  <text x="${TX + 120}" y="${WY + 8}" font-family="Manrope" font-size="22" fill="${C.brass}">Woofer: lows</text>
  <g id="graph">
   ${[0, 0.5, 1].map(a => `<line x1="${X0}" x2="${X1}" y1="${ay(a)}" y2="${ay(a)}" stroke="${C.ivory}" stroke-opacity="${a ? 0.12 : 0.3}"/><text x="${X0 - 14}" y="${ay(a) + 7}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.grey}">${a === 1 ? 'Full' : a ? 'Half' : '0'}</text>`).join('')}
   ${[20, 100, 1000, 10000].map(f => `<text x="${fx(f)}" y="${B + 36}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${fmtF(f).replace(' ', ' ')}</text>`).join('')}
   <text x="540" y="${ay(1) - 44}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LEVEL SENT TO EACH DRIVER, BY PITCH</text>
   <line x1="${fx(FC)}" x2="${fx(FC)}" y1="${ay(1.05)}" y2="${B}" stroke="${C.ivory}" stroke-opacity="0.35" stroke-dasharray="4 6"/>
   <path id="cL" d="${curve(Lo)}" fill="none" stroke="${C.brass}" stroke-width="4"/>
   <path id="cH" d="${curve(Hi)}" fill="none" stroke="${C.ivory}" stroke-width="4"/>
   <path id="cS" d="${curve(f => Lo(f) + Hi(f))}" fill="none" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="12 8"/>
   <path id="cX" d="${curve(f => Math.abs(Lo(f) - Hi(f)))}" fill="none" stroke="${C.grey}" stroke-width="4" stroke-dasharray="12 8"/>
   <text id="tS" x="${X1}" y="${ay(1) - 14}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.ivory}">Added together</text>
   <text id="tX" x="${X1}" y="${ay(1) - 14}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">One driver wired backwards</text>
   <line id="mk" y1="${ay(1.05)}" y2="${B}" stroke="${C.ivory}" stroke-width="2"/>
   <circle id="dL" r="9" fill="${C.brass}"/><circle id="dH" r="9" fill="${C.ivory}"/>
  </g>
  <text x="540" y="${B + 100}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Example: 4th-order Linkwitz-Riley split at 1.5 kHz</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Tone</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagT"><span class="va-label">Total level</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = tone(t), l = Lo(f), h = Hi(f);
  $s('wf').setAttribute('fill-opacity', l); $s('tw').setAttribute('fill-opacity', h);
  $s('graph').setAttribute('opacity', ramp(t, beats.handoff.start, beats.handoff.start + 0.6));
  $s('mk').setAttribute('x1', fx(f)); $s('mk').setAttribute('x2', fx(f));
  $s('dL').setAttribute('cx', fx(f)); $s('dL').setAttribute('cy', ay(l));
  $s('dH').setAttribute('cx', fx(f)); $s('dH').setAttribute('cy', ay(h));
  const sOn = ramp(t, wordAt(beats.sum, /^together/, beats.sum.start + 1), wordAt(beats.sum, /^together/, beats.sum.start + 1) + 0.6);
  const xOn = ramp(t, wordAt(beats.takeaway, /^backwards/, beats.takeaway.start + 1.5), wordAt(beats.takeaway, /^backwards/, beats.takeaway.start + 1.5) + 0.6);
  $s('cS').setAttribute('opacity', sOn * (1 - xOn)); $s('tS').setAttribute('opacity', sOn * (1 - xOn));
  $s('cX').setAttribute('opacity', xOn); $s('tX').setAttribute('opacity', xOn);
  const tot = xOn > 0.5 ? Math.abs(l - h) : l + h;
  const show = ramp(t, beats.split.start, beats.split.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagT').style.opacity = show;
  $('tagF').querySelector('.val').textContent = fmtF(f);
  $('tagF').querySelector('i').style.width = clamp(Math.log10(f / 20) / 3) * 100 + '%';
  $('tagT').querySelector('.val').textContent = Math.round(tot * 100) + '%';
  $('tagT').querySelector('i').style.width = clamp(tot) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
