// Bit depth: n bits give 2^n levels and a theoretical range of 20·log10(2^n) ≈ 6.02·n dB.
// 16 bits → 65,536 levels, 96.3 dB; 24 bits → 16,777,216 levels, 144.5 dB.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const range = n => 20 * Math.log10(2 ** n);

const bits = t => {
  let n = 1;
  const b = beats.bits;
  n = Math.floor(lerp(1, 8, ramp(t, b.start + 1.5, b.end)));
  if (t >= beats.db.start) n = Math.floor(lerp(8, 12, ramp(t, beats.db.start + 0.5, beats.db.end)));
  if (t >= beats.numbers.start) n = t < wordAt(beats.numbers, /^twenty/, beats.numbers.start + 3) ? P.bits_a : P.bits_b;
  return n;
};

const BX0 = 180, BW = 30;
const Y0 = 520, PXDB = 5.4;       // 0 dB at Y0
const dy = db => Y0 + db * PXDB;   // db as a positive number below full scale

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  ${Array.from({ length: 24 }, (_, i) => `<rect id="q${i}" x="${BX0 + i * BW}" y="440" width="${BW - 6}" height="34" rx="3" fill="${C.charcoal}" stroke="${C.ivory}" stroke-opacity="0.3"/>`).join('')}
  ${[0, 24, 48, 72, 96, 120, 144].map(d => `<line x1="330" x2="350" y1="${dy(d)}" y2="${dy(d)}" stroke="${C.ivory}" stroke-opacity="0.4"/><text x="318" y="${dy(d) + 7}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.grey}">${d ? '−' + d : 0} dB</text>`).join('')}
  <line x1="350" x2="350" y1="${dy(0)}" y2="${dy(150)}" stroke="${C.ivory}" stroke-opacity="0.3"/>
  <text x="370" y="${dy(0) - 14}" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LOUDEST PEAK</text>
  <rect id="bar" x="380" y="${dy(0)}" width="180" fill="${C.brass}" fill-opacity="0.8"/>
  <g id="g16"><line x1="370" x2="600" y1="${dy(range(16))}" y2="${dy(range(16))}" stroke="${C.ivory}" stroke-width="2" stroke-dasharray="8 6"/>
   <text x="610" y="${dy(range(16)) + 8}" font-family="Manrope" font-size="22" fill="${C.ivory}">16 bits: 96 dB</text></g>
  <text id="lev" x="610" font-family="Manrope" font-size="22" fill="${C.brass}"></text>
  <g id="pk"><line x1="370" x2="600" y1="${dy(20)}" y2="${dy(20)}" stroke="${C.ivory}" stroke-width="3"/>
   <text x="610" y="${dy(20) + 8}" font-family="Manrope" font-size="22" fill="${C.ivory}">Peaks set 20 dB down</text>
   <text id="pkT" x="610" y="${dy(20) + 40}" font-family="Manrope" font-size="22" fill="${C.grey}"></text></g>
  <text x="540" y="${dy(150) + 50}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Theoretical range: about 6 dB for every bit</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagN"><span class="va-label">Bits per sample</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label">Range</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const n = bits(t), r = range(n);
  for (let i = 0; i < 24; i++) $s('q' + i).setAttribute('fill', i < n ? C.brass : C.charcoal);
  $s('bar').setAttribute('height', r * PXDB);
  $s('g16').setAttribute('opacity', n > 16 ? 1 : 0);
  const lv = $s('lev'); lv.setAttribute('y', dy(r) + 8); lv.textContent = (2 ** n).toLocaleString('en-GB') + ' levels';
  lv.setAttribute('opacity', ramp(t, beats.bits.start + 1, beats.bits.start + 1.5));
  const pk = ramp(t, beats.takeaway.start + 0.3, beats.takeaway.start + 0.8);
  $s('pk').setAttribute('opacity', pk);
  $s('pkT').textContent = `Still ${Math.round(r - 20)} dB of range below them`;
  const show = ramp(t, beats.bits.start, beats.bits.start + 0.6) * end;
  $('tagN').style.opacity = show; $('tagR').style.opacity = show;
  $('tagN').querySelector('.val').textContent = n;
  $('tagN').querySelector('i').style.width = n / 24 * 100 + '%';
  $('tagR').querySelector('.val').textContent = Math.round(r) + ' dB';
  $('tagR').querySelector('i').style.width = r / range(24) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
