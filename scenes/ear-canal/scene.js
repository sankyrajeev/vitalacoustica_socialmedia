// Ear canal as a tube closed at the eardrum: it resonates when a quarter wavelength fits inside,
// f = c / (4L). L = 2.5 cm, c = 343 m/s → λ = 10 cm, f ≈ 3,430 Hz.
// Drawn: the pressure pattern cos(k·d) (d = distance from the eardrum) inside the tube and,
// dashed, continuing out into the air, so at resonance the canal holds exactly a quarter of it.
import { loadPost, Frame, clamp, ramp, lerp } from '../shared/frame.js';
import { wordAt } from '../shared/words.js';

const post = await loadPost();
const { spec, beats } = post;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { obsidian: css('--va-obsidian'), charcoal: css('--va-charcoal'), ivory: css('--va-ivory'), brass: css('--va-brass'), grey: css('--va-grey') };
const P = spec.params, Lcm = P.length_m * 100, ccm = P.c * 100;
const FRES = P.c / (4 * P.length_m);

const PXCM = 88, XD = 940, XO = XD - Lcm * PXCM, Y = 800, TH = 70, A = 120;
const ease = (t, a, b) => { const u = ramp(t, a, b); return u * u * (3 - 2 * u); };
const freq = t => lerp(1500, FRES, ease(t, beats.fit.start + 0.4, beats.fit.end - 0.4));

const stage = document.getElementById('stage');
stage.innerHTML = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;inset:0">
 <g id="all">
  <text x="540" y="500" text-anchor="middle" font-family="Manrope" font-size="20" letter-spacing="3" fill="${C.grey}">THE EAR CANAL, AND THE SOUND IN IT</text>
  <line x1="40" x2="${XO}" y1="${Y}" y2="${Y}" stroke="${C.ivory}" stroke-opacity="0.12"/>
  <rect x="${XO}" y="${Y - TH}" width="${XD - XO}" height="${2 * TH}" fill="${C.charcoal}"/>
  <line x1="${XO}" x2="${XD}" y1="${Y - TH}" y2="${Y - TH}" stroke="${C.ivory}" stroke-width="4"/>
  <line x1="${XO}" x2="${XD}" y1="${Y + TH}" y2="${Y + TH}" stroke="${C.ivory}" stroke-width="4"/>
  <line x1="${XD}" x2="${XD}" y1="${Y - TH - 20}" y2="${Y + TH + 20}" stroke="${C.ivory}" stroke-width="8"/>
  <text x="${XD}" y="${Y + TH + 56}" text-anchor="end" font-family="Manrope" font-size="22" fill="${C.ivory}">Eardrum</text>
  <text x="${XO}" y="${Y + TH + 56}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Open end</text>
  <path id="out" fill="none" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="8 8" stroke-opacity="0.6"/>
  <path id="in" fill="none" stroke="${C.brass}" stroke-width="5"/>
  <g id="q"><line x1="${XO}" x2="${XD}" y1="${Y - TH - 50}" y2="${Y - TH - 50}" stroke="${C.brass}" stroke-width="2"/>
   <line x1="${XO}" x2="${XO}" y1="${Y - TH - 60}" y2="${Y - TH - 40}" stroke="${C.brass}" stroke-width="2"/><line x1="${XD}" x2="${XD}" y1="${Y - TH - 60}" y2="${Y - TH - 40}" stroke="${C.brass}" stroke-width="2"/>
   <text x="${(XO + XD) / 2}" y="${Y - TH - 66}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.brass}">2.5 cm</text></g>
  <g id="lam"><line x1="${XD - 4 * Lcm * PXCM}" x2="${XD}" y1="${Y + TH + 110}" y2="${Y + TH + 110}" stroke="${C.ivory}" stroke-width="2"/>
   <line x1="${XD - 4 * Lcm * PXCM}" x2="${XD - 4 * Lcm * PXCM}" y1="${Y + TH + 100}" y2="${Y + TH + 120}" stroke="${C.ivory}" stroke-width="2"/><line x1="${XD}" x2="${XD}" y1="${Y + TH + 100}" y2="${Y + TH + 120}" stroke="${C.ivory}" stroke-width="2"/>
   <text x="${XD - 2 * Lcm * PXCM}" y="${Y + TH + 152}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.ivory}">One whole wavelength: 10 cm, four canal lengths</text></g>
  <text id="fitT" x="540" y="${Y - TH - 140}" text-anchor="middle" font-family="Manrope" font-size="24" fill="${C.brass}">A quarter of the wave fits exactly</text>
  <text x="540" y="${Y + TH + 250}" text-anchor="middle" font-family="Manrope" font-size="22" fill="${C.grey}">Simple closed-tube model, sound at 343 m/s</text>
 </g>
</svg>`;
const $s = id => stage.querySelector('#' + id);

const ui = document.getElementById('ui');
ui.insertAdjacentHTML('beforeend', `
  <div class="va-tag left" id="tagF"><span class="va-label">Pitch</span><span class="val"></span><div class="bar"><i></i></div></div>
  <div class="va-tag right" id="tagL"><span class="va-label">Wavelength</span><span class="val"></span><div class="bar"><i></i></div></div>`);
const frame = new Frame(ui, post);
const $ = id => ui.querySelector('#' + id);

function renderFrame(t) {
  const end = 1 - ramp(t, beats.outro.start - 0.2, beats.outro.start + 0.2);
  $s('all').setAttribute('opacity', ramp(t, beats.hook.end - 0.6, beats.hook.end) * end);
  const f = freq(t), k = 2 * Math.PI * f / ccm;            // per cm
  const osc = Math.cos(2 * Math.PI * 0.7 * t);             // slowed-down swing, illustrative
  const yAt = x => { const d = (XD - x) / PXCM; return Y - A * 0.55 * Math.cos(k * d) * osc; };
  let pin = '', pout = '';
  for (let x = XD; x >= XO - 0.5; x -= 3) pin += (pin ? 'L' : 'M') + x.toFixed(1) + ',' + yAt(x).toFixed(1);
  for (let x = XO; x >= 40; x -= 3) pout += (pout ? 'L' : 'M') + x.toFixed(1) + ',' + yAt(x).toFixed(1);
  $s('in').setAttribute('d', pin); $s('out').setAttribute('d', pout);
  $s('out').setAttribute('opacity', ramp(t, beats.fit.start, beats.fit.start + 0.6));
  const atRes = ramp(t, beats.fit.end - 0.5, beats.fit.end);
  $s('fitT').setAttribute('opacity', atRes);
  $s('q').setAttribute('opacity', ramp(t, beats.canal.start + 1, beats.canal.start + 1.5));
  $s('lam').setAttribute('opacity', ramp(t, beats.number.start + 0.3, beats.number.start + 0.8));
  const show = ramp(t, beats.canal.start, beats.canal.start + 0.6) * end;
  $('tagF').style.opacity = show; $('tagL').style.opacity = show;
  $('tagF').querySelector('.val').textContent = (Math.round(f / 10) * 10).toLocaleString('en-GB') + ' Hz';
  $('tagF').querySelector('i').style.width = f / 4000 * 100 + '%';
  $('tagL').querySelector('.val').textContent = (ccm / f).toFixed(1) + ' cm';
  $('tagL').querySelector('i').style.width = clamp(10 / (ccm / f)) * 100 + '%';
  frame.update(t);
}

await frame.ready();
window.renderFrame = renderFrame;
window.videoDuration = post.timeline.duration;
renderFrame(0);
window.__ready = true;
