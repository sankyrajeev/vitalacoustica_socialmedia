// Light inside glass (n = 1.5) meeting air. Fresnel equations, unpolarised: R = (Rs + Rp)/2.
// Critical angle asin(1/n) = 41.8°: beyond it there is no refracted ray and R = 100%.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const N = spec.params.n, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const CRIT = deg(Math.asin(1 / N));
const fres = th => {
  const ci = Math.cos(rad(th)), s = N * Math.sin(rad(th));
  if (s >= 1) return { R: 1, out: null };
  const ct = Math.sqrt(1 - s * s);
  const rs = ((N * ci - ct) / (N * ci + ct)) ** 2, rp = ((N * ct - ci) / (N * ct + ci)) ** 2;
  return { R: (rs + rp) / 2, out: deg(Math.asin(s)) };
};
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const angle = t => {
  let a = 10;
  a = lerp(a, 35, ease(t, beats.inside.start + 0.5, beats.inside.end - 0.3));
  const f = wordAt(beats.angle, /^forty/, beats.angle.start + 2);
  a = lerp(a, CRIT, ease(t, beats.angle.start + 0.2, f + 0.5));
  a = lerp(a, 65, ease(t, f + 1.5, beats.angle.end - 0.3));
  return a;
};

const BX = 540, BY = 820, L = 330;   // boundary point and ray length
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="fc"><rect x="110" y="1120" width="860" height="140"/></clipPath></defs>
 <g id="all">
  <rect x="120" y="${BY}" width="840" height="230" fill="${C.charcoal}"/>
  <line x1="120" x2="960" y1="${BY}" y2="${BY}" stroke="${C.ivory}" stroke-width="3"/>
  <text x="140" y="${BY - 20}" font-family="Manrope" font-size="22" fill="${C.grey}">Air</text>
  <text x="140" y="${BY + 44}" font-family="Manrope" font-size="22" fill="${C.grey}">Glass</text>
  <line x1="${BX}" x2="${BX}" y1="${BY - 300}" y2="${BY + 220}" stroke="${C.ivory}" stroke-opacity="0.3" stroke-dasharray="4 8"/>
  <line id="crit" stroke="${C.ivory}" stroke-opacity="0.5" stroke-dasharray="10 8" stroke-width="2"/>
  <text id="critT" font-family="Manrope" font-size="20" fill="${C.ivory}" fill-opacity="0.7">41.8°</text>
  <line id="inc" stroke="${C.brass}" stroke-width="6" stroke-linecap="round"/>
  <line id="ref" stroke="${C.brass}" stroke-linecap="round"/>
  <line id="out" stroke="${C.ivory}" stroke-linecap="round"/>
  <text x="540" y="1100" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">INSIDE ONE FIBRE</text>
  <rect x="120" y="1150" width="840" height="80" rx="40" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="2"/>
  <g clip-path="url(#fc)"><path id="zig" fill="none" stroke="${C.brass}" stroke-width="3"/></g>
  <circle id="tip" cx="960" cy="1190" r="18" fill="${C.ivory}"/>
  <text x="960" y="1290" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.ivory}">The star</text>
  <text x="540" y="1340" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Glass with a refractive index of 1.5, meeting air</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Angle from straight on</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label">Reflected back in</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const setL = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const a = angle(t), f = fres(a), r = rad(a);
  const li = Math.min(L, 220 / Math.cos(r));
  setL($s('inc'), BX - li * Math.sin(r), BY + li * Math.cos(r), BX, BY);
  const lr = Math.min(L, 230 / Math.cos(r));
  setL($s('ref'), BX, BY, BX + lr * Math.sin(r), BY + lr * Math.cos(r));
  $s('ref').setAttribute('stroke-width', 1 + 6 * f.R); $s('ref').setAttribute('stroke-opacity', 0.3 + 0.7 * f.R);
  if (f.out !== null) {
    const o = rad(f.out);
    setL($s('out'), BX, BY, BX + L * Math.sin(o), BY - L * Math.cos(o));
    $s('out').setAttribute('stroke-width', 1 + 6 * (1 - f.R)); $s('out').setAttribute('opacity', 1);
  } else $s('out').setAttribute('opacity', 0);
  const cr = rad(CRIT), cOn = ramp(t, beats.angle.start, beats.angle.start + 0.6);
  setL($s('crit'), BX, BY, BX - 280 * Math.sin(cr), BY + 280 * Math.cos(cr));
  $s('crit').setAttribute('opacity', cOn);
  $s('critT').setAttribute('x', BX - 280 * Math.sin(cr) - 70); $s('critT').setAttribute('y', BY + 280 * Math.cos(cr) - 6);
  $s('critT').setAttribute('opacity', cOn);
  // zig-zag at a glancing 80° inside the fibre, travelling along it (illustrative)
  const step = 2 * 60 * Math.tan(rad(80)), shift = (t * 120) % step;
  let d = '', up = true, x = 120 - shift;
  d = `M${x},1160`;
  while (x < 980) { x += step / 2; up = !up; d += `L${x},${up ? 1160 : 1220}`; }
  $s('zig').setAttribute('d', d);
  const fOn = ramp(t, beats.fibre.start, beats.fibre.start + 0.6);
  $s('zig').setAttribute('opacity', fOn); $s('tip').setAttribute('opacity', fOn * (0.6 + 0.4 * Math.abs(Math.sin(t * 2))));
  const show = ramp(t, beats.inside.start, beats.inside.start + 0.6) * end;
  $('tagA').style.opacity = show; $('tagR').style.opacity = show;
  $('tagA').querySelector('.val').textContent = Math.round(a) + '°';
  $('tagA').querySelector('i').style.width = a / 90 * 100 + '%';
  $('tagR').querySelector('.val').textContent = Math.round(f.R * 100) + '%';
  $('tagR').querySelector('i').style.width = f.R * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
