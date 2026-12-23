// Shared helpers: tweens, easings, text splitting and the letter "spring" reveal.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutCubic: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inCubic: (t) => t * t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuart: (t) => (t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
};
// measured per-letter scaleY curve of the original (50 ms samples)
const SPRING = [0, .7375, 1.1322, 1.2556, 1.225, 1.1396, 1.0587, 1.0058, .9816, .9774, .9829, .9907, .997, 1.0006, 1.0019, 1.0019, 1.0012, 1];
export function spring(ms) { const f = ms / 50; if (f <= 0) return 0; if (f >= SPRING.length - 1) return 1; const i = Math.floor(f); return lerp(SPRING[i], SPRING[i + 1], f - i); }

const tweens = new Set();
export function tween(dur, fn, ease = E.outCubic, delay = 0) {
  return new Promise((res) => { tweens.add({ t: -delay, dur, fn, ease, res }); });
}
export function killTweens(tag) { for (const tw of tweens) if (tw.fn.tag === tag) tweens.delete(tw); }
export function tickTweens(dt) {
  for (const tw of tweens) {
    tw.t += dt; if (tw.t < 0) continue;
    const k = Math.min(1, tw.t / tw.dur); tw.fn(tw.ease(k), k);
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
}
export const wait = (ms) => tween(ms, () => {}, E.linear);

// split "Hello world" into <div>(word)<div>(letter)… like the original's letter animations
export function splitLetters(el, text) {
  el.textContent = '';
  const letters = [];
  text.split(' ').forEach((w, wi, arr) => {
    const wd = document.createElement('div');
    for (const ch of w) { const l = document.createElement('div'); l.textContent = ch; wd.appendChild(l); letters.push(l); }
    el.appendChild(wd);
    if (wi < arr.length - 1) { const sp = document.createElement('div'); sp.textContent = ' '; sp.style.whiteSpace = 'pre'; el.appendChild(sp); }
  });
  return letters;
}
export function splitWords(el, text) {
  el.textContent = '';
  return text.split(' ').map((w) => { const d = document.createElement('div'); const i = document.createElement('div'); i.textContent = w; d.appendChild(i); el.appendChild(d); el.appendChild(document.createTextNode(' ')); return i; });
}
// letter spring reveal: stagger 50 ms from the centre letters outwards
export function springLetters(letters, delay = 0, step = 50, lift = 10) {
  const n = letters.length, mid = (n - 1) / 2;
  let longest = 0;
  letters.forEach((l, i) => {
    const d = delay + Math.floor(Math.abs(i - mid) + .01) * step; longest = Math.max(longest, d);
    l.style.transform = `translate(0px, ${lift}px) scale(1, 0)`;
    const f = (k, raw) => { const ms = raw * 900; const s = spring(ms); l.style.transform = `translate3d(0px, ${(lift * (1 - s)).toFixed(4)}px, 0px) scale(1, ${s.toFixed(4)})`; if (raw >= 1) l.style.transform = 'translate(0px, 0px)'; };
    tween(900, f, E.linear, d);
  });
  return longest + 900;
}
export function hideLetters(letters) { letters.forEach((l) => { l.style.transform = 'translate(0px, 10px) scale(1, 0)'; }); }

export const THUNDER = '<svg width="311" height="6" viewBox="0 0 311 6" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M0 1H155.026L144.122 5H311"/></svg>';
export const CHEVRON = '<svg width="10" height="12" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1.5 1l6 5-6 5" stroke="currentColor" stroke-width="1.4"/></svg>';
