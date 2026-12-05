/* MAIA scroll craft: a small scroll-and-pointer layer, loaded after maia.js on every page.
   Techniques adapted from the scroll-craft skill by Nate Herk (MIT licence,
   https://github.com/nateherkai/scroll-craft): fade-and-rise entrances, masked word
   headlines, layered hero depth, a clip-path "reveal" for big panels, and pointer
   spotlight/tilt. Written fresh for this site; no engine code is copied.
   Only transform, opacity and clip-path are animated. One rAF per scroll frame.
   prefers-reduced-motion: no scroll-linked movement, headlines and reveals show at once. */
(function () {
  'use strict';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduce = mq.matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  function start() {
    root.classList.add('craft');
    if (reduce) root.classList.add('craft-still');

    /* 1. reading progress: a 2px hairline in the three track colours */
    var bar = document.createElement('div');
    bar.className = 'sc-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    /* 2. masked word headlines: each section heading's words slide up from behind a mask, once */
    var heads = [].slice.call(document.querySelectorAll('main h2, .joined-part h2, .ev-space h2')).filter(function (h) {
      return !h.closest('dialog, form, .qcards, .tiles, .wicd, .nom-wrap, [data-words]') && !h.classList.contains('q-title') && !h.hasAttribute('data-no-kin') && h.textContent.trim().length > 2;
    });
    heads.forEach(function (h) {
      var i = 0;
      (function walk(node) {
        [].slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            /* gradient text lives on the parent span; hand it to each word so the clip still works */
            var cs = node !== h ? getComputedStyle(node) : null;
            var clipText = cs && /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '') && cs.backgroundImage !== 'none';
            c.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var w = document.createElement('span'); w.className = 'kw';
              var inner = document.createElement('span'); inner.className = 'kwi'; inner.textContent = part;
              inner.style.setProperty('--kd', (i++ * 55) + 'ms');
              if (clipText) { inner.classList.add('kclip'); inner.style.backgroundImage = cs.backgroundImage; }
              w.appendChild(inner); frag.appendChild(w);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1 && !/^(SVG|BR)$/i.test(c.nodeName)) walk(c);
        });
      })(h);
      h.classList.add('kin');
    });
    if ('IntersectionObserver' in window && !reduce) {
      var kio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('kin-in'); kio.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -12% 0px', threshold: .5 });
      heads.forEach(function (h) { kio.observe(h); });
    } else heads.forEach(function (h) { h.classList.add('kin-in'); });

    /* 3. layered hero: copy, cards and field separate as the hero scrolls away */
    var hero = document.querySelector('main > section.space:first-child, main > section.qhero');
    var planes = [];
    if (hero) {
      var copy = hero.querySelector('.hero3-copy, .about-hero > div:first-child, .qhero-in > h1');
      var under = hero.querySelector('.hero-doors, .about-hero > .pipe, .qsub');
      if (copy) planes.push({ el: copy, y: 140, s: .05, o: 1.25 });
      if (under && under !== copy) planes.push({ el: under, y: 60, s: 0, o: .9 });
      planes.forEach(function (p) { p.el.classList.add('sc-plane'); });
    }

    /* 4. signature: dark panels open from an inset, rounded frame to full bleed as they arrive */
    var panels = [].slice.call(document.querySelectorAll('.space.joined, .ev-space')).filter(function (p) {
      return p.querySelector('h2');
    });
    panels.forEach(function (p) { p.classList.add('sc-open'); });

    /* 4b. the track names on the home page drift in from the left as their rows reach the middle */
    var drifts = [].slice.call(document.querySelectorAll('.trow .tname'));

    /* one scroll frame */
    var ticking = false, vh = window.innerHeight;
    function frame() {
      ticking = false;
      var max = Math.max(1, document.documentElement.scrollHeight - vh);
      bar.style.transform = 'scaleX(' + clamp(window.scrollY / max, 0, 1).toFixed(4) + ')';
      if (reduce) return;
      if (hero && planes.length) {
        var r = hero.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height), 0, 1);
        planes.forEach(function (pl) {
          pl.el.style.transform = 'translate3d(0,' + (p * pl.y).toFixed(1) + 'px,0) scale(' + (1 - p * pl.s).toFixed(4) + ')';
          pl.el.style.opacity = clamp(1 - p * pl.o, 0, 1).toFixed(3);
        });
      }
      panels.forEach(function (pn) {
        var r = pn.getBoundingClientRect();
        /* 0 when the panel's top sits at the bottom of the screen, 1 once it reaches 35% from the top */
        var t = ease(clamp((vh - r.top) / (vh * .65), 0, 1));
        var side = window.innerWidth > 960 ? 3.2 : 2;
        pn.style.setProperty('--sc-in', ((1 - t) * side).toFixed(3) + '%');
        pn.style.setProperty('--sc-r', ((1 - t) * 36).toFixed(1) + 'px');
      });
      drifts.forEach(function (d, k) {
        var r = d.getBoundingClientRect(), t = ease(clamp((vh - r.top) / (vh * .55), 0, 1));
        d.style.translate = ((1 - t) * -(48 + k * 16)).toFixed(1) + 'px 0';
        d.style.opacity = (.35 + .65 * t).toFixed(3);
      });
    }
    function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', function () { vh = window.innerHeight; req(); });
    frame();

    /* 5. pointer: a soft light follows the cursor across dark cards; hero cards tilt a few degrees */
    if (fine && !reduce) {
      var lit = [].slice.call(document.querySelectorAll('.glass, .trow, .tiles > .t, .evc, .door2'));
      lit.forEach(function (el) {
        el.classList.add('sc-lit');
        var tilt = el.classList.contains('glass') ? 5 : 0, raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, on = false;
        function step() {
          cx += (tx - cx) * .16; cy += (ty - cy) * .16;
          if (tilt) { el.style.setProperty('--rx', (-cy * tilt).toFixed(2) + 'deg'); el.style.setProperty('--ry', (cx * tilt).toFixed(2) + 'deg'); }
          if (on || Math.abs(cx) + Math.abs(cy) > .002) raf = requestAnimationFrame(step); else raf = 0;
        }
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
          tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; on = true;
          if (!raf) raf = requestAnimationFrame(step);
        });
        el.addEventListener('pointerleave', function () { on = false; tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
