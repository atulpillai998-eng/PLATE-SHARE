/* PlateShare interface: login, customer app and admin console. */
(function () {
  'use strict';
  var PS = window.PS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
  var fmtD = function (t) { return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
  var fmtT = function (t) { return new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }); };
  var fmtDT = function (t) { return fmtD(t) + ', ' + fmtT(t); };
  var ago = function (t) { var s = Math.max(0, (PS.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' d ago'; };
  var hue = function (s) { var h = 0; String(s).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 360; }); return h; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAR = 'M12 3l2.8 5.9 6.2.8-4.6 4.3 1.2 6.2L12 17.3 6.4 20.2l1.2-6.2L3 9.7l6.2-.8L12 3z';
  var IC = {
    plate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8a3 3 0 016 0"/>', coins: '<circle cx="12" cy="12" r="9"/><path d="M9 9.5h5a2 2 0 010 4H10M9 14h6M12 7v10"/>',
    bell: '<path d="M6 17v-6a6 6 0 0112 0v6l1.5 2h-15L6 17zM10 21h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M17 5a3.5 3.5 0 010 7M22 20c0-2.5-1.5-4.2-4-5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', ban: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
    log: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alert: '<path d="M12 4l9 16H3L12 4zM12 10v4M12 17.5v.5"/>', chat: '<path d="M4 5h16v11H9l-5 4V5z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.6 7.6A17 17 0 002 12s4 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 004.2 4.2"/>',
    mail: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-2 5.5-2 6 0M14 10h4M14 14h4"/>', building: '<path d="M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', refresh: '<path d="M20 11a8 8 0 10-2 6M20 4v7h-7"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
    leaf: '<path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15M5 19l7-7"/>', lockopen: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017-2"/>'
  };
  var ic = function (n, c) { return '<svg class="ic ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; };
  var avatar = function (u, sz) { return '<span class="av ' + (sz || '') + '" style="--h:' + hue(u ? u.name : '?') + '">' + esc(u ? u.name[0] : '?') + '</span>'; };
  var stars = function (v) { var r = Math.round(v), o = ''; for (var i = 1; i <= 5; i++) o += '<svg class="st ' + (i <= r ? 'on' : '') + '" viewBox="0 0 24 24"><path d="' + STAR + '"/></svg>'; return '<span class="stars" aria-label="' + v + ' out of 5">' + o + '</span>'; };
  var rateTxt = function (u) { var s = PS.stats(u.id); return s.avg ? s.avg.toFixed(1) + ' (' + s.n + ')' : 'New'; };
  var STL = { pending: 'Waiting for seller', chat: 'Chat open', placed: 'Order placed', handed: 'Handed over', done: 'Completed', cancelled: 'Cancelled', noshow: 'No-show' };
  var dayLabel = function (o) { return o.day === 'Earlier' ? fmtD(o.t) : o.day; };
  var pill = function (o) { return '<span class="st-pill st-' + o.state + '">' + STL[o.state] + '</span>'; };

  /* ================= UI kit ================= */
  var Toast = {
    show: function (o) {
      var box = $('#toasts'), type = o.type || 'info', ms = o.ms || 4600, t = document.createElement('div');
      var icn = { success: 'check', error: 'x', warn: 'alert', info: 'bell' }[type];
      t.className = 'toast t-' + type; t.setAttribute('role', type === 'error' ? 'alert' : 'status'); t.style.setProperty('--ms', ms + 'ms');
      t.innerHTML = '<span class="t-ic">' + ic(icn, 'dr') + '</span><div class="t-b"><b>' + esc(o.title) + '</b>' + (o.msg ? '<span>' + esc(o.msg) + '</span>' : '') + '</div><i class="t-bar"></i>';
      while (box.children.length >= 4) box.removeChild(box.firstChild);
      box.appendChild(t);
      var kill = function () { if (t.parentNode) { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260); } };
      t.addEventListener('click', kill); setTimeout(kill, ms);
    }
  };
  var Modal = {
    open: function (o) {
      var back = document.createElement('div'); back.className = 'mdl-back';
      back.innerHTML = '<div class="mdl ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><button class="mdl-x" data-mclose aria-label="Close">' + ic('x') + '</button>' +
        (o.icon ? '<div class="mdl-ic ' + (o.tone || '') + '">' + ic(o.icon) + '</div>' : '') + '<h3>' + esc(o.title) + '</h3>' + (o.sub ? '<p class="sub">' + o.sub + '</p>' : '') +
        '<div class="mdl-body">' + (o.body || '') + '</div><div class="mdl-act">' + (o.actions || []).map(function (a, i) { return '<button class="btn ' + (a.cls || '') + '" data-mact="' + i + '"><span class="lbl">' + a.label + '</span><span class="spin"></span></button>'; }).join('') + '</div></div>';
      $('#overlays').appendChild(back);
      var api = {
        el: back, body: $('.mdl-body', back),
        close: function () { if (!back.parentNode) return; back.classList.add('out'); setTimeout(function () { if (back.parentNode) back.parentNode.removeChild(back); }, 200); },
        setBody: function (h) { this.body.innerHTML = h; },
        shake: function () { var m = $('.mdl', back); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
      };
      back.addEventListener('click', function (e) {
        if (e.target === back || e.target.closest('[data-mclose]')) { api.close(); return; }
        var b = e.target.closest('[data-mact]');
        if (b) {
          var a = o.actions[+b.dataset.mact]; if (!a) return;
          if (!a.run) { api.close(); return; }
          b.classList.add('loading');
          Promise.resolve(a.run(api, b)).then(function (keep) { b.classList.remove('loading'); if (keep !== false) api.close(); });
        }
      });
      var f = $('input,select,textarea', back); if (f && !reduce) setTimeout(function () { try { f.focus(); } catch (e) {} }, 120);
      if (o.onOpen) o.onOpen(api);
      return api;
    },
    confirm: function (o) {
      return new Promise(function (res) {
        var done = false;
        Modal.open({
          title: o.title, sub: o.msg, icon: o.icon || (o.danger ? 'alert' : 'info'), tone: o.danger ? 'bad' : '', cls: 'sm',
          actions: [{ label: o.no || 'Cancel', cls: 'ghost', run: function () { if (!done) { done = true; res(false); } } }, { label: o.label || 'Confirm', cls: o.danger ? 'danger' : '', run: function () { done = true; res(true); } }]
        });
      });
    }
  };
  var Drawer = {
    st: null,
    open: function (o) {
      Drawer.close(true);
      var b = document.createElement('div'); b.className = 'dr-back';
      b.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true"><header class="dr-h"><div><h3></h3><p class="muted"></p></div><button class="icon-btn" data-dclose aria-label="Close">' + ic('x') + '</button></header><div class="dr-b"></div></aside>';
      $('#overlays').appendChild(b);
      Drawer.st = { el: b, render: o.render };
      b.addEventListener('click', function (e) { if (e.target === b || e.target.closest('[data-dclose]')) Drawer.close(); });
      Drawer.refresh();
    },
    refresh: function () {
      var s = Drawer.st; if (!s) return;
      var r = s.render(); if (!r) { Drawer.close(); return; }
      var body = $('.dr-b', s.el), sc = body.scrollTop, ae = document.activeElement, fid = null, pos = 0;
      if (ae && s.el.contains(ae) && ae.id) { fid = ae.id; pos = ae.selectionStart; }
      $('h3', s.el).textContent = r.title; $('.dr-h p', s.el).textContent = r.sub || '';
      body.innerHTML = r.html; body.scrollTop = sc;
      $$('.msgs', body).forEach(function (m) { m.scrollTop = m.scrollHeight; });
      if (fid) { var f = document.getElementById(fid); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (e) {} } }
    },
    close: function (quick) {
      var s = Drawer.st; if (!s) return; Drawer.st = null;
      if (quick) { if (s.el.parentNode) s.el.parentNode.removeChild(s.el); return; }
      s.el.classList.add('out'); setTimeout(function () { if (s.el.parentNode) s.el.parentNode.removeChild(s.el); }, 240);
    }
  };
  function confetti(cv) {
    var ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    var cols = ['#1F6B4A', '#4FBF8A', '#C95A14', '#F59A5B', '#E0A100', '#9ED9B8'], P = [], i;
    for (i = 0; i < 120; i++) P.push({ x: innerWidth / 2, y: innerHeight / 2.3, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 14 - 4, g: 0.32 + Math.random() * 0.2, s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)], life: 1, sq: Math.random() < 0.55 });
    var f = 0;
    (function step() {
      if (!cv.parentNode) return; f++;
      ctx.clearRect(0, 0, cv.width, cv.height);
      P.forEach(function (p) {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.r += p.vr; p.life -= 0.0075;
        if (p.life <= 0) return;
        ctx.save(); ctx.globalAlpha = p.life; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.sq) ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); else { ctx.beginPath(); ctx.arc(0, 0, p.s / 3, 0, 7); ctx.fill(); }
        ctx.restore();
      });
      if (f < 200) requestAnimationFrame(step);
    })();
  }
  var Result = {
    show: function (o) {
      return new Promise(function (res) {
        var type = o.type || 'success', el = document.createElement('div'), burst = '', i;
        for (i = 0; i < 14; i++) burst += '<i style="--a:' + (i * 360 / 14) + 'deg;--d:' + (0.02 * i) + 's"></i>';
        el.className = 'res-ov ' + type;
        el.innerHTML = '<canvas class="cf"></canvas><div class="res-card" role="alertdialog" aria-modal="true" aria-label="' + esc(o.title) + '"><div class="res-ic"><svg viewBox="0 0 120 120"><circle class="ring" cx="60" cy="60" r="52"/><circle class="fillc" cx="60" cy="60" r="44"/>' +
          (type === 'error' ? '<path class="mark" d="M44 44l32 32M76 44L44 76"/>' : '<path class="mark" d="M38 62l16 16 30-34"/>') + '</svg><div class="burst">' + burst + '</div></div><h3>' + esc(o.title) + '</h3><p>' + esc(o.msg || '') + '</p>' +
          '<div class="res-act">' + (o.secondary ? '<button class="btn ghost" data-r="2">' + esc(o.secondary) + '</button>' : '') + '<button class="btn" data-r="1">' + esc(o.btn || 'Continue') + '</button></div></div>';
        $('#overlays').appendChild(el);
        if (type === 'success' && !reduce) confetti($('canvas', el));
        Result.cur = el;
        var close = function (v) { if (!el.parentNode) return; Result.cur = null; el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220); res(v); };
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) close(+b.dataset.r); });
        el._close = close;
        setTimeout(function () { var b = $('[data-r="1"]', el); if (b) b.focus(); }, 300);
      });
    }
  };
  var Splash = {
    show: function (name) {
      return new Promise(function (res) {
        var el = document.createElement('div'); el.className = 'splash';
        el.innerHTML = '<div class="sp-mark"><svg viewBox="0 0 24 24" class="ic">' + IC.plate + '</svg></div><b>Welcome, ' + esc(name) + '</b><span>Setting your table…</span>';
        $('#overlays').appendChild(el);
        setTimeout(function () { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); res(); }, 260); }, reduce ? 200 : 1050);
      });
    }
  };
  function runCounts(root) {
    if (reduce) return;
    $$('[data-count]', root).forEach(function (el) {
      var to = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '', dec = +el.dataset.dec || 0, t0 = performance.now(), dur = 950;
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + (to * e).toLocaleString('en-IN', { maximumFractionDigits: dec, minimumFractionDigits: dec }) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  var cnt = function (n, pre, suf, dec) { return '<b data-count="' + n + '" data-pre="' + (pre || '') + '" data-suf="' + (suf || '') + '" data-dec="' + (dec || 0) + '">' + (pre || '') + Number(n).toLocaleString('en-IN', { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }) + (suf || '') + '</b>'; };

  /* ================= state ================= */
  var STU = ['explore', 'orders', 'sell', 'alerts', 'profile'], ADM = ['a-dash', 'a-orders', 'a-users', 'a-reports', 'a-blocked', 'a-audit', 'a-settings'];
  var route = 'login', shown = null, lastNotif = 0, pendingRender = false, menuDraft = null;
  var ui = {
    ex: { q: '', mess: 'All', slot: 'Any' }, ord: { tab: 'active', who: 'all' },
    sell: { day: 'Today', slot: 'Lunch', time: '1:00 pm', qty: 1, items: [] },
    ao: { q: '', st: 'all' }, au: { q: '', role: 'all' }, ar: { tab: 'open' },
    auth: { tab: 'login', step: 1, su: { messType: 'paid', mess: '', pick: '', block: 'Mens F Block' } },
    draft: {}, req: null, rate: null
  };
  var TIMES = { Lunch: ['12:30 pm', '1:00 pm', '1:30 pm', '2:00 pm'], Dinner: ['7:30 pm', '8:00 pm', '8:30 pm', '9:00 pm'] };
  var MESSES = PS.MESSES.map(function (m) { return m.n; }), BLOCKS = 'ABCDEFGHIJKLMNOPQRST'.split('').map(function (l) { return 'Mens ' + l + ' Block'; }), OTHERS = 'Mens Others (non-paid mess)';

  /* ================= login page ================= */
  var fld = function (o) {
    return '<label class="fld" for="' + o.id + '"><span class="fl">' + o.label + '</span><span class="fw">' + (o.icon ? ic(o.icon) : '') +
      '<input id="' + o.id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" placeholder="' + (o.ph || '') + '" autocomplete="' + (o.ac || 'off') + '" ' + (o.attrs || '') + ' value="' + esc(o.val || '') + '">' +
      (o.eye ? '<button type="button" class="eye" data-a="pw-eye" aria-label="Show password">' + ic('eye') + '</button>' : '') + '</span><small class="ferr" id="' + o.id + '-e"></small>' + (o.hint ? '<small class="hint">' + o.hint + '</small>' : '') + '</label>';
  };
  function heroArt() {
    return '<div class="art"><svg viewBox="0 0 360 250" class="plate-svg" aria-hidden="true"><ellipse cx="180" cy="226" rx="120" ry="12" class="sh"/><ellipse cx="180" cy="148" rx="150" ry="84" class="p1"/><ellipse cx="180" cy="144" rx="124" ry="66" class="p2"/><ellipse cx="180" cy="142" rx="98" ry="50" class="p3"/>' +
      '<path d="M108 148c8-34 42-54 72-54s64 20 72 54c-14 17-45 27-72 27s-58-10-72-27z" class="rice"/><path d="M130 140c10-20 30-30 50-30s42 12 52 30" class="rice2"/>' +
      '<circle cx="150" cy="126" r="4" class="g1"/><circle cx="196" cy="118" r="3.5" class="g1"/><circle cx="214" cy="136" r="4" class="g1"/><circle cx="168" cy="146" r="3" class="g1"/><circle cx="232" cy="150" r="3" class="g1"/><circle cx="140" cy="150" r="3" class="g1"/>' +
      '<rect x="176" y="104" width="34" height="18" rx="9" class="chk" transform="rotate(-14 193 113)"/>' +
      '<path class="steam s1" d="M150 92c-10-14 10-20 0-36"/><path class="steam s2" d="M182 84c-10-14 10-20 0-38"/><path class="steam s3" d="M214 92c-10-14 10-20 0-36"/></svg>' +
      '<span class="fchip c1"><b>Hot and fresh</b></span><span class="fchip c2">' + ic('check') + ' Order placed</span><span class="fchip c3">' + ic('star') + '</span></div>';
  }
  IC.star = '<path d="' + STAR + '"/>';
  function loginForm() {
    return '<form data-f="login" novalidate><h2>Welcome back</h2><p class="sub">Log in with your college email.</p><div id="authErr" class="alert" role="alert" hidden></div>' +
      fld({ id: 'lEmail', label: 'College email', type: 'email', icon: 'mail', ph: 'yourname2024@' + PS.domain, ac: 'username' }) +
      fld({ id: 'lPass', label: 'Password', type: 'password', icon: 'lock', ph: 'Your password', ac: 'current-password', eye: true }) +
      '<div class="row-end"><button type="button" class="link" data-a="forgot">Forgot password?</button></div>' +
      '<button class="btn lg block" type="submit"><span class="lbl">Log in</span><span class="spin"></span></button></form>';
  }
  function strength(p) { var s = 0; if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^\w]/.test(p) || p.length >= 12) s++; return s; }
  function messNote(v) {
    if (v === 'others') return 'You can buy plates for almost half the price from paid-mess students. Selling is for paid-mess students.';
    var m = PS.MESSES.find(function (x) { return x.n === v; });
    return m ? 'Caterer: ' + m.caterer + '. You can sell your spare credits and buy plates.' : 'Pick the mess you eat in. Choose Others if you are not in a paid mess.';
  }
  function signupForm() {
    var su = ui.auth.su, st = ui.auth.step;
    var steps = '<div class="wiz"><span class="' + (st >= 1 ? 'on' : '') + '"><i>1</i>Account</span><em class="' + (st >= 2 ? 'on' : '') + '"></em><span class="' + (st >= 2 ? 'on' : '') + '"><i>2</i>Hostel</span></div>';
    if (st === 1) {
      return '<form data-f="su1" novalidate>' + steps + '<h2>Create your account</h2><p class="sub">Use your college email. It takes a minute.</p>' +
        fld({ id: 'sName', label: 'Full name', icon: 'user', ph: 'Your full name', ac: 'name', val: su.name }) +
        fld({ id: 'sEmail', label: 'VIT student email', type: 'email', icon: 'mail', ph: 'yourname2024@' + PS.domain, ac: 'email', val: su.email, hint: 'Your name, then your joining year, at @' + PS.domain }) +
        fld({ id: 'sPass', label: 'Password', type: 'password', icon: 'lock', ph: 'At least 8 characters', ac: 'new-password', eye: true, val: su.password }) +
        '<div class="meter" id="meter"><i></i><i></i><i></i><i></i></div>' +
        '<button class="btn lg block" type="submit"><span class="lbl">Continue</span><span class="spin"></span></button></form>';
    }
    return '<form data-f="su2" novalidate>' + steps + '<h2>Where do you eat?</h2><p class="sub">This decides whether you can sell plates or only buy them.</p>' +
      '<label class="fld sel" for="sMess"><span class="fl">Your mess</span><span class="fw">' + ic('pin') + '<select id="sMess"><option value="" disabled ' + (su.pick ? '' : 'selected') + '>Select your mess</option>' + PS.MESSES.map(function (m) { return '<option value="' + m.n + '" ' + (su.pick === m.n ? 'selected' : '') + '>' + m.n + ' (' + m.caterer + ')</option>'; }).join('') + '<option value="others" ' + (su.pick === 'others' ? 'selected' : '') + '>' + OTHERS + '</option></select></span><small class="ferr" id="sMess-e"></small><small class="hint" id="messNote">' + messNote(su.pick) + '</small></label>' +
      '<label class="fld sel" for="sBlock"><span class="fl">Hostel block you live in</span><span class="fw">' + ic('building') + '<select id="sBlock">' + BLOCKS.map(function (b) { return '<option ' + (su.block === b ? 'selected' : '') + '>' + b + '</option>'; }).join('') + '</select></span></label>' +
      '<div class="row2"><button class="btn ghost" type="button" data-a="su-back">Back</button><button class="btn lg" type="submit"><span class="lbl">Create account</span><span class="spin"></span></button></div></form>';
  }
  var GICON = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  function googleBox() {
    return '<h2>Welcome to PlateShare</h2><p class="sub">Sign in with your VIT Google account. Only <b>@' + PS.domain + '</b> accounts can join.</p>' +
      '<div id="authErr" class="alert" role="alert" hidden></div>' +
      '<button type="button" class="btn lg block" data-a="g-signin" style="gap:10px;background:#fff;color:#1f1f1f;border:1px solid #dadce0"><span class="lbl" style="display:inline-flex;align-items:center;gap:10px">' + GICON + 'Continue with Google</span><span class="spin"></span></button>' +
      '<p class="muted small" style="margin-top:12px;text-align:center">We only get your name and email. No password to remember.</p>';
  }
  function authPanel() {
    var a = ui.auth;
    return '<div class="tab-body">' + googleBox() + '</div>';
  }
  function hostelFields(su) {
    return '<label class="fld sel" for="sMess"><span class="fl">Your mess</span><span class="fw">' + ic('pin') + '<select id="sMess"><option value="" disabled ' + (su.pick ? '' : 'selected') + '>Select your mess</option>' + PS.MESSES.map(function (m) { return '<option value="' + m.n + '" ' + (su.pick === m.n ? 'selected' : '') + '>' + m.n + ' (' + m.caterer + ')</option>'; }).join('') + '<option value="others" ' + (su.pick === 'others' ? 'selected' : '') + '>' + OTHERS + '</option></select></span><small class="ferr" id="sMess-e"></small><small class="hint" id="messNote">' + messNote(su.pick) + '</small></label>' +
      '<label class="fld sel" for="sBlock"><span class="fl">Hostel block you live in</span><span class="fw">' + ic('building') + '<select id="sBlock">' + BLOCKS.map(function (b) { return '<option ' + (su.block === b ? 'selected' : '') + '>' + b + '</option>'; }).join('') + '</select></span></label>';
  }
  function vSetup(me) {
    var su = ui.auth.su;
    return '<div class="auth"><section class="panel" style="margin:auto"><div class="panel-card"><form data-f="setup" novalidate><h2>One last step</h2><p class="sub">Hi ' + esc(me.name.split(' ')[0]) + '! Tell us where you eat. This decides whether you can sell plates or only buy them.</p>' +
      hostelFields(su) +
      '<button class="btn lg block" type="submit"><span class="lbl">Finish</span><span class="spin"></span></button>' +
      '<div class="row-end" style="justify-content:center;margin-top:8px"><button type="button" class="link" data-a="logout">Log out</button></div></form></div></section></div>';
  }
  function vAuth() {
    return '<div class="auth"><section class="hero"><div class="brand"><span class="logo-mark">' + ic('plate') + '</span><b>Plate<i>Share</i></b></div>' +
      '<div class="hero-body"><span class="eyebrow">Hostel food, shared</span><h1>Good food is better <em>shared</em>.</h1>' +
      '<p class="lead">\u201cNo plate should go to waste while a friend down the corridor is hungry.\u201d</p>' + heroArt() +
      '<div class="hero-stats"><div><b>VIT</b><span>students only</span></div><div><b>Free</b><span>to join and use</span></div><div><b>24h</b><span>then chats auto-delete</span></div></div></div>' +
      '<ol class="hero-steps"><li><b>1</b><span>Sellers post a spare plate</span></li><li><b>2</b><span>Chat, confirm, collect</span></li><li><b>3</b><span>Rate and say thanks</span></li></ol></section>' +
      '<section class="panel"><div class="panel-card" id="authPanel">' + authPanel() + '</div><p class="foot">PlateShare is a student-run project for VIT hostel students.</p>' + (PS.maintenance().on ? '<p class="foot" style="color:#d9534f"><b>Paused for maintenance.</b> ' + esc(PS.maintenance().msg || 'Students can log in again soon.') + '</p>' : '') + '</section></div>';
  }
  function vMaint() {
    return '<div class="auth"><section class="panel" style="margin:auto"><div class="panel-card" style="text-align:center"><span class="logo-mark" style="margin:0 auto 12px">' + ic('plate') + '</span><h2>We will be right back</h2><p class="sub">' + esc(PS.maintenance().msg || 'PlateShare is paused for maintenance. Please check again soon.') + '</p><button class="btn lg block" data-a="maint-retry"><span class="lbl">Check again</span><span class="spin"></span></button><button class="btn ghost block" style="margin-top:10px" data-a="logout">Log out</button></div></section></div>';
  }
  function setErr(id, msg) { var l = $('#' + id); if (!l) return; var f = l.closest('.fld'); $('#' + id + '-e').textContent = msg || ''; f.classList.toggle('bad', !!msg); if (msg) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); } }
  function authAlert(msg, kind) {
    var a = $('#authErr'); if (!a) return;
    if (!msg) { a.hidden = true; return; }
    a.hidden = false; a.className = 'alert ' + (kind || ''); a.innerHTML = ic('alert') + '<span>' + esc(msg) + '</span>';
    var card = $('#authPanel'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  }
  function busy(btn, on) { if (btn) { btn.classList.toggle('loading', on); btn.disabled = on; } }
  function afterLogin(u, first) {
    return Splash.show(u.name.split(' ')[0]).then(function () {
      route = u.role === 'admin' ? 'a-dash' : 'explore'; try { location.hash = route; } catch (e) {}
      shown = null; render(true);
      Toast.show({ type: 'success', title: first ? 'Account created' : 'Logged in', msg: u.role === 'admin' ? 'Admin console is ready.' : 'Welcome back, ' + u.name.split(' ')[0] + '.' });
    });
  }
  async function doLogin(email, pass, opts, btn) {
    busy(btn, true);
    var r = await PS.login(email, pass, opts); busy(btn, false);
    if (!r.ok) {
      if (r.kind === 'blocked') { authAlert(''); Result.show({ type: 'error', title: 'Account blocked', msg: r.msg + ' Contact the PlateShare admin if you think this is a mistake.', btn: 'Close' }); }
      else authAlert(r.msg, r.kind === 'unverified' ? 'info' : 'bad');
      return;
    }
    authAlert(''); afterLogin(r.data, false);
  }

  /* ================= student shell ================= */
  var TITLES = {
    explore: ['Explore plates', 'Plates at almost half price from students with spare credits'], orders: ['Your orders', 'Track requests, chat and confirm'], sell: ['Sell spare credits', 'Turn unused mess credits into money'],
    alerts: ['Alerts', 'Everything that needs your attention'], profile: ['Profile and settings', 'Your details, security and look'],
    'a-dash': ['Dashboard', 'How the marketplace is doing right now'], 'a-orders': ['Orders', 'Every transaction on the platform'], 'a-users': ['People', 'Sellers and receivers'], 'a-reports': ['Reports', 'Investigate and act'],
    'a-blocked': ['Blocked', 'Emails and devices kept out'], 'a-audit': ['Audit log', 'A record of every admin and system action'], 'a-settings': ['Settings', 'Pricing, rules, menu and security']
  };
  function navItem(r, icon, label, badge) {
    return '<a href="#' + r + '" class="nv ' + (route === r ? 'on' : '') + '" data-a="go" data-v="' + r + '">' + ic(icon) + '<span>' + label + '</span>' + (badge ? '<em class="bdg">' + badge + '</em>' : '') + '</a>';
  }
  function shell(me, nav, view) {
    var T = TITLES[route] || ['', ''], dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    var unread = PS.unread(me.id);
    return '<div class="shell ' + (me.role === 'admin' ? 'is-admin' : '') + '"><aside class="side"><div class="brand sm"><span class="logo-mark">' + ic('plate') + '</span><b>Plate<i>Share</i></b>' + (me.role === 'admin' ? '<span class="role-tag">Admin</span>' : '') + '</div>' +
      '<nav class="nav" aria-label="Main">' + nav.items + '</nav><div class="side-b"><button class="who" data-a="go" data-v="' + (me.role === 'admin' ? 'a-settings' : 'profile') + '">' + avatar(me) + '<span><b>' + esc(me.name) + '</b><small>' + (me.role === 'admin' ? 'Administrator' : me.messType === 'paid' ? me.mess + ' · seller' : OTHERS) + '</small></span></button>' +
      '<button class="nv out" data-a="logout">' + ic('logout') + '<span>Log out</span></button></div></aside>' +
      '<div class="mw"><header class="top"><div class="top-t"><h1>' + T[0] + '</h1><p>' + T[1] + '</p></div><div class="top-r"><span class="live" title="Live: changes from other students show up here within seconds."><i></i>' + (PS.persistent ? 'Live' : 'Preview') + '</span>' +
      '<button class="icon-btn" data-a="theme" aria-label="Switch theme">' + ic(dark ? 'sun' : 'moon') + '</button>' +
      (me.role === 'admin' ? '' : '<button class="icon-btn bell" data-a="go" data-v="alerts" aria-label="Alerts">' + ic('bell') + (unread ? '<em class="dotb">' + unread + '</em>' : '') + '</button>') +
      '<button class="icon-btn out-m" data-a="logout" aria-label="Log out">' + ic('logout') + '</button></div></header><main class="main" id="main">' + view + '</main></div>' +
      (me.role === 'admin' ? '' : '<nav class="tabbar" aria-label="Main">' + nav.tabs + '</nav>') + '</div>';
  }
  function studentShell(me) {
    var S = PS.S, act = S.orders.filter(function (o) { return PS.needsAction(o, me.id); }).length, unread = PS.unread(me.id);
    var defs = [['explore', 'search', 'Explore'], ['orders', 'bag', 'Orders', act], ['sell', 'coins', 'Sell'], ['alerts', 'bell', 'Alerts', unread], ['profile', 'user', 'Profile']];
    var items = defs.map(function (d) { return navItem(d[0], d[1], d[2], d[3]); }).join('');
    var tabs = defs.map(function (d) { return '<a href="#' + d[0] + '" class="tb ' + (route === d[0] ? 'on' : '') + '" data-a="go" data-v="' + d[0] + '">' + ic(d[1]) + '<span>' + d[2] + '</span>' + (d[3] ? '<em class="dotb">' + d[3] + '</em>' : '') + '</a>'; }).join('');
    var v = route === 'explore' ? vExplore(me) : route === 'orders' ? vOrders(me) : route === 'sell' ? vSell(me) : route === 'alerts' ? vAlerts(me) : vProfile(me);
    return shell(me, { items: items, tabs: tabs }, v);
  }

  /* ----- explore ----- */
  function filteredOffers() {
    var q = ui.ex.q.trim().toLowerCase();
    return PS.S.offers.filter(function (o) {
      if (o.left <= 0 || !o.dishes.length) return false;
      var s = PS.user(o.sid); if (!s || PS.isBlocked(s)) return false;
      if (ui.ex.mess !== 'All' && s.mess !== ui.ex.mess) return false;
      if (ui.ex.slot !== 'Any' && o.slot !== ui.ex.slot) return false;
      if (q) { var hay = (s.name + ' ' + s.mess + ' ' + o.dishes.map(function (i) { return PS.dish(i).name; }).join(' ')).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    }).sort(function (a, b) { return b.created - a.created; });
  }
  function offerCard(o, me, i) {
    var s = PS.user(o.sid), own = s.id === me.id;
    return '<article class="offer rise" style="--i:' + i + '"><header>' + avatar(s) + '<div class="o-n"><b>' + esc(s.name) + '</b><small>' + esc(s.block) + ' · ' + stars(PS.stats(s.id).avg || 0) + ' <span>' + rateTxt(s) + '</span></small></div><span class="left ' + (o.left === 1 ? 'one' : '') + '">' + o.left + ' left</span></header>' +
      '<div class="tags"><span class="tag">' + ic('pin') + esc(s.mess) + '</span><span class="tag warm">' + ic('clock') + o.day + ' · ' + o.slot + ' · ' + o.time + '</span></div>' +
      '<ul class="dishes">' + o.dishes.map(function (id) { var d = PS.dish(id); return '<li><span>' + esc(d.name) + '</span><span class="pr"><s>' + money(d.price) + '</s><b>' + money(PS.price(id, o)) + '</b></span></li>'; }).join('') + '</ul>' +
      (own ? '<button class="btn ghost block" disabled>Your listing</button>' : '<button class="btn block" data-a="reserve" data-id="' + o.id + '">Get a plate</button>') + '</article>';
  }
  function offerList(me) {
    var l = filteredOffers();
    return l.length ? l.map(function (o, i) { return offerCard(o, me, i); }).join('') : '<div class="empty-state"><div class="es-art">' + ic('plate') + '</div><h3>No plates match right now</h3><p>Try another mess or meal, or check back at lunch and dinner time when sellers post.</p></div>';
  }
  function vExplore(me) {
    var st = PS.stats(me.id), hr = new Date(PS.now()).getHours(), g = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var chip = function (a, v, cur, l) { return '<button class="chip ' + (v === cur ? 'on' : '') + '" data-a="' + a + '" data-v="' + v + '">' + (l || v) + '</button>'; };
    var live = filteredOffers().length;
    return '<section class="greet rise"><div><h2>' + g + ', ' + esc(me.name.split(' ')[0]) + '</h2><p>' + live + ' plate offer' + (live === 1 ? '' : 's') + ' live right now. Pay almost half the menu price.</p></div>' +
      '<div class="g-stats"><div>' + cnt(st.saved, '₹', '') + '<span>saved so far</span></div><div>' + cnt(st.bought, '', '') + '<span>plates bought</span></div></div></section>' +
      '<div class="toolbar rise" style="--i:1"><label class="search">' + ic('search') + '<input id="exq" type="search" placeholder="Search a dish, seller or mess" value="' + esc(ui.ex.q) + '" autocomplete="off"></label>' +
      '<div class="chips">' + ['All'].concat(MESSES).map(function (m) { var mm = PS.MESSES.find(function (x) { return x.n === m; }); return chip('ex-mess', m, ui.ex.mess, mm ? mm.short + ' mess' : m); }).join('') + '</div><div class="chips">' + ['Any', 'Lunch', 'Dinner'].map(function (m) { return chip('ex-slot', m, ui.ex.slot, m === 'Any' ? 'Any meal' : m); }).join('') + '</div></div>' +
      '<div class="offers" id="offerList">' + offerList(me) + '</div>';
  }

  /* ----- orders ----- */
  function trkMini(o) {
    var idx = { pending: 0, chat: 1, placed: 2, done: 3 }[o.state];
    if (idx === undefined) return '<div class="mtrk dead"><i></i><i></i><i></i></div>';
    return '<div class="mtrk">' + [0, 1, 2].map(function (i) { return '<i class="' + (idx > i ? 'ok' : idx === i ? 'cur' : '') + '"></i>'; }).join('') + '</div>';
  }
  function orderRow(o, me, i) {
    var isS = o.sid === me.id, other = PS.user(isS ? o.bid : o.sid), d = PS.dish(o.dish), act = PS.needsAction(o, me.id);
    return '<article class="ord rise" style="--i:' + i + '" data-a="open-order" data-id="' + o.id + '" tabindex="0" role="button"><div class="ord-l">' + avatar(other) + '<div><b>' + o.qty + ' × ' + esc(d.name) + '</b><small>#' + o.id + ' · ' + (isS ? 'for ' : 'from ') + esc(other.name) + ' · ' + esc(o.mess) + ' · ' + dayLabel(o) + ' ' + o.slot + '</small></div></div>' +
      '<div class="ord-r"><span class="role-chip ' + (isS ? 'sell' : 'buy') + '">' + (isS ? 'Selling' : 'Buying') + '</span>' + pill(o) + trkMini(o) + (act ? '<span class="need">' + ic('bolt') + 'Your turn</span>' : '') + '<b class="amt">' + (isS ? '+' : '') + money(o.amount) + '</b></div></article>';
  }
  function vOrders(me) {
    var all = PS.S.orders.filter(function (o) { return o.sid === me.id || o.bid === me.id; }).sort(function (a, b) { return b.t - a.t; });
    var list = all.filter(function (o) { var ac = ['pending', 'chat', 'placed', 'handed'].indexOf(o.state) > -1; return ui.ord.tab === 'active' ? ac : !ac; })
      .filter(function (o) { return ui.ord.who === 'all' || (ui.ord.who === 'buy' ? o.bid === me.id : o.sid === me.id); });
    var nA = all.filter(function (o) { return ['pending', 'chat', 'placed', 'handed'].indexOf(o.state) > -1; }).length;
    var seg = function (a, v, cur, l) { return '<button class="' + (v === cur ? 'on' : '') + '" data-a="' + a + '" data-v="' + v + '">' + l + '</button>'; };
    return '<div class="toolbar rise"><div class="seg">' + seg('ord-tab', 'active', ui.ord.tab, 'Active (' + nA + ')') + seg('ord-tab', 'history', ui.ord.tab, 'History (' + (all.length - nA) + ')') + '</div>' +
      '<div class="seg">' + seg('ord-who', 'all', ui.ord.who, 'All') + seg('ord-who', 'buy', ui.ord.who, 'Buying') + (me.messType === 'paid' ? seg('ord-who', 'sell', ui.ord.who, 'Selling') : '') + '</div></div>' +
      '<div class="ords">' + (list.length ? list.map(function (o, i) { return orderRow(o, me, i); }).join('') : '<div class="empty-state"><div class="es-art">' + ic('bag') + '</div><h3>' + (ui.ord.tab === 'active' ? 'No active orders' : 'No past orders yet') + '</h3><p>' + (ui.ord.tab === 'active' ? 'Find a plate in Explore and your order will show up here.' : 'Completed and cancelled orders will be listed here.') + '</p><button class="btn" data-a="go" data-v="explore">Explore plates</button></div>') + '</div>';
  }

  /* ----- order detail (used by students and admin) ----- */
  function trkFull(o) {
    var idx = { pending: 0, chat: 1, placed: 2, handed: 3, done: 4 }[o.state], dead = idx === undefined;
    var labels = ['Seller accepts', 'Both confirm', 'Handed over', 'Plate received'];
    var fill = dead ? 0 : Math.min(100, idx * 100 / 3);
    return '<div class="trk ' + (dead ? 'dead' : '') + '"><div class="trk-line"><i style="--p:' + fill + '%"></i></div>' + labels.map(function (l, i) {
      var ok = !dead && idx > i, cur = !dead && idx === i;
      return '<div class="trk-n ' + (ok ? 'ok' : cur ? 'cur' : '') + '"><span>' + (ok ? ic('check') : i + 1) + '</span><small>' + l + '</small></div>';
    }).join('') + '</div>';
  }
  function chatBlock(o, role, bar, rep) {
    if (o.chatDeleted) return '<div class="chat-del">' + ic('lock') + '<div><b>Chat deleted</b><small>Chats are removed ' + PS.S.settings.retentionH + ' hours after the order.</small></div></div>';
    var live = ['chat', 'placed', 'handed'].indexOf(o.state) > -1 && role !== 'admin';
    if (!o.chat.length && !live) return '';
    var msgs = o.chat.map(function (m) {
      if (m.from === 'system') return '<div class="sysm">' + esc(m.text) + '</div>';
      var mine = m.from === role, who = m.from === 'seller' ? PS.user(o.sid) : PS.user(o.bid);
      return '<div class="bub ' + (mine ? 'me' : 'them') + '"><p>' + esc(m.text) + '</p><small>' + (mine ? 'You' : esc(who.name) + (role === 'admin' ? ' (' + m.from + ')' : '')) + ' · ' + fmtT(m.ts) + '</small></div>';
    }).join('');
    var tm = false ? '<button type="button" class="chip tmpl" data-a="tmpl" data-id="' + o.id + '">' + ic('bolt') + 'Fill in my meeting and payment details</button>' : '';
    var form = live ? '<form class="composer" data-f="chat" data-id="' + o.id + '"><input id="chatIn" maxlength="300" autocomplete="off" placeholder="' + (o.state === 'chat' ? (role === 'seller' ? 'Meeting spot, time, how to pay...' : 'Ask about the meeting spot or payment...') : 'Type a message') + '" value="' + esc(ui.draft[o.id] || '') + '"><button class="send" aria-label="Send">' + ic('send') + '</button></form>' : '';
    var note = o.hold ? 'Kept as evidence because of a report.' : o.expiresAt ? 'Chat will be deleted ' + fmtDT(o.expiresAt) + '.' : 'Chat is deleted ' + PS.S.settings.retentionH + ' hours after the order.';
    return '<div class="chat' + (live ? ' chat-on' : '') + '"><div class="chat-h">' + ic('chat') + '<b>Chat</b><small>' + note + '</small>' + (rep || '') + '</div><div class="msgs">' + (msgs || '<div class="sysm">No messages yet. Say hi and agree where to meet.</div>') + '</div>' + tm + (bar || '') + form + '</div>';
  }
  function timeline(o) { return '<ol class="tlist">' + o.log.map(function (l) { return '<li><i></i><span>' + esc(l[1]) + '</span><time>' + fmtDT(l[0]) + '</time></li>'; }).join('') + '</ol>'; }
  function orderDrawer(id, me) {
    var o = PS.S.orders.find(function (x) { return x.id === id; }); if (!o) return null;
    var isS = o.sid === me.id, isB = o.bid === me.id, adm = me.role === 'admin', role = adm ? 'admin' : isS ? 'seller' : 'buyer';
    if (!adm && !isS && !isB) return null;
    var s = PS.user(o.sid), b = PS.user(o.bid), d = PS.dish(o.dish), other = isS ? b : s;
    var banner = '', act = '';
    if (o.state === 'pending') {
      banner = isS ? '<div class="ban info">' + ic('info') + '<span>' + esc(b.name) + ' wants ' + o.qty + ' × ' + esc(d.name) + '. The plates are reserved for them until you answer.</span></div>' : '<div class="ban info">' + ic('clock') + '<span>Waiting for ' + esc(s.name) + ' to accept. Your plate is reserved.</span></div>';
      act = isS ? '<button class="btn" data-a="o-accept" data-id="' + o.id + '">Accept</button><button class="btn ghost" data-a="o-decline" data-id="' + o.id + '">Cannot fulfil</button>' : isB ? '<button class="btn ghost" data-a="o-cancel" data-id="' + o.id + '">Cancel request</button>' : '';
    }
    var bar = '';
    if (o.state === 'chat') {
      var mineC = isS ? o.confirmS : o.confirmB, otherC = isS ? o.confirmB : o.confirmS;
      banner = '<div class="ban info">' + ic('chat') + '<span>Chat first. When you both agree the meeting spot and payment, tap Confirm order in the chat.</span></div>';
      if (isS || isB) {
        bar = mineC ? '<div class="cbar done">' + ic('check') + '<span>You confirmed. Waiting for ' + esc(other.name) + ' to confirm.</span></div>' :
          '<div class="cbar"><span>' + (otherC ? '<b>' + esc(other.name) + ' confirmed.</b> Your turn.' : 'All agreed in the chat?') + '</span><button class="btn sm" data-a="o-confirm" data-id="' + o.id + '">' + ic('check') + 'Confirm order</button></div>';
        act = isS ? '<button class="btn ghost" data-a="o-decline" data-id="' + o.id + '">Cannot fulfil</button>' : '<button class="btn ghost" data-a="o-cancel" data-id="' + o.id + '">Cancel request</button>';
      }
    }
    if (o.state === 'placed') {
      banner = '<div class="ban ok">' + ic('check') + '<span>' + (isS ? 'Order placed. Hand over ' + o.qty + ' × ' + esc(d.name) + ' to ' + esc(b.name) + ' as agreed, then tap Plate handed over.' : isB ? 'Order placed. Meet ' + esc(s.name) + ' at ' + esc(s.mess) + ' around ' + o.time + ' as agreed in the chat.' : 'Order placed and confirmed by both people.') + '</span></div>';
      if (isS) { bar = '<div class="cbar"><span>Gave the plate to ' + esc(b.name) + '?</span><button class="btn sm" data-a="o-handed" data-id="' + o.id + '">' + ic('check') + 'Plate handed over</button></div>'; act = '<button class="btn danger-ghost" data-a="o-noshow" data-id="' + o.id + '">Buyer did not show up</button><button class="btn ghost" data-a="o-decline" data-id="' + o.id + '">Cannot fulfil</button>'; }
      if (isB) bar = '<div class="cbar done">' + ic('clock') + '<span>Waiting for ' + esc(s.name) + ' to hand over the plate.</span></div>';
    }
    if (o.state === 'handed') {
      banner = '<div class="ban ok">' + ic('check') + '<span>' + (isB ? esc(s.name) + ' says the plate is handed over. Tap Got my plate and rate.' : isS ? 'You marked the plate as handed over. Waiting for ' + esc(b.name) + ' to confirm.' : 'Seller handed over the plate.') + '</span></div>';
      if (isB) bar = '<div class="cbar"><span>Have your plate?</span><button class="btn sm" data-a="o-got" data-id="' + o.id + '">' + ic('check') + 'Got my plate</button></div>';
      if (isS) bar = '<div class="cbar done">' + ic('clock') + '<span>Waiting for ' + esc(b.name) + ' to confirm they got it.</span></div>';
    }
    if (o.state === 'done') banner = '<div class="ban ok">' + ic('check') + '<span>Completed. ' + (isB ? 'You saved ' + money(Math.max(0, o.full - o.amount)) + '.' : isS ? 'You earned ' + money(o.amount) + '.' : money(o.amount) + ' moved from ' + esc(b.name) + ' to ' + esc(s.name) + '.') + '</span></div>' + (o.rating ? '<div class="rated">' + stars(o.rating.stars) + (o.rating.note ? '<q>' + esc(o.rating.note) + '</q>' : '') + '</div>' : '');
    if (o.state === 'cancelled') banner = '<div class="ban bad">' + ic('x') + '<span>' + (o.by === 'buyer' ? 'Cancelled by the buyer.' : o.by === 'admin' ? 'Cancelled by the admin: ' + esc(o.reason) + '.' : o.reason === 'Item finished' ? 'Sorry, ' + esc(d.name) + ' is finished at ' + esc(s.mess) + '.' : 'Cancelled by the seller: ' + esc(o.reason) + '.') + (isB ? ' You have not been charged.' : '') + '</span></div>';
    if (o.state === 'noshow') banner = '<div class="ban bad">' + ic('flag') + '<span>' + esc(s.name) + ' reported that ' + esc(b.name) + ' did not show up. The admin can see this.</span></div>';
    var iRep = PS.S.reports.some(function (r) { return r.oid === o.id && r.reporterId === me.id; }), rep = '';
    if ((isS || isB) && o.state !== 'pending') rep = iRep ? '<span class="rep-sent">' + ic('flag') + 'Reported</span>' : '<button class="link rep-l" data-a="o-report" data-id="' + o.id + '">' + ic('flag') + 'Report ' + (isS ? 'buyer' : 'seller') + '</button>';
    if ((isS || isB) && !iRep && ['done', 'cancelled', 'noshow'].indexOf(o.state) > -1) act += '<button class="btn danger-ghost" data-a="o-report" data-id="' + o.id + '">' + ic('flag') + 'Report ' + (isS ? 'buyer' : 'seller') + '</button>';
    if (iRep) act += '<p class="muted center">Report sent. The admin is reviewing it.</p>';
    if (adm && ['pending', 'chat', 'placed', 'handed'].indexOf(o.state) > -1) act = '<button class="btn danger" data-a="a-cancel" data-id="' + o.id + '">Cancel this order</button>';
    var parties = adm ? '<div class="pty"><div><small>Buyer</small><b>' + esc(b.name) + '</b><span>' + esc(b.email) + '</span><span>' + esc(b.dev) + '</span></div><div><small>Seller</small><b>' + esc(s.name) + '</b><span>' + esc(s.email) + '</span><span>' + esc(s.dev) + '</span></div></div>' :
      '<div class="pty"><div><small>' + (isS ? 'Buyer' : 'Seller') + '</small><b>' + esc(other.name) + '</b><span>' + esc(other.block) + (other.mess ? ' · ' + esc(other.mess) : '') + '</span></div><div><small>' + (isS ? 'You earn' : 'You pay') + '</small><b>' + money(o.amount) + '</b><span>' + (isB ? (o.full > o.amount ? 'Instead of ' + money(o.full) : o.qty + ' plate' + (o.qty > 1 ? 's' : '')) : o.qty + ' plate' + (o.qty > 1 ? 's' : '')) + '</span></div></div>';
    var html = '<div class="o-head"><div class="o-dish"><b>' + o.qty + ' × ' + esc(d.name) + '</b><span>' + esc(s.mess) + ' · ' + dayLabel(o) + ' ' + o.slot + ' · ' + o.time + '</span></div>' + pill(o) + '</div>' + trkFull(o) + banner + chatBlock(o, role, bar, rep) +
      (act ? '<div class="o-act">' + act + '</div>' : '') + parties + '<h4 class="sec">Timeline</h4>' + timeline(o);
    return { title: 'Order #' + o.id, sub: adm ? 'Placed ' + fmtDT(o.t) : (isS ? 'You are selling' : 'You are buying') + ' · ' + fmtDT(o.t), html: html };
  }
  function chatPrompt(me) {
    var id = ui.openOid; if (!Drawer.st || !id) return;
    var o = PS.S.orders.find(function (x) { return x.id === id; }); ui.cseen = ui.cseen || {};
    if (!o || o.state !== 'chat') return;
    var isS = o.sid === me.id, mine = isS ? o.confirmS : o.confirmB, otherC = isS ? o.confirmB : o.confirmS, n = o.chat.length, prev = ui.cseen[id];
    ui.cseen[id] = n;
    if (mine || prev === undefined || n <= prev) return;
    var last = o.chat[n - 1];
    if (last.from === (isS ? 'seller' : 'buyer')) return;
    if (last.from === 'system' && !otherC) return;
    if ($('.mdl-back') || Result.cur) return;
    var other = PS.user(isS ? o.bid : o.sid);
    Modal.confirm({ title: 'Confirm this order?', msg: (otherC ? esc(other.name) + ' has already confirmed. ' : '') + 'Happy with the meeting and payment details? Confirm now to place order #' + o.id + '.', label: 'Confirm order', no: 'Not yet', icon: 'check' }).then(function (ok) {
      if (ok) A['o-confirm']({ dataset: { id: String(id) } });
    });
  }
  function openOrder(id) { ui.openOid = id; ui.cseen = ui.cseen || {}; var oo = PS.S.orders.find(function (x) { return x.id === id; }); if (oo) ui.cseen[id] = oo.chat.length; Drawer.open({ render: function () { var me = PS.me(); return me ? orderDrawer(id, me) : null; } }); }

  /* ----- sell ----- */
  function barsGeneric(data, o) {
    var W = 560, H = 210, L = 38, B = 28, T = 18, R = 8, n = data.length, mx = Math.max(o.minMax || 4, Math.max.apply(null, data.map(function (d) { return d.v; })));
    var ch = H - B - T, bw = 36, gap = (W - L - R - bw * n) / (n - 1), g = '', i;
    for (i = 0; i <= 4; i++) { var y = T + ch - ch * i / 4; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" class="gt" text-anchor="end">' + (o.fmt ? o.fmt(mx * i / 4) : Math.round(mx * i / 4)) + '</text>'; }
    var bars = data.map(function (d, i) {
      var x = L + i * (bw + gap), h1 = ch * (d.v2 || 0) / mx, h2 = ch * (d.v - (d.v2 || 0)) / mx;
      return '<g class="bar" style="--i:' + i + '"><rect x="' + x + '" y="' + (T + ch - h1) + '" width="' + bw + '" height="' + h1 + '" rx="5" class="b1"/><rect x="' + x + '" y="' + (T + ch - h1 - h2) + '" width="' + bw + '" height="' + h2 + '" rx="5" class="b2"/><text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" class="gt" text-anchor="middle">' + d.label + '</text>' + (d.v ? '<text x="' + (x + bw / 2) + '" y="' + (T + ch - h1 - h2 - 6) + '" class="gv" text-anchor="middle">' + (o.fmt ? o.fmt(d.v) : d.v) + '</text>' : '') + '</g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + esc(o.label) + '">' + g + bars + '</svg>';
  }
  var itemSeq = 0;
  function p12(s) { var m = /^(\d{1,2}):(\d{2}) (am|pm)$/.exec(String(s)); if (!m) return -1; return ((+m[1] % 12) + (m[3] === 'pm' ? 12 : 0)) * 60 + +m[2]; }
  function slotOk(slot, s) { if (PS.S && PS.S.settings && PS.S.settings.ignoreHours) return p12(s) >= 0; var t = p12(s); return slot === 'Lunch' ? t >= 720 && t <= 870 : t >= 1140 && t <= 1260; }
  function to24(s) { var t = p12(s); if (t < 0) return ''; return ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || t.id !== 'sTime' || !t.value) return;
    var h = +t.value.slice(0, 2), mm = t.value.slice(3, 5), s = ((h % 12) || 12) + ':' + mm + ' ' + (h >= 12 ? 'pm' : 'am'), f = ui.sell;
    if (!slotOk(f.slot, s)) {
      Toast.show({ type: 'error', title: 'Time is outside ' + f.slot.toLowerCase(), msg: f.slot === 'Lunch' ? 'Pick a time between 12:00 pm and 2:30 pm.' : 'Pick a time between 7:00 pm and 9:00 pm.' });
      t.value = to24(f.time); return;
    }
    f.time = s; $$('[data-a="s-time"]').forEach(function (c) { c.classList.remove('on'); });
    Toast.show({ type: 'success', title: 'Time set', msg: f.day + ', ' + s });
  });
  function newItem(n, o, p) { return { id: 'i' + (++itemSeq), name: n || '', orig: o === undefined ? '' : String(o), price: p === undefined ? '' : String(p) }; }
  function itemMsg(it) {
    if (!String(it.name).trim() && !it.orig && !it.price) return '';
    var m = it.name ? PS.checkFood(it.name) : ''; if (m) return m;
    if (!it.orig && !it.price) return '';
    if (it.orig && it.price) return PS.checkItem(it.orig, it.price, it.name);
    return '';
  }
  function discTxt(it) { var o = +it.orig, p = +it.price; return o > 0 && p > 0 && p < o ? Math.round((o - p) / o * 100) + '% off' : ''; }
  function itemRow(it) {
    var m = itemMsg(it), L = PS.limits();
    return '<div class="irow ' + (m ? 'bad' : '') + '" data-it="' + it.id + '"><div class="irow-h"><label class="iname" for="in-' + it.id + '"><input id="in-' + it.id + '" data-it="' + it.id + '" data-k="name" maxlength="40" placeholder="Food name, e.g. Chicken biryani" value="' + esc(it.name) + '" autocomplete="off"></label>' + (ui.sell.items.length > 1 ? '<button type="button" class="icon-btn sm" data-a="it-del" data-v="' + it.id + '" aria-label="Remove item">' + ic('x') + '</button>' : '') + '</div>' +
      '<div class="iprices"><label class="pin" for="io-' + it.id + '"><span>Original</span><i>\u20b9</i><input id="io-' + it.id + '" data-it="' + it.id + '" data-k="orig" type="number" inputmode="numeric" min="1" placeholder="' + L.maxOrig + '" value="' + esc(it.orig) + '"></label>' +
      '<label class="pin" for="ip-' + it.id + '"><span>Your price</span><i>\u20b9</i><input id="ip-' + it.id + '" data-it="' + it.id + '" data-k="price" type="number" inputmode="numeric" min="1" placeholder="Your price" value="' + esc(it.price) + '"></label><em class="disc ' + (discTxt(it) && !m ? 'ok' : '') + '">' + discTxt(it) + '</em></div>' +
      '<p class="imsg">' + esc(m) + '</p></div>';
  }
  function vSell(me) {
    if (me.messType !== 'paid') {
      return '<div class="empty-state big rise"><div class="es-art">' + ic('coins') + '</div><h3>Selling is for paid-mess students</h3><p>If you have a paid mess plan with credits that expire at month end, switch your profile and start selling spare plates at almost half price.</p><button class="btn" data-a="go" data-v="profile">Update my profile</button></div>';
    }
    var f = ui.sell, S = PS.S, st = PS.stats(me.id), L = PS.limits(), W = S.window || { open: true, slot: f.slot, msg: '' };
    if (W.open) { f.day = 'Today'; f.slot = W.slot; }
    if (!f.items.length) f.items.push(newItem());
    if (TIMES[f.slot].indexOf(f.time) < 0 && !slotOk(f.slot, f.time)) f.time = TIMES[f.slot][1];
    var mine = S.offers.filter(function (o) { return o.sid === me.id; }), reqs = S.orders.filter(function (o) { return o.sid === me.id && o.state === 'pending'; });
    var wk = PS.weekFor(me.id), chip = function (a, v, on, l) { return '<button type="button" class="chip ' + (on ? 'on' : '') + '" data-a="' + a + '" data-v="' + v + '">' + l + '</button>'; };
    return '<div class="kpis rise"><div class="kpi"><span>' + ic('wallet') + 'Earned</span>' + cnt(st.earned, '₹') + '</div><div class="kpi"><span>' + ic('plate') + 'Plates sold</span>' + cnt(st.plates) + '</div><div class="kpi"><span>' + ic('star') + 'Rating</span>' + (st.avg ? cnt(st.avg, '', '', 1) : '<b>New</b>') + '</div><div class="kpi"><span>' + ic('bolt') + 'Waiting for you</span>' + cnt(reqs.length) + '</div></div>' +
      '<div class="cols"><section class="card rise" style="--i:1"><h3>Post a spare plate</h3><p class="muted">Credits expire at month end. Sell steadily, not all at once.</p>' +
      (W.open ? '<div class="alert info" style="margin:6px 0 10px">' + ic('clock') + '<span><b>' + f.slot + ' time.</b> ' + esc(W.msg) + '</span></div>' : '') +
            (W.open ? ('<div class="lbl">Schedule a time</div><div class="chips">' + TIMES[f.slot].map(function (x) { return chip('s-time', x, f.time === x, x); }).join('') + '</div>' +
      '<label class="fld" for="sTime" style="margin-top:10px"><span class="fl">Or set your own time</span><span class="fw">' + ic('clock') + '<input id="sTime" type="time" value="' + (TIMES[f.slot].indexOf(f.time) < 0 ? to24(f.time) : '') + '"></span><small class="hint">' + (f.slot === 'Lunch' ? '11:00 am to 4:00 pm' : '6:00 pm to 10:30 pm') + '</small></label>' +
      '<div class="lbl">Plates</div><div class="stepper"><button type="button" data-a="s-qty" data-v="-1" aria-label="Fewer">' + ic('minus') + '</button><b>' + f.qty + '</b><button type="button" data-a="s-qty" data-v="1" aria-label="More">' + ic('plus') + '</button></div>' +
      '<div class="lbl">What are you selling? <span class="cap">max ' + money(L.maxOrig) + ' original · at least ' + L.minDisc + '% off</span></div><div class="pgrid" id="itemList">' + f.items.map(itemRow).join('') + '</div>' +
      '<div class="row-add">' + (f.items.length < 4 ? '<button type="button" class="chip" data-a="it-add">' + ic('plus') + 'Add another dish</button>' : '') + '</div>' +
      '<div class="lbl">Quick fill from the mess menu</div><div class="chips">' + S.menu.filter(function (d) { return d.on; }).map(function (d) { return chip('it-menu', d.id, false, esc(d.name)); }).join('') + '</div>' +
      '<button class="btn lg block" data-a="post-offer"><span class="lbl">Post offer</span><span class="spin"></span></button></section>') : '<div class="empty-mini" style="padding:22px 6px;text-align:center">' + ic('clock') + '<p style="margin:10px 0 0"><b>' + esc(W.msg) + '</b></p></div></section>') +
      '<section class="card rise" style="--i:2"><h3>Earnings, last 7 days</h3>' + barsGeneric(wk.map(function (d) { return { label: d.label, v: d.value }; }), { label: 'Earnings per day', fmt: function (v) { return v >= 1 ? '₹' + Math.round(v) : '0'; }, minMax: 200 }) + '</section></div>' +
      '<h3 class="sec">Requests waiting for you</h3><div class="ords">' + (reqs.length ? reqs.map(function (o, i) { return orderRow(o, me, i); }).join('') : '<div class="empty-mini">No new requests. They appear here the moment a student asks.</div>') + '</div>' +
      '<h3 class="sec">Your listings</h3><div class="lst">' + (mine.length ? mine.map(function (o) {
        return '<div class="card listing"><div><b>' + o.day + ' · ' + o.slot + ' · ' + o.time + '</b><small>' + o.left + ' plate' + (o.left === 1 ? '' : 's') + ' available</small><div class="chips">' + o.dishes.map(function (i) { return '<button class="chip fin" data-a="fin-dish" data-id="' + o.id + '" data-v="' + i + '" title="Mark finished">' + esc(PS.dish(i).name) + ' ' + ic('x') + '</button>'; }).join('') + '</div><small>Tap a dish when it runs out. Open requests for it are cancelled.</small></div><button class="btn ghost sm" data-a="rm-offer" data-id="' + o.id + '">Remove</button></div>';
      }).join('') : '<div class="empty-mini">You have no active listings.</div>') + '</div>';
  }

  /* ----- alerts ----- */
  function vAlerts(me) {
    var ns = PS.notifs(me.id), icons = { success: 'check', error: 'x', warn: 'alert', info: 'bell', chat: 'chat' };
    return '<div class="toolbar rise"><span class="muted">' + ns.length + ' notification' + (ns.length === 1 ? '' : 's') + '</span><button class="btn ghost sm" data-a="read-all" ' + (PS.unread(me.id) ? '' : 'disabled') + '>Mark all as read</button></div>' +
      '<div class="alerts">' + (ns.length ? ns.map(function (n, i) { return '<button class="al ' + (n.read ? '' : 'unread') + ' rise" style="--i:' + Math.min(i, 8) + '" data-a="open-alert" data-id="' + n.id + '" data-o="' + (n.oid || '') + '"><span class="al-i t-' + n.type + '">' + ic(icons[n.type] || 'bell') + '</span><span class="al-t"><b>' + esc(n.text) + '</b><small>' + ago(n.t) + '</small></span></button>'; }).join('') : '<div class="empty-state"><div class="es-art">' + ic('bell') + '</div><h3>You are all caught up</h3><p>Order updates, chat messages and admin notices show up here.</p></div>') + '</div>';
  }

  /* ----- profile ----- */
  function vProfile(me) {
    var st = PS.stats(me.id), dark = document.documentElement.dataset.theme === 'dark';
    return '<div class="cols"><section class="card rise"><div class="p-head">' + avatar(me, 'xl') + '<div><h3>' + esc(me.name) + '</h3><p class="muted">' + esc(me.email) + (me.roll ? ' · ID ' + esc(me.roll) : '') + '</p></div></div>' +
      '<div class="kpis mini"><div class="kpi"><span>Saved</span>' + cnt(st.saved, '₹') + '</div><div class="kpi"><span>Earned</span>' + cnt(st.earned, '₹') + '</div><div class="kpi"><span>Rating</span>' + (st.avg ? cnt(st.avg, '', '', 1) : '<b>New</b>') + '</div></div>' +
      '<form data-f="profile" novalidate><h4 class="sec">Your details</h4>' + fld({ id: 'pName', label: 'Full name', icon: 'user', val: me.name, ac: 'name' }) +
      '<div class="two"><label class="fld sel" for="pBlock"><span class="fl">Hostel block</span><span class="fw">' + ic('building') + '<select id="pBlock">' + BLOCKS.map(function (b) { return '<option ' + (me.block === b ? 'selected' : '') + '>' + b + '</option>'; }).join('') + '</select></span></label>' +
      '<label class="fld sel" for="pMess"><span class="fl">Mess plan</span><span class="fw">' + ic('pin') + '<select id="pMess"><option value="" ' + (me.messType === 'normal' ? 'selected' : '') + '>' + OTHERS + '</option>' + MESSES.map(function (b) { return '<option value="' + b + '" ' + (me.mess === b ? 'selected' : '') + '>' + b + '</option>'; }).join('') + '</select></span></label></div>' +
      '<button class="btn" type="submit"><span class="lbl">Save changes</span><span class="spin"></span></button></form></section>' +
      '<div class="stackc"><section class="card rise" style="--i:1"><h4 class="sec first">Sign-in</h4><p class="muted">You sign in with your VIT Google account, so there is no password to change here.</p></section>' +
      '<section class="card rise" style="--i:2"><h4 class="sec first">Appearance</h4><div class="seg"><button class="' + (!dark ? 'on' : '') + '" data-a="theme-set" data-v="light">' + ic('sun') + 'Light</button><button class="' + (dark ? 'on' : '') + '" data-a="theme-set" data-v="dark">' + ic('moon') + 'Dark</button></div><h4 class="sec">Session</h4><button class="btn ghost" data-a="logout">' + ic('logout') + 'Log out</button></section></div></div>';
  }

  /* ================= admin ================= */
  function adminShell(me) {
    var P = PS.platform(), defs = [['a-dash', 'chart', 'Dashboard'], ['a-orders', 'bag', 'Orders'], ['a-users', 'users', 'People'], ['a-reports', 'flag', 'Reports', P.openReports], ['a-blocked', 'ban', 'Blocked'], ['a-audit', 'log', 'Audit log'], ['a-settings', 'gear', 'Settings']];
    var items = defs.map(function (d) { return navItem(d[0], d[1], d[2], d[3]); }).join('');
    var v = { 'a-dash': vaDash, 'a-orders': vaOrders, 'a-users': vaUsers, 'a-reports': vaReports, 'a-blocked': vaBlocked, 'a-audit': vaAudit, 'a-settings': vaSettings }[route](me);
    var tabs = '';
    return shell(me, { items: items, tabs: tabs }, v).replace('<div class="shell is-admin">', '<div class="shell is-admin">');
  }
  function donutSVG(P) {
    var S = PS.S, parts = [['done', 'Completed', '--c-ok'], ['placed', 'Order placed', '--c-brand'], ['handed', 'Handed over', '--c-brand'], ['chat', 'In chat', '--c-acc'], ['pending', 'Waiting', '--c-warn'], ['cancelled', 'Cancelled', '--c-mut'], ['noshow', 'No-show', '--c-bad']];
    var tot = S.orders.length || 1, C = 2 * Math.PI * 54, off = 0;
    var segs = parts.map(function (p) {
      var n = S.orders.filter(function (o) { return o.state === p[0]; }).length, len = C * n / tot, el = n ? '<circle cx="70" cy="70" r="54" class="seg" style="stroke:var(' + p[2] + ');--len:' + len.toFixed(2) + ';--off:' + (-off).toFixed(2) + '" stroke-dasharray="' + len.toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>' : '';
      off += len; return { el: el, n: n, p: p };
    });
    return '<div class="donut-w"><svg viewBox="0 0 140 140" class="donut" role="img" aria-label="Orders by status"><circle cx="70" cy="70" r="54" class="trk-c"/><g transform="rotate(-90 70 70)">' + segs.map(function (s) { return s.el; }).join('') + '</g><text x="70" y="68" text-anchor="middle" class="dn">' + S.orders.length + '</text><text x="70" y="86" text-anchor="middle" class="dl">orders</text></svg><ul class="legend">' + segs.map(function (s) { return '<li><i style="background:var(' + s.p[2] + ')"></i>' + s.p[1] + '<b>' + s.n + '</b></li>'; }).join('') + '</ul></div>';
  }
  function vaDash() {
    var P = PS.platform(), S = PS.S, wk = PS.week();
    var top = S.users.filter(function (u) { return u.role === 'student' && u.messType === 'paid'; }).map(function (u) { var s = PS.stats(u.id); return { u: u, s: s }; }).sort(function (a, b) { return b.s.earned - a.s.earned; }).slice(0, 5);
    var mx = Math.max(1, top.length ? top[0].s.earned : 1);
    var recent = S.orders.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, 6);
    var open = P.openReports;
    return (open ? '<button class="alert-strip rise" data-a="go" data-v="a-reports">' + ic('flag') + '<span><b>' + open + ' open report' + (open > 1 ? 's' : '') + '</b> waiting for review</span><em>Review now</em></button>' : '') +
      '<div class="kpis big rise"><div class="kpi"><span>' + ic('users') + 'Students</span>' + cnt(P.students) + '<small>' + P.sellers + ' with a paid mess</small></div><div class="kpi"><span>' + ic('bag') + 'Orders</span>' + cnt(P.orders) + '<small>' + P.active + ' active now</small></div><div class="kpi"><span>' + ic('wallet') + 'Paid to sellers</span>' + cnt(P.value, '₹') + '<small>' + P.plates + ' plates handed over</small></div><div class="kpi"><span>' + ic('trend') + 'Completion rate</span>' + cnt(P.rate, '', '%') + '<small>of closed orders</small></div>' +
      '<div class="kpi"><span>' + ic('leaf') + 'Saved by students</span>' + cnt(P.saved, '₹') + '<small>vs guest prices</small></div><div class="kpi"><span>' + ic('plate') + 'Live offers</span>' + cnt(P.liveOffers) + '<small>on the board</small></div></div>' +
      '<div class="cols"><section class="card rise" style="--i:1"><div class="card-h"><h3>Orders, last 7 days</h3><span class="legend-k"><i class="l1"></i>Completed<i class="l2"></i>Other</span></div>' + barsGeneric(wk.map(function (d) { return { label: d.label, v: d.orders, v2: d.done }; }), { label: 'Orders per day' }) + '</section>' +
      '<section class="card rise" style="--i:2"><div class="card-h"><h3>Orders by status</h3></div>' + donutSVG(P) + '</section></div>' +
      '<div class="cols"><section class="card rise" style="--i:3"><div class="card-h"><h3>Top sellers</h3><button class="link" data-a="go" data-v="a-users">All people</button></div>' + (top.length ? '' : '<div class="empty-mini">No sellers yet. They appear after students sign up.</div>') + '<ul class="lb">' + top.map(function (t, i) {
        return '<li data-a="a-user" data-id="' + t.u.id + '"><span class="rk">' + (i + 1) + '</span>' + avatar(t.u) + '<span class="lb-n"><b>' + esc(t.u.name) + '</b><small>' + esc(t.u.mess) + ' · ' + (t.s.avg ? t.s.avg.toFixed(1) + ' stars' : 'New') + '</small><i style="--w:' + Math.round(t.s.earned / mx * 100) + '%"></i></span><b>' + money(t.s.earned) + '</b></li>';
      }).join('') + '</ul></section>' +
      '<section class="card rise" style="--i:4"><div class="card-h"><h3>Latest orders</h3><button class="link" data-a="go" data-v="a-orders">All orders</button></div>' + (recent.length ? '' : '<div class="empty-mini">No orders yet.</div>') + '<ul class="feed">' + recent.map(function (o) {
        return '<li data-a="a-order" data-id="' + o.id + '"><span><b>#' + o.id + ' ' + esc(PS.user(o.bid).name) + ' → ' + esc(PS.user(o.sid).name) + '</b><small>' + o.qty + ' × ' + esc(PS.dish(o.dish).name) + ' · ' + money(o.amount) + ' · ' + ago(o.t) + '</small></span>' + pill(o) + '</li>';
      }).join('') + '</ul></section></div>';
  }
  function ordersTable(rows) {
    return rows.length ? rows.map(function (o) {
      var b = PS.user(o.bid), s = PS.user(o.sid);
      return '<tr data-a="a-order" data-id="' + o.id + '" tabindex="0"><td>#' + o.id + '</td><td>' + esc(b.name) + '</td><td>' + esc(s.name) + '</td><td>' + o.qty + ' × ' + esc(PS.dish(o.dish).name) + '</td><td class="num">' + money(o.amount) + '</td><td>' + pill(o) + '</td><td>' + (o.rating ? stars(o.rating.stars) : '<span class="muted">—</span>') + '</td><td class="muted">' + fmtDT(o.t) + '</td></tr>';
    }).join('') : '<tr><td colspan="8" class="empty-td">No orders match your search.</td></tr>';
  }
  function filteredAdminOrders() {
    var q = ui.ao.q.trim().toLowerCase();
    return PS.S.orders.slice().sort(function (a, b) { return b.t - a.t; }).filter(function (o) {
      if (ui.ao.st !== 'all' && o.state !== ui.ao.st) return false;
      if (q) { var hay = ('#' + o.id + ' ' + PS.user(o.bid).name + ' ' + PS.user(o.sid).name + ' ' + PS.dish(o.dish).name).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
  }
  function vaOrders() {
    var chips = ['all', 'pending', 'chat', 'placed', 'handed', 'done', 'cancelled', 'noshow'].map(function (s) { return '<button class="chip ' + (ui.ao.st === s ? 'on' : '') + '" data-a="ao-st" data-v="' + s + '">' + (s === 'all' ? 'All' : STL[s]) + '</button>'; }).join('');
    return '<div class="toolbar rise"><label class="search">' + ic('search') + '<input id="aoq" type="search" placeholder="Search order #, person or dish" value="' + esc(ui.ao.q) + '" autocomplete="off"></label><div class="chips">' + chips + '</div></div>' +
      '<div class="tbl-w card rise" style="--i:1"><table class="tbl"><thead><tr><th>Order</th><th>Buyer</th><th>Seller</th><th>Items</th><th class="num">Amount</th><th>Status</th><th>Rating</th><th>Placed</th></tr></thead><tbody id="aoBody">' + ordersTable(filteredAdminOrders()) + '</tbody></table></div>';
  }
  function usersRows() {
    var q = ui.au.q.trim().toLowerCase();
    var rows = PS.S.users.filter(function (u) {
      if (ui.au.role === 'seller' && !(u.role === 'student' && u.messType === 'paid')) return false;
      if (ui.au.role === 'buyer' && !(u.role === 'student' && u.messType === 'normal')) return false;
      if (ui.au.role === 'blocked' && !PS.isBlocked(u)) return false;
      return !q || (u.name + ' ' + u.email + ' ' + u.roll).toLowerCase().indexOf(q) > -1;
    });
    return rows.length ? rows.map(function (u) {
      var s = PS.stats(u.id), blk = PS.isBlocked(u);
      return '<tr data-a="a-user" data-id="' + u.id + '" tabindex="0"><td><span class="cell-u">' + avatar(u) + '<span><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></span></span></td><td>' + (u.role === 'admin' ? 'Admin' : u.messType === 'paid' ? 'Seller · ' + esc(u.mess) : 'Receiver') + '</td><td>' + (s.avg ? stars(s.avg) : '<span class="muted">New</span>') + '</td><td class="num">' + (s.buying.length + s.selling.length) + '</td><td class="num">' + money(s.earned) + '</td><td class="num">' + money(s.spent) + '</td><td>' + s.noshows + '</td><td>' + (blk ? '<span class="st-pill st-noshow">Blocked</span>' : '<span class="st-pill st-done">Active</span>') + '</td></tr>';
    }).join('') : '<tr><td colspan="8" class="empty-td">No people match.</td></tr>';
  }
  function vaUsers() {
    var chips = [['all', 'Everyone'], ['seller', 'Sellers'], ['buyer', 'Receivers'], ['blocked', 'Blocked']].map(function (s) { return '<button class="chip ' + (ui.au.role === s[0] ? 'on' : '') + '" data-a="au-role" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('');
    return '<div class="toolbar rise"><label class="search">' + ic('search') + '<input id="auq" type="search" placeholder="Search name, email or student ID" value="' + esc(ui.au.q) + '" autocomplete="off"></label><div class="chips">' + chips + '</div></div>' +
      '<div class="tbl-w card rise" style="--i:1"><table class="tbl"><thead><tr><th>Person</th><th>Role</th><th>Rating</th><th class="num">Orders</th><th class="num">Earned</th><th class="num">Spent</th><th>No-shows</th><th>Status</th></tr></thead><tbody id="auBody">' + usersRows() + '</tbody></table></div>';
  }
  function userDrawer(uid) {
    var u = PS.user(uid); if (!u) return null;
    var s = PS.stats(uid), blk = PS.isBlocked(u), b = PS.S.blocked.find(function (x) { return x.uid === uid; });
    var orders = s.buying.concat(s.selling).sort(function (a, b) { return b.t - a.t; });
    var reps = PS.S.reports.filter(function (r) { return r.aboutId === uid; });
    var html = '<div class="u-head">' + avatar(u, 'xl') + '<div><b>' + esc(u.name) + '</b><span>' + esc(u.email) + '</span><span>' + (u.roll ? 'ID ' + esc(u.roll) + ' · ' : '') + esc(u.block) + (u.mess ? ' · ' + esc(u.mess) : '') + '</span></div>' + (blk ? '<span class="st-pill st-noshow">Blocked</span>' : '<span class="st-pill st-done">Active</span>') + '</div>' +
      '<div class="kpis mini"><div class="kpi"><span>Earned</span><b>' + money(s.earned) + '</b></div><div class="kpi"><span>Spent</span><b>' + money(s.spent) + '</b></div><div class="kpi"><span>Rating</span><b>' + (s.avg ? s.avg.toFixed(1) : 'New') + '</b></div><div class="kpi"><span>No-shows</span><b>' + s.noshows + '</b></div></div>' +
      '<dl class="dl"><div><dt>Last device</dt><dd>' + esc(u.dev || 'none') + '</dd></div><div><dt>Joined</dt><dd>' + fmtD(u.joined) + '</dd></div><div><dt>Reports against / by</dt><dd>' + s.reportsAgainst + ' / ' + s.reportsBy + '</dd></div></dl>' +
      (blk && b ? '<div class="ban bad">' + ic('ban') + '<span>Blocked (' + b.kinds.join(' + ') + ') by ' + esc(b.by) + ' on ' + fmtD(b.t) + '. ' + esc(b.reason) + '</span></div>' : '') +
      (u.role === 'admin' ? '' : '<div class="o-act">' + (blk ? '<button class="btn" data-a="a-unblock-u" data-id="' + uid + '">Unblock</button>' : '<button class="btn danger" data-a="a-block" data-id="' + uid + '">Block or ban this person</button>') + '<button class="btn ghost" data-a="a-resetpw" data-id="' + uid + '">' + ic('key') + 'Reset password</button></div>') +
      '<h4 class="sec">Orders (' + orders.length + ')</h4>' + (orders.length ? '<ul class="feed">' + orders.slice(0, 12).map(function (o) { return '<li data-a="a-order" data-id="' + o.id + '"><span><b>#' + o.id + ' ' + (o.sid === uid ? 'sold to ' + esc(PS.user(o.bid).name) : 'bought from ' + esc(PS.user(o.sid).name)) + '</b><small>' + o.qty + ' × ' + esc(PS.dish(o.dish).name) + ' · ' + money(o.amount) + ' · ' + fmtD(o.t) + '</small></span>' + pill(o) + '</li>'; }).join('') + '</ul>' : '<div class="empty-mini">No orders yet.</div>') +
      '<h4 class="sec">Reports against this person (' + reps.length + ')</h4>' + (reps.length ? '<ul class="feed">' + reps.map(function (r) { return '<li data-a="go" data-v="a-reports"><span><b>' + esc(r.reason) + '</b><small>by ' + esc(PS.user(r.reporterId).name) + ' · ' + fmtD(r.t) + '</small></span><span class="st-pill st-' + (r.status === 'open' ? 'chat' : 'done') + '">' + (r.status === 'open' ? 'Open' : 'Resolved') + '</span></li>'; }).join('') + '</ul>' : '<div class="empty-mini">No reports.</div>');
    return { title: u.name, sub: u.role === 'admin' ? 'Administrator' : u.messType === 'paid' ? 'Seller · ' + u.mess : 'Receiver', html: html };
  }
  function repCard(r) {
    var about = PS.user(r.aboutId), by = PS.user(r.reporterId), o = PS.S.orders.find(function (x) { return x.id === r.oid; }), open = r.status === 'open', cntR = PS.S.reports.filter(function (x) { return x.aboutId === r.aboutId; }).length;
    return '<article class="card rep rise"><div class="rep-h"><div class="rep-who">' + avatar(about) + '<div><b>' + esc(about.name) + '</b><small>' + esc(about.email) + ' · ' + esc(about.dev) + ' · ' + cntR + ' report' + (cntR > 1 ? 's' : '') + ' on record</small></div></div><span class="st-pill st-' + (open ? 'chat' : 'done') + '">' + (open ? 'Open' : 'Resolved') + '</span></div>' +
      '<div class="ban warn">' + ic('flag') + '<span><b>' + esc(r.reason) + '</b> · ' + money(r.amount) + ' · order #' + r.oid + '<br>Reported by ' + esc(by.name) + ' ' + ago(r.t) + (r.note ? '. “' + esc(r.note) + '”' : '') + '</span></div>' +
      (o ? '<div class="rep-ev"><div><h4 class="sec first">Timeline</h4>' + timeline(o) + '</div><div>' + chatBlock(o, 'admin') + '</div></div>' : '') +
      (open ? '<div class="rep-act"><button class="btn ghost sm" data-a="a-order" data-id="' + r.oid + '">Open order</button><button class="btn ghost sm" data-a="a-resolve" data-id="' + r.id + '" data-v="dismiss">Dismiss</button><button class="btn soft sm" data-a="a-resolve" data-id="' + r.id + '" data-v="warn">Warn</button><button class="btn danger sm" data-a="a-resolve" data-id="' + r.id + '" data-v="email">Block email</button><button class="btn danger sm" data-a="a-resolve" data-id="' + r.id + '" data-v="device">Ban device</button><button class="btn danger sm" data-a="a-resolve" data-id="' + r.id + '" data-v="both">Block both</button></div>' :
        '<p class="outcome">' + ic('check') + '<span><b>' + esc(r.action) + '</b>' + (r.adminNote ? ' · ' + esc(r.adminNote) : '') + '</span></p>') + '</article>';
  }
  function vaReports() {
    var open = PS.S.reports.filter(function (r) { return r.status === 'open'; }), res = PS.S.reports.filter(function (r) { return r.status !== 'open'; });
    var list = ui.ar.tab === 'open' ? open : res;
    return '<div class="toolbar rise"><div class="seg"><button class="' + (ui.ar.tab === 'open' ? 'on' : '') + '" data-a="ar-tab" data-v="open">Open (' + open.length + ')</button><button class="' + (ui.ar.tab === 'resolved' ? 'on' : '') + '" data-a="ar-tab" data-v="resolved">Resolved (' + res.length + ')</button></div></div>' +
      (list.length ? list.map(repCard).join('') : '<div class="empty-state"><div class="es-art">' + ic('shield') + '</div><h3>' + (ui.ar.tab === 'open' ? 'No open reports' : 'Nothing resolved yet') + '</h3><p>' + (ui.ar.tab === 'open' ? 'When a student reports a seller, or a seller reports a no-show, it appears here at once with the full evidence.' : 'Resolved reports and their outcomes are kept here.') + '</p></div>');
  }
  function vaBlocked() {
    var bl = PS.S.blocked;
    return bl.length ? '<div class="blocked">' + bl.map(function (b) { return '<article class="card bl rise"><div class="rep-who">' + avatar(PS.user(b.uid)) + '<div><b>' + esc(b.name) + '</b><small>' + esc(b.email) + ' · ' + esc(b.devs.join(', ') || 'no device') + '</small></div></div><div class="bl-k">' + b.kinds.map(function (k) { return '<span class="st-pill st-noshow">' + (k === 'email' ? 'Email blocked' : 'Device banned') + '</span>'; }).join('') + '</div><p class="muted">' + esc(b.reason) + ' · by ' + esc(b.by) + ' · ' + fmtDT(b.t) + '</p><button class="btn ghost sm" data-a="a-unblock" data-id="' + b.id + '">Unblock</button></article>'; }).join('') + '</div>' :
      '<div class="empty-state"><div class="es-art">' + ic('ban') + '</div><h3>Nobody is blocked</h3><p>Block an email or ban a device from a report or a person’s profile. They appear here and can be unblocked at any time.</p></div>';
  }
  function vaAudit() {
    var a = PS.S.audit;
    return '<div class="toolbar rise"><span class="muted">' + a.length + ' entries</span><button class="btn ghost sm" data-a="copy-audit">' + ic('copy') + 'Copy as CSV</button></div><div class="tbl-w card rise" style="--i:1"><table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What happened</th></tr></thead><tbody>' + a.map(function (x) { return '<tr><td class="muted nowrap">' + fmtDT(x.t) + '</td><td><b>' + esc(x.actor) + '</b></td><td>' + esc(x.text) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function vaSettings(me) {
    var s = PS.S.settings; if (!menuDraft) menuDraft = PS.S.menu.map(function (d) { return { id: d.id, name: d.name, price: d.price, on: d.on }; });
    return '<div class="cols"><section class="card rise"><h3>Marketplace rules</h3><form data-f="settings" novalidate>' +
      '<div class="two">' + fld({ id: 'stOrig', label: 'Highest original price (\u20b9)', type: 'number', attrs: 'min="30" max="500"', val: s.maxOrig || 150, icon: 'coins' }) + fld({ id: 'stDisc', label: 'Minimum discount (%)', type: 'number', attrs: 'min="10" max="90"', val: PS.limits().minDisc, icon: 'flag' }) + '</div><div class="two">' + fld({ id: 'stMax', label: 'Max plates per order', type: 'number', attrs: 'min="1" max="4"', val: s.maxPlates, icon: 'plate' }) + '</div>' +
      '<div class="two">' + fld({ id: 'stRet', label: 'Delete chats after (hours)', type: 'number', attrs: 'min="1" max="168"', val: s.retentionH, icon: 'clock' }) + fld({ id: 'stStr', label: 'Auto-suspend after no-shows', type: 'number', attrs: 'min="1" max="10"', val: s.strikeLimit, icon: 'flag' }) + '</div>' +
      '<button class="btn" type="submit"><span class="lbl">Save rules</span><span class="spin"></span></button></form></section>' +
      '<section class="card rise" style="--i:1"><h3>Menu and prices</h3><p class="muted">Reference prices for the quick-fill buttons. Sellers type their own food name and prices.</p><div class="menu-ed">' + menuDraft.map(function (d, i) {
        return '<div class="mrow"><input data-mi="' + i + '" data-k="name" value="' + esc(d.name) + '" placeholder="Dish name" aria-label="Dish name"><span class="cur">₹</span><input data-mi="' + i + '" data-k="price" type="number" min="20" max="500" value="' + d.price + '" aria-label="Price"><label class="sw"><input type="checkbox" data-mi="' + i + '" data-k="on" ' + (d.on ? 'checked' : '') + '><i></i></label></div>';
      }).join('') + '</div><div class="row2"><button class="btn ghost" data-a="menu-add">' + ic('plus') + 'Add dish</button><button class="btn" data-a="menu-save"><span class="lbl">Save menu</span><span class="spin"></span></button></div></section></div>' +
      '<div class="cols"><section class="card rise" style="--i:2"><h3>Admins</h3><p class="muted">These Google accounts can open the admin console. Add a person by the email of their Google account.</p><ul class="feed adm-list">' + (PS.S.admins || []).map(function (e) { var self = e === String(me.email || '').toLowerCase(); return '<li><span><b>' + esc(e) + '</b>' + (self ? '<small>You</small>' : '') + '</span>' + (self ? '' : '<button class="btn danger-ghost sm" data-a="a-admin-del" data-v="' + esc(e) + '">Remove</button>') + '</li>'; }).join('') + '</ul><label class="fld"><span class="fl">Add an admin</span><span class="fw"><input id="newAdmin" type="email" maxlength="80" placeholder="name@gmail.com" autocomplete="off"></span></label><button class="btn" data-a="a-admin-add"><span class="lbl">Make admin</span><span class="spin"></span></button></section>' +
      '<section class="card rise" style="--i:3"><h3>Maintenance mode</h3><p class="muted">' + (PS.maintenance().on ? '<b>The site is paused.</b> Students see a back-soon screen and cannot order. You can still use everything.' : 'Pause the whole site at any time. Students see a back-soon screen and cannot place or change orders. You keep full access.') + '</p><label class="fld"><span class="fl">Message students see</span><span class="fw"><input id="mMsg" maxlength="160" value="' + esc(PS.maintenance().msg || '') + '" placeholder="Back at 9 pm. Sorry!"></span></label><button class="btn ' + (PS.maintenance().on ? '' : 'danger-ghost') + '" data-a="a-maint" data-v="' + (PS.maintenance().on ? '0' : '1') + '">' + (PS.maintenance().on ? 'Resume the site' : 'Pause the site') + '</button></section>' +
      '<section class="card rise" style="--i:4"><h3>Posting hours</h3><p class="muted">' + (PS.S.settings.ignoreHours ? '<b>Test mode is ON.</b> Students can post at any time and offers are not deleted at 2:30 pm / 9:30 pm. Turn it back on before launch.' : 'Plates can be posted 12:00 to 2:30 pm (lunch) and 7:00 to 9:00 pm (dinner). Switch this off only while testing.') + '</p><button class="btn ' + (PS.S.settings.ignoreHours ? '' : 'danger-ghost') + '" data-a="a-hours" data-v="' + (PS.S.settings.ignoreHours ? '0' : '1') + '">' + (PS.S.settings.ignoreHours ? 'Turn posting hours back ON' : 'Switch posting hours OFF (testing)') + '</button></section></div>';
  }

  /* ================= render ================= */
  function validRoute(me) { return me.role === 'admin' ? ADM.indexOf(route) > -1 : STU.indexOf(route) > -1; }
  function render(enter) {
    var app = $('#app'), me = PS.me();
    if (!me) {
      if (shown !== 'login') {
        app.innerHTML = vAuth(); app.className = 'enter'; shown = 'login'; runCounts(app);
        if (PS.lastNotice === 'blocked') { PS.lastNotice = ''; Result.show({ type: 'error', title: 'You were signed out', msg: 'This account or device has been blocked by the admin.', btn: 'Close' }); }
      }
      return;
    }
    if (me.needsSetup && me.role !== 'admin') { app.innerHTML = vSetup(me); app.className = 'enter'; shown = 'setup'; return; }
    if (me.role !== 'admin' && PS.maintenance().on) { app.innerHTML = vMaint(); app.className = 'enter'; shown = 'maint'; return; }
    if (!validRoute(me)) route = me.role === 'admin' ? 'a-dash' : 'explore';
    var main = $('#main'), sc = main ? main.scrollTop : 0, ae = document.activeElement, fid = ae && app.contains(ae) && ae.id, pos = fid ? ae.selectionStart : 0;
    var firstOfUser = shown !== me.id; if (firstOfUser) enter = true;
    app.innerHTML = me.role === 'admin' ? adminShell(me) : studentShell(me);
    app.className = enter ? 'enter' : ''; shown = me.id;
    main = $('#main'); if (!enter && main) main.scrollTop = sc;
    if (fid) { var f = document.getElementById(fid); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (e) {} } }
    if (enter) runCounts(app);
    bindMeter();
  }
  function bindMeter() { var m = $('#meter'); if (!m) return; var inp = $('#sPass') || $('#cNew'); if (inp) setMeter(inp.value); }
  function setMeter(v) { var m = $('#meter'); if (!m) return; var s = strength(v || ''); $$('i', m).forEach(function (i, k) { i.className = k < s ? 's' + s : ''; }); }
  function go(r) { route = r; try { location.hash = r; } catch (e) {} Drawer.close(true); render(true); }
  function setTheme(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('plateshare.theme', t); } catch (e) {} render(false); }

  function onData(src) {
    var me = PS.me();
    if (!me) { if (shown !== 'login') render(true); return; }
    // toast for new notifications
    var ns = PS.notifs(me.id), max = ns.length ? ns[0].id : 0;
    if (!lastNotif) lastNotif = max;
    else if (max > lastNotif) {
      ns.filter(function (n) { return n.id > lastNotif && !n.read; }).slice(0, 2).forEach(function (n) { Toast.show({ type: n.type === 'chat' ? 'info' : n.type, title: n.text }); });
      lastNotif = max;
    }
    var ae = document.activeElement, typing = ae && $('#main') && $('#main').contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.id !== 'exq' && ae.id !== 'aoq' && ae.id !== 'auq';
    if (src === 'remote' && typing) { pendingRender = true; } else render(false);
    Drawer.refresh();
  }
  document.addEventListener('focusout', function () { if (pendingRender) { pendingRender = false; setTimeout(function () { render(false); }, 50); } });

  /* ================= actions ================= */
  function failMsg(r, title) { Result.show({ type: 'error', title: title || 'That did not work', msg: r.msg, btn: 'Got it' }); }
  function reqModal(offerId) {
    var o = PS.S.offers.find(function (x) { return x.id === offerId; }); if (!o) { Toast.show({ type: 'warn', title: 'Offer no longer available' }); return; }
    ui.req = { oid: offerId, dish: o.dishes[0], qty: 1 };
    var body = function () {
      var o2 = PS.S.offers.find(function (x) { return x.id === ui.req.oid; }); if (!o2) return '<p>This offer was just removed.</p>';
      var q = ui.req, d = PS.dish(q.dish), amt = PS.price(q.dish, o2) * q.qty, maxq = Math.min(PS.S.settings.maxPlates, o2.left), s = PS.user(o2.sid);
      return '<div class="mini-s">' + avatar(s) + '<div><b>' + esc(s.name) + '</b><small>' + esc(s.mess) + ' · ' + o2.day + ' ' + o2.slot + ' · ' + o2.time + '</small></div></div><div class="lbl">Choose a dish</div><div class="optl">' +
        o2.dishes.map(function (id) { var x = PS.dish(id); return '<button type="button" class="opt ' + (q.dish === id ? 'on' : '') + '" data-a="rq-dish" data-v="' + id + '"><span>' + esc(x.name) + '</span><span class="pr"><s>' + money(x.price) + '</s><b>' + money(PS.price(id, o2)) + '</b></span></button>'; }).join('') + '</div>' +
        '<div class="lbl">Plates</div><div class="stepper"><button type="button" data-a="rq-qty" data-v="-1" ' + (q.qty <= 1 ? 'disabled' : '') + ' aria-label="Fewer">' + ic('minus') + '</button><b>' + q.qty + '</b><button type="button" data-a="rq-qty" data-v="1" ' + (q.qty >= maxq ? 'disabled' : '') + ' aria-label="More">' + ic('plus') + '</button></div>' +
        '<div class="sumbox"><div><span>You pay at the counter</span><b>' + money(amt) + '</b></div><div class="sv"><span>You save</span><b>' + money(Math.max(0, d.price * q.qty - amt)) + '</b></div></div><p class="muted small">Your plate is reserved the moment you send the request.</p>';
    };
    var api = Modal.open({
      title: 'Get a plate', icon: 'bag', body: body(), cls: 'req',
      actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Reserve plate', run: async function (m) {
        var me = PS.me(), q = ui.req, r = await PS.request(me.id, q.oid, q.dish, q.qty);
        if (!r.ok) { m.close(); failMsg(r, 'Could not reserve the plate'); return false; }
        m.close();
        var go2 = await Result.show({ type: 'success', title: 'Plate reserved!', msg: 'Your request is with the seller. You will be notified the moment they accept.', btn: 'Track my order', secondary: 'Keep browsing' });
        if (go2 === 1) { route = 'orders'; try { location.hash = 'orders'; } catch (e) {} ui.ord.tab = 'active'; render(true); openOrder(r.data.id); }
        return false;
      } }]
    });
    ui.reqApi = api;
  }
  function refreshReq() { if (ui.reqApi && ui.reqApi.el.parentNode) { var b = $('.mdl-body', ui.reqApi.el); if (!b) return; var tmp = ui.reqApi; tmp.setBody(''); } }
  function ratingModal(id) {
    ui.rate = { id: id, stars: 5 };
    var labels = ['', 'Poor', 'Okay', 'Good', 'Great', 'Excellent!'];
    var body = function () { var r = ui.rate; return '<div class="rate-stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="rs ' + (n <= r.stars ? 'on' : '') + '" data-a="rate-set" data-v="' + n + '" aria-label="' + n + ' stars"><svg viewBox="0 0 24 24"><path d="' + STAR + '"/></svg></button>'; }).join('') + '</div><p class="rate-l">' + labels[r.stars] + '</p><label class="fld"><span class="fl">Comment (optional)</span><span class="fw"><input id="rNote" maxlength="140" placeholder="Fast and friendly"></span></label>'; };
    ui.rateApi = Modal.open({
      title: 'How was the plate?', sub: 'Your rating helps other students choose sellers.', icon: 'star', body: body(), cls: 'sm',
      actions: [{ label: 'Back', cls: 'ghost' }, { label: 'Submit and finish', run: async function (m) {
        var me = PS.me(), note = ($('#rNote', m.el) || {}).value, r = await PS.complete(me.id, id, { stars: ui.rate.stars, note: note });
        if (!r.ok) { m.close(); failMsg(r); return false; }
        m.close(); await Result.show({ type: 'success', title: 'Order complete', msg: 'Thanks for rating! The seller has been paid and notified.', btn: 'Done' }); return false;
      } }]
    });
    ui.rateBody = body;
  }
  function declineModal(id) {
    var reasons = [['Item finished', 'The dish is sold out at the counter. It is removed from your listing.'], ['I cannot come / changed my plan', 'You will not be at the mess for this meal.'], ['Fingerprint or mess problem', 'The scanner or counter is not working.']];
    ui.dec = { id: id, reason: 'Item finished' };
    var body = function () { return '<div class="optl">' + reasons.map(function (r) { return '<button type="button" class="opt col ' + (ui.dec.reason === r[0] ? 'on' : '') + '" data-a="dec-set" data-v="' + esc(r[0]) + '"><b>' + r[0] + '</b><small>' + r[1] + '</small></button>'; }).join('') + '</div><p class="muted small">The buyer is told right away and the reserved plates go back on offer.</p>'; };
    ui.decApi = Modal.open({
      title: 'Cannot fulfil this order', icon: 'alert', tone: 'warn', body: body(), cls: 'sm',
      actions: [{ label: 'Back', cls: 'ghost' }, { label: 'Tell the buyer', cls: 'danger', run: async function (m) {
        var r = await PS.cancel(PS.me().id, id, ui.dec.reason);
        if (!r.ok) { failMsg(r); return; }
        Toast.show({ type: 'warn', title: 'Buyer notified', msg: ui.dec.reason === 'Item finished' ? 'That dish was removed from your listing.' : 'The order was cancelled.' });
      } }]
    });
    ui.decBody = body;
  }
  function reportModal(id) {
    var oo = PS.S.orders.find(function (x) { return x.id === id; }), asS = oo && oo.sid === PS.me().id;
    var reasons = asS ? ['Buyer did not pay', 'Buyer did not come', 'Rude or unsafe', 'Something else'] : ['Seller did not give the plate', 'Asked for more money', 'Rude or unsafe', 'Something else'];
    ui.rep = { id: id, reason: reasons[0] };
    var body = function () { return '<div class="optl">' + reasons.map(function (r) { return '<button type="button" class="opt ' + (ui.rep.reason === r ? 'on' : '') + '" data-a="rep-set" data-v="' + esc(r) + '">' + r + '</button>'; }).join('') + '</div><label class="fld"><span class="fl">What happened? (optional)</span><span class="fw"><input id="repNote" maxlength="200" placeholder="A short note for the admin"></span></label><p class="muted small">The admin sees the order timeline and this chat. The chat is kept as evidence.</p>'; };
    ui.repApi = Modal.open({
      title: asS ? 'Report the buyer' : 'Report the seller', icon: 'flag', tone: 'bad', body: body(), cls: 'sm',
      actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Send report', cls: 'danger', run: async function (m) {
        var note = ($('#repNote', m.el) || {}).value, r = await PS.report(PS.me().id, id, ui.rep.reason, note);
        if (!r.ok) { failMsg(r); return; }
        Result.show({ type: 'success', title: 'Report sent', msg: 'The admin has the full timeline and chat. You will get a notice when it is reviewed.', btn: 'Close' });
      } }]
    });
    ui.repBody = body;
  }
  function resolveModal(rid, action) {
    var meta = { dismiss: ['Dismiss report', 'No action is taken against this person.', 'info', ''], warn: ['Warn this person', 'They get a warning notice. Add a short message.', 'alert', 'warn'], email: ['Block this email', 'They can no longer log in. Their listings and open orders are cancelled.', 'ban', 'bad'], device: ['Ban this device', 'Nobody can log in or sign up from their last device. Open orders are cancelled.', 'ban', 'bad'], both: ['Block email and ban device', 'The strongest option. Open orders and listings are cancelled.', 'ban', 'bad'] }[action];
    Modal.open({
      title: meta[0], sub: meta[1], icon: meta[2], tone: meta[3], cls: 'sm',
      body: '<label class="fld"><span class="fl">' + (action === 'warn' ? 'Message to the person' : 'Note for the audit log') + '</span><span class="fw"><input id="resNote" maxlength="240" placeholder="' + (action === 'warn' ? 'Please deliver plates you have agreed to' : 'Reason') + '"></span></label>',
      actions: [{ label: 'Cancel', cls: 'ghost' }, { label: meta[0], cls: meta[3] === 'bad' ? 'danger' : '', run: async function (m) {
        var r = await PS.resolveReport(PS.me().id, rid, action, ($('#resNote', m.el) || {}).value);
        if (!r.ok) { failMsg(r); return; }
        if (meta[3] === 'bad') Result.show({ type: 'success', title: 'Action taken', msg: 'The person was blocked and their open orders were cancelled.', btn: 'Done' });
        else Toast.show({ type: 'success', title: action === 'warn' ? 'Warning sent' : 'Report dismissed' });
      } }]
    });
  }
  function blockModal(uid) {
    var u = PS.user(uid); ui.blk = { kinds: 'both' };
    var body = function () { return '<div class="optl">' + [['email', 'Block email', 'They cannot log in with this account.'], ['device', 'Ban device', 'They cannot log in or sign up from ' + esc(u.dev || 'their device') + '.'], ['both', 'Block email and ban device', 'The strongest option.']].map(function (k) { return '<button type="button" class="opt col ' + (ui.blk.kinds === k[0] ? 'on' : '') + '" data-a="blk-set" data-v="' + k[0] + '"><b>' + k[1] + '</b><small>' + k[2] + '</small></button>'; }).join('') + '</div><label class="fld"><span class="fl">Reason</span><span class="fw"><input id="blkWhy" maxlength="240" placeholder="Why are you blocking them?"></span></label>'; };
    ui.blkApi = Modal.open({
      title: 'Block ' + u.name, icon: 'ban', tone: 'bad', body: body(), cls: 'sm', actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Block', cls: 'danger', run: async function (m) {
        var why = ($('#blkWhy', m.el) || {}).value, r = await PS.blockUser(PS.me().id, uid, ui.blk.kinds === 'both' ? ['email', 'device'] : [ui.blk.kinds], why || 'Blocked by admin');
        if (!r.ok) { failMsg(r); return; }
        Result.show({ type: 'success', title: u.name + ' is blocked', msg: 'Their listings were removed and open orders cancelled.', btn: 'Done' });
      } }]
    });
    ui.blkBody = body;
  }

  var A = {
    go: function (el, e) { e.preventDefault(); go(el.dataset.v); },
    logout: async function () {
      var ok = await Modal.confirm({ title: 'Log out?', msg: 'You can log back in any time.', label: 'Log out', icon: 'logout' });
      if (ok) { PS.logout(); Drawer.close(true); shown = null; lastNotif = 0; ui.auth.tab = 'login'; route = 'login'; try { location.hash = 'login'; } catch (e) {} render(true); Toast.show({ type: 'info', title: 'Logged out' }); }
    },
    theme: function () { var d = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); setTheme(d ? 'light' : 'dark'); },
    'theme-set': function (el) { setTheme(el.dataset.v); },
    'auth-tab': function (el) { ui.auth.tab = el.dataset.v; ui.auth.step = 1; $('#authPanel').innerHTML = authPanel(); },
    'g-signin': async function (el) {
      busy(el, true); var r = await PS.googleSignIn();
      if (!r.ok) { busy(el, false); authAlert(r.msg, 'bad'); }
    },
    'pw-eye': function (el) { var i = el.parentNode.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eyeoff' : 'eye'); },
    forgot: function () {
      Modal.open({ title: 'Forgot your password?', icon: 'key', cls: 'sm', sub: 'Enter your college email. We will email you a link to choose a new password.',
        body: '<label class="fld"><span class="fl">College email</span><span class="fw"><input id="fgEmail" type="email" autocomplete="username" placeholder="yourname2024@' + PS.domain + '"></span></label>',
        actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Send reset link', run: async function (m) {
          var r = await PS.forgot(($('#fgEmail', m.el) || {}).value); if (!r.ok) { failMsg(r, 'Could not send'); return false; }
          m.close(); Result.show({ type: 'success', title: 'Check your email', msg: 'If that email has an account, a reset link is on its way. It can take a minute. Check spam too.', btn: 'Done' }); return false;
        } }] });
    },
    'a-hours': async function (el) {
      var off = el.dataset.v === '1'; busy(el, true); var r = await PS.setPostingHours(off); busy(el, false); if (!r.ok) return failMsg(r);
      Toast.show({ type: off ? 'warn' : 'success', title: off ? 'Posting hours are OFF (test mode)' : 'Posting hours are back ON' });
    },
    'maint-retry': async function (el) { busy(el, true); await PS.refresh(); busy(el, false); render(true); },
    'a-admin-add': async function (el) {
      var em = (($('#newAdmin') || {}).value || '').trim().toLowerCase(); if (!em) return Toast.show({ type: 'warn', title: 'Type an email first' });
      var ok = await Modal.confirm({ title: 'Make ' + em + ' an admin?', msg: 'They get full admin access after signing in with that Google account. They can see every student and order.', label: 'Make admin', icon: 'key' }); if (!ok) return;
      busy(el, true); var r = await PS.addAdmin(em); busy(el, false); if (!r.ok) return failMsg(r);
      Toast.show({ type: 'success', title: 'Admin added', msg: em });
    },
    'a-admin-del': async function (el) {
      var em = el.dataset.v, ok = await Modal.confirm({ title: 'Remove ' + em + ' as admin?', msg: 'They will become a normal student account the next time they open the site.', label: 'Remove admin', danger: true, icon: 'alert' }); if (!ok) return;
      var r = await PS.removeAdmin(em); if (!r.ok) return failMsg(r);
      Toast.show({ type: 'success', title: 'Admin removed' });
    },
    'a-maint': async function (el) {
      var on = el.dataset.v === '1', msg = ($('#mMsg') || {}).value || '';
      if (on) { var ok = await Modal.confirm({ title: 'Pause the site?', msg: 'Students will see a back-soon screen and cannot place or change orders until you resume. You keep full access.', label: 'Pause the site', danger: true, icon: 'alert' }); if (!ok) return; }
      busy(el, true); var r = await PS.setMaintenance(on, msg); busy(el, false); if (!r.ok) return failMsg(r);
      Toast.show({ type: on ? 'warn' : 'success', title: on ? 'Site paused' : 'Site is live again' });
    },
    demo: function (el) { doLogin(el.dataset.e, el.dataset.p, { demo: true }, el); },
    'su-back': function () { saveSu(); ui.auth.step = 1; $('#authPanel').innerHTML = authPanel(); },
    reserve: function (el) { reqModal(+el.dataset.id); },
    'rq-dish': function (el) { ui.req.dish = el.dataset.v; reqRedraw(); },
    'rq-qty': function (el) { var o = PS.S.offers.find(function (x) { return x.id === ui.req.oid; }); var mx = o ? Math.min(PS.S.settings.maxPlates, o.left) : 1; ui.req.qty = Math.max(1, Math.min(mx, ui.req.qty + (+el.dataset.v))); reqRedraw(); },
    'ex-mess': function (el) { ui.ex.mess = el.dataset.v; render(false); },
    'ex-slot': function (el) { ui.ex.slot = el.dataset.v; render(false); },
    'ord-tab': function (el) { ui.ord.tab = el.dataset.v; render(false); },
    'ord-who': function (el) { ui.ord.who = el.dataset.v; render(false); },
    'open-order': function (el) { openOrder(+el.dataset.id); },
    'a-order': function (el) { openOrder(+el.dataset.id); },
    'o-accept': async function (el) { var r = await PS.accept(PS.me().id, +el.dataset.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'success', title: 'Accepted', msg: 'The chat is open. Send your meeting and payment details.' }); },
    'o-decline': function (el) { declineModal(+el.dataset.id); },
    'o-confirm': async function (el) { var r = await PS.confirm(PS.me().id, +el.dataset.id); if (!r.ok) return failMsg(r); if (r.data !== 'placed') Toast.show({ type: 'success', title: 'You confirmed', msg: 'Waiting for the other person.' }); },
    'o-cancel': async function (el) { var ok = await Modal.confirm({ title: 'Cancel this request?', msg: 'The plate goes back on offer. You have not been charged.', label: 'Cancel request', danger: true }); if (!ok) return; var r = await PS.cancel(PS.me().id, +el.dataset.id, 'Cancelled by buyer'); if (!r.ok) return failMsg(r); Toast.show({ type: 'info', title: 'Request cancelled' }); },
    'o-handed': async function (el) { var ok = await Modal.confirm({ title: 'Plate handed over?', msg: 'Tap this only after the buyer has the plate.', label: 'Yes, handed over', icon: 'check' }); if (!ok) return; var r = await PS.handOver(+el.dataset.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'success', title: 'Marked as handed over', msg: 'The buyer will confirm and rate.' }); },
    'o-got': function (el) { ratingModal(+el.dataset.id); },
    'o-noshow': async function (el) { var ok = await Modal.confirm({ title: 'Report a no-show?', msg: 'The admin will be told and the buyer gets a strike. Only do this if they really did not arrive.', label: 'Report no-show', danger: true, icon: 'flag' }); if (!ok) return; var r = await PS.noShow(PS.me().id, +el.dataset.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'warn', title: 'No-show reported', msg: 'The admin can see the evidence.' }); },
    'o-report': function (el) { reportModal(+el.dataset.id); },
    'dec-set': function (el) { ui.dec.reason = el.dataset.v; ui.decApi.setBody(ui.decBody()); },
    'rep-set': function (el) { var n = $('#repNote', ui.repApi.el); var keep = n ? n.value : ''; ui.rep.reason = el.dataset.v; ui.repApi.setBody(ui.repBody()); var m = $('#repNote', ui.repApi.el); if (m) m.value = keep; },
    'rate-set': function (el) { ui.rate.stars = +el.dataset.v; var n = $('#rNote', ui.rateApi.el), keep = n ? n.value : ''; ui.rateApi.setBody(ui.rateBody()); var m = $('#rNote', ui.rateApi.el); if (m) m.value = keep; },
    tmpl: function (el) {
      var o = PS.S.orders.find(function (x) { return x.id === +el.dataset.id; }), s = PS.user(o.sid), d = PS.dish(o.dish);
      ui.draft[o.id] = 'Hi! Meet me at the ' + s.mess + ' counter around ' + o.time + '. Pay ' + money(o.amount) + ' when we meet, then I will scan and hand over your ' + o.qty + ' × ' + d.name + '.';
      Drawer.refresh(); var f = $('#chatIn'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
    },
    's-day': function (el) { ui.sell.day = el.dataset.v; render(false); },
    's-slot': function (el) { ui.sell.slot = el.dataset.v; render(false); },
    's-time': function (el) { ui.sell.time = el.dataset.v; render(false); },
    's-qty': function (el) { ui.sell.qty = Math.max(1, Math.min(PS.S.settings.maxPlates, ui.sell.qty + (+el.dataset.v))); render(false); },
    'it-add': function () { if (ui.sell.items.length < 4) { var n = newItem(); ui.sell.items.push(n); render(false); var f = document.getElementById('in-' + n.id); if (f) f.focus(); } },
    'it-del': function (el) { ui.sell.items = ui.sell.items.filter(function (x) { return x.id !== el.dataset.v; }); render(false); },
    'it-menu': function (el) {
      var d = PS.dish(el.dataset.v), L = PS.limits(), o = Math.min(L.maxOrig, d.price), p = Math.floor(o * (100 - L.minDisc) / 100);
      var empty = ui.sell.items.find(function (x) { return !x.name && !x.orig && !x.price; });
      if (empty) { empty.name = d.name; empty.orig = String(o); empty.price = String(p); }
      else if (ui.sell.items.length < 4) ui.sell.items.push(newItem(d.name, o, p));
      else { Toast.show({ type: 'warn', title: 'You can add up to 4 items' }); return; }
      render(false);
    },
    'post-offer': async function (el) {
      busy(el, true); var r = await PS.postOffer(PS.me().id, ui.sell); busy(el, false);
      if (!r.ok) return failMsg(r, 'Could not post the offer');
      ui.sell.items = [];
      await Result.show({ type: 'success', title: 'Your plate is live', msg: 'Students can see it on Explore now. You will be notified when someone requests it.', btn: 'Nice' });
    },
    'fin-dish': async function (el) { var d = PS.dish(el.dataset.v); var ok = await Modal.confirm({ title: 'Mark ' + d.name + ' as finished?', msg: 'It is removed from this listing and any open requests for it are cancelled.', label: 'Mark finished', danger: true }); if (!ok) return; var r = await PS.markFinished(PS.me().id, +el.dataset.id, el.dataset.v); if (!r.ok) return failMsg(r); Toast.show({ type: 'warn', title: d.name + ' marked finished' }); },
    'rm-offer': async function (el) { var ok = await Modal.confirm({ title: 'Remove this listing?', msg: 'Open requests for it are cancelled and buyers are told.', label: 'Remove', danger: true }); if (!ok) return; var r = await PS.removeOffer(PS.me().id, +el.dataset.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'info', title: 'Listing removed' }); },
    'read-all': function () { PS.readAll(PS.me().id); },
    'open-alert': function (el) { var me = PS.me(); PS.readOne(me.id, +el.dataset.id); var oid = +el.dataset.o; if (oid && PS.S.orders.some(function (o) { return o.id === oid && (o.sid === me.id || o.bid === me.id); })) openOrder(oid); },
    'ao-st': function (el) { ui.ao.st = el.dataset.v; render(false); },
    'au-role': function (el) { ui.au.role = el.dataset.v; render(false); },
    'ar-tab': function (el) { ui.ar.tab = el.dataset.v; render(false); },
    'a-user': function (el) { var id = el.dataset.id; Drawer.open({ render: function () { return PS.me() ? userDrawer(id) : null; } }); },
    'a-cancel': function (el) {
      var id = +el.dataset.id;
      Modal.open({ title: 'Cancel this order', sub: 'Both people are notified and the held plates return to the listing.', icon: 'alert', tone: 'bad', cls: 'sm', body: '<label class="fld"><span class="fl">Reason</span><span class="fw"><input id="acWhy" maxlength="80" placeholder="Reason shown to both people"></span></label>', actions: [{ label: 'Back', cls: 'ghost' }, { label: 'Cancel order', cls: 'danger', run: async function (m) { var r = await PS.adminCancel(PS.me().id, id, ($('#acWhy', m.el) || {}).value); if (!r.ok) { failMsg(r); return; } Toast.show({ type: 'success', title: 'Order cancelled' }); } }] });
    },
    'a-resolve': function (el) { resolveModal(+el.dataset.id, el.dataset.v); },
    'a-block': function (el) { blockModal(el.dataset.id); },
    'blk-set': function (el) { ui.blk.kinds = el.dataset.v; var n = $('#blkWhy', ui.blkApi.el), keep = n ? n.value : ''; ui.blkApi.setBody(ui.blkBody()); var m = $('#blkWhy', ui.blkApi.el); if (m) m.value = keep; },
    'a-unblock': async function (el) { var r = await PS.unblock(PS.me().id, +el.dataset.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'success', title: 'Unblocked', msg: 'They can log in again.' }); },
    'a-unblock-u': async function (el) { var b = PS.S.blocked.find(function (x) { return x.uid === el.dataset.id; }); if (!b) return; var r = await PS.unblock(PS.me().id, b.id); if (!r.ok) return failMsg(r); Toast.show({ type: 'success', title: 'Unblocked' }); },
    'a-resetpw': async function (el) {
      var u = PS.user(el.dataset.id), ok = await Modal.confirm({ title: 'Reset password for ' + u.name + '?', msg: 'A temporary password is created. Share it with them privately.', label: 'Reset password', icon: 'key' }); if (!ok) return;
      var r = await PS.resetPassword(PS.me().id, el.dataset.id); if (!r.ok) return failMsg(r);
      Modal.open({ title: 'Temporary password', icon: 'key', cls: 'sm', sub: 'Shown only once. Send it to ' + esc(u.name) + ' and ask them to change it.', body: '<div class="temp-pw"><code>' + esc(r.data) + '</code></div>', actions: [{ label: 'Copy', cls: 'ghost', run: function () { try { navigator.clipboard.writeText(r.data); Toast.show({ type: 'success', title: 'Copied' }); } catch (e) { Toast.show({ type: 'warn', title: 'Copy it by hand' }); } return false; } }, { label: 'Done' }] });
    },
    'copy-audit': function () { try { navigator.clipboard.writeText(PS.exportAudit()).then(function () { Toast.show({ type: 'success', title: 'Audit log copied', msg: 'Paste it into a spreadsheet.' }); }, function () { Toast.show({ type: 'warn', title: 'Could not copy', msg: 'Your browser blocked clipboard access.' }); }); } catch (e) { Toast.show({ type: 'warn', title: 'Could not copy' }); } },
    'menu-add': function () { menuDraft.push({ id: null, name: '', price: 100, on: true }); render(false); var ins = $$('.menu-ed input[data-k="name"]'); if (ins.length) ins[ins.length - 1].focus(); },
    'menu-save': async function (el) { busy(el, true); var r = await PS.saveMenu(PS.me().id, menuDraft); busy(el, false); if (!r.ok) return failMsg(r, 'Menu not saved'); menuDraft = null; Toast.show({ type: 'success', title: 'Menu saved', msg: 'New prices apply to new requests.' }); }
  };
  function reqRedraw() {
    if (!ui.reqApi || !ui.reqApi.el.parentNode) return;
    var o2 = PS.S.offers.find(function (x) { return x.id === ui.req.oid; }); if (!o2) return;
    var q = ui.req, d = PS.dish(q.dish), amt = PS.price(q.dish, o2) * q.qty, maxq = Math.min(PS.S.settings.maxPlates, o2.left), s = PS.user(o2.sid);
    ui.reqApi.setBody('<div class="mini-s">' + avatar(s) + '<div><b>' + esc(s.name) + '</b><small>' + esc(s.mess) + ' · ' + o2.day + ' ' + o2.slot + ' · ' + o2.time + '</small></div></div><div class="lbl">Choose a dish</div><div class="optl">' +
      o2.dishes.map(function (id) { var x = PS.dish(id); return '<button type="button" class="opt ' + (q.dish === id ? 'on' : '') + '" data-a="rq-dish" data-v="' + id + '"><span>' + esc(x.name) + '</span><span class="pr"><s>' + money(x.price) + '</s><b>' + money(PS.price(id, o2)) + '</b></span></button>'; }).join('') + '</div>' +
      '<div class="lbl">Plates</div><div class="stepper"><button type="button" data-a="rq-qty" data-v="-1" ' + (q.qty <= 1 ? 'disabled' : '') + ' aria-label="Fewer">' + ic('minus') + '</button><b>' + q.qty + '</b><button type="button" data-a="rq-qty" data-v="1" ' + (q.qty >= maxq ? 'disabled' : '') + ' aria-label="More">' + ic('plus') + '</button></div>' +
      '<div class="sumbox"><div><span>You pay at the counter</span><b>' + money(amt) + '</b></div><div class="sv"><span>You save</span><b>' + money(Math.max(0, d.price * q.qty - amt)) + '</b></div></div><p class="muted small">Your plate is reserved the moment you send the request.</p>');
  }
  function saveSu() {
    var su = ui.auth.su, g = function (id) { var e = document.getElementById(id); return e ? e.value : undefined; };
    ['sName:name', 'sEmail:email', 'sPass:password', 'sBlock:block', 'sMess:pick'].forEach(function (p) { var kv = p.split(':'), v = g(kv[0]); if (v !== undefined) su[kv[1]] = v; });
    su.messType = su.pick === 'others' ? 'normal' : 'paid'; su.mess = su.pick && su.pick !== 'others' ? su.pick : '';
  }

  document.addEventListener('click', function (e) {
    var rp = e.target.closest('.btn'); if (rp && !rp.disabled && !reduce) { var r = rp.getBoundingClientRect(), s = document.createElement('i'); s.className = 'rip'; s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px'; rp.appendChild(s); setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 600); }
    var el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    var fn = A[el.dataset.a]; if (fn) fn(el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (Result.cur) { Result.cur._close(0); return; }
      var m = $$('.mdl-back'); if (m.length) { var b = m[m.length - 1]; b.classList.add('out'); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 200); return; }
      if (Drawer.st) Drawer.close();
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-a],tr[data-a]')) { e.preventDefault(); var fn = A[e.target.dataset.a]; if (fn) fn(e.target, e); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'exq') { ui.ex.q = t.value; $('#offerList').innerHTML = offerList(PS.me()); }
    else if (t.id === 'aoq') { ui.ao.q = t.value; $('#aoBody').innerHTML = ordersTable(filteredAdminOrders()); }
    else if (t.id === 'auq') { ui.au.q = t.value; $('#auBody').innerHTML = usersRows(); }
    else if (t.id === 'chatIn') { var f = t.closest('form'); ui.draft[+f.dataset.id] = t.value; }
    else if (t.dataset && t.dataset.it) {
      var it = ui.sell.items.find(function (x) { return x.id === t.dataset.it; });
      if (it) {
        it[t.dataset.k] = t.value; var row = t.closest('.irow'), m = itemMsg(it);
        row.classList.toggle('bad', !!m); $('.imsg', row).textContent = m;
        var dd = $('.disc', row); dd.textContent = discTxt(it); dd.classList.toggle('ok', !!discTxt(it) && !m);
      }
    }
    else if (t.id === 'sPass' || t.id === 'cNew') setMeter(t.value);
    else if (t.dataset && t.dataset.mi !== undefined) { var row = menuDraft[+t.dataset.mi], k = t.dataset.k; if (k === 'on') row.on = t.checked; else if (k === 'price') row.price = t.value; else row.name = t.value; }
    if (t.closest && t.closest('.fld.bad') && t.id) setErr(t.id, '');
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'sMess') { var nt = $('#messNote'); if (nt) nt.textContent = messNote(t.value); setErr('sMess', ''); }
    if (t.dataset && t.dataset.mi !== undefined && t.dataset.k === 'on') menuDraft[+t.dataset.mi].on = t.checked;
  });
  document.addEventListener('submit', async function (e) {
    var f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
    var kind = f.dataset.f, btn = $('button[type="submit"]', f), val = function (id) { return ($('#' + id, f) || {}).value || ''; };
    if (kind === 'login') {
      var em = val('lEmail').trim(), pw = val('lPass'), ok = true;
      setErr('lEmail', ''); setErr('lPass', ''); authAlert('');
      if (!/^\S+@\S+\.\S+$/.test(em)) { setErr('lEmail', 'Enter your college email.'); ok = false; }
      if (!pw) { setErr('lPass', 'Enter your password.'); ok = false; }
      if (ok) doLogin(em, pw, {}, btn);
    }
    if (kind === 'su1') {
      saveSu(); var su = ui.auth.su, bad = false;
      var chk = function (id, msg, cond) { setErr(id, cond ? '' : msg); if (!cond) bad = true; };
      var nm = PS.checkName(su.name), em = PS.checkEmail(su.email, su.roll, su.name);
      chk('sName', nm, !nm);
      chk('sEmail', em, !em);
      chk('sPass', 'Use 8+ characters with a letter and a number.', (su.password || '').length >= 8 && /[a-z]/i.test(su.password) && /\d/.test(su.password));
      if (!bad) { ui.auth.step = 2; $('#authPanel').innerHTML = authPanel(); }
    }
    if (kind === 'setup') {
      saveSu(); var s3 = ui.auth.su;
      if (!s3.pick) { setErr('sMess', 'Select your mess. Choose Others if you are not in a paid mess.'); return; }
      busy(btn, true); var rs = await PS.completeSetup({ messType: s3.messType, mess: s3.mess, block: s3.block }); busy(btn, false);
      if (!rs.ok) { Result.show({ type: 'error', title: 'Could not save', msg: rs.msg, btn: 'Close' }); return; }
      shown = null; route = 'explore'; try { location.hash = 'explore'; } catch (er) {} render(true);
      Toast.show({ type: 'success', title: 'You are all set', msg: s3.messType === 'paid' ? 'Post your first spare plate from the Sell tab.' : 'Find your first almost-half-price plate in Explore.' });
      return;
    }
    if (kind === 'su2') {
      saveSu(); var s2 = ui.auth.su;
      if (!s2.pick) { setErr('sMess', 'Select your mess. Choose Others if you are not in a paid mess.'); return; }
      busy(btn, true); var r = await PS.signup(s2); busy(btn, false);
      if (!r.ok) { Result.show({ type: 'error', title: 'Could not create the account', msg: r.msg, btn: 'Go back' }).then(function () { ui.auth.step = 1; var p = $('#authPanel'); if (p) p.innerHTML = authPanel(); }); return; }
      ui.auth.su = { messType: 'paid', mess: '', pick: '', block: 'Mens F Block' };
      if (r.verify) {
        await Result.show({ type: 'success', title: 'Check your email', msg: 'We sent a verification link to ' + r.email + '. Open it, then come back and log in. It can take a minute. Check spam too.', btn: 'Go to login' });
        ui.auth.tab = 'login'; ui.auth.step = 1; var pn = $('#authPanel'); if (pn) pn.innerHTML = authPanel(); return;
      }
      await Result.show({ type: 'success', title: 'Welcome to PlateShare!', msg: s2.messType === 'paid' ? 'Your account is ready. Post your first spare plate from the Sell tab.' : 'Your account is ready. Find your first almost-half-price plate in Explore.', btn: 'Start exploring' });
      shown = null; route = 'explore'; try { location.hash = 'explore'; } catch (er) {} render(true);
    }
    if (kind === 'chat') {
      var inp = $('#chatIn'), text = inp.value.trim(); if (!text) return;
      var rr = await PS.chat(PS.me().id, +f.dataset.id, text);
      if (!rr.ok) { Toast.show({ type: 'error', title: rr.msg }); return; }
      ui.draft[+f.dataset.id] = ''; var fi = $('#chatIn'); if (fi) { fi.value = ''; fi.focus(); }
    }
    if (kind === 'profile') {
      var me = PS.me(), mv = val('pMess'); busy(btn, true);
      var pr = await PS.updateProfile(me.id, { name: val('pName'), block: val('pBlock'), messType: mv ? 'paid' : 'normal', mess: mv });
      busy(btn, false); if (!pr.ok) return failMsg(pr, 'Could not save');
      Toast.show({ type: 'success', title: 'Profile saved' });
    }
    if (kind === 'pw') {
      var np = val('cNew'); busy(btn, true); var pw2 = await PS.changePassword(PS.me().id, val('cOld'), np); busy(btn, false);
      if (!pw2.ok) { setErr('cOld', /current/.test(pw2.msg) ? pw2.msg : ''); if (!/current/.test(pw2.msg)) setErr('cNew', pw2.msg); return; }
      $('#cOld').value = ''; $('#cNew').value = ''; setMeter('');
      Result.show({ type: 'success', title: 'Password updated', msg: 'Use the new password next time you log in.', btn: 'Done' });
    }
    if (kind === 'settings') {
      busy(btn, true);
      var sr = await PS.updateSettings(PS.me().id, { maxOrig: val('stOrig'), minDisc: val('stDisc'), maxPlates: val('stMax'), retentionH: val('stRet'), strikeLimit: val('stStr') });
      busy(btn, false); if (!sr.ok) return failMsg(sr, 'Settings not saved');
      Toast.show({ type: 'success', title: 'Rules saved', msg: 'They apply from the next order.' });
    }
  });
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace('#', ''), me = PS.me();
    if (me && h !== route && (STU.indexOf(h) > -1 || ADM.indexOf(h) > -1)) { route = h; Drawer.close(true); render(true); }
  });

  /* ================= boot ================= */
  (async function () {
    try { await PS.ready; } catch (e) { console.error(e); }
    PS.on(onData);
    PS.onRecovery(function () {
      Modal.open({ title: 'Choose a new password', icon: 'key', cls: 'sm', sub: 'Use 8+ characters with a letter and a number.',
        body: '<label class="fld"><span class="fl">New password</span><span class="fw"><input id="rpNew" type="password" autocomplete="new-password" placeholder="New password"></span></label>',
        actions: [{ label: 'Save password', run: async function (m) {
          var r = await PS.setNewPassword(($('#rpNew', m.el) || {}).value); if (!r.ok) { failMsg(r, 'Password not changed'); return false; }
          m.close(); try { history.replaceState(null, '', location.pathname); } catch (e) {}
          Result.show({ type: 'success', title: 'Password updated', msg: 'Use the new password next time you log in.', btn: 'Done' }); return false;
        } }] });
    });
    setInterval(function () { PS.tick(); }, 20000);
    var me = PS.me(), h = (location.hash || '').replace('#', '');
    if (me) { route = (me.role === 'admin' ? ADM : STU).indexOf(h) > -1 ? h : (me.role === 'admin' ? 'a-dash' : 'explore'); var ns = PS.notifs(me.id); lastNotif = ns.length ? ns[0].id : 0; }
    render(true);
    var ae = PS.authError(); if (ae) authAlert(ae, 'bad');
    var boot = $('#boot'); if (boot) { boot.classList.add('out'); setTimeout(function () { if (boot.parentNode) boot.parentNode.removeChild(boot); }, 400); }
  })();
})();
