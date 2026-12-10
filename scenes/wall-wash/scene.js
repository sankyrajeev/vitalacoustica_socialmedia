// Uplights at the foot of a wall, wall seen from the front. Each fixture sits wall_gap_m out from
// the wall, aimed straight up, with intensity I(θ) = cos^n θ (half intensity at beam_deg/2).
// Illuminance on the wall: E = I(θ)·cos(incidence)/r² = I·gap/r³. Shown as brightness with a
// fixed exposure. "Evenness" is min ÷ max of E along the line at check_height_m across the wall.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const P = spec.params, D = P.wall_gap_m;
const N = Math.log(0.5) / Math.log(Math.cos(P.beam_deg / 2 * Math.PI / 180));
const W = { x: 108, y: 560, w: 864, h: 720, m: 4.8, hm: 4.0 };   // wall rect, metres
const PX = W.w / W.m;
const spacing = t => lerp(P.spacing_start_m, P.spacing_end_m, ramp(t, beats.closer.start + 0.3, beats.closer.start + 2.8));
function E(x, z, s) {
  let e = 0; const k0 = Math.floor((x - 3) / s), k1 = Math.ceil((x + 3) / s);
  for (let k = k0; k <= k1; k++) {
    const dx = x - k * s, r2 = dx * dx + z * z + D * D, r = Math.sqrt(r2), c = z / r;
    if (c > 0) e += c ** N * D / (r2 * r);
  }
  return e;
}
let ref = 0; for (let i = 0; i <= 200; i++) ref = Math.max(ref, E(-W.m / 2 + W.m * i / 200, P.check_height_m, P.spacing_start_m));

const stage = document.getElementById('stage');
stage.innerHTML = `
<canvas id="cv" width="${W.w / 4}" height="${W.h / 4}" style="position:absolute;left:${W.x}px;top:${W.y}px;width:${W.w}px;height:${W.h}px;image-rendering:auto"></canvas>
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <rect x="${W.x}" y="${W.y}" width="${W.w}" height="${W.h}" fill="none" stroke="${C.grey}" stroke-width="3" stroke-opacity="0.6"/>
  <line id="chk" x1="${W.x}" x2="${W.x + W.w}" y1="${W.y + W.h - P.check_height_m * PX}" y2="${W.y + W.h - P.check_height_m * PX}" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="14 12"/>
  <g id="fx"></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const cv = $s('cv'), ctx = cv.getContext('2d'), img = ctx.createImageData(cv.width, cv.height);
const c0 = rgb(C.charcoal), c1 = rgb(C.brass), c2 = rgb(C.ivory);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagS"><span class="va-label">Spacing</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagE"><span class="va-label">Evenness at 1.5 m</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px">Wall, front view · uplights 30 cm out, 30° beams</div>
  <div class="va-note va-label" id="nE" style="text-align:center;border-left:none;padding:6px 10px">Evenness: darkest ÷ brightest along the dashed line</div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  const vis = ramp(t, beats.hook.end - 0.6, beats.hook.end) * end;
  $s('all').setAttribute('opacity', vis); cv.style.opacity = vis;
  const s = spacing(t), on = ramp(t, beats.cone.start + 0.3, beats.cone.start + 1.5);
  const cw = cv.width, ch = cv.height;
  for (let j = 0; j < ch; j++) {
    const z = (ch - j - 0.5) / ch * W.hm;
    for (let i = 0; i < cw; i++) {
      const x = -W.m / 2 + (i + 0.5) / cw * W.m;
      const L = on * (1 - Math.exp(-1.6 * E(x, z, s) / ref));
      const hi = clamp((L - 0.75) / 0.25);
      const o = (j * cw + i) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = lerp(lerp(c0[k], c1[k], clamp(L / 0.75)), c2[k], hi);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  let fx = '';
  for (let k = Math.ceil(-W.m / 2 / s); k * s <= W.m / 2 + 1e-9; k++) fx += `<rect x="${W.x + W.w / 2 + k * s * PX - 18}" y="${W.y + W.h + 6}" width="36" height="22" rx="4" fill="${C.obsidian}" stroke="${C.ivory}" stroke-width="3"/>`;
  $s('fx').innerHTML = fx;
  let mn = Infinity, mx = 0;
  for (let i = 0; i <= 240; i++) { const e = E(-W.m / 2 + W.m * i / 240, P.check_height_m, s); mn = Math.min(mn, e); mx = Math.max(mx, e); }
  const ev = mn / mx;
  const show = ramp(t, beats.cone.start, beats.cone.start + 0.6) * end;
  $('tagS').style.opacity = show; $('tagE').style.opacity = show;
  $('tagS').querySelector('.val').textContent = `${s.toFixed(2)} m`;
  $('tagS').querySelector('i').style.width = clamp(s / 2) * 100 + '%';
  $('tagE').querySelector('.val').textContent = `${Math.round(ev * 100)}%`;
  $('tagE').querySelector('i').style.width = ev * 100 + '%';
  at($("nW"), 540, W.y + W.h + 58); $('nW').style.opacity = show;
  at($('nE'), 540, W.y - 40); $('nE').style.opacity = show;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
