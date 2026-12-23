/* The film drawer: 182 frames rendered locally (see tools/make_photos.py and README "Art"), listed in js/photos-list.js.
   Same interface as before: Photos.list() -> [{ i, cat, bw, w, h, title, full(), thumb }]. */
(function () {
  'use strict';
  var src = window.PHOTO_LIST || [];
  var list = src.map(function (m, i) {
    return { i: i, cat: m.cat, bw: m.bw, w: m.w, h: m.h, title: m.title,
      full: function () { return 'assets/photos/f/' + m.f; }, thumb: 'assets/photos/t/' + m.f };
  });
  window.Photos = { list: function () { return list; } };
})();
