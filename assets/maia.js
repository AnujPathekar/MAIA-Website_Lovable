/* MAIA motion layer: deep-space field (stars + digital rain with depth), scroll reveals, header state.
   Pauses with the page's "Pause motion" button; still frame for reduced motion. */
(function () {
  'use strict';
  /* light / dark theme: dark by default, choice remembered per browser */
  var root = document.documentElement, LIGHT = function () { return root.getAttribute('data-theme') === 'light'; };
  try { if (localStorage.getItem('maia-theme') === 'light') root.setAttribute('data-theme', 'light'); } catch (e) {}
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* real note and coin currencies only (no crypto); dollar, rupee, pound and euro appear far more often */
  var GLYPHS = '$$$$$$₹₹₹₹₹₹££££££€€€€€€¥₩₽₺₦₱฿₫₪¢';
  /* rain mix: about 70% currency streams, 30% track-name streams (Frontier, Copilot, Security) */
  var WORDS = [['FRONTIER', 'frontier'], ['COPILOT', 'copilot'], ['SECURITY', 'security']], WORD_SHARE = .3;
  var HEX = { frontier: [161, 66, 244], copilot: [18, 181, 203], security: [66, 133, 244], white: [214, 226, 255] };

  function Space(host) {
    var canvas = host.querySelector('canvas'); if (!canvas) return null;
    var ctx = canvas.getContext('2d'); if (!ctx) return null;
    var mix = (host.getAttribute('data-palette') || 'security,frontier,copilot').split(',').map(function (k) { return HEX[k.trim()] || HEX.security; });
    var s = { host: host, canvas: canvas, ctx: ctx, w: 0, h: 0, stars: [], drops: [], mx: 0, my: 0, tx: 0, ty: 0, visible: true };
    function rnd(a, b) { return a + Math.random() * (b - a); }
    s.resize = function () {
      var r = host.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      s.w = r.width; s.h = r.height; canvas.width = Math.round(s.w * dpr); canvas.height = Math.round(s.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(s.w * s.h / 2600); s.stars = [];
      for (var i = 0; i < n; i++) s.stars.push({ x: Math.random() * s.w, y: Math.random() * s.h, z: Math.pow(Math.random(), 2.2) * .9 + .1, p: Math.random() * 6.28, sp: rnd(.4, 1.6) });
      var cols = Math.round(s.w / 17); s.drops = [];
      for (var j = 0; j < cols; j++) s.drops.push(newDrop(true));
    };
    function newDrop(anywhere) {
      var z = Math.pow(Math.random(), 1.6) * .85 + .15, size = 9 + z * 9;
      var chars = [], word = null, c = mix[(Math.random() * mix.length) | 0];
      if (Math.random() < WORD_SHARE) {
        word = WORDS[(Math.random() * WORDS.length) | 0]; c = HEX[word[1]];
        for (var q = word[0].length - 1; q >= 0; q--) chars.push(word[0][q]);
      } else {
        var len = Math.round(rnd(6, 22));
        for (var k = 0; k < len; k++) chars.push(GLYPHS[(Math.random() * GLYPHS.length) | 0]);
      }
      return { x: Math.random() * s.w, y: anywhere ? rnd(-s.h, s.h) : rnd(-s.h * .6, -40), z: z, size: size, v: (18 + z * 60), chars: chars, c: c, word: !!word };
    }
    s.draw = function (t, dt) {
      var w = s.w, h = s.h; ctx.clearRect(0, 0, w, h);
      s.mx += (s.tx - s.mx) * .05; s.my += (s.ty - s.my) * .05;
      var scrollP = Math.min(1, Math.max(0, -host.getBoundingClientRect().top / Math.max(1, h)));
      /* stars: three depths, twinkle, parallax with pointer and scroll */
      for (var i = 0; i < s.stars.length; i++) {
        var st = s.stars[i], px = st.x + s.mx * st.z * 28, py = st.y + s.my * st.z * 18 - scrollP * st.z * 120;
        py = ((py % h) + h) % h;
        var a = (.25 + .75 * st.z) * (.55 + .45 * Math.sin(st.p + t * st.sp));
        ctx.globalAlpha = a; ctx.fillStyle = LIGHT() ? (st.z > .75 ? '#5B6A93' : '#9AA8C8') : (st.z > .75 ? '#ffffff' : '#B9C8FF');
        var r = st.z * 1.5; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fill();
        if (st.z > .9) { ctx.globalAlpha = a * .18; ctx.beginPath(); ctx.arc(px, py, r * 4, 0, 6.283); ctx.fill(); }
      }
      /* digital rain falling through depth: near streams are larger, faster and brighter */
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var j = 0; j < s.drops.length; j++) {
        var d = s.drops[j]; d.y += d.v * dt;
        if (!d.word && Math.random() < .04) d.chars[(Math.random() * d.chars.length) | 0] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        var x = d.x + s.mx * d.z * 40, base = d.y - scrollP * d.z * 200;
        ctx.font = '500 ' + d.size.toFixed(1) + "px 'JetBrains Mono', ui-monospace, monospace";
        for (var k = 0; k < d.chars.length; k++) {
          var y = base - k * d.size * 1.15; if (y < -20 || y > h + 20) continue;
          var fall = 1 - k / d.chars.length, al = d.word ? (.3 + .7 * fall) * (.2 + .6 * d.z) : fall * fall * (.16 + .62 * d.z);
          if (k === 0) { ctx.globalAlpha = Math.min(1, .35 + .6 * d.z); ctx.fillStyle = LIGHT() ? '#1B2340' : '#EAF0FF'; }
          else { ctx.globalAlpha = al; ctx.fillStyle = 'rgb(' + d.c[0] + ',' + d.c[1] + ',' + d.c[2] + ')'; }
          ctx.fillText(d.chars[k], x, y);
        }
        if (base - d.chars.length * d.size * 1.15 > h + 20) s.drops[j] = newDrop(false);
      }
      ctx.globalAlpha = 1;
    };
    host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); s.tx = (e.clientX - r.left) / r.width - .5; s.ty = (e.clientY - r.top) / r.height - .5; });
    host.addEventListener('pointerleave', function () { s.tx = 0; s.ty = 0; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { s.visible = es[0].isIntersecting; }).observe(host);
    return s;
  }

  function start() {
    var spaces = [].slice.call(document.querySelectorAll('.space-bg')).map(function (b) { var s = Space(b); return s; }).filter(Boolean);
    var btn = document.getElementById('motionBtn');
    var paused = function () { return false; }; /* motion is always on */
    if (false) btn.addEventListener('click', function () { var p = !paused(); btn.setAttribute('aria-pressed', String(p)); btn.textContent = p ? 'Play motion' : 'Pause motion'; });
    function resize() { spaces.forEach(function (s) { s.resize(); s.draw(4, 0); }); }
    resize(); window.addEventListener('resize', resize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
    if (!reduce && spaces.length) {
      var last = performance.now(), t0 = last;
      (function frame(now) {
        var dt = Math.min(.05, (now - last) / 1000); last = now;
        if (!paused() && !document.hidden) spaces.forEach(function (s) { if (s.visible) s.draw((now - t0) / 1000, dt); });
        requestAnimationFrame(frame);
      })(last);
    }


    /* "?" beside Questionnaires: a small pop-up with the contact address */
    var nav = document.querySelector('header nav[aria-label="Site"]');
    if (nav) nav.closest('header').classList.add('site-hdr');
    if (nav && !nav.querySelector('.help')) {
      var h = document.createElement('span'); h.className = 'help';
      h.innerHTML = '<button type="button" aria-label="Questions? Contact us" aria-expanded="false" aria-controls="helpPop">?</button>' +
        '<span class="pop" id="helpPop" role="dialog" aria-label="Contact">Questions? <a href="mailto:hello@sourcecodecontrol.com">hello@sourcecodecontrol.com</a></span>';
      nav.appendChild(h);
      var hb = h.querySelector('button'), pop = h.querySelector('.pop');
      var setOpen = function (o) { pop.classList.toggle('open', o); hb.setAttribute('aria-expanded', String(o)); };
      hb.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!pop.classList.contains('open')); });
      document.addEventListener('click', function (e) { if (!h.contains(e.target)) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); hb.focus(); } });
    }

    /* theme switch in the footer */
    [].slice.call(document.querySelectorAll('footer .f-help')).forEach(function (p) {
      if (p.parentNode.querySelector('.theme-sw')) return;
      var w = document.createElement('div'); w.className = 'theme-sw'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Colour theme');
      w.innerHTML = '<button type="button" data-t="dark" aria-label="Dark mode"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Dark</span></button>' +
        '<button type="button" data-t="light" aria-label="Light mode"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Light</span></button>';
      var sync = function () { [].slice.call(w.querySelectorAll('button')).forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-t') === 'light') === LIGHT())); }); };
      w.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var t = b.getAttribute('data-t');
        if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
        try { localStorage.setItem('maia-theme', t); } catch (err) {} [].slice.call(document.querySelectorAll('.theme-sw')).forEach(function (x) { x.dispatchEvent(new Event('sync')); }); });
      w.addEventListener('sync', sync); sync();
      p.appendChild(w);
    });

    /* partner rectangle: the Microsoft line is sized to match "Delivered by SCC" exactly */

    // Home hero: make the subheading run from the F of "From" to the s of "Outcomes" on one line
    function fitHeroSub() {
      var sub = document.querySelector('.hero-sub'), h = document.getElementById('hero-title');
      if (!sub || !h) return;
      var spans = h.querySelectorAll(':scope > span'); if (spans.length < 4) return;
      var first = spans[0], last = spans[spans.length - 1], box = sub.parentElement.getBoundingClientRect();
      var L = first.getBoundingClientRect().left, R = last.getBoundingClientRect().right, W = R - L;
      sub.classList.add('one'); sub.style.fontSize = '100px'; sub.style.width = 'auto'; sub.style.marginLeft = '0';
      var nat = sub.scrollWidth, fs = 100 * W / nat;
      if (fs >= 11) {
        fs = Math.min(fs, 22); sub.style.fontSize = fs + 'px';
        var w = sub.scrollWidth; sub.style.width = w + 'px';
        sub.style.marginLeft = (L + (W - w) / 2 - box.left) + 'px';
      } else {
        sub.classList.remove('one'); sub.style.fontSize = ''; sub.style.width = Math.max(W, 280) + 'px';
        sub.style.marginLeft = Math.max(0, (box.width - Math.max(W, 280)) / 2) + 'px';
      }
    }
    fitHeroSub(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeroSub);
    setTimeout(fitHeroSub, 1800); window.addEventListener('resize', fitHeroSub);
    function fitPartner() {
      [].slice.call(document.querySelectorAll('.partner-box')).forEach(function (b) {
        var a = b.querySelector('.pb1'), m = b.querySelector('.pb2'), c = b.querySelector('.pb3'); if (!a || !c) return;
        var w1 = a.getBoundingClientRect().width; if (!w1) return;
        /* line 3: scale the Microsoft logo + word to the same width */
        c.style.fontSize = '15px'; c.style.width = 'max-content';
        var w3 = c.getBoundingClientRect().width; if (w3) c.style.fontSize = (15 * w1 / w3).toFixed(2) + 'px';
        c.style.width = w1 + 'px';
        /* line 2: spread the letters so the last one ends exactly under the C of SCC */
        if (m) {
          var fs = 9.5; m.style.fontSize = fs + 'px'; m.style.letterSpacing = '0px'; m.style.marginRight = '0px'; m.style.width = 'max-content';
          var w0 = m.getBoundingClientRect().width, n = m.textContent.length;
          if (w0 > w1) { fs = fs * w1 / w0; m.style.fontSize = fs.toFixed(2) + 'px'; w0 = m.getBoundingClientRect().width; }
          var ls = n > 1 ? Math.max(0, (w1 - w0) / (n - 1)) : 0;
          m.style.letterSpacing = ls.toFixed(3) + 'px'; m.style.marginRight = (-ls).toFixed(3) + 'px';
        }
      });
    }
    fitPartner(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPartner);
    if (document.querySelector('main > section.space:first-child')) document.body.classList.add('has-space-hero');

    /* headline words rise in, one after another */
    [].slice.call(document.querySelectorAll('[data-words]')).forEach(function (el) {
      var i = 0;
      (function walk(node) {
        [].slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var sp = document.createElement('span'); sp.className = 'word' + (node.classList && node.classList.contains('grad-src') ? ' grad-text' : '');
              sp.style.setProperty('--d', (.08 + i++ * .07) + 's'); sp.textContent = part; frag.appendChild(sp);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1) walk(c);
        });
      })(el);
    });

    /* scroll reveals */
    var items = [].slice.call(document.querySelectorAll('[data-reveal] > *, .rv-self'));
    items.forEach(function (el, i) { el.classList.add('rv'); el.style.setProperty('--d', (Array.prototype.indexOf.call(el.parentNode.children, el) % 6) * .08 + 's'); });
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      items.forEach(function (el) { io.observe(el); });
    } else items.forEach(function (el) { el.classList.add('in'); });

    var onScroll = function () { document.body.classList.toggle('scrolled', window.scrollY > 8); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
