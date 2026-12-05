// Two microphones on one voice (top view). The mouth is a point source; each mic gets the
// direct sound with delay d/c and level 1/d. Mixed at equal gain, the response relative to the
// nearer mic alone is |1 + (d_near/d_far)·e^(-j2πfΔd/c)|: a comb with dips at odd multiples of
// c/(2Δd). The speaker leans sideways (Δd grows, dips slide down), then the mics close up.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, c = P.speed_of_sound;

const tLean = wordAt(beats.move, /^leans/i), tClose = wordAt(beats.fix, /^together/i, beats.fix.speech + 1.5);
const shift = t => lerp(0.05, P.shift_max_m, ramp(t, tLean - 0.3, tLean + 2.2));
const spacing = t => lerp(P.mic_spacing_m, 0.02, ramp(t, tClose - 0.8, tClose + 0.4));

const SC = 900, MX = 540, MY = 930, HY = MY - P.speaker_dist_m * SC;
const G = { x0: 170, x1: 920, y0: 1070, y1: 1330, f0: 100, f1: 10000, top: 8, bot: -24 };
const gx = f => lerp(G.x0, G.x1, Math.log(f / G.f0) / Math.log(G.f1 / G.f0)), gy = d => lerp(G.y0, G.y1, (G.top - clamp(d, G.bot, G.top)) / (G.top - G.bot));
const geo = t => {
  const s = spacing(t), x = shift(t);
  const m1 = -s / 2, m2 = s / 2;                         // mic positions (m), head at x
  const d1 = Math.hypot(P.speaker_dist_m, x - m1), d2 = Math.hypot(P.speaker_dist_m, x - m2);
  return { s, x, m1, m2, near: Math.min(d1, d2), far: Math.max(d1, d2), d1, d2 };
};
const resp = (f, g) => { const r = g.near / g.far, ph = 2 * Math.PI * f * (g.far - g.near) / c; return 20 * Math.log10(Math.hypot(1 + r * Math.cos(ph), r * Math.sin(ph))); };

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${MX - 260}" y="${MY + 30}" width="520" height="16" rx="8" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="2"/>
  <line id="p1" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="10 8"/>
  <line id="p2" stroke="${C.brass}" stroke-width="3" stroke-dasharray="10 8"/>
  <g id="mic1"><circle r="20" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="4"/></g>
  <g id="mic2"><circle r="20" fill="${C.charcoal}" stroke="${C.brass}" stroke-width="4"/></g>
  <g id="head"><circle r="46" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><path d="M -12 40 L 0 60 L 12 40" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3" stroke-linejoin="round"/></g>
  <g id="graph">
   ${[5, 0, -10, -20].map(d => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(d)}" y2="${gy(d)}" stroke="${C.grey}" stroke-opacity="${d === 0 ? 0.6 : 0.25}" stroke-width="2"/><text x="${G.x0 - 12}" y="${gy(d) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">${d > 0 ? '+' + d : d}</text>`).join('')}
   ${[100, 1000, 10000].map(f => `<text x="${gx(f)}" y="${G.y1 + 40}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz'}</text>`).join('')}
   <path id="curve" fill="none" stroke="${C.brass}" stroke-width="5"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Path difference</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagF"><span class="va-label">First dip</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nT" style="text-align:center;border-left:none;padding:6px 10px">Seen from above: two mics on a lectern</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Both mics mixed (dB) against pitch</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };
const line = (el, a, b) => { el.setAttribute('x1', a[0]); el.setAttribute('y1', a[1]); el.setAttribute('x2', b[0]); el.setAttribute('y2', b[1]); };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const g = geo(t);
  const H = [MX + g.x * SC, HY], M1 = [MX + g.m1 * SC, MY], M2 = [MX + g.m2 * SC, MY];
  $s('head').setAttribute('transform', `translate(${H[0]} ${H[1]})`);
  $s('mic1').setAttribute('transform', `translate(${M1[0]} ${M1[1]})`); $s('mic2').setAttribute('transform', `translate(${M2[0]} ${M2[1]})`);
  const pp = ramp(t, beats.paths.start, beats.paths.start + 0.8);
  line($s('p1'), [H[0], H[1] + 60], [lerp(H[0], M1[0], pp), lerp(H[1] + 60, M1[1] - 22, pp)]);
  line($s('p2'), [H[0], H[1] + 60], [lerp(H[0], M2[0], pp), lerp(H[1] + 60, M2[1] - 22, pp)]);
  $s('p1').setAttribute('opacity', pp); $s('p2').setAttribute('opacity', pp);
  let d = ''; for (let i = 0; i <= 400; i++) { const f = G.f0 * (G.f1 / G.f0) ** (i / 400); d += (i ? 'L' : 'M') + gx(f).toFixed(1) + ' ' + gy(resp(f, g)).toFixed(1) + ' '; }
  $s('curve').setAttribute('d', d);
  const gShow = ramp(t, beats.mix.start, beats.mix.start + 0.6) * end;
  $s('graph').setAttribute('opacity', gShow);

  const dd = (g.far - g.near) * 100, dip = c / (2 * (g.far - g.near));
  const show = ramp(t, beats.paths.start, beats.paths.start + 0.6) * end;
  $('tagD').style.opacity = show; $('tagF').style.opacity = gShow;
  $('tagD').querySelector('.val').textContent = `${dd.toFixed(1)} cm`; $('tagD').querySelector('i').style.width = clamp(dd / 12) * 100 + '%';
  $('tagF').querySelector('.val').textContent = dip > 20000 ? 'above 20 kHz' : dip >= 1000 ? `${(dip / 1000).toFixed(1)} kHz` : `${Math.round(dip)} Hz`;
  $('tagF').querySelector('i').style.width = clamp(Math.log(dip / 100) / Math.log(200)) * 100 + '%';
  at($('nT'), 540, HY - 90); $('nT').style.opacity = show;
  at($('nG'), 540, G.y0 - 44); $('nG').style.opacity = gShow;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
