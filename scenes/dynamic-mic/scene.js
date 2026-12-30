// A moving-coil microphone and a moving-coil loudspeaker share the same parts: diaphragm, coil, magnet.
// Coil position x = sin(ωt); the voltage it makes follows its speed (e = B·l·v), so it is drawn as cos(ωt).
// Slowed down and simplified: movement is exaggerated so it can be seen.
import { loadPost, Frame, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const W = 2 * Math.PI * 0.8, AMP = 17;                          // 0.8 movements a second on screen

const magnet = `<g fill="${C.charcoal}" stroke="${C.grey}" stroke-width="3"><path d="M40,-150 H200 V150 H40 V95 H150 V45 H40 V-45 H150 V-95 H40 Z"/></g>`;
const unit = id => `
 <g id="${id}"><g id="${id}W" fill="none" stroke="${C.ivory}" stroke-width="5"></g>
  <path id="${id}V" fill="none" stroke="${C.brass}" stroke-width="5"/>
  ${magnet}
  ${id === 'spk' ? `<path d="M-120,-222 L40,-150 M-120,222 L40,150" stroke="${C.grey}" stroke-width="5" fill="none"/>` : `<path d="M20,-175 L40,-150 M20,175 L40,150" stroke="${C.grey}" stroke-width="5"/>`}
  <path id="${id}D" fill="none" stroke="${C.ivory}" stroke-width="7" stroke-linejoin="round"/>
  <g id="${id}C" fill="${C.brass}"><rect x="8" y="-82" width="92" height="24" rx="4"/><rect x="8" y="58" width="92" height="24" rx="4"/>
   ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${22 + i * 14},-82 V-58 M${22 + i * 14},58 V82" stroke="${C.obsidian}" stroke-width="3"/>`).join('')}</g>
 </g>`;
const lab = (id, x, y, s, a = 'middle') => `<text id="${id}" x="${x}" y="${y}" text-anchor="${a}" font-family="Manrope" font-size="28" fill="${C.ivory}">${s}</text>`;

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <g id="body" fill="${C.charcoal}" stroke="${C.grey}" stroke-width="4"><path d="M690,700 L990,755 V985 L690,1040 Z"/><circle cx="560" cy="870" r="285"/></g>
  <g id="micG">${unit('mic')}</g><g id="spkG">${unit('spk')}</g>
  <g id="labels">
   <path d="M532,738 L420,520 M590,800 L540,520 M720,740 L770,520" stroke="${C.grey}" stroke-width="2"/>
   ${lab('l1', 360, 500, 'Diaphragm')}${lab('l2', 545, 500, 'Coil')}${lab('l3', 775, 500, 'Magnet')}
  </g>
  <g id="io">${lab('io1', 210, 560, 'Sound in')}${lab('io2', 890, 560, 'Voltage out')}</g>
  <g id="heads" font-family="Instrument Serif" font-size="58" text-anchor="middle">
   <text x="540" y="480" fill="${C.ivory}">Microphone: <tspan font-style="italic" fill="${C.brass}">sound in, voltage out</tspan></text>
   <text id="h2" x="540" y="900" fill="${C.ivory}">Loudspeaker: <tspan font-style="italic" fill="${C.brass}">voltage in, sound out</tspan></text>
  </g>
  <text x="540" y="1395" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.grey}">Simplified cutaway, slowed down, movement exaggerated</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);
const frame = new Frame(document.getElementById('ui'), post);

function draw(id, t, amp, waves, volts) {
  const d = AMP * amp * Math.sin(W * t);
  $s(id + 'C').setAttribute('transform', `translate(${d},0)`);
  $s(id + 'D').setAttribute('d', id === 'spk'
    ? `M${-120},-222 Q${-140 + d},-215 ${-118 + d},-200 L${8 + d},-70 Q${-45 + d},0 ${8 + d},70 L${-118 + d},200 Q${-140 + d},215 -120,222`
    : `M20,-175 Q${-25 + d},-125 ${8 + d},-70 Q${-62 + d},0 ${8 + d},70 Q${-25 + d},125 20,175`);
  // wavefronts: towards the microphone, away from the loudspeaker
  let w = ''; const near = id === 'spk' ? -170 : -75, far = -430;
  for (let k = 0; k < 4; k++) {
    let u = (t * 0.8 / 2 + k / 4) % 1; if (id === 'spk') u = 1 - u;
    const x = lerp(far, near, u), fade = Math.min(1, 5 * u, 5 * (1 - u)), hgt = 110, bow = id === 'spk' ? -38 : 38;
    w += `<path d="M${x},${-hgt} Q${x + bow},0 ${x},${hgt}" stroke-opacity="${(0.75 * fade).toFixed(3)}"/>`;
  }
  $s(id + 'W').innerHTML = w; $s(id + 'W').setAttribute('opacity', waves);
  let p = ''; for (let x = 206; x <= 430; x += 4) { const lag = (x - 206) / 190 * (id === 'spk' ? -1 : 1); p += `${p ? 'L' : 'M'}${x},${(-58 * amp * Math.cos(W * (t - lag))).toFixed(1)}`; }
  $s(id + 'V').setAttribute('d', p); $s(id + 'V').setAttribute('opacity', volts);
}

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.4, beats.hook.end) * end);
  const work = ramp(t, beats.work.start, beats.work.start + 0.7), vOn = ramp(t, beats.work.start + 1.4, beats.work.start + 2.2);
  const split = ramp(t, beats.reverse.start - 0.1, beats.reverse.start + 0.9);
  const sOn = ramp(t, beats.reverse.start + 0.5, beats.reverse.start + 1.2);
  draw('mic', t, work, work, vOn); draw('spk', t, 1, 1, 1);
  $s('micG').setAttribute('transform', `translate(${lerp(540, 540, split)},${lerp(870, 670, split)}) scale(${lerp(1.08, 0.82, split)})`);
  $s('spkG').setAttribute('transform', `translate(540,1130) scale(0.82)`); $s('spkG').setAttribute('opacity', sOn);
  $s('body').setAttribute('opacity', 1 - work);
  $s('labels').setAttribute('opacity', Math.max(0, 1 - 3 * split));
  const on = re => ramp(t, wordAt(beats.inside, re, beats.inside.start + 2) - 0.1, wordAt(beats.inside, re, beats.inside.start + 2) + 0.3);
  $s('l1').setAttribute('fill-opacity', lerp(0.35, 1, on(/^diaphragm/))); $s('l2').setAttribute('fill-opacity', lerp(0.35, 1, on(/^coil/))); $s('l3').setAttribute('fill-opacity', lerp(0.35, 1, on(/^magnet/)));
  $s('io').setAttribute('transform', 'translate(0,560)'); $s('io').setAttribute('opacity', work * Math.max(0, 1 - 3 * split)); $s('io2').setAttribute('opacity', vOn);
  $s('heads').setAttribute('opacity', Math.max(0, 3 * split - 2));
  $s('h2').setAttribute('opacity', sOn);
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
