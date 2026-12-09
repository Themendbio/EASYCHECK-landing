/* Page behaviour: reveal on scroll, video, lists, sliders. Runs once per page load. */
class PageLogic { constructor(p) { this.props = p || {}; this.state = {}; } setState() {} }
class Component extends PageLogic {
  componentDidMount() {
    var root = this.root || document.querySelector('.site');
    if (!root) return;
    var self = this;
    this._r = root;
    root.querySelectorAll('video').forEach(function (v) {
      if (v.closest && v.closest('.vmod')) return;
      if (v.hasAttribute('data-scrub')) { v.muted = true; v.playsInline = true; return; }
      v.muted = true; v.loop = true; v.playsInline = true;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    var hdr = root.querySelector('.hdr'), fab = root.querySelector('.fab'), band = root.querySelector('.band'), lb = root.querySelector('.lifeband');
    self.still = (window.innerHeight || 0) > 2000 || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* intro film dialog: the close button, Esc, the backdrop and the browser's back button all close it */
    var vm = root.querySelector('.vmod'), vbtn = root.querySelector('.vplay');
    if (vm && vbtn) {
      var vv = vm.querySelector('video');
      var closeV = function () { if (vm.hidden) return; vm.hidden = true; if (vv) vv.pause(); vbtn.focus(); };
      var askClose = function () { if (history.state && history.state.mendVideo) history.back(); else closeV(); };
      vbtn.addEventListener('click', function () {
        vm.hidden = false;
        try { history.pushState({ mendVideo: 1 }, ''); } catch (err) {}
        if (vv) { var pp = vv.play(); if (pp && pp.catch) pp.catch(function () {}); }
        var x = vm.querySelector('.vmod-x'); if (x) x.focus();
      });
      vm.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', askClose); });
      vm.addEventListener('keydown', function (e) { if (e.key === 'Escape') askClose(); });
      window.addEventListener('popstate', closeV);
    }
    var mq = window.matchMedia ? window.matchMedia('(max-width:960px)') : { matches: false };
    /* phones: whatever crosses the middle of the screen becomes the active one */
    /* run onIn when the block comes into view and onOut when it leaves (timers only run while it can be seen) */
    var seen = function (el, onIn, onOut) {
      if (!('IntersectionObserver' in window)) { onIn(); return; }
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) onIn(); else onOut(); }); }, { threshold: 0.3 });
      io.observe(el); self.ioStop = (self.ioStop || []).concat(function () { io.disconnect(); });
    };
    var spy = function (els, cb) {
      if (!els.length || !('IntersectionObserver' in window)) return null;
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && mq.matches) cb(e.target); });
      }, { rootMargin: '-44% 0px -50% 0px' });
      els.forEach(function (el) { o.observe(el); });
      return o;
    };
    /* mobile menu: the same links as the header, opened from the button at the top right */
    var mbtn = root.querySelector('.mn-btn');
    if (mbtn && hdr) {
      var hnav = hdr.querySelector('.nav'), hlang = hdr.querySelector('.lang'), hpill = hdr.querySelector('.hdr-r > .pill');
      var mn = document.createElement('div');
      mn.className = 'mnav'; mn.id = 'mnav';
      mn.innerHTML = '<nav aria-label="' + (hnav ? hnav.getAttribute('aria-label') || '' : '') + '">' + (hnav ? hnav.innerHTML : '') + '</nav>' +
        '<div class="mn-f">' + (hlang ? hlang.outerHTML : '') + (hpill ? hpill.outerHTML : '') + '</div>';
      root.appendChild(mn);
      var setMenu = function (o) {
        hdr.classList.toggle('open', o); mn.classList.toggle('open', o);
        mbtn.setAttribute('aria-expanded', o ? 'true' : 'false');
        document.documentElement.classList.toggle('mn-lock', o);
      };
      mbtn.addEventListener('click', function () { setMenu(!mn.classList.contains('open')); });
      mn.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mn.classList.contains('open')) { setMenu(false); mbtn.focus(); } });
      window.addEventListener('resize', function () { if (!mq.matches && mn.classList.contains('open')) setMenu(false); });
    }
    /* watch band: the film moves frame by frame with the scroll, eased so it never jumps */
    var lbv = lb && lb.querySelector('video[data-scrub]'), sv = { t: 0, cur: -1, raf: 0 };
    var scrubStep = function () {
      sv.raf = 0;
      var d = lbv.duration;
      if (!d || !isFinite(d)) return;
      var target = Math.min(d - 0.02, Math.max(0, sv.t * d));
      var c = sv.cur < 0 ? target : sv.cur + (target - sv.cur) * 0.22;
      if (Math.abs(target - c) < 0.008) c = target;
      sv.cur = c;
      if (!lbv.seeking && Math.abs(lbv.currentTime - c) > 0.015) lbv.currentTime = c;
      if (c !== target || lbv.seeking) sv.raf = requestAnimationFrame(scrubStep);
    };
    var scrub = function (p) { sv.t = Math.min(1, Math.max(0, (p - 0.12) / 0.6)); if (!sv.raf) sv.raf = requestAnimationFrame(scrubStep); };
    if (lbv) {
      lbv.pause();
      lbv.addEventListener('loadedmetadata', function () { scrub(parseFloat(lb.style.getPropertyValue('--lp')) || 0); });
      lbv.addEventListener('seeked', function () { if (!sv.raf) sv.raf = requestAnimationFrame(scrubStep); });
      if (lbv.readyState < 1) try { lbv.load(); } catch (err) {}
    }
    this.lbStop = function () { if (sv.raf) cancelAnimationFrame(sv.raf); sv.raf = 0; };
    var ticking = false;
    var onScrollNow = function () {
      ticking = false;
      var y = -root.getBoundingClientRect().top;
      if (hdr) { if (y > 60) hdr.classList.add('solid'); else hdr.classList.remove('solid'); }
      if (fab) { if (y > 480) fab.classList.add('show'); else fab.classList.remove('show'); }
      if (lb && !self.still) { var lvh = window.innerHeight || 800, lr = lb.getBoundingClientRect(); var lpv = Math.min(1, Math.max(0, (lvh - lr.top) / (lvh + lr.height))); lb.style.setProperty('--lp', lpv.toFixed(4)); if (lbv) scrub(lpv); }
      if (band && !self.still) { var vh = window.innerHeight || 800, br = band.getBoundingClientRect(); band.style.setProperty('--bx', Math.max(0, (vh - br.top) * 0.14).toFixed(1) + 'px'); }
    };
    this.onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(onScrollNow); } };
    if ((window.innerHeight || 0) > 2000) root.classList.add('static');
    var top = root.querySelector('.fab-t');
    if (top) top.addEventListener('click', function (e) {
      e.preventDefault();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
      var t = root.querySelector('#top'); if (t && t.focus) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    });
    /* list + preview: the hovered / focused row picks the image on the right; optional numbered pages */
    root.querySelectorAll('.nwx').forEach(function (box) {
      var rows = box.querySelectorAll('.nw'), ims = box.querySelectorAll('.nwx-p img');
      var per = parseInt(box.getAttribute('data-per'), 10) || rows.length || 1;
      var nx = box.nextElementSibling, nav = box.querySelector('.pgr') || (nx && nx.classList.contains('nws-f') ? nx.querySelector('.pgr') : null), set = [], page = 0;
      var pickRow = function (i) {
        rows.forEach(function (r, k) { r.classList.toggle('on', k === i); });
        ims.forEach(function (m, k) { m.classList.toggle('on', k === i); });
      };
      rows.forEach(function (r, k) {
        r.addEventListener('mouseenter', function () { pickRow(k); });
        r.addEventListener('focusin', function () { pickRow(k); });
      });
      var render = function () {
        var n = Math.max(1, Math.ceil(set.length / per)), vis = set.slice(page * per, page * per + per);
        rows.forEach(function (r, k) { r.hidden = vis.indexOf(k) < 0; });
        pickRow(vis.length ? vis[0] : -1);
        if (!nav) return;
        var ns = nav.querySelector('.pg-ns'), h = '';
        for (var k = 0; k < n; k++) h += '<button type="button" class="pg-n' + (k === page ? ' on" aria-current="page"' : '"') + ' data-p="' + k + '">' + (k + 1) + '</button>';
        ns.innerHTML = h;
        nav.querySelector('.pg-pv').disabled = page === 0;
        nav.querySelector('.pg-nx').disabled = page >= n - 1;
        nav.hidden = n < 2;
      };
      box._filter = function (c) {
        set = [];
        rows.forEach(function (r, k) { if (c === 'all' || r.getAttribute('data-c') === c) set.push(k); });
        page = 0; render();
      };
      if (nav) {
        nav.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b || b.disabled) return;
          if (b.classList.contains('pg-pv')) page--; else if (b.classList.contains('pg-nx')) page++; else page = parseInt(b.getAttribute('data-p'), 10);
          render();
        });
      }
      box._filter('all');
      spy(Array.prototype.slice.call(rows), function (r) { if (!r.hidden) pickRow(Array.prototype.indexOf.call(rows, r)); });
      /* keep the list as tall as its tallest page, so turning pages doesn't move the rest of the page */
      if (nav && set.length > per) {
        var ul = box.querySelector('.nws'), hmax = 0, n = Math.ceil(set.length / per);
        for (page = 0; page < n; page++) { render(); hmax = Math.max(hmax, ul.offsetHeight); }
        page = 0; render(); if (hmax) ul.style.minHeight = hmax + 'px';
      }
    });
    /* who: hovering a person opens their card */
    var whos = root.querySelectorAll('.whos.xp .who');
    whos.forEach(function (w) {
      var open = function () { whos.forEach(function (o) { o.classList.toggle('on', o === w); }); };
      w.addEventListener('mouseenter', open); w.addEventListener('focus', open); w.addEventListener('click', open);
    });
    spy(Array.prototype.slice.call(whos), function (w) { whos.forEach(function (o) { o.classList.toggle('on', o === w); }); });
    /* list categories (EASYCHECK news, CARDIOS research) */
    root.querySelectorAll('.nwf').forEach(function (bar) {
      var box = bar.parentNode.querySelector('.nwx');
      if (!box || !box._filter) return;
      var tabs = bar.querySelectorAll('button');
      tabs.forEach(function (t) {
        t.addEventListener('click', function () {
          tabs.forEach(function (o) { o.classList.toggle('on', o === t); o.setAttribute('aria-pressed', o === t ? 'true' : 'false'); });
          box._filter(t.getAttribute('data-c'));
        });
      });
    });
    /* CARDIOS why: one item at a time. A click shows that item for a while, then it moves on again by itself. */
    var fx = root.querySelector('.fx');
    if (fx) {
      var fi = fx.querySelectorAll('.fx-i'), fm = fx.querySelectorAll('.fx-m'), ft = null; self.fcur = 0;
      var fshow = function (i) {
        self.fcur = i;
        fi.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
        fm.forEach(function (m, k) { m.classList.toggle('on', k === i); });
      };
      var fnext = function (ms) {
        clearTimeout(ft);
        if (self.still) return;
        ft = setTimeout(function () { fx.classList.remove('hold'); fshow((self.fcur + 1) % fi.length); fnext(7000); }, ms);
      };
      fi.forEach(function (b, k) {
        b.addEventListener('click', function () {
          /* a tap (or a second tap on the same reason) starts its red bar again from zero */
          fx.classList.remove('hold'); b.classList.remove('on'); void b.offsetWidth; fshow(k); fnext(7000);
        });
      });
      fx.addEventListener('mouseenter', function () { if (!mq.matches) { clearTimeout(ft); fx.classList.add('hold'); } });
      fx.addEventListener('mouseleave', function () { if (!mq.matches) { fx.classList.remove('hold'); fshow(self.fcur); fnext(7000); } });
      /* phones: the result screen is drawn at 600x400 and scaled down to the box, so nothing is cut */
      var fr = fx.querySelector('.fx-r'), fui = fx.querySelector('.fx-m .ui');
      var fitUi = function () {
        if (!fr || !fui) return;
        if (mq.matches) { var s = fr.clientWidth / 600; fui.style.width = '600px'; fui.style.height = '400px'; fui.style.transformOrigin = '0 0'; fui.style.transform = 'scale(' + s.toFixed(4) + ')'; }
        else { fui.style.width = fui.style.height = fui.style.transformOrigin = fui.style.transform = ''; }
      };
      fitUi(); window.addEventListener('resize', fitUi); this.fitOut = function () { window.removeEventListener('resize', fitUi); };
      /* the rotation starts at 01 when the section comes into view, and stops while it is off screen */
      seen(fx, function () { fx.classList.remove('hold'); fi.forEach(function (b) { b.classList.remove('on'); }); void fx.offsetWidth; fshow(0); fnext(7000); },
        function () { clearTimeout(ft); });
      this.ftimerOut = function () { clearTimeout(ft); };
    }
    /* HOW IT WORKS stepper (EASYCHECK): steps on one line, the stage above grows for the active step */
    var hs = root.querySelectorAll('.hw-s'), hv = root.querySelectorAll('.hw-v');
    this.hcur = 0;
    var hshow = function (i) {
      self.hcur = i;
      hs.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      hv.forEach(function (v, k) { v.classList.toggle('on', k === i); });
    };
    hs.forEach(function (b, k) {
      b.addEventListener('click', function () { self.hhold = true; hshow(k); });
      b.addEventListener('mouseenter', function () { self.hhold = true; hshow(k); });
    });
    if (hs.length > 1 && (window.innerHeight || 0) <= 2000) this.htimer = setInterval(function () { if (!self.hhold) hshow((self.hcur + 1) % hs.length); }, 4200);
    window.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
    onScrollNow();
    /* reviews: round photo buttons, arrows and swipes switch them; they advance on their own and pause while pointed at */
    root.querySelectorAll('.rw').forEach(function (rw) {
      var n = parseInt(rw.getAttribute('data-n'), 10) || 0;
      if (!n) return;
      var groups = [rw.querySelectorAll('.rw-ph img'), rw.querySelectorAll('.rw-q blockquote'), rw.querySelectorAll('.rw-n p')];
      var ds = rw.querySelectorAll('.rw-d'), row = rw.querySelector('.rw-dots');
      var sec = rw.closest('section'), pv = sec && sec.querySelector('.rw-pv'), nx = sec && sec.querySelector('.rw-nx');
      var cur = 0, T = 7000, t = null;
      rw.style.setProperty('--rw-t', T / 1000 + 's');
      var sched = function () {
        clearTimeout(t);
        if (n < 2 || self.still) { rw.classList.remove('auto'); return; }
        rw.classList.add('auto');
        t = setTimeout(function () { show(cur + 1); }, T);
      };
      var show = function (i) {
        cur = (i + n) % n;
        groups.forEach(function (g) { g.forEach(function (el, k) { el.classList.toggle('on', k === cur); }); });
        ds.forEach(function (d, k) { d.classList.remove('on'); d.setAttribute('aria-pressed', k === cur ? 'true' : 'false'); });
        void rw.offsetWidth; // restart the ring
        if (ds[cur]) ds[cur].classList.add('on');
        if (row && ds[cur] && row.scrollWidth > row.clientWidth + 4) {
          try { row.scrollTo({ left: ds[cur].offsetLeft - (row.clientWidth - ds[cur].offsetWidth) / 2, behavior: 'smooth' }); } catch (err) {}
        }
        sched();
      };
      ds.forEach(function (d, k) { d.addEventListener('click', function () { show(k); }); });
      if (pv) pv.addEventListener('click', function () { show(cur - 1); });
      if (nx) nx.addEventListener('click', function () { show(cur + 1); });
      var card = rw.querySelector('.rw-card'), x0 = null;
      if (card) {
        card.addEventListener('mouseenter', function () { clearTimeout(t); rw.classList.add('paused'); });
        card.addEventListener('mouseleave', function () { rw.classList.remove('paused'); show(cur); });
        card.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
        card.addEventListener('touchend', function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0; x0 = null;
          if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
        }, { passive: true });
      }
      seen(rw, function () { show(cur); }, function () { clearTimeout(t); });
      self.rwStop = (self.rwStop || []).concat(function () { clearTimeout(t); });
    });
    /* phones: the three app screens are shown together, scaled to fit the width */
    var gp = root.querySelector('.gp');
    if (gp) {
      var GW = 684;
      var gfit = function () {
        if (mq.matches) {
          gp.style.transform = ''; gp.style.marginBottom = '';
          var cw = (gp.parentElement ? gp.parentElement.clientWidth : window.innerWidth) - 32, s = Math.min(1, cw / GW), h = gp.offsetHeight;
          gp.style.transformOrigin = '0 0'; gp.style.transform = 'scale(' + s.toFixed(4) + ')';
          gp.style.marginLeft = ((cw + 32 - GW * s) / 2).toFixed(1) + 'px'; gp.style.marginBottom = (-h * (1 - s)).toFixed(1) + 'px';
        } else { gp.style.transform = gp.style.transformOrigin = gp.style.marginLeft = gp.style.marginBottom = ''; }
      };
      gfit(); window.addEventListener('resize', gfit); this.gpOut = function () { window.removeEventListener('resize', gfit); };
    }
    /* regional heat map: pick a region to see its level */
    var LV = { 4: ['폭염 위험', '야외 활동을 피하고, 수분을 자주 보충하세요.'], 3: ['폭염 경고', '한낮 야외 활동을 줄이고 물을 자주 마셔 주세요.'], 2: ['폭염 주의', '외출 전 수분 상태를 확인해 보세요.'], 1: ['폭염 관심', '충분한 수분 섭취를 잊지 마세요.'] };
    var regs = root.querySelectorAll('.km [data-r]');
    var kn = root.querySelector('.kp-n'), kb = root.querySelector('.kp-b'), kt = root.querySelector('.kp-t');
    var pick = function (el) {
      regs.forEach(function (r) { r.classList.remove('on'); });
      el.classList.add('on'); el.parentNode.appendChild(el);
      var l = el.getAttribute('data-l');
      if (kn) kn.textContent = el.getAttribute('data-n');
      if (kb) { kb.textContent = LV[l][0]; kb.setAttribute('data-l', l); }
      if (kt) kt.textContent = LV[l][1];
    };
    regs.forEach(function (el) {
      el.addEventListener('click', function () { pick(el); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el); } });
    });
    var seoul = root.querySelector('.km [data-r="seoul"]'); if (seoul) seoul.parentNode.appendChild(seoul);
    var staticView = (window.innerHeight || 0) > 2000;
    var reduce = staticView || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduce || !('IntersectionObserver' in window)) return;
    root.classList.add('anim');
    var count = function (el) {
      var to = parseFloat(String(el.getAttribute('data-to')).replace(/,/g, '')), t0 = performance.now(), dur = 1600;
      var step = function (t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (to >= 1000 ? Math.round(to * e).toLocaleString('en-US') : String(Math.round(to * e)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-to]').forEach(function (el) { if (el.getAttribute('data-c')) return; el.setAttribute('data-c', '1'); count(el); });
        io.unobserve(e.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    root.querySelectorAll('.rv, .sc').forEach(function (el) { io.observe(el); });
    this.io = io;
  }
  componentWillUnmount() {
    if (this.onScroll) window.removeEventListener('scroll', this.onScroll, true);
    if (this.lbStop) this.lbStop();
    if (this.fitOut) this.fitOut();
    if (this.gpOut) this.gpOut();
    if (this.io) this.io.disconnect();
    if (this.htimer) clearInterval(this.htimer);
    if (this.ftimerOut) this.ftimerOut();
    if (this.rwStop) this.rwStop.forEach(function (f) { f(); });
    if (this.ioStop) this.ioStop.forEach(function (f) { f(); });
  }
  renderVals() {
    var self = this;
    return { setRoot: function (el) { if (el) self.root = el; } };
  }
}

(function () { var r = document.querySelector('.site'); if (!r) return; var c = new Component({}); c.root = r; c.componentDidMount(); })();
