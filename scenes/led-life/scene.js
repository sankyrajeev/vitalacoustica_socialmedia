// Myth or fact: LEDs last forever. Verdict: myth.
// LED life is usually rated as L70: hours until output falls to 70 % of new. The fade drawn here is
// illustrative, output = 0.7^(hours / rated), for an example rating of 50,000 hours.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, R = P.rated_h, HMAX = 60000;
const out = h => 0.7 ** (h / R);
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const G = { x0: 190, x1: 930, top: 620, bot: 1000 };          // y: 100 % at top, 50 % at bottom
const gx = h => G.x0 + (G.x1 - G.x0) * h / HMAX, gy = p => G.bot - (G.bot - G.top) * (p - 0.5) / 0.5;
let curve = ''; for (let h = 0; h <= HMAX; h += 500) curve += (h ? 'L' : 'M') + gx(h).toFixed(1) + ',' + gy(out(h)).toFixed(1);
const hours = t => lerp(0, R, ease(t, beats.verdict.end - 0.2, wordAt(beats.rated, /^seventy/, beats.rated.end - 1)));

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <g id="stamp"><rect x="-220" y="-95" width="440" height="190" rx="12" fill="none" stroke="${C.brass}" stroke-width="6"/>
   <text x="0" y="40" text-anchor="middle" font-family="Instrument Serif" font-size="130" letter-spacing="10" fill="${C.brass}">${P.verdict}</text></g>
  <g id="graph">
   <text x="560" y="${G.top - 36}" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LIGHT OUTPUT OVER THE YEARS</text>
   ${[1, 0.9, 0.8, 0.7, 0.6, 0.5].map(p => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(p)}" y2="${gy(p)}" stroke="${C.ivory}" stroke-opacity="${p === 0.7 ? 0 : 0.08}"/><text x="${G.x0 - 14}" y="${gy(p) + 7}" text-anchor="end" font-family="Manrope" font-size="20" fill="${C.grey}">${Math.round(p * 100)}%</text>`).join('')}
   ${[0, 20000, 40000, 60000].map(h => `<text x="${gx(h)}" y="${G.bot + 36}" text-anchor="middle" font-family="Manrope" font-size="20" fill="${C.grey}">${h / 1000}k h</text>`).join('')}
   <line x1="${G.x0}" x2="${G.x1}" y1="${gy(0.7)}" y2="${gy(0.7)}" stroke="${C.brass}" stroke-width="2" stroke-dasharray="10 8"/>
   <line id="l70" x1="${gx(R)}" x2="${gx(R)}" y1="${G.top}" y2="${G.bot}" stroke="${C.brass}" stroke-width="2" stroke-dasharray="10 8"/>
   <text id="l70t" x="${gx(R) - 12}" y="${G.top + 30}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.brass}">Rated life (L70)</text>
   <path id="curve" fill="none" stroke="${C.ivory}" stroke-width="4"/>
   <circle id="dot" r="11" fill="${C.ivory}"/>
  </g>
  <g id="pair">
   <circle cx="380" cy="1200" r="70" fill="${C.brass}"/>
   <circle id="oldDisc" cx="700" cy="1200" r="70" fill="${C.brass}" fill-opacity="${out(R)}"/>
   <text x="380" y="1310" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.ivory}">New: 100%</text>
   <text x="700" y="1310" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.ivory}">At rated life: ${Math.round(out(R) * 100)}%</text>
  </g>
  <text x="540" y="1380" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Illustrative fade, example rating of 50,000 hours</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagH"><span class="va-label">Hours used</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagO"><span class="va-label">Light output</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const pop = ease(t, beats.verdict.start, beats.verdict.start + 0.35);
  const up = ease(t, beats.verdict.start + 2.2, beats.verdict.start + 2.9);
  $s('stamp').setAttribute('transform', `translate(540,${lerp(900, 470, up)}) scale(${lerp(1.35, 1, pop) * lerp(1, 0.45, up)})`);
  $s('stamp').setAttribute('opacity', ramp(t, beats.verdict.start, beats.verdict.start + 0.2));
  $s('graph').setAttribute('opacity', ramp(t, beats.verdict.start + 2.6, beats.verdict.start + 3.2));
  const h = hours(t);
  let d = ''; for (let x = 0; x <= h + 1; x += 500) d += (d ? 'L' : 'M') + gx(Math.min(x, h)).toFixed(1) + ',' + gy(out(Math.min(x, h))).toFixed(1);
  $s('curve').setAttribute('d', d || `M${gx(0)},${gy(1)}`);
  $s('dot').setAttribute('cx', gx(h)); $s('dot').setAttribute('cy', gy(out(h)));
  const lOn = ramp(t, wordAt(beats.rated, /^seventy/, beats.rated.end - 1), wordAt(beats.rated, /^seventy/, beats.rated.end - 1) + 0.5);
  $s('l70').setAttribute('opacity', lOn); $s('l70t').setAttribute('opacity', lOn);
  $s('pair').setAttribute('opacity', ramp(t, beats.mix.start + 0.2, beats.mix.start + 0.8));
  const show = ramp(t, beats.verdict.start + 2.6, beats.verdict.start + 3.2) * end;
  $('tagH').style.opacity = show; $('tagO').style.opacity = show;
  $('tagH').querySelector('.val').textContent = (Math.round(h / 1000) * 1000).toLocaleString('en-GB');
  $('tagH').querySelector('i').style.width = h / R * 100 + '%';
  $('tagO').querySelector('.val').textContent = Math.round(out(h) * 100) + '%';
  $('tagO').querySelector('i').style.width = out(h) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
