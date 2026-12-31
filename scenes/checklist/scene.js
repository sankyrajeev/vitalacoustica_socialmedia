// Organiser checklist: three numbered cards. The active card is open with an illustration; finished
// cards fold into a ticked row. Reusable: spec.params.items = [{ title, art }], beats c1, c2, c3.
// Computed art: 'sun' (light through a window lands at h / tan(elevation)) and 'ceiling' (a 25° beam
// covers 2·h·tan(12.5°)).
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const ITEMS = spec.params.items, X = 100, W = 880, ROW = 116, GAP = 18, OPEN = 740, TOP = 320;
const cb = i => beats['c' + (i + 1)];
const txt = (x, y, s, size = 26, a = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Manrope" font-size="${size}" fill="${C.obsidian}" ${extra}>${s}</text>`;
const line = (x1, y1, x2, y2, w = 4, c = C.obsidian, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
const man = (x, y, h, fill = C.obsidian) => `<g transform="translate(${x},${y}) scale(${h / 1.75})" fill="${fill}"><circle cx="0" cy="-1.6" r="0.15"/><path d="M-0.24,-1.34 Q-0.24,-1.42 -0.14,-1.42 H0.14 Q0.24,-1.42 0.24,-1.34 V-0.8 H0.15 V0 H-0.15 V-0.8 H-0.24 Z"/></g>`;

// Each drawing gets u (0–1 through its beat) and t; origin at the centre of the open card's art area.
const ART = {
  walk(u) {                                                    // plan view: from the stage to the back row
    let s = `<rect x="-150" y="-250" width="300" height="46" rx="6" fill="${C.obsidian}"/>` + txt(0, -218, 'Stage', 24, 'middle', `style="fill:${C.ivory}"`);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) s += `<rect x="${-345 + c * 66 + (c > 4 ? 50 : 0)}" y="${-150 + r * 62}" width="44" height="36" rx="8" fill="${C.grey}" fill-opacity="0.55"/>`;
    const P = [[0, -178], [0, 232], [340, 232], [-340, 232]], len = [410, 340, 680], d = ramp(u, 0.12, 0.92) * 1430;
    let k = 0, q = d; while (k < 2 && q > len[k]) q -= len[k++];
    const f = clamp(q / len[k]), x = lerp(P[k][0], P[k + 1][0], f), y = lerp(P[k][1], P[k + 1][1], f);
    s += `<polyline points="${P.slice(0, k + 1).map(p => p.join(',')).join(' ')} ${x},${y}" fill="none" stroke="${C.brass}" stroke-width="7" stroke-dasharray="4 16" stroke-linecap="round"/>`;
    return s + `<circle cx="${x}" cy="${y}" r="20" fill="${C.brass}" stroke="${C.obsidian}" stroke-width="5"/>`;
  },
  mics(u, t) {
    return ['Lectern', 'Handheld', 'Headset'].map((n, i) => {
      const x = (i - 1) * 250, a = 0.12 + i * 0.27, on = ramp(u, a, a + 0.05) * (1 - ramp(u, a + 0.2, a + 0.25)), ok = ramp(u, a + 0.2, a + 0.27);
      let s = [`<path d="M0,40 V-70 Q0,-120 34,-140" fill="none" stroke="${C.obsidian}" stroke-width="8"/><rect x="24" y="-172" width="30" height="46" rx="15" transform="rotate(40 39 -149)" fill="${C.obsidian}"/><path d="M-72,40 H72 L52,130 H-52 Z" fill="${C.obsidian}"/>`,
        `<circle cx="0" cy="-122" r="46" fill="${C.obsidian}"/><path d="M-34,-82 H34 L22,130 H-22 Z" fill="${C.obsidian}"/><path d="M-36,-86 H36" stroke="${C.brass}" stroke-width="9"/>`,
        `<path d="M-104,130 Q-100,62 -34,54 V10 H34 V54 Q100,62 104,130 Z" fill="${C.grey}"/><ellipse cx="0" cy="-48" rx="66" ry="80" fill="${C.grey}"/><path d="M-70,-52 Q-72,-140 0,-140 Q72,-140 70,-52" fill="none" stroke="${C.obsidian}" stroke-width="8"/><rect x="-84" y="-70" width="24" height="46" rx="11" fill="${C.obsidian}"/><path d="M-72,-28 Q-66,14 -24,2" fill="none" stroke="${C.obsidian}" stroke-width="7"/><circle cx="-18" cy="0" r="11" fill="${C.obsidian}"/>`][i];
      for (let b = 0; b < 7; b++) { const lv = on * (0.55 + 0.45 * Math.abs(Math.sin(t * 5 + i + 2 * Math.sin(t * 2.3)))) * 7 > b; s += `<rect x="${-77 + b * 22}" y="182" width="17" height="30" rx="4" fill="${lv ? C.brass : C.grey}" fill-opacity="${lv ? 1 : 0.35}"/>`; }
      s += `<g opacity="${ok}"><circle cx="86" cy="-190" r="28" fill="${C.brass}"/><path d="M73,-190 L83,-179 L100,-202" fill="none" stroke="${C.obsidian}" stroke-width="6"/></g>`;
      return `<g transform="translate(${x},0)">${s}${txt(0, 262, n)}</g>`;
    }).join('');
  },
  quiet(u, t) {
    const wave = (y, f) => { let d = ''; for (let x = -240; x <= 350; x += 3) d += `${d ? 'L' : 'M'}${x},${(y + f(x)).toFixed(1)}`; return d; };
    const rows = [['Hum', x => 34 * Math.sin((x + t * 60) / 17)], ['Hiss', x => 24 * Math.sin((x + t * 50) * 1.9) * Math.sin((x + t * 50) * 0.37 + 1)], ['Air con', x => 24 * (Math.sin((x + t * 30) / 39) + 0.5 * Math.sin((x + t * 70) / 15 + 1))], ['Silence', () => 0]];
    return rows.map(([n, f], i) => { const y = -190 + i * 132, on = ramp(u, 0.15 + i * 0.13, 0.25 + i * 0.13);
      return `<g opacity="${0.15 + 0.85 * on}">${txt(-360, y + 9, n, 28, 'start')}<path d="${wave(y, f)}" fill="none" stroke="${i === 3 ? C.brass : C.obsidian}" stroke-width="${i === 3 ? 7 : 4}"/></g>`; }).join('');
  },
  sun(u) {                                                      // side view, 88 px per metre, room 7 m deep
    const M = 88, el = lerp(60, 10, ramp(u, 0.15, 0.7)) * Math.PI / 180, wx = -250, fl = 200, wall = wx + 7 * M, lo = 1.2, hi = 2.2;
    const hit = h => { const d = h / Math.tan(el) * M; return d < 7 * M ? [wx + d, fl] : [wall, fl - (h - 7 * Math.tan(el)) * M]; };
    const a = hit(lo), b = hit(hi), corner = a[1] === fl && b[1] < fl ? `${wall},${fl} ` : '';
    const sx = wx - 105, sy = fl - 1.7 * M - Math.tan(el) * 105;
    return `<polygon points="${wx},${fl - lo * M} ${a} ${corner}${b} ${wx},${fl - hi * M}" fill="${C.brass}" fill-opacity="0.45"/>
     ${line(wx, fl - 3.4 * M, wx, fl - hi * M, 10)}${line(wx, fl - lo * M, wx, fl, 10)}${line(wx - 5, fl - 3.4 * M, wall + 5, fl - 3.4 * M, 10)}${line(wall, fl - 3.4 * M, wall, fl, 10)}${line(wx - 120, fl, wall + 5, fl, 6)}
     <rect x="${wall - 22}" y="${fl - 2.6 * M}" width="12" height="${2.4 * M}" fill="${C.grey}"/>${txt(wall - 40, fl - 2.75 * M, 'Screen', 26, 'end')}
     <circle cx="${sx}" cy="${sy}" r="34" fill="${C.brass}" stroke="${C.obsidian}" stroke-width="4"/>${txt(50, 256, `Sun at ${Math.round(el * 180 / Math.PI)}°: light reaches ${b[1] < fl ? 'the screen' : (hi / Math.tan(el)).toFixed(1) + ' m in'}`, 28)}`;
  },
  dimmer(u) {
    const v = lerp(1, 0.1, ramp(u, 0.35, 0.75));
    let s = `<rect x="-370" y="-240" width="560" height="440" rx="8" fill="${C.obsidian}"/><rect x="-370" y="-240" width="560" height="440" rx="8" fill="${C.ivory}" fill-opacity="${0.62 * v}"/>`;
    for (let i = 0; i < 4; i++) { const x = -300 + i * 140; s += `<polygon points="${x - 16},-218 ${x + 16},-218 ${x + 64},200 ${x - 64},200" fill="${C.brass}" fill-opacity="${0.35 * v}"/><rect x="${x - 24}" y="-240" width="48" height="24" rx="4" fill="${C.brass}" fill-opacity="${0.3 + 0.7 * v}" stroke="${C.obsidian}" stroke-width="3"/>`; }
    s += `<rect x="-190" y="-110" width="200" height="124" fill="${C.ivory}" stroke="${C.obsidian}" stroke-width="4"/>${txt(-90, -38, 'Welcome', 32)}`;
    const y = lerp(-170, 140, 1 - v);
    return s + `<rect x="296" y="-200" width="12" height="380" rx="6" fill="${C.grey}"/><rect x="262" y="${y - 20}" width="80" height="40" rx="8" fill="${C.brass}" stroke="${C.obsidian}" stroke-width="4"/>${txt(302, 256, Math.round(v * 100) + '%', 30)}${txt(-90, 256, 'Room lights', 28)}`;
  },
  ceiling(u) {
    const M = 84, h = lerp(2.7, 5, ramp(u, 0.25, 0.75)), w = 2 * h * Math.tan(12.5 * Math.PI / 180), fl = 200, c = fl - h * M;
    return `<polygon points="-10,${c + 26} 10,${c + 26} ${w / 2 * M},${fl} ${-w / 2 * M},${fl}" fill="${C.brass}" fill-opacity="0.5"/>
     ${line(-330, c, 330, c, 10)}${line(-370, fl, 370, fl, 6)}<rect x="-22" y="${c}" width="44" height="34" rx="5" fill="${C.obsidian}"/>${man(0, fl, 1.75 * M)}
     ${line(270, c + 8, 270, fl - 4, 3)}<path d="M260,${c + 24} L270,${c + 8} L280,${c + 24} M260,${fl - 20} L270,${fl - 4} L280,${fl - 20}" fill="none" stroke="${C.obsidian}" stroke-width="3"/>${txt(256, (c + fl) / 2 + 10, h.toFixed(1) + ' m', 34, 'end')}
     ${txt(0, 256, `A 25° light covers ${w.toFixed(1)} m`, 28)}`;
  },
};

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0"><g id="all">
 ${ITEMS.map((it, i) => `<g id="c${i}"><clipPath id="k${i}"><rect id="kr${i}" x="${X}" y="0" width="${W}" rx="18"/></clipPath>
  <rect id="r${i}" x="${X}" y="0" width="${W}" rx="18" fill="${C.ivory}"/>
  <g clip-path="url(#k${i})"><g id="h${i}"><text x="${X + 34}" y="22" font-family="Instrument Serif" font-size="84" fill="${C.brass}">${i + 1}</text>
   <text x="${X + 104}" y="16" font-family="Instrument Serif" font-size="54" fill="${C.obsidian}">${it.title}</text></g>
   <g id="a${i}"></g></g>
  <g id="t${i}"><circle r="27" fill="${C.brass}"/><path d="M-12,0 L-3,10 L14,-12" fill="none" stroke="${C.obsidian}" stroke-width="6"/></g></g>`).join('')}
</g></svg>`;
const $s = id => stage.querySelector('#' + id);
const frame = new Frame(document.getElementById('ui'), post);
document.querySelector('.va-floor').style.display = 'none';   // the cards are light: no dark fade over them

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.2, beats.hook.end + 0.2) * end);
  const all = ramp(t, beats.takeaway.start, beats.takeaway.start + 0.8);
  ITEMS.forEach((_, i) => {
    const b = cb(i), shut = ramp(t, b.end - 0.25, b.end + 0.25), inn = i ? ramp(t, b.start + 0.2, b.start + 0.7) : ramp(t, b.start - 0.1, b.start + 0.6);
    const hgt = lerp(lerp(OPEN, ROW, shut), 200, all), y = lerp(TOP + i * (ROW + GAP), 440 + i * 230, all) + (1 - inn) * 260;
    for (const id of ['r', 'kr']) { $s(id + i).setAttribute('y', y); $s(id + i).setAttribute('height', hgt); }
    $s('h' + i).setAttribute('transform', `translate(0,${y + lerp(66, 108, all)})`);
    $s('c' + i).setAttribute('opacity', inn);
    const art = $s('a' + i), vis = 1 - ramp(t, b.end - 0.25, b.end);
    art.setAttribute('opacity', vis);
    art.innerHTML = vis > 0 && inn > 0 ? ART[ITEMS[i].art](clamp((t - b.start) / (b.end - b.start)), t) : '';
    art.setAttribute('transform', `translate(540,${y + 430})`);
    $s('t' + i).setAttribute('transform', `translate(${X + W - 58},${y + lerp(ROW, 200, all) / 2}) scale(${ramp(t, b.end + 0.1, b.end + 0.6)})`);
  });
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
