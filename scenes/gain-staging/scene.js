// Gain staging through two stages (illustrative chain). Each stage has a ceiling at 0 dB and its
// own hiss at noise_floor_db. Stage 1 (preamp) lifts the source by the first gain g1; stage 2
// then adds whatever gain is needed to bring the peaks to output_peak_db, and that gain lifts
// stage 1's hiss too. Output hiss = power sum of (stage-1 hiss + g2) and stage-2 hiss.
// If stage 1's peaks would pass 0 dB they clip there, and nothing later can undo it.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, N = P.noise_floor_db;

const tLow = wordAt(beats.low, /^low/i), tHigh = wordAt(beats.high, /^high/i), tRight = wordAt(beats.right, /^right/i);
const gain1 = t => {
  let g = P.gain_good;
  g = lerp(g, P.gain_low, ramp(t, tLow - 0.4, tLow + 0.8));
  g = lerp(g, P.gain_hot, ramp(t, tHigh - 0.4, tHigh + 0.8));
  g = lerp(g, P.gain_good, ramp(t, tRight - 0.4, tRight + 0.8));
  return g;
};
const chain = g1 => {
  const raw = P.source_peak_db + g1, clip = raw > 0, s1 = Math.min(0, raw);
  const g2 = P.output_peak_db - s1;
  const nOut = 10 * Math.log10(10 ** ((N + g2) / 10) + 10 ** (N / 10));
  return { s1, g2, clip, n1: N, nOut, snr: P.output_peak_db - nOut };
};

const Y0 = 520, PX = 7.6, y = d => Y0 - d * PX;     // 0 dB at Y0, −100 dB at Y0 + 840
const MW = 160, M = [360, 760];
const stage = document.getElementById('stage');
const meter = (i) => `
  <rect x="${M[i] - MW / 2}" y="${y(0)}" width="${MW}" height="${y(-100) - y(0)}" rx="10" fill="${C.charcoal}" stroke="${C.grey}" stroke-opacity="0.5" stroke-width="2"/>
  <rect id="noise${i}" x="${M[i] - MW / 2 + 2}" width="${MW - 4}" fill="${C.grey}" fill-opacity="0.45"/>
  <rect id="room${i}" x="${M[i] - 6}" width="12" rx="6" fill="${C.ivory}" fill-opacity="0.25"/>
  <rect id="sig${i}" x="${M[i] - MW / 2 - 10}" width="${MW + 20}" height="10" rx="5" fill="${C.brass}"/>
  <line x1="${M[i] - MW / 2 - 16}" x2="${M[i] + MW / 2 + 16}" y1="${y(0)}" y2="${y(0)}" stroke="${C.ivory}" stroke-width="4"/>`;
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  ${[0, -20, -40, -60, -80, -100].map(d => `<text x="${M[0] - MW / 2 - 30}" y="${y(d) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">${d}</text>`).join('')}
  ${meter(0)}${meter(1)}
  <path d="M ${M[0] + MW / 2 + 40} ${y(-50)} L ${M[1] - MW / 2 - 40} ${y(-50)}" stroke="${C.ivory}" stroke-width="3"/>
  <path d="M ${M[1] - MW / 2 - 40} ${y(-50)} l -18 -10 l 0 20 Z" fill="${C.ivory}"/>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagG"><span class="va-label">First gain</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Signal above hiss</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px">Stage 1: preamp</div>
  <div class="va-note va-label" id="nB" style="text-align:center;border-left:none;padding:6px 10px">Stage 2: output</div>
  <div class="va-note va-label" id="nC" style="text-align:center;border-left:none;padding:6px 10px">Ceiling</div>
  <div class="va-note va-label" id="nG2" style="text-align:center;border-left:none;padding:6px 10px"></div>
  <div class="va-note va-label" id="nK" style="text-align:center;border-left:none;padding:6px 10px">Clipped</div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Brass: peaks · Grey: hiss (dB)</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const g1 = gain1(t), c = chain(g1);
  const lv = [[c.s1, c.n1], [P.output_peak_db, c.nOut]];
  lv.forEach(([s, n], i) => {
    $s('noise' + i).setAttribute('y', y(n)); $s('noise' + i).setAttribute('height', Math.max(0, y(-100) - 2 - y(n)));
    $s('sig' + i).setAttribute('y', y(s) - 5);
    $s('sig' + i).setAttribute('fill', c.clip ? C.ivory : C.brass);
    $s('room' + i).setAttribute('y', y(s) + 8); $s('room' + i).setAttribute('height', Math.max(0, y(n) - y(s) - 16));
  });
  const show = ramp(t, beats.stages.start, beats.stages.start + 0.6) * end;
  $('tagG').style.opacity = show; $('tagS').style.opacity = show;
  $('tagG').querySelector('.val').textContent = `+${Math.round(g1)} dB`; $('tagG').querySelector('i').style.width = clamp(g1 / 60) * 100 + '%';
  $('tagS').querySelector('.val').textContent = c.clip ? 'clipped' : `${Math.round(c.snr)} dB`; $('tagS').querySelector('i').style.width = (c.clip ? 0 : clamp(c.snr / 90)) * 100 + '%';
  at($('nA'), M[0], y(-100) + 44); at($('nB'), M[1], y(-100) + 44);
  at($('nC'), M[1] + MW / 2 + 30, y(0), 'translate(0, -50%)');
  $('nG2').textContent = `then ${c.g2 >= 0 ? '+' : '−'}${Math.abs(Math.round(c.g2))} dB`; at($('nG2'), (M[0] + M[1]) / 2, y(-50) - 36);
  const kc = c.clip ? 1 : 0; at($('nK'), M[0] + MW / 2 + 24, y(0) + 34, 'translate(0, -50%)');
  at($('nL'), 540, y(-100) + 96);
  for (const k of ['nA', 'nB', 'nC', 'nG2', 'nL']) $(k).style.opacity = show;
  $('nK').style.opacity = show * kc;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
