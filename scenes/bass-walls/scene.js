// Sound through a solid wall, by the field-incidence mass law: TL = 20·log10(f·m) − 47 dB
// (f in Hz, m in kg/m²). The level next door is the level in the room minus TL. The waves are
// drawn with an illustrative wavelength (longer for lower notes) and an amplitude that follows
// the level on each side; the TL curve below marks the current pitch.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const TL = f => 20 * Math.log10(f * P.wall_kg_m2) - 47;

const tLow = wordAt(beats.pitch, /^low/i);
const tNum = beats.numbers.start;
const freq = t => {
  // high, then down to low, then step down an octave at a time through the numbers beat
  let lf = Math.log2(P.f_high);
  lf = lerp(lf, Math.log2(P.f_low), ramp(t, tLow - 0.2, tLow + 1.6));
  const up = ramp(t, tNum - 0.2, tNum + 0.8);
  if (up > 0) { const k = clamp((t - tNum - 0.8) / 0.55, 0, 6); lf = lerp(lf, Math.log2(P.f_high) - (6 - Math.floor(k)) , up); }
  return 2 ** lf;
};

const WX = 520, WW = 60, RY = 640, RH = 300;           // wall and room band
const G = { x0: 180, x1: 920, y0: 1040, y1: 1300, f0: 50, f1: 5000, d0: 30, d1: 75 };
const gx = f => lerp(G.x0, G.x1, Math.log(f / G.f0) / Math.log(G.f1 / G.f0)), gy = d => lerp(G.y1, G.y0, (d - G.d0) / (G.d1 - G.d0));
const stage = document.getElementById('stage');
let tl = ''; for (let i = 0; i <= 100; i++) { const f = G.f0 * (G.f1 / G.f0) ** (i / 100); tl += (i ? 'L' : 'M') + gx(f).toFixed(1) + ' ' + gy(TL(f)).toFixed(1) + ' '; }
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="L"><rect x="120" y="${RY - RH / 2}" width="${WX - 125}" height="${RH}"/></clipPath><clipPath id="R"><rect x="${WX + WW + 5}" y="${RY - RH / 2}" width="${955 - WX - WW}" height="${RH}"/></clipPath></defs>
 <g id="all">
  <rect x="120" y="${RY - RH / 2}" width="840" height="${RH}" rx="18" fill="${C.charcoal}" fill-opacity="0.5" stroke="${C.grey}" stroke-opacity="0.4" stroke-width="2"/>
  <path id="wl" clip-path="url(#L)" fill="none" stroke="${C.brass}" stroke-width="5"/>
  <path id="wr" clip-path="url(#R)" fill="none" stroke="${C.brass}" stroke-width="5"/>
  <rect id="wall" y="${RY - RH / 2 - 20}" width="${WW}" height="${RH + 40}" rx="6" fill="${C.grey}" fill-opacity="0.55" stroke="${C.ivory}" stroke-width="3"/>
  <g id="graph">
   ${[30, 40, 50, 60, 70].map(d => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(d)}" y2="${gy(d)}" stroke="${C.grey}" stroke-opacity="0.25" stroke-width="2"/><text x="${G.x0 - 12}" y="${gy(d) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">${d}</text>`).join('')}
   ${[63, 125, 250, 500, 1000, 2000, 4000].map(f => `<text x="${gx(f)}" y="${G.y1 + 38}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${f >= 1000 ? f / 1000 + 'k' : f}</text>`).join('')}
   <path d="${tl}" fill="none" stroke="${C.brass}" stroke-width="5"/>
   <circle id="dot" r="12" fill="${C.ivory}"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Pitch</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagN"><span class="va-label">Level next door</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nIn" style="text-align:center;border-left:none;padding:6px 10px">Your room: 100 dB</div>
  <div class="va-note va-label" id="nOut" style="text-align:center;border-left:none;padding:6px 10px">Next door</div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Solid wall, 200 kg per m²</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Sound the wall stops (dB) against pitch (Hz)</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = freq(t), loss = TL(f), next = P.level_in_db - loss;
  const lam = lerp(50, 330, (Math.log2(P.f_high) - Math.log2(f)) / (Math.log2(P.f_high) - Math.log2(P.f_low)));  // illustrative wavelength
  const ph = t * 2 * Math.PI * 0.9;
  const aL = 110, aR = 110 * clamp((next - 20) / 80);
  let dl = '', dr = '';
  for (let x = 120; x <= WX; x += 3) dl += (x === 120 ? 'M' : 'L') + x + ' ' + (RY - aL * Math.sin(2 * Math.PI * x / lam - ph)).toFixed(1) + ' ';
  for (let x = WX + WW; x <= 960; x += 3) dr += (x === WX + WW ? 'M' : 'L') + x + ' ' + (RY - aR * Math.sin(2 * Math.PI * x / lam - ph)).toFixed(1) + ' ';
  $s('wl').setAttribute('d', dl); $s('wr').setAttribute('d', dr);
  const shake = 8 * clamp((next - 20) / 80) * Math.sin(2 * Math.PI * WX / lam - ph);
  $s('wall').setAttribute('x', WX + shake);
  const gShow = ramp(t, tNum - 0.4, tNum + 0.3) * end;
  $s('graph').setAttribute('opacity', gShow);
  $s('dot').setAttribute('cx', gx(f)); $s('dot').setAttribute('cy', gy(loss));

  const show = ramp(t, beats.mass.start, beats.mass.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagN').style.opacity = show;
  $('tagF').querySelector('.val').textContent = f >= 1000 ? `${(f / 1000).toFixed(1)} kHz` : `${Math.round(f)} Hz`;
  $('tagF').querySelector('i').style.width = clamp(Math.log(f / 50) / Math.log(100)) * 100 + '%';
  $('tagN').querySelector('.val').textContent = `${Math.round(next)} dB`; $('tagN').querySelector('i').style.width = clamp(next / 100) * 100 + '%';
  at($('nIn'), (120 + WX) / 2, RY - RH / 2 - 40); at($('nOut'), (WX + WW + 960) / 2, RY - RH / 2 - 40);
  at($('nW'), WX + WW / 2, RY + RH / 2 + 56);
  at($('nG'), 540, G.y0 - 44);
  for (const k of ['nIn', 'nOut', 'nW']) $(k).style.opacity = show;
  $('nG').style.opacity = gShow;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
