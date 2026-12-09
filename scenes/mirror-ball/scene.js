// The middle row of a mirror ball, seen from above. A spotlight comes from the left. Every facet
// whose face is in the beam and turned towards the light reflects it: r = d − 2(d·n)n. Rays run to
// a round wall centred on the ball, and the spot is where they meet it. One facet is followed:
// the tags give how far the ball has turned since "Turn" and how far that facet's spot has moved.
// Spot speed on the wall = angular speed of the spot × wall distance = 2ω·R.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, DEG = Math.PI / 180, NF = P.facets, STEP = 360 / NF;
const CX = 540, CY = 900, BR = 92, BEAM = 72;           // ball centre, ball radius, beam half-width (px)
const PXM = 50;                                          // px per metre for the wall
const tTurn = wordAt(beats.rule, /^turn/i);
const phi = t => P.ball_deg_per_s * (t - tTurn);        // ball angle since "Turn", degrees
const A0 = 140;                                          // the followed facet's normal at tTurn (screen angle)
const wallM = t => lerp(P.wall_m_near, P.wall_m_far, ramp(t, beats.takeaway.start + 0.3, beats.takeaway.start + 2.4));

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <circle id="wall" cx="${CX}" cy="${CY}" fill="none" stroke="${C.grey}" stroke-width="6" stroke-opacity="0.7"/>
  <rect x="0" y="${CY - BEAM}" width="${CX}" height="${2 * BEAM}" fill="${C.brass}" fill-opacity="0.16"/>
  <g id="rays"></g>
  <polygon id="ball" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="2"/>
  <g id="facets"></g>
  <g id="spots"></g>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagB"><span class="va-label">Ball turned</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagS"><span class="va-label">Its spot moved</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-note va-label" id="nL" style="text-align:center;border-left:none;padding:6px 10px">Spotlight</div>
  <div class="va-note va-label" id="nV" style="text-align:center;border-left:none;padding:6px 10px">Top view · middle row of mirrors · one turn a minute</div>
  <div class="va-note va-label" id="nW" style="text-align:center;border-left:none;padding:6px 10px"></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);
const at = (el, x, yy, tf = 'translate(-50%, -50%)') => { el.style.left = x + 'px'; el.style.top = yy + 'px'; el.style.transform = tf; };

function hitWall(px, py, rx, ry, R) {     // ray from (px,py) along unit (rx,ry) to circle radius R at centre
  const ox = px - CX, oy = py - CY, b = ox * rx + oy * ry, c = ox * ox + oy * oy - R * R;
  const s = -b + Math.sqrt(b * b - c); return [px + s * rx, py + s * ry];
}
const spotAngle = a => ((2 * a + 180) % 360 + 360) % 360;   // reflection of d = (1,0) in normal at angle a

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const R = wallM(t) * PXM; $s('wall').setAttribute('r', R);
  const lightOn = ramp(t, beats.light.start, beats.light.start + 0.8);
  const follow = ramp(t, tTurn - 0.6, tTurn);
  const ph = phi(t);
  let poly = '', fac = '', rays = '', spots = '';
  for (let i = 0; i < NF; i++) {
    const a = A0 + ph + i * STEP, ar = a * DEG;
    const nx = Math.cos(ar), ny = Math.sin(ar);
    const half = STEP / 2 * DEG;
    const p1 = [CX + BR * Math.cos(ar - half), CY + BR * Math.sin(ar - half)], p2 = [CX + BR * Math.cos(ar + half), CY + BR * Math.sin(ar + half)];
    poly += `${p1[0].toFixed(1)},${p1[1].toFixed(1)} `;
    const fx = (p1[0] + p2[0]) / 2, fy = (p1[1] + p2[1]) / 2;
    const lit = nx < 0 && Math.abs(fy - CY) < BEAM;
    const me = i === 0;
    fac += `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="${me && follow > 0 ? C.brass : C.ivory}" stroke-opacity="${me ? lerp(lit ? 0.9 : 0.35, 1, follow) : lit ? 0.9 : 0.35}" stroke-width="${me ? lerp(4, 9, follow) : 4}"/>`;
    if (lit && lightOn > 0) {
      const dot = nx; const rx = 1 - 2 * dot * nx, ry = -2 * dot * ny;
      const [wx, wy] = hitWall(fx, fy, rx, ry, R);
      const hi = me ? follow : 0;
      rays += `<line x1="${fx.toFixed(1)}" y1="${fy.toFixed(1)}" x2="${wx.toFixed(1)}" y2="${wy.toFixed(1)}" stroke="${hi > 0.5 ? C.brass : C.ivory}" stroke-opacity="${(lightOn * lerp(0.35, 0.9, hi)).toFixed(3)}" stroke-width="${lerp(2.5, 5, hi)}"/>`;
      spots += `<circle cx="${wx.toFixed(1)}" cy="${wy.toFixed(1)}" r="${lerp(10, 18, hi)}" fill="${hi > 0.5 ? C.brass : C.ivory}" fill-opacity="${lightOn}"/>`;
    }
  }
  $s('ball').setAttribute('points', poly); $s('facets').innerHTML = fac; $s('rays').innerHTML = rays; $s('spots').innerHTML = spots;

  const show = follow * end;
  const turned = Math.max(0, ph), moved = 2 * turned;    // checked: spotAngle(A0+ph) − spotAngle(A0) = 2·ph
  $('tagB').style.opacity = show; $('tagS').style.opacity = show;
  $('tagB').querySelector('.val').textContent = `${turned.toFixed(0)}°`;
  $('tagS').querySelector('.val').textContent = `${((spotAngle(A0 + turned) - spotAngle(A0) + 360) % 360).toFixed(0)}°`;
  $('tagB').querySelector('i').style.width = clamp(turned / 60) * 100 + '%';
  $('tagS').querySelector('i').style.width = clamp(moved / 60) * 100 + '%';
  at($('nL'), 110, CY - BEAM - 34);
  at($('nV'), 540, CY + P.wall_m_far * PXM + 50);
  const wOn = ramp(t, beats.takeaway.start, beats.takeaway.start + 0.5) * end;
  const v = 2 * P.ball_deg_per_s * DEG * wallM(t);
  $('nW').textContent = `Wall ${wallM(t).toFixed(1)} m away · spot crosses it at ${v.toFixed(1)} m/s`;
  at($('nW'), 540, CY - P.wall_m_far * PXM - 46);
  $('nL').style.opacity = lightOn * end * (1 - ramp(t, beats.takeaway.start, beats.takeaway.start + 0.4)); $('nV').style.opacity = ramp(t, beats.light.start, beats.light.start + 0.6) * end; $('nW').style.opacity = wOn;
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
