// Speed of sound vs air temperature, c ≈ 331.3 + 0.606·T m/s, and what it does to the arrival
// time at a delay tower 80 m away. Times are distance ÷ c.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, cAt = T => 331.3 + 0.606 * T, tms = T => P.distance_m / cAt(T) * 1000;
const tCool = wordAt(beats.night, /^cooled/i);
const temp = t => lerp(P.t_hot_c, P.t_cool_c, ramp(t, tCool, tCool + 1.6));

const G = { x0: 170, x1: 910, y0: 640, y1: 920, T0: 10, T1: 40, c0: 336, c1: 357 };
const gx = T => lerp(G.x0, G.x1, (T - G.T0) / (G.T1 - G.T0)), gy = c => lerp(G.y1, G.y0, (c - G.c0) / (G.c1 - G.c0));
const L = { x0: 170, x1: 910, t0: 224, t1: 236, y: 1250 };
const lx = ms => lerp(L.x0, L.x1, (ms - L.t0) / (L.t1 - L.t0));
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <line x1="${G.x0}" y1="${G.y1}" x2="${G.x1}" y2="${G.y1}" stroke="${C.grey}" stroke-width="2"/>
  <line x1="${G.x0}" y1="${G.y0}" x2="${G.x0}" y2="${G.y1}" stroke="${C.grey}" stroke-width="2"/>
  <line x1="${gx(G.T0)}" y1="${gy(cAt(G.T0))}" x2="${gx(G.T1)}" y2="${gy(cAt(G.T1))}" stroke="${C.brass}" stroke-width="4"/>
  <line id="gv" stroke="${C.ivory}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="4 6"/>
  <circle id="gd" r="11" fill="${C.ivory}"/>
  <g id="tl">
   <line x1="${L.x0}" y1="${L.y}" x2="${L.x1}" y2="${L.y}" stroke="${C.grey}" stroke-width="2"/>
   ${[224, 226, 228, 230, 232, 234, 236].map(m => `<line x1="${lx(m)}" y1="${L.y - 8}" x2="${lx(m)}" y2="${L.y + 8}" stroke="${C.grey}" stroke-width="2"/><text x="${lx(m)}" y="${L.y + 36}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${m}</text>`).join('')}
   <circle id="mH" cx="${lx(tms(P.t_hot_c))}" cy="${L.y}" r="13" fill="${C.brass}"/>
   <circle id="mC" cx="${lx(tms(P.t_cool_c))}" cy="${L.y}" r="13" fill="${C.ivory}"/>
   <path id="br" d="M ${lx(tms(P.t_hot_c))} ${L.y - 40} V ${L.y - 54} H ${lx(tms(P.t_cool_c))} V ${L.y - 40}" fill="none" stroke="${C.ivory}" stroke-width="2"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagT"><span class="va-label">Air temperature</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Time to a tower 80 m away</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Speed of sound against air temperature</div>
  <div class="va-note va-label" id="nC" style="text-align:center;border-left:none;padding:6px 10px"></div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Arrival time at the tower, milliseconds</div>
  <div class="va-note va-label" id="nD" style="text-align:center;border-left:none;padding:6px 10px"></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const T = temp(t), c = cAt(T);
  $s('gd').setAttribute('cx', gx(T)); $s('gd').setAttribute('cy', gy(c));
  $s('gv').setAttribute('x1', gx(T)); $s('gv').setAttribute('x2', gx(T)); $s('gv').setAttribute('y1', G.y1); $s('gv').setAttribute('y2', gy(c));
  const tlOn = ramp(t, beats.set.start, beats.set.start + 0.6);
  $s('tl').setAttribute('opacity', tlOn);
  $s('mC').setAttribute('opacity', ramp(t, tCool + 1, tCool + 1.6)); $s('br').setAttribute('opacity', ramp(t, wordAt(beats.night, /^five/i) - 0.2, wordAt(beats.night, /^five/i) + 0.5));
  const show = ramp(t, beats.warm.start, beats.warm.start + 0.6) * end;
  $('tagT').style.opacity = show; $('tagS').style.opacity = tlOn * end;
  $('tagT').querySelector('.val').textContent = `${Math.round(T)} °C`; $('tagT').querySelector('i').style.width = (T - 10) / 30 * 100 + '%';
  $('tagS').querySelector('.val').textContent = `${tms(T).toFixed(1)} ms`; $('tagS').querySelector('i').style.width = clamp((tms(T) - 220) / 16) * 100 + '%';
  $('nC').innerHTML = `<b>${c.toFixed(0)} m/s</b>`;
  at($('nG'), 540, G.y0 - 40); at($('nC'), gx(T), gy(c) - 40); at($('nL'), 540, L.y - 140);
  $('nD').innerHTML = `<b>${(tms(P.t_cool_c) - tms(P.t_hot_c)).toFixed(1)} ms</b> later`; at($('nD'), (lx(tms(P.t_hot_c)) + lx(tms(P.t_cool_c))) / 2, L.y - 80);
  $('nG').style.opacity = show; $('nC').style.opacity = show; $('nL').style.opacity = tlOn * end; $('nD').style.opacity = Number($s('br').getAttribute('opacity')) * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
