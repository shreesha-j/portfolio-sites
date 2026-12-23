/* Runs before first paint: the light of the hour (and the theme that goes with it) and the language. */
(function () {
  var KEY = 'ys-light', STATES = ['morning', 'midday', 'golden', 'night'], STARTS = [['morning', 300], ['midday', 660], ['golden', 930], ['night', 1080]];
  var html = document.documentElement, dark = window.matchMedia('(prefers-color-scheme: dark)');
  function clock(d) { d = d || new Date(); var m = d.getHours() * 60 + d.getMinutes(), k = 'night'; for (var i = 0; i < STARTS.length; i++) if (m >= STARTS[i][1]) k = STARTS[i][0]; return m < STARTS[0][1] ? 'night' : k; }
  function choice() { try { var c = localStorage.getItem(KEY); return STATES.indexOf(c) >= 0 ? c : 'auto'; } catch (e) { return 'auto'; } }
  function override() { var o = new URLSearchParams(location.search).get('tod'); return STATES.indexOf(o) >= 0 ? o : null; }
  function resolve(c) { var o = override(); if (o) return o; c = c || choice(); if (c !== 'auto') return c; return dark.matches ? 'night' : clock(); }
  function apply(c) { var s = resolve(c); html.setAttribute('data-tod', s); html.setAttribute('data-theme', s === 'night' ? 'dark' : 'light'); return s; }
  function set(c) { try { if (c === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c); } catch (e) {} return apply(c); }
  window.PCLight = { STATES: STATES, clock: clock, choice: choice, override: override, resolve: resolve, apply: apply, set: set, dark: dark };
  apply();
  try { if (localStorage.getItem('ys-lang') === 'ja') html.setAttribute('data-lang', 'ja'); else html.setAttribute('data-lang', 'en'); } catch (e) { html.setAttribute('data-lang', 'en'); }
})();
