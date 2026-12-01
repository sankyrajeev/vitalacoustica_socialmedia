// Lumens vs lux. One fixture, a fixed total of lumens, 10 m above the floor. The lit circle's
// diameter is 2·d·tan(beam/2); average illuminance = lumens ÷ area (assuming all the light lands
// evenly in the circle). The dots are a fixed number of "parcels" of light: as the circle grows
// they spread thinner.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, D = P.throw_m;
const tWide = wordAt(beats.spread, /^spread/i);
const beam = t => lerp(P.beam_narrow_deg, P.beam_wide_deg, ramp(t, tWide, tWide + 1.6));
const dia = b => 2 * D * Math.tan(b / 2 * Math.PI / 180), area = b => Math.PI * (dia(b) / 2) ** 2;

const S = 52, FX = 540, FY = 600, FLOOR = FY + D * S, PY = FLOOR + 140, PS = 48;   // plan view below
const NDOT = 140, GA = Math.PI * (3 - Math.sqrt(5));
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <polygon id="cone" fill="${C.ivory}" fill-opacity="0.13"/>
  <line x1="140" y1="${FLOOR}" x2="940" y2="${FLOOR}" stroke="${C.grey}" stroke-width="3"/>
  <g transform="translate(${FX} ${FY})"><rect x="-34" y="-40" width="68" height="44" rx="8" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><rect x="-22" y="0" width="44" height="8" rx="3" fill="${C.ivory}"/></g>
  <ellipse id="disc" cx="${FX}" cy="${PY}" fill="${C.brass}" fill-opacity="0.18" stroke="${C.brass}" stroke-width="3"/>
  <g id="dots">${Array.from({ length: NDOT }, () => `<circle r="5" fill="${C.ivory}"/>`).join('')}</g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const dots = [...$s('dots').children];

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagB"><span class="va-label">Beam</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagL"><span class="va-label">Light on the floor</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nF" style="text-align:center;border-left:none;padding:6px 10px"><b>10,000 lumens</b> out · 10 m up</div>
  <div class="va-note va-label" id="nA" style="text-align:center;border-left:none;padding:6px 10px"></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const b = beam(t), r = dia(b) / 2, A = area(b), lux = P.lumens / A;
  $s('cone').setAttribute('points', `${FX - 18},${FY + 8} ${FX + 18},${FY + 8} ${FX + r * S},${FLOOR} ${FX - r * S},${FLOOR}`);
  $s('disc').setAttribute('rx', r * PS); $s('disc').setAttribute('ry', r * PS * 0.42);
  const dOn = ramp(t, beats.lux.start, beats.lux.start + 0.6);
  dots.forEach((c, i) => { const rr = Math.sqrt((i + 0.5) / NDOT) * r * PS, a = i * GA; c.setAttribute('cx', FX + rr * Math.cos(a)); c.setAttribute('cy', PY + rr * Math.sin(a) * 0.42); });
  $s('dots').setAttribute('opacity', dOn); $s('disc').setAttribute('opacity', dOn);
  const show = ramp(t, beats.lumens.start, beats.lumens.start + 0.6) * end;
  $('tagB').style.opacity = show; $('tagL').style.opacity = dOn * end;
  $('tagB').querySelector('.val').textContent = `${Math.round(b)}°`; $('tagB').querySelector('i').style.width = b / 60 * 100 + '%';
  $('tagL').querySelector('.val').textContent = `${(Math.round(lux / 10) * 10).toLocaleString('en-US')} lux`; $('tagL').querySelector('i').style.width = clamp(lux / 1100) * 100 + '%';
  $('nA').innerHTML = `Circle <b>${dia(b).toFixed(1)} m</b> across · <b>${A.toFixed(0)} m²</b>`;
  at($('nF'), FX, FY - 80); at($('nA'), FX, PY + 3.9 * PS * 0.42 + 46);
  $('nF').style.opacity = show; $('nA').style.opacity = dOn * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
