// A gobo imaged by a thin lens: 1/f = 1/u + 1/v. f = 100 mm focused at v = 6 m puts the gobo at
// u ≈ 101.7 mm and magnifies it m = v/u ≈ 59×, inverted: a 30 mm pattern → about 1.77 m.
// The side view is a schematic (the 6 m throw is drawn with a break); the numbers are computed.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, V = P.image_m * 1000, U = 1 / (1 / P.f_mm - 1 / V), M = V / U;

const AY = 760, GX = 170, LX = 330, WX = 940, GH = 50, IH = GH * (WX - LX) / (LX - GX);   // chief ray through the lens centre
// an asymmetric "F"-like mark, drawn from rectangles in a 100×100 box
const mark = (x, y, s, flip) => {
  const R = [[0, 0, 22, 100], [0, 0, 80, 22], [0, 40, 60, 20]];
  return R.map(([a, b, w, h]) => {
    let rx = a, ry = b;
    if (flip) { rx = 100 - a - w; ry = 100 - b - h; }
    return `<rect x="${x + rx * s}" y="${y + ry * s}" width="${w * s}" height="${h * s}" fill="${C.ivory}"/>`;
  }).join('');
};

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text x="540" y="480" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">FROM THE SIDE (NOT TO SCALE)</text>
  <line x1="${GX - 40}" x2="${WX}" y1="${AY}" y2="${AY}" stroke="${C.ivory}" stroke-opacity="0.2" stroke-dasharray="4 8"/>
  <line x1="${GX}" x2="${GX}" y1="${AY}" y2="${AY - GH}" stroke="${C.brass}" stroke-width="8"/>
  <circle cx="${GX}" cy="${AY - GH}" r="9" fill="${C.brass}"/>
  <text x="${GX}" y="${AY + 50}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Gobo</text>
  <ellipse cx="${LX}" cy="${AY}" rx="14" ry="215" fill="${C.ivory}" fill-opacity="0.12" stroke="${C.ivory}" stroke-width="3"/>
  <text x="${LX}" y="${AY + 250}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Lens</text>
  <line x1="${WX}" x2="${WX}" y1="${AY - 280}" y2="${AY + 280}" stroke="${C.ivory}" stroke-width="6"/>
  <text x="${WX - 14}" y="${AY - 290}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">Wall</text>
  <g id="rays">
   <line x1="${GX}" y1="${AY - GH}" x2="${WX}" y2="${AY + IH}" stroke="${C.brass}" stroke-width="3"/>
   <polyline points="${GX},${AY - GH} ${LX},${AY - GH} ${WX},${AY + IH}" fill="none" stroke="${C.brass}" stroke-width="3" stroke-opacity="0.6"/>
   <polyline points="${GX},${AY - GH} ${LX},${AY + IH} ${WX},${AY + IH}" fill="none" stroke="${C.brass}" stroke-width="3" stroke-opacity="0.6"/>
  </g>
  <g id="img"><line x1="${WX}" x2="${WX}" y1="${AY}" y2="${AY + IH}" stroke="${C.brass}" stroke-width="10"/><circle cx="${WX}" cy="${AY + IH}" r="12" fill="${C.brass}"/></g>
  <g id="dims">
   <text x="${(GX + LX) / 2}" y="${AY - 140}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">${Math.round(U)} mm</text>
   <text x="${(LX + WX) / 2}" y="${AY - 140}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">${P.image_m} m</text>
   <path d="M${(LX + WX) / 2 - 12},${AY - 8} l10,16 M${(LX + WX) / 2 + 2},${AY - 8} l10,16" stroke="${C.ivory}" stroke-width="3"/>
  </g>
  <g id="front">
   <text x="290" y="1062" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">THE GOBO</text>
   <text x="790" y="1062" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">ON THE WALL</text>
   <circle cx="290" cy="1210" r="80" fill="${C.charcoal}" stroke="${C.ivory}" stroke-opacity="0.5"/>
   <g id="gA">${mark(255, 1175, 0.7, false)}</g><g id="gB">${mark(255, 1175, 0.7, true)}</g>
   <circle cx="790" cy="1210" r="130" fill="${C.brass}" fill-opacity="0.14" stroke="${C.brass}" stroke-opacity="0.6"/>
   <g id="wA">${mark(730, 1150, 1.2, true)}</g><g id="wB">${mark(730, 1150, 1.2, false)}</g>
   <text id="szA" x="290" y="1330" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">${P.gobo_mm} mm</text>
   <text id="szB" x="790" y="1380" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">${(P.gobo_mm * M / 1000).toFixed(2)} m</text>
  </g>
  <text x="540" y="1430" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Single thin lens, focal length ${P.f_mm} mm</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagT"><span class="va-label">Throw to the wall</span><span class="val">${P.image_m} m</span><div class="bar"><i style="width:60%"></i></div></div>
  <div class="va-tag right" id="tagM"><span class="va-label">Magnified</span><span class="val">×${Math.round(M)}</span><div class="bar"><i style="width:80%"></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  $s('rays').setAttribute('opacity', ramp(t, beats.lens.start + 1, beats.lens.start + 1.8));
  $s('img').setAttribute('opacity', ramp(t, beats.cross.start + 0.5, beats.cross.start + 1.0));
  $s('dims').setAttribute('opacity', ramp(t, beats.size.start, beats.size.start + 0.5));
  $s('front').setAttribute('opacity', ramp(t, beats.cross.start + 1.5, beats.cross.start + 2.0));
  const rev = ramp(t, beats.takeaway.start + 0.3, beats.takeaway.start + 0.8);   // the gobo cut reversed
  $s('gA').setAttribute('opacity', 1 - rev); $s('gB').setAttribute('opacity', rev);
  $s('wA').setAttribute('opacity', 1 - rev); $s('wB').setAttribute('opacity', rev);
  const sz = ramp(t, beats.size.start + 1, beats.size.start + 1.5);
  $s('szA').setAttribute('opacity', sz); $s('szB').setAttribute('opacity', sz);
  const show = ramp(t, beats.lens.start, beats.lens.start + 0.6) * end;
  $('tagT').style.opacity = show; $('tagM').style.opacity = show * ramp(t, beats.size.start, beats.size.start + 0.5);
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
