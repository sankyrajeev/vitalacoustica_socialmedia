// Picture vs sound arrival. The picture's travel time is ~0 (light: d/3e8 s). Sound's is d/c with
// c = speed_m_s. The "noticeable" mark is the ITU-R BT.1359 detectability threshold for sound
// arriving after the picture (notice_ms). The pulse ring is drawn at true speed on the scale shown.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, c = P.speed_m_s;

const dist = t => {
  let d = lerp(P.d_start_m, 10, ramp(t, beats.speeds.start + 0.5, beats.speeds.end));
  d = lerp(d, 40, ramp(t, beats.lag.start + 0.3, beats.lag.end));
  d = lerp(d, P.d_end_m, ramp(t, beats.numbers.start + 0.2, wordAt(beats.numbers, /^eighth/i) + 0.6));
  return d;
};
const G = { x0: 150, x1: 960, y: 860, m: 8.1 };          // ground strip: px per metre
const gx = d => G.x0 + d * G.m;
const T = { x0: 150, x1: 930, y: 1200, ms: 320 };          // time axis
const tx = ms => lerp(T.x0, T.x1, ms / T.ms);
const PERIOD = 1.0;                                         // a "word" every second

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="cl"><rect x="0" y="${G.y - 250}" width="1080" height="270"/></clipPath></defs>
 <g id="all">
  <line x1="${G.x0 - 60}" x2="${G.x1}" y1="${G.y}" y2="${G.y}" stroke="${C.grey}" stroke-width="3" stroke-opacity="0.6"/>
  ${[0, 20, 40, 60, 80, 100].map(d => `<line x1="${gx(d)}" x2="${gx(d)}" y1="${G.y}" y2="${G.y + 12}" stroke="${C.grey}" stroke-width="3"/><text x="${gx(d)}" y="${G.y + 46}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">${d} m</text>`).join('')}
  <rect id="scr" x="${G.x0 - 70}" y="${G.y - 230}" width="110" height="70" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="4"/>
  <line x1="${G.x0 - 15}" x2="${G.x0 - 15}" y1="${G.y - 160}" y2="${G.y}" stroke="${C.grey}" stroke-width="4"/>
  <rect x="${G.x0 - 40}" y="${G.y - 120}" width="40" height="64" rx="5" fill="${C.obsidian}" stroke="${C.ivory}" stroke-width="4"/>
  <g clip-path="url(#cl)"><circle id="ring" cx="${G.x0 - 20}" cy="${G.y - 88}" fill="none" stroke="${C.brass}" stroke-width="4"/></g>
  <circle id="you" cy="${G.y - 22}" r="20" fill="${C.grey}"/>
  <rect x="${tx(P.notice_ms)}" y="${T.y - 70}" width="${T.x1 - tx(P.notice_ms)}" height="70" fill="${C.grey}" fill-opacity="0.18"/>
  <line x1="${tx(P.notice_ms)}" x2="${tx(P.notice_ms)}" y1="${T.y - 80}" y2="${T.y}" stroke="${C.grey}" stroke-width="3" stroke-dasharray="8 8"/>
  <line x1="${T.x0}" x2="${T.x1}" y1="${T.y}" y2="${T.y}" stroke="${C.ivory}" stroke-width="3"/>
  ${[0, 100, 200, 300].map(ms => `<line x1="${tx(ms)}" x2="${tx(ms)}" y1="${T.y}" y2="${T.y + 12}" stroke="${C.ivory}" stroke-width="3"/><text x="${tx(ms)}" y="${T.y + 46}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">${ms} ms</text>`).join('')}
  <g id="mP"><line x1="0" x2="0" y1="${T.y - 60}" y2="${T.y}" stroke="${C.ivory}" stroke-width="6"/><text x="0" y="${T.y - 76}" text-anchor="middle" font-family="Manrope" font-size="26" fill="${C.ivory}">Picture</text></g>
  <g id="mS"><line x1="0" x2="0" y1="${T.y - 60}" y2="${T.y}" stroke="${C.brass}" stroke-width="6"/><text x="0" y="${T.y + 84}" text-anchor="middle" font-family="Manrope" font-size="26" fill="${C.brass}">Sound</text></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagD"><span class="va-label">Distance</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagL"><span class="va-label">Sound after picture</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nS" style="text-align:center;border-left:none;padding:6px 10px">Screen and speaker on stage</div>
  <div class="va-note va-label" id="nN" style="text-align:center;border-left:none;padding:6px 10px">Noticeable lag (ITU-R BT.1359)</div>
  <div class="va-note va-label" id="nC" style="text-align:center;border-left:none;padding:6px 10px">Sound at 343 m per second, air at about 20 °C</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const d = dist(t), lagMs = d / c * 1000;
  $s('you').setAttribute('cx', gx(d));
  const ph = ((t % PERIOD) + PERIOD) % PERIOD;              // time since the last "word"
  const r = ph * c * G.m;
  $s('ring').setAttribute('r', r); $s('ring').setAttribute('stroke-opacity', clamp(1 - r / 1500));
  $s('scr').setAttribute('fill', C.ivory); $s('scr').setAttribute('fill-opacity', 0.25 + 0.5 * clamp(1 - ph / 0.35));
  const heard = ph >= d / c && ph < d / c + 0.12;
  $s('you').setAttribute('fill', heard ? C.brass : C.grey);
  $s('mP').setAttribute('transform', `translate(${tx(d / 3e8 * 1000)} 0)`);
  $s('mS').setAttribute('transform', `translate(${tx(lagMs)} 0)`);
  const show = ramp(t, beats.speeds.start, beats.speeds.start + 0.6) * end;
  $('tagD').style.opacity = show; $('tagL').style.opacity = show;
  $('tagD').querySelector('.val').textContent = `${Math.round(d)} m`;
  $('tagD').querySelector('i').style.width = clamp(d / P.d_end_m) * 100 + '%';
  $('tagL').querySelector('.val').textContent = `${Math.round(lagMs)} ms`;
  $('tagL').querySelector('i').style.width = clamp(lagMs / 300) * 100 + '%';
  at($('nS'), G.x0 + 60, G.y - 270, 'translate(-20%, -50%)'); $('nS').style.opacity = show;
  at($('nN'), (tx(P.notice_ms) + T.x1) / 2, T.y - 130); $('nN').style.opacity = ramp(t, beats.numbers.start, beats.numbers.start + 0.5) * end;
  at($('nC'), 540, T.y + 140); $('nC').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
