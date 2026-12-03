// Shutters on a profile spot, seen face-on at the wall. The round beam is just big enough to
// cover the banner's corners; the share of its light that falls outside the banner is measured
// by sampling. Shutters cut the beam to a rectangle that closes onto the banner's edges.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const BW = spec.params.banner_w_m, BH = spec.params.banner_h_m, R = Math.hypot(BW, BH) / 2;
const tSl = wordAt(beats.shut, /^slide/i);
const cut = t => ramp(t, tSl, tSl + 1.8);
function spill(m) {                                    // share of lit area outside the banner
  const hx = lerp(R, BW / 2, m), hy = lerp(R, BH / 2, m); let all = 0, out = 0;
  for (let i = 0; i < 160; i++) for (let j = 0; j < 160; j++) { const x = -R + 2 * R * (i + 0.5) / 160, y = -R + 2 * R * (j + 0.5) / 160;
    if (x * x + y * y > R * R || Math.abs(x) > hx || Math.abs(y) > hy) continue; all++; if (Math.abs(x) > BW / 2 || Math.abs(y) > BH / 2) out++; }
  return out / all;
}
const S = 150, CX = 540, CY = 930;
const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <defs><clipPath id="sh"><rect id="shr"/></clipPath>
  <radialGradient id="pg"><stop offset="0" stop-color="${C.ivory}" stop-opacity="0.75"/><stop offset="1" stop-color="${C.brass}" stop-opacity="0.45"/></radialGradient></defs>
 <g id="all">
  <rect x="${CX - 450}" y="${CY - 330}" width="900" height="660" rx="10" fill="${C.charcoal}"/>
  ${Array.from({ length: 18 }, (_, i) => `<line x1="${CX - 450 + i * 50 + 25}" y1="${CY - 330}" x2="${CX - 450 + i * 50 + 25}" y2="${CY + 330}" stroke="${C.obsidian}" stroke-opacity="0.35" stroke-width="6"/>`).join('')}
  <circle cx="${CX}" cy="${CY}" r="${R * S}" fill="url(#pg)" clip-path="url(#sh)"/>
  <rect x="${CX - BW / 2 * S}" y="${CY - BH / 2 * S}" width="${BW * S}" height="${BH * S}" fill="none" stroke="${C.ivory}" stroke-width="4"/>
  <text x="${CX}" y="${CY + 14}" text-anchor="middle" font-family="Instrument Serif" font-size="56" fill="${C.obsidian}" fill-opacity="0.65">Banner</text>
  <g id="inset" transform="translate(${CX} 470)"><circle r="54" fill="${C.obsidian}" stroke="${C.grey}" stroke-width="2"/><circle r="40" fill="${C.ivory}" fill-opacity="0.5"/>
   <rect id="b1" x="-70" width="140" height="24" fill="${C.grey}"/><rect id="b2" x="-70" width="140" height="24" fill="${C.grey}"/>
   <rect id="b3" y="-70" width="24" height="140" fill="${C.grey}"/><rect id="b4" y="-70" width="24" height="140" fill="${C.grey}"/></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagB"><span class="va-label">Light on the banner</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Light spilled around it</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nI" style="text-align:center;border-left:none;padding:6px 10px">Shutters inside the spot</div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Wall with a 4 × 1.5 m banner</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, y, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = tf; };
const SP0 = spill(0);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const m = cut(t), hx = lerp(R, BW / 2, m), hy = lerp(R, BH / 2, m);
  const r = $s('shr'); r.setAttribute('x', CX - hx * S); r.setAttribute('y', CY - hy * S); r.setAttribute('width', 2 * hx * S); r.setAttribute('height', 2 * hy * S);
  const ins = $s('inset'); ins.setAttribute('opacity', ramp(t, beats.shut.start, beats.shut.start + 0.6) * end);
  const k = m * 26; $s('b1').setAttribute('y', -94 + k); $s('b2').setAttribute('y', 70 - k); $s('b3').setAttribute('x', -94 + k * 1.5); $s('b4').setAttribute('x', 70 - k * 1.5);
  const sp = m < 1e-3 ? SP0 : spill(m);
  const show = ramp(t, beats.circle.start, beats.circle.start + 0.6) * end;
  $('tagB').style.opacity = show; $('tagS').style.opacity = ramp(t, beats.spill.start, beats.spill.start + 0.6) * end;
  $('tagB').querySelector('.val').textContent = `${Math.round(100 - sp * 100)}%`; $('tagB').querySelector('i').style.width = (100 - sp * 100) + '%';
  $('tagS').querySelector('.val').textContent = `${Math.round(sp * 100)}%`; $('tagS').querySelector('i').style.width = sp * 100 + '%';
  at($("nI"), CX + 160, 470, 'translate(0, -50%)'); at($('nW'), CX, CY + 360);
  $('nI').style.opacity = Number(ins.getAttribute('opacity')); $('nW').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
