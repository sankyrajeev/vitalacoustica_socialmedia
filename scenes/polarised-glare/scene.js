// Reflection off a glossy (glass-like) floor, from the Fresnel equations for refractive index n.
// Rs: light shaking parallel to the floor ("side to side", s-polarised); Rp: in the plane of
// incidence ("up and down", p-polarised). Brewster's angle atan(n) gives Rp = 0. A polariser
// that blocks s-light leaves Rp/(Rs+Rp) of the glare.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, n = P.n, DEG = Math.PI / 180, BREW = Math.atan(n) / DEG;
function fres(a) {
  const ti = a * DEG, st = Math.sin(ti) / n, ct = Math.sqrt(1 - st * st), ci = Math.cos(ti);
  return { s: ((ci - n * ct) / (ci + n * ct)) ** 2, p: ((ct - n * ci) / (ct + n * ci)) ** 2 };
}
const angle = t => {
  let a = P.angle_start_deg;
  a = lerp(a, 75, ramp(t, beats.reflect.start + 0.3, beats.reflect.end));
  a = lerp(a, BREW, ramp(t, beats.angle.start, wordAt(beats.angle, /^degrees/i) + 0.2));
  a = lerp(a, 45, ramp(t, beats.takeaway.start + 1.2, beats.takeaway.start + 2.8));
  return a;
};
const O = { x: 540, y: 860 }, R = 330;
const G = { x0: 170, x1: 920, y0: 1020, y1: 1300 };
const gx = a => lerp(G.x0, G.x1, a / 90), gy = r => lerp(G.y1, G.y0, r / 0.6);
let ds = '', dp = '';
for (let a = 0; a <= 89.5; a += 0.5) { const f = fres(a); ds += (a ? 'L' : 'M') + gx(a).toFixed(1) + ' ' + gy(f.s).toFixed(1) + ' '; dp += (a ? 'L' : 'M') + gx(a).toFixed(1) + ' ' + gy(f.p).toFixed(1) + ' '; }

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="gc"><rect x="${G.x0}" y="${G.y0 - 8}" width="${G.x1 - G.x0 + 10}" height="${G.y1 - G.y0 + 16}"/></clipPath></defs>
 <g id="all">
  <rect x="140" y="${O.y}" width="800" height="26" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="2"/>
  <line x1="${O.x}" x2="${O.x}" y1="${O.y}" y2="${O.y - 360}" stroke="${C.grey}" stroke-width="2" stroke-dasharray="8 8"/>
  <line id="inc" stroke="${C.ivory}" stroke-width="8" stroke-linecap="round"/>
  <line id="rs" stroke="${C.brass}" stroke-linecap="round"/>
  <line id="rp" stroke="${C.ivory}" stroke-linecap="round"/>
  <circle id="lamp" r="22" fill="${C.ivory}"/>
  <g id="eye"><circle r="20" fill="none" stroke="${C.ivory}" stroke-width="4"/><circle r="7" fill="${C.ivory}"/></g>
  <rect id="pol" width="14" height="90" rx="4" fill="${C.grey}"/>
  <g id="graph">
   ${[0, 20, 40, 60].map(r => `<line x1="${G.x0}" x2="${G.x1}" y1="${gy(r / 100)}" y2="${gy(r / 100)}" stroke="${C.grey}" stroke-opacity="0.25" stroke-width="2"/><text x="${G.x0 - 12}" y="${gy(r / 100) + 8}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">${r}%</text>`).join('')}
   ${[0, 30, 60, 90].map(a => `<text x="${gx(a)}" y="${G.y1 + 38}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">${a}°</text>`).join('')}
   <line id="bl" x1="${gx(BREW)}" x2="${gx(BREW)}" y1="${G.y0}" y2="${G.y1}" stroke="${C.ivory}" stroke-width="2" stroke-dasharray="8 8"/>
   <g clip-path="url(#gc)"><path d="${ds}" fill="none" stroke="${C.brass}" stroke-width="5"/>
   <path d="${dp}" fill="none" stroke="${C.ivory}" stroke-width="5"/></g>
   <rect x="${G.x0 + 20}" y="${G.y0 + 14}" width="30" height="6" fill="${C.brass}"/><text x="${G.x0 + 62}" y="${G.y0 + 26}" font-family="Manrope" font-size="24" fill="${C.brass}">Side to side</text>
   <rect x="${G.x0 + 20}" y="${G.y0 + 54}" width="30" height="6" fill="${C.ivory}"/><text x="${G.x0 + 62}" y="${G.y0 + 66}" font-family="Manrope" font-size="24" fill="${C.ivory}">Up and down</text>
   <circle id="ds" r="11" fill="${C.brass}"/><circle id="dp" r="11" fill="${C.ivory}"/>
  </g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagA"><span class="va-label">Angle from straight down</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Glare that is side to side</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nF" style="text-align:center;border-left:none;padding:6px 10px">Glossy floor, glass-like (refractive index 1.5)</div>
  <div class="va-note va-label" id="nG" style="text-align:center;border-left:none;padding:6px 10px">Share of light reflected, against angle</div>
  <div class="va-note va-label" id="nP" style="text-align:center;border-left:none;padding:6px 10px"></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };
