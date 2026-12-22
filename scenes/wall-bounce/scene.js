// Light bouncing round an idealised room whose surfaces all reflect a fraction ρ: bounce k adds
// ρ^k of the direct light, so the bounces sum to ρ/(1 − ρ) of it. ρ = 0.8 → 4× (room 5× as
// bright as the fixtures alone); ρ = 0.05 → 0.05×.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };

const NMAX = 30;
const kShown = t => NMAX * ease(t, beats.bounce.start + 2.0, beats.sum.start + 3.0) ** 2;   // bounces revealed
const rho = t => lerp(P.rho_white, P.rho_black, ease(t, beats.black.start + 0.2, beats.black.start + 1.6));
const partial = (r, k) => { let s = 0; for (let i = 1; i <= Math.floor(k); i++) s += r ** i; const f = k - Math.floor(k); return s + f * r ** (Math.floor(k) + 1); };

const RX0 = 300, RX1 = 780, RY0 = 470, RY1 = 850;
const BX = 150, BY = 1080, BH = 70, U = 150;   // bar: 150 px = the light of the fixtures alone

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <polygon points="540,${RY0 + 30} 430,${RY1} 650,${RY1}" fill="${C.ivory}" fill-opacity="0.12"/>
  <rect id="walls" x="${RX0}" y="${RY0}" width="${RX1 - RX0}" height="${RY1 - RY0}" fill="none" stroke-width="12"/>
  <rect x="510" y="${RY0 + 6}" width="60" height="26" rx="4" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="2"/>
  <text id="roomT" x="540" y="${RY1 + 50}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}"></text>
  <text x="${BX}" y="${BY - 30}" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">LIGHT IN THE ROOM</text>
  <rect id="ghost" x="${BX}" y="${BY}" height="${BH}" fill="none" stroke="${C.ivory}" stroke-width="2" stroke-dasharray="8 6"/>
  <text id="ghostT" y="${BY + BH + 36}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.ivory}">White room</text>
  <rect x="${BX}" y="${BY}" width="${U}" height="${BH}" fill="${C.ivory}"/>
  <g id="segs"></g>
  <text x="${BX}" y="${BY + BH + 36}" font-family="Manrope" font-size="22" fill="${C.ivory}">Fixtures alone</text>
  <text id="segT" y="${BY + BH + 70}" font-family="Manrope" font-size="22" fill="${C.brass}">+ every bounce</text>
  <text x="540" y="${BY + BH + 150}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Idealised room: light bounces evenly off every surface</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagR"><span class="va-label">Walls reflect</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagB"><span class="va-label">Light from bounces</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const r = rho(t), k = kShown(t);
  const w = $s('walls');
  w.setAttribute('stroke', C.ivory); w.setAttribute('stroke-opacity', 0.15 + 0.85 * r);
  $s('roomT').textContent = r > 0.4 ? 'White walls' : 'Black drapes';
  // a zig-zag of one bounce path, each leg fainter by ρ (illustrative)
  let x = 540, y = RY1;
  const pts = [[RX1, 640], [RX0, 520], [RX1, 760], [RX0, 840], [RX1, 560], [RX0, 700]];
  let rays = '';
  pts.forEach((p, i) => { if (i < Math.ceil(Math.min(k, 6))) rays += `<line x1="${x}" y1="${y}" x2="${p[0]}" y2="${p[1]}" stroke="${C.brass}" stroke-width="3" stroke-opacity="${(r ** (i + 1)).toFixed(3)}"/>`; [x, y] = p; });
  $s('segs').innerHTML = rays;
  // bounce segments in the bar
  let seg = '', xx = BX + U;
  for (let i = 1; i <= Math.ceil(k); i++) {
    const frac = Math.min(1, k - (i - 1));
    const wd = U * r ** i * frac;
    seg += `<rect x="${xx}" y="${BY}" width="${wd}" height="${BH}" fill="${C.brass}" fill-opacity="${i % 2 ? 0.85 : 0.6}"/>`;
    xx += wd;
  }
  $s('segs').insertAdjacentHTML('beforeend', seg);
  $s('segT').setAttribute('x', BX + U + 8); $s('segT').setAttribute('opacity', ramp(t, beats.bounce.start + 2, beats.bounce.start + 2.5));
  const gOn = ramp(t, beats.black.start + 0.2, beats.black.start + 0.8);
  const gw = U * (1 + P.rho_white / (1 - P.rho_white));
  $s('ghost').setAttribute('width', gw); $s('ghost').setAttribute('opacity', gOn);
  $s('ghostT').setAttribute('x', BX + gw); $s('ghostT').setAttribute('opacity', gOn);
  const bounced = partial(r, k);
  const show = ramp(t, beats.bounce.start, beats.bounce.start + 0.6) * end;
  $('tagR').style.opacity = show; $('tagB').style.opacity = show;
  $('tagR').querySelector('.val').textContent = Math.round(r * 100) + '%';
  $('tagR').querySelector('i').style.width = r * 100 + '%';
  $('tagB').querySelector('.val').textContent = '×' + bounced.toFixed(bounced < 0.995 ? 2 : 1);
  $('tagB').querySelector('i').style.width = clamp(bounced / 4) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
