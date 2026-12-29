// Spot the mistake: a speaker at chest height is blocked by the first people in front of it.
// Side view to scale. A row has a clear line if the straight path from speaker to ear passes above
// the head (1.75 m) of everyone standing in front. Low (1.2 m): 1 row of 8. High (3.2 m): 8 of 8.
import { loadPost, Frame, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, M = 88, X0 = 160, G = 1270;              // 88 px per metre, G = floor
const px = x => X0 + x * M, py = h => G - h * M;
const ROWS = Array.from({ length: P.rows }, (_, i) => P.first_row_m + i);
const blockedAt = (r, s) => ROWS.find(x => x < r && s + (P.ear_m - s) * x / r < P.head_m);

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text id="count" x="540" y="760" text-anchor="middle" font-family="Instrument Serif" font-size="300" fill="${C.brass}"></text>
  <g id="wrong"><text x="540" y="560" text-anchor="middle" font-family="Instrument Serif" font-size="84" fill="${C.ivory}">The speaker is</text><text x="540" y="650" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="84" fill="${C.brass}">too low</text></g>
  <g id="right"><text x="540" y="560" text-anchor="middle" font-family="Instrument Serif" font-size="84" fill="${C.ivory}">Raise it</text><text x="540" y="650" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="84" fill="${C.brass}">above the heads</text></g>
  <line x1="90" x2="990" y1="${G}" y2="${G}" stroke="${C.ivory}" stroke-width="4"/>
  <g id="bass" fill="none" stroke="${C.ivory}" stroke-width="3"></g>
  <g id="rays"></g>
  ${ROWS.map((r, i) => `<g id="p${i}"><circle cx="${px(r)}" cy="${py(P.head_m - 0.14)}" r="${0.14 * M}"/><rect x="${px(r) - 17}" y="${py(1.43)}" width="34" height="${0.72 * M}" rx="13"/><rect x="${px(r) - 13}" y="${py(0.8)}" width="11" height="${0.8 * M}" rx="4"/><rect x="${px(r) + 2}" y="${py(0.8)}" width="11" height="${0.8 * M}" rx="4"/></g>`).join('')}
  <line id="pole" x1="${X0 - 14}" x2="${X0 - 14}" y2="${G}" stroke="${C.grey}" stroke-width="6"/>
  <path d="M${X0 - 14},${G - 40} L${X0 - 50},${G} M${X0 - 14},${G - 40} L${X0 + 22},${G}" stroke="${C.grey}" stroke-width="6"/>
  <g id="spk"><rect x="-44" y="-34" width="46" height="78" rx="6" fill="${C.charcoal}" stroke="${C.ivory}" stroke-width="3"/><circle cx="-21" cy="0" r="9" fill="${C.brass}"/><circle cx="-21" cy="26" r="12" fill="none" stroke="${C.ivory}" stroke-width="3"/></g>
  <circle id="ring" cx="${X0 - 21}" r="74" fill="none" stroke="${C.brass}" stroke-width="5"/>
  <text x="540" y="${G + 60}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Drawn to scale: standing rows, one metre apart</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagH"><span class="va-label">Speaker height</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagR"><span class="va-label">Clear line to</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const c0 = beats.look.end - 3.05, n = t - c0;
  $s('count').textContent = n >= 0 && n < 3 ? 3 - Math.floor(n) : '';
  $s('count').setAttribute('opacity', 1 - 0.7 * (Math.max(0, n) % 1));
  const s = lerp(P.low_m, P.high_m, ramp(t, beats.fix.start + 0.2, beats.fix.start + 2));
  const on = ramp(t, beats.reveal.start + 0.2, beats.reveal.start + 0.9);
  $s('wrong').setAttribute('opacity', on * (1 - ramp(t, beats.fix.start - 0.1, beats.fix.start + 0.3)));
  $s('right').setAttribute('opacity', ramp(t, beats.fix.start + 0.4, beats.fix.start + 0.9));
  $s('spk').setAttribute('transform', `translate(${X0},${py(s)})`);
  $s('pole').setAttribute('y1', py(s) + 40);
  $s('ring').setAttribute('cy', py(s) + 5);
  $s('ring').setAttribute('opacity', on * (1 - ramp(t, beats.why.start, beats.why.start + 0.4)));
  let clear = 0, rays = '';
  ROWS.forEach((r, i) => {
    const b = blockedAt(r, s), e = b ? b - 0.17 : r, ok = !b;
    if (ok) clear++;
    const h = s + (P.ear_m - s) * e / r;
    rays += `<line x1="${X0}" y1="${py(s)}" x2="${px(e)}" y2="${py(h)}" stroke="${ok ? C.brass : C.grey}" stroke-width="3" stroke-opacity="${ok ? 0.9 : 0.8}"/>`;
    const g = $s('p' + i);
    g.setAttribute('fill', ok && on > 0.5 ? C.brass : on > 0.5 ? C.grey : C.ivory);
    g.setAttribute('fill-opacity', on > 0.5 && !ok ? 0.55 : 0.9);
  });
  $s('rays').innerHTML = rays; $s('rays').setAttribute('opacity', on);
  // bass: long waves that carry on past the crowd
  const bOn = ramp(t, beats.why.end - 2.4, beats.why.end - 1.9) * (1 - ramp(t, beats.fix.start - 0.1, beats.fix.start + 0.3));
  let w = ''; for (let k = 0; k < 4; k++) { const R = ((t * 0.35 + k / 4) % 1) * 860, a = Math.min(1.2, 420 / Math.max(R, 1));
    const y0 = py(s), A = Math.asin(Math.min(1, (G - y0) / Math.max(R, 1)));
    w += `<path d="M${X0 + R * Math.cos(a)},${y0 - R * Math.sin(a)} A${R},${R} 0 0 1 ${X0 + R * Math.cos(A)},${y0 + R * Math.sin(A)}" stroke-opacity="${0.6 * (1 - R / 900)}"/>`; }
  $s('bass').innerHTML = w; $s('bass').setAttribute('opacity', bOn);
  $('tagH').style.opacity = on * end; $('tagR').style.opacity = on * end;
  $('tagH').querySelector('.val').textContent = s.toFixed(1) + ' m';
  $('tagH').querySelector('i').style.width = s / 4 * 100 + '%';
  $('tagR').querySelector('.val').textContent = `${clear} of ${P.rows} rows`;
  $('tagR').querySelector('i').style.width = clear / P.rows * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