const line = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const a = angle(t), f = fres(a), ar = a * DEG;
  const Lx = O.x - R * Math.sin(ar), Ly = O.y - R * Math.cos(ar), Ex = O.x + R * Math.sin(ar), Ey = Ly;
  line($s('inc'), Lx, Ly, O.x, O.y);
  $s('lamp').setAttribute('cx', Lx); $s('lamp').setAttribute('cy', Ly);
  $s('eye').setAttribute('transform', `translate(${Ex} ${Ey})`);
  const pol = ramp(t, beats.takeaway.start, beats.takeaway.start + 0.6);
  const ux = Math.sin(ar), uy = -Math.cos(ar), nx = Math.cos(ar), ny = Math.sin(ar), off = 9, stop = R - 60 * pol;
  line($s('rs'), O.x + nx * off, O.y + ny * off, O.x + ux * stop + nx * off, O.y + uy * stop + ny * off);
  line($s('rp'), O.x - nx * off, O.y - ny * off, Ex - nx * off - ux * 26, Ey - ny * off - uy * 26);
  $s('rs').setAttribute('stroke-width', 2 + 50 * f.s); $s('rp').setAttribute('stroke-width', f.p > 0.0005 ? 2 + 50 * f.p : 0);
  const px = O.x + ux * (R - 52), py = O.y + uy * (R - 52);
  $s('pol').setAttribute('x', px - 7); $s('pol').setAttribute('y', py - 45);
  $s('pol').setAttribute('transform', `rotate(${a} ${px} ${py})`); $s('pol').setAttribute('opacity', pol);
  const gOn = ramp(t, beats.reflect.start, beats.reflect.start + 0.6);
  $s('graph').setAttribute('opacity', gOn);
  $s('bl').setAttribute('opacity', ramp(t, beats.angle.start, beats.angle.start + 0.5));
  $s('ds').setAttribute('cx', gx(a)); $s('ds').setAttribute('cy', gy(f.s)); $s('dp').setAttribute('cx', gx(a)); $s('dp').setAttribute('cy', gy(f.p));
  const show = ramp(t, beats.mix.start, beats.mix.start + 0.6) * end, share = f.s / (f.s + f.p);
  $('tagA').style.opacity = show; $('tagS').style.opacity = show * gOn;
  $('tagA').querySelector('.val').textContent = `${a.toFixed(0)}°`;
  $('tagA').querySelector('i').style.width = clamp(a / 90) * 100 + '%';
  $('tagS').querySelector('.val').textContent = `${Math.round(share * 100)}%`;
  $('tagS').querySelector('i').style.width = share * 100 + '%';
  at($('nF'), 540, O.y + 62); $('nF').style.opacity = show;
  at($('nG'), 540, G.y0 - 40); $('nG').style.opacity = gOn * end;
  $('nP').textContent = `Through a polariser: ${Math.round((1 - share) * 100)}% of the glare left`;
  at($('nP'), 540, O.y - 400); $('nP').style.opacity = pol * end;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
