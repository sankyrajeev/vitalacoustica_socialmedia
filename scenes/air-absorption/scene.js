// Sound absorbed by the air, from ISO 9613-1 (pure-tone attenuation coefficient α(f, T, RH, p)).
// The bars show α·d per octave band: the loss to the air alone, on top of spreading. Spreading
// (20·log10(d/d0)) is the same for every note and is given as a note, not a bar.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;

function alpha(f) {                      // dB per metre, ISO 9613-1
  const T = P.temp_c + 273.15, T0 = 293.15, T01 = 273.16, pa = 101.325, pr = 101.325;
  const Csat = -6.8346 * (T01 / T) ** 1.261 + 4.6151;
  const h = P.humidity_pct * 10 ** Csat * (pa / pr);
  const frO = (pa / pr) * (24 + 4.04e4 * h * (0.02 + h) / (0.391 + h));
  const frN = (pa / pr) * (T / T0) ** -0.5 * (9 + 280 * h * Math.exp(-4.170 * ((T / T0) ** (-1 / 3) - 1)));
  return 8.686 * f * f * (1.84e-11 * (pr / pa) * (T / T0) ** 0.5 + (T / T0) ** -2.5 * (0.01275 * Math.exp(-2239.1 / T) / (frO + f * f / frO) + 0.1068 * Math.exp(-3352 / T) / (frN + f * f / frN)));
}
const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const lab = f => f >= 1000 ? f / 1000 + 'k' : '' + f;

const tA = beats.spread.start, tB = beats.air.start, tC = beats.numbers.start;
const dist = t => {
  const l0 = Math.log(P.d_start_m), l1 = Math.log(40), l2 = Math.log(P.d_end_m);
  let l = lerp(l0, l1, ramp(t, tA + 0.4, beats.spread.end));
  l = lerp(l, l2, ramp(t, tB + 0.6, tC + 0.2));
  return Math.exp(l);
};

const S = { x0: 150, x1: 930, y: 560 };
const sx = d => lerp(S.x0, S.x1, Math.log(d / P.d_start_m) / Math.log(P.d_end_m / P.d_start_m));
const B = { x0: 130, x1: 950, y0: 780, k: 8.5 };
const bw = (B.x1 - B.x0) / BANDS.length;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <line x1="${S.x0}" x2="${S.x1}" y1="${S.y}" y2="${S.y}" stroke="${C.grey}" stroke-width="3" stroke-opacity="0.6"/>
  ${[10, 20, 50, 100, 200].map(d => `<line x1="${sx(d)}" x2="${sx(d)}" y1="${S.y - 10}" y2="${S.y + 10}" stroke="${C.grey}" stroke-width="3"/><text x="${sx(d)}" y="${S.y + 46}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">${d} m</text>`).join('')}
  <rect x="${S.x0 - 95}" y="${S.y - 34}" width="40" height="68" rx="6" fill="${C.obsidian}" stroke="${C.ivory}" stroke-width="4"/>
  <circle id="you" cy="${S.y}" r="16" fill="${C.brass}"/>
  <line x1="${B.x0}" x2="${B.x1}" y1="${B.y0}" y2="${B.y0}" stroke="${C.ivory}" stroke-width="3"/>
  ${[10, 20, 30, 40, 50].map(d => `<line x1="${B.x0}" x2="${B.x1}" y1="${B.y0 + d * B.k}" y2="${B.y0 + d * B.k}" stroke="${C.grey}" stroke-opacity="0.2" stroke-width="2"/><text x="${B.x0 - 10}" y="${B.y0 + d * B.k + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">−${d}</text>`).join('')}
  ${BANDS.map((f, i) => `<text x="${B.x0 + bw * (i + 0.5)}" y="${B.y0 - 18}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.ivory}">${lab(f)}</text><rect id="b${i}" x="${B.x0 + bw * i + 12}" y="${B.y0}" width="${bw - 24}" rx="4" fill="${C.brass}"/><text id="v${i}" x="${B.x0 + bw * (i + 0.5)}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}"></text>`).join('')}
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Distance</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagH"><span class="va-label">8 kHz lost to the air</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px"></div>
  <div class="va-note va-label" id="nB" style="text-align:center;border-left:none;padding:6px 10px">Lost to the air (dB) at each pitch (Hz)</div>
  <div class="va-note va-label" id="nM" style="text-align:center;border-left:none;padding:6px 10px">Air at 25 °C, 60% humidity · ISO 9613-1</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const d = dist(t);
  $s('you').setAttribute('cx', sx(d));
  const barsOn = ramp(t, tB, tB + 0.6);
  const hl = ramp(t, tC, tC + 0.5);
  BANDS.forEach((f, i) => {
    const L = alpha(f) * d, h = Math.min(L, 55) * B.k * barsOn;
    const hot = (f === 8000 || f === 125) ? 1 : 0;
    $s('b' + i).setAttribute('height', Math.max(0.01, h));
    $s('b' + i).setAttribute('fill-opacity', lerp(0.85, hot ? 1 : 0.35, hl));
    const v = $s('v' + i); v.setAttribute('y', B.y0 + h + 32); v.textContent = L < 0.05 ? '0' : L < 10 ? L.toFixed(1) : L.toFixed(0);
    v.setAttribute('opacity', barsOn * lerp(1, hot ? 1 : 0.5, hl));
  });
  const show = ramp(t, tA, tA + 0.6) * end;
  $('tagD').style.opacity = show; $('tagH').style.opacity = show * barsOn;
  $('tagD').querySelector('.val').textContent = `${Math.round(d)} m`;
  $('tagD').querySelector('i').style.width = clamp(Math.log(d / P.d_start_m) / Math.log(P.d_end_m / P.d_start_m)) * 100 + '%';
  const h8 = alpha(8000) * d;
  $('tagH').querySelector('.val').textContent = `${h8.toFixed(h8 < 10 ? 1 : 0)} dB`;
  $('tagH').querySelector('i').style.width = clamp(h8 / 20) * 100 + '%';
  $('nS').textContent = `Spreading: −${(20 * Math.log10(d / P.d_start_m)).toFixed(0)} dB for every pitch, from ${P.d_start_m} m`;
  at($('nS'), 540, S.y - 70); $('nS').style.opacity = show;
  at($('nB'), 540, B.y0 - 74); $('nB').style.opacity = barsOn * end;
  at($('nM'), 540, B.y0 + 55 * B.k + 80); $('nM').style.opacity = barsOn * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
