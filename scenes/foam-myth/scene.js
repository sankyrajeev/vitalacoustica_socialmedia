// Myth or fact: foam soundproofs a room. Verdict: myth.
// Mass law (simplified): sound insulation rises about 20·log10(2) ≈ 6 dB per doubling of the
// wall's mass per square metre, so the extra blocked compared with foam is 20·log10(m / m_foam).
// Foam panels ~1.5 kg/m², plasterboard ~10 kg/m² (+16 dB), brick ~200 kg/m² (+42 dB).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params;
const extra = m => 20 * Math.log10(m / P.foam);
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const ROWS = [
  { name: 'Foam panels', m: P.foam },
  { name: 'One sheet of plasterboard', m: P.board },
  { name: 'Solid brick wall', m: P.brick },
];
const BX = 170, BW = 700, BY0 = 900, DY = 150, DBMAX = 45;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <g id="stamp"><rect x="-220" y="-95" width="440" height="190" rx="12" fill="none" stroke="${C.brass}" stroke-width="6"/>
   <text x="0" y="40" text-anchor="middle" font-family="Instrument Serif" font-size="130" letter-spacing="10" fill="${C.brass}">${P.verdict}</text></g>
  <g id="dbl">
   <text x="540" y="640" text-anchor="middle" font-family="Instrument Serif" font-size="64" fill="${C.ivory}">Double the weight,</text>
   <text x="540" y="712" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="64" fill="${C.brass}">about 6 dB more blocked</text>
  </g>
  <g id="rows">
   <text x="${BX}" y="${BY0 - 60}" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">EXTRA SOUND BLOCKED, COMPARED WITH FOAM</text>
   ${ROWS.map((r, i) => `<g id="r${i}">
    <text x="${BX}" y="${BY0 + i * DY}" font-family="Manrope" font-size="26" fill="${C.ivory}">${r.name}</text>
    <text x="${BX + BW}" y="${BY0 + i * DY}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.grey}">about ${r.m} kg per m²</text>
    <rect x="${BX}" y="${BY0 + i * DY + 20}" width="${BW}" height="44" rx="4" fill="${C.charcoal}"/>
    <rect id="b${i}" x="${BX}" y="${BY0 + i * DY + 20}" height="44" rx="4" fill="${i === 2 ? C.brass : C.ivory}" fill-opacity="${i === 2 ? 1 : 0.8}"/>
    <text id="v${i}" y="${BY0 + i * DY + 52}" font-family="Manrope" font-size="26" fill="${C.obsidian}"></text></g>`).join('')}
  </g>
  <text id="note" x="540" y="1390" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Simplified mass law: about 6 dB per doubling of weight</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagM"><span class="va-label">Wall weight</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagD"><span class="va-label">Extra blocked</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

const rowAt = i => [beats.compare.start, beats.compare.start + 0.8, wordAt(beats.compare, /^brick/, beats.compare.start + 1.6)][i];

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  // verdict stamp: pops in the middle, then settles at the top
  const pop = ease(t, beats.verdict.start, beats.verdict.start + 0.35);
  const up = ease(t, beats.verdict.end - 0.2, beats.verdict.end + 0.5);
  const sc = lerp(1.35, 1, pop) * lerp(1, 0.45, up);
  $s('stamp').setAttribute('transform', `translate(540,${lerp(900, 470, up)}) scale(${sc})`);
  $s('stamp').setAttribute('opacity', ramp(t, beats.verdict.start, beats.verdict.start + 0.2));
  $s('dbl').setAttribute('opacity', ramp(t, beats.mass.start + 0.2, beats.mass.start + 0.7));
  $s('rows').setAttribute('opacity', ramp(t, beats.compare.start - 0.3, beats.compare.start + 0.2));
  let cur = null;
  ROWS.forEach((r, i) => {
    const g = ease(t, rowAt(i), rowAt(i) + 0.8);
    const w = Math.max(i ? 0 : 4, BW * extra(r.m) / DBMAX * g);
    $s('b' + i).setAttribute('width', w);
    const v = $s('v' + i);
    v.textContent = i ? `+${Math.round(extra(r.m) * g)} dB` : 'baseline';
    v.setAttribute('x', i ? BX + Math.max(w, 140) - 14 : BX + 14);
    v.setAttribute('text-anchor', i ? 'end' : 'start');
    v.setAttribute('fill', i ? C.obsidian : C.grey);
    if (t >= rowAt(i)) cur = r;
  });
  // in the "mass" beat the tags count up the doublings from foam weight
  let m = P.foam;
  if (t >= beats.mass.start && t < beats.compare.start) {
    const k = Math.floor(clamp((t - beats.mass.start - 1.5) / 1.2, 0, 4));
    m = P.foam * 2 ** k;
  } else if (cur) m = cur.m;
  const show = ramp(t, beats.mass.start, beats.mass.start + 0.5) * end;
  $('tagM').style.opacity = show; $('tagD').style.opacity = show;
  $('tagM').querySelector('.val').textContent = (m < 10 ? m.toFixed(1) : Math.round(m)) + ' kg/m²';
  $('tagM').querySelector('i').style.width = clamp(Math.log2(m / P.foam) / Math.log2(P.brick / P.foam)) * 100 + '%';
  $('tagD').querySelector('.val').textContent = '+' + Math.round(extra(m)) + ' dB';
  $('tagD').querySelector('i').style.width = clamp(extra(m) / DBMAX) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
