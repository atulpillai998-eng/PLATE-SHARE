/* PlateShare website core (shared-database version).
   The browser keeps a read-only copy of what the signed-in person is allowed to see.
   Every change goes to the PlateShare API (a Supabase Edge Function) which applies the rules
   and saves them, so all phones and laptops see the same plates, orders and chats. */
(function () {
  'use strict';
  var CFG = window.PS_CONFIG || {};
  var E = window.PSEngine;
  var DAY = 864e5, ACTIVE = ['pending', 'chat', 'placed', 'handed'];

  function mkStore(kind) {
    var mem = {}, ok = true;
    try { var s = window[kind]; s.setItem('__p', '1'); s.removeItem('__p'); } catch (e) { ok = false; }
    return {
      ok: ok,
      get: function (k) { if (ok) { try { return window[kind].getItem(k); } catch (e) {} } return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      set: function (k, v) { if (ok) { try { window[kind].setItem(k, v); return; } catch (e) {} } mem[k] = v; }
    };
  }
  var LS = mkStore('localStorage');
  var dev = LS.get('plateshare.dev.v3');
  if (!dev || !/^DEV-[0-9A-F]{4,12}$/.test(dev)) { dev = 'DEV-' + Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0'); LS.set('plateshare.dev.v3', dev); }

  var sb = null;
  try { sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); } catch (e) { console.error('Supabase did not load', e); }

  // Non-VIT addresses are allowed to try: the database itself only lets the admin's address through
  // and refuses every other non-VIT address, so no admin email needs to appear in this public file.
  function clientEmailCheck(raw, roll, name) {
    var e = String(raw || '').trim().toLowerCase();
    if (e.slice(-(E.DOMAIN.length + 1)) === '@' + E.DOMAIN) return E.checkEmail(raw, roll, name);
    return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e) ? '' : 'Enter a valid email address.';
  }
  var S = null, subs = [], off = 0, chan = null, recoveryCb = null, statusInfo = { on: false, msg: '' };
  var emit = function (src) { subs.slice().forEach(function (f) { try { f(src); } catch (e) { console.error(e); } }); };
  var now = function () { return Date.now() + off; };
  var U = function (id) { return S && S.users.find(function (u) { return u.id === id; }); };
  var D = function (id) { return S && (S.menu.find(function (d) { return d.id === id; }) || (S.customs && S.customs[id])); };
  var maxP = function () { return (S && S.settings && +S.settings.maxPrice) || 100; };
  var priceOf = function (d, o) {
    if (o && o.prices && +o.prices[d.id] > 0) return Math.round(+o.prices[d.id]);
    return Math.min(maxP(), Math.round(d.price * S.settings.pricePct / 100));
  };

  function setView(v, src) {
    if (!v) return;
    S = v; off = (v.now || Date.now()) - Date.now();
    if (E && E.setSettings) E.setSettings(v.settings);
    emit(src || 'remote');
  }
  function dropSession(notice) {
    PS.lastNotice = notice || '';
    S = null; stopRealtime();
    if (sb) { try { sb.auth.signOut(); } catch (e) {} }
    emit('local');
  }

  /* ---------- talking to the API ---------- */
  async function call(action, args) {
    if (!sb) return { ok: false, msg: 'The site could not load. Refresh the page.' };
    var sess;
    try { sess = (await sb.auth.getSession()).data.session; } catch (e) { sess = null; }
    if (!sess) return { ok: false, kind: 'auth', msg: 'Please log in again.' };
    var res, body;
    try {
      res = await fetch(CFG.url + '/functions/v1/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + sess.access_token, 'apikey': CFG.key },
        body: JSON.stringify({ action: action, args: args || [], dev: dev })
      });
      body = await res.json();
    } catch (e) { return { ok: false, kind: 'net', msg: 'No connection. Check your internet and try again.' }; }
    if (body && body.view) setView(body.view, action === 'view' ? 'remote' : 'local');
    if (body && (body.kind === 'blocked')) { dropSession('blocked'); return body; }
    if (body && body.kind === 'auth') { dropSession(''); return body; }
    if (body && body.kind === 'maintenance') refresh();
    if (!body || typeof body.ok !== 'boolean') return { ok: false, msg: 'Something went wrong. Please try again.' };
    return body;
  }
  var inflight = null;
  function refresh() {
    if (inflight) return inflight;
    inflight = call('view').then(function (r) { inflight = null; return r; }, function (e) { inflight = null; throw e; });
    return inflight;
  }
  async function loadStatus() {
    try {
      var res = await fetch(CFG.url + '/functions/v1/api', { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': CFG.key }, body: JSON.stringify({ action: 'status' }) });
      var b = await res.json(); if (b && b.maintenance) statusInfo = b.maintenance;
    } catch (e) {}
    return statusInfo;
  }

  /* ---------- live updates ---------- */
  function startRealtime() {
    if (!sb || chan) return;
    try {
      chan = sb.channel('plateshare-pulse').on('postgres_changes', { event: '*', schema: 'public', table: 'pulse' }, function () { refreshSoon(); }).subscribe();
    } catch (e) { chan = null; }
  }
  function stopRealtime() { if (sb && chan) { try { sb.removeChannel(chan); } catch (e) {} } chan = null; }
  var soon = null;
  function refreshSoon() { if (soon) return; soon = setTimeout(function () { soon = null; if (S) refresh(); }, 250); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S) refresh(); });
  window.addEventListener('focus', function () { if (S) refresh(); });
  setInterval(function () { if (S && !document.hidden) refresh(); }, 15000);

  var rateLimit = {};
  var passOk = function (p) { return String(p || '').length >= 8 && /[a-z]/i.test(p) && /\d/.test(p); };

  var PS = {
    persistent: true, lastNotice: '', ready: null,
    get S() { return S; },
    get dev() { return dev; },
    now: now,
    on: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; },
    onRecovery: function (fn) { recoveryCb = fn; },
    tick: function () {
      if (!S) return;
      var need = S.orders.some(function (o) { return o.expiresAt && now() >= o.expiresAt && !o.hold && !o.chatDeleted; });
      if (need) refresh();
    },
    user: function (id) { return U(id) || null; },
    dish: function (id) { return D(id) || null; },
    price: function (id, offer) { var d = D(id); return d ? priceOf(d, offer) : 0; },
    maxPrice: maxP,
    MESSES: E.MESSLIST, BLOCKS: E.BLOCKS,
    checkFood: E.checkFood, checkName: E.checkName, checkRoll: E.checkRoll, checkEmail: clientEmailCheck, checkItem: E.checkItem, domain: E.DOMAIN,
    limits: function () { var s = S && S.settings || {}; return { maxOrig: Math.min(130, +s.maxOrig || 130), minDisc: s.discV && +s.minDisc > 0 ? +s.minDisc : 30 }; },
    isBlocked: function (u) { return !!u && !!S && (S.blocked || []).some(function (b) { return b.uid === u.id; }); },
    me: function () { return S && S.me ? (U(S.me) || null) : null; },
    maintenance: function () { return S && S.maintenance ? S.maintenance : statusInfo; },
    status: loadStatus, refresh: function () { return refresh(); },
    exportAudit: function () {
      var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
      return 'time,actor,action\n' + (S.audit || []).map(function (a) { return [new Date(a.t).toISOString(), a.actor, a.text].map(q).join(','); }).join('\n');
    },

    /* ----- accounts (Supabase Auth) ----- */
    signup: async function (f) {
      var email = String(f.email || '').trim().toLowerCase(), name = String(f.name || '').trim().replace(/\s+/g, ' ');
      var why = E.checkName(name) || clientEmailCheck(email, '', name); if (why) return { ok: false, msg: why };
      if (!passOk(f.password)) return { ok: false, msg: 'Password needs 8+ characters with a letter and a number.' };
      var paid = f.messType === 'paid';
      if (paid && E.MESSLIST.map(function (m) { return m.n; }).indexOf(f.mess) < 0) return { ok: false, msg: 'Pick your paid mess.' };
      if (!sb) return { ok: false, msg: 'The site could not load. Refresh the page.' };
      var r = await sb.auth.signUp({ email: email, password: f.password, options: { emailRedirectTo: location.origin + location.pathname, data: { name: name, messType: paid ? 'paid' : 'normal', mess: paid ? f.mess : '', block: f.block || '' } } });
      if (r.error) {
        var m = String(r.error.message || '');
        if (/already registered/i.test(m)) return { ok: false, msg: 'An account with this email already exists. Try logging in.' };
        if (/rate limit|too many/i.test(m)) return { ok: false, msg: 'Too many sign-up emails were sent just now. Please try again in a little while.' };
        if (/database error|only vit/i.test(m)) return { ok: false, msg: 'Use your VIT student email like name2024@' + E.DOMAIN + '.' };
        return { ok: false, msg: m || 'Could not create the account.' };
      }
      if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) return { ok: false, msg: 'An account with this email already exists. Try logging in.' };
      if (r.data && r.data.session) { var v = await refresh(); if (v.ok) { startRealtime(); return { ok: true, data: PS.me() }; } return v; }
      return { ok: true, data: null, verify: true, email: email };
    },
    login: async function (email, pass) {
      email = String(email || '').trim().toLowerCase();
      var at = rateLimit[email] || (rateLimit[email] = { n: 0, until: 0 });
      if (at.until > Date.now()) return { ok: false, kind: 'locked', msg: 'Too many attempts. Try again in ' + Math.ceil((at.until - Date.now()) / 1000) + 's.' };
      if (!sb) return { ok: false, kind: 'bad', msg: 'The site could not load. Refresh the page.' };
      var r = await sb.auth.signInWithPassword({ email: email, password: pass });
      if (r.error) {
        var m = String(r.error.message || '');
        if (/not confirmed/i.test(m)) return { ok: false, kind: 'unverified', msg: 'Please verify your email first. Open the link we sent to ' + email + ' (check spam too).' };
        at.n++; if (at.n >= 5) { at.until = Date.now() + 30000; at.n = 0; }
        return { ok: false, kind: 'bad', msg: /invalid/i.test(m) ? 'Wrong email or password.' : (m || 'Could not log in.') };
      }
      var v = await refresh();
      if (!v.ok) { v.kind = v.kind === 'blocked' ? 'blocked' : (v.kind || 'bad'); return v; }
      at.n = 0; startRealtime();
      return { ok: true, data: PS.me() };
    },
    googleSignIn: async function () {
      if (!sb) return { ok: false, msg: 'The site could not load. Refresh the page.' };
      var r = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
      return r && r.error ? { ok: false, msg: 'Google sign-in is not available right now. Please try again in a moment.' } : { ok: true };
    },
    // Supabase sends the person back with an error in the address when the account was refused.
    authError: function () {
      var txt = (location.search || '') + '&' + String(location.hash || '').replace(/^#/, '');
      var m = /error_description=([^&]+)/.exec(txt); if (!m) return '';
      var d = ''; try { d = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { d = m[1]; }
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      return /only vit|database error|not allowed|signup/i.test(d) ? 'Only VIT Google accounts ending in @' + E.DOMAIN + ' can join. Choose your VIT account.' + (d ? ' (Reason: ' + d.slice(0, 140) + ')' : '') : (d || 'Google sign-in did not finish.');
    },
    completeSetup: function (f) { return call('completeSetup', [f]); },
    logout: function () { dropSession(''); },
    forgot: async function (email) {
      email = String(email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) return { ok: false, msg: 'Enter your email address.' };
      var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (r.error && /rate limit|too many/i.test(r.error.message || '')) return { ok: false, msg: 'Too many emails were sent just now. Please try again in a little while.' };
      return { ok: true };
    },
    setNewPassword: async function (newPw) {
      if (!passOk(newPw)) return { ok: false, msg: 'New password needs 8+ characters with a letter and a number.' };
      var r = await sb.auth.updateUser({ password: newPw });
      return r.error ? { ok: false, msg: r.error.message || 'Could not change the password.' } : { ok: true };
    },
    changePassword: async function (uid, oldPw, newPw) {
      var me = PS.me(); if (!me) return { ok: false, msg: 'Please log in again.' };
      if (!passOk(newPw)) return { ok: false, msg: 'New password needs 8+ characters with a letter and a number.' };
      var chk = await sb.auth.signInWithPassword({ email: me.email, password: oldPw });
      if (chk.error) return { ok: false, msg: 'Your current password is not correct.' };
      var r = await sb.auth.updateUser({ password: newPw });
      if (r.error) return { ok: false, msg: r.error.message || 'Could not change the password.' };
      if (me.role === 'admin') call('adminChangedPassword');
      return { ok: true };
    },

    /* ----- everything below is applied by the server ----- */
    postOffer: function (uid, f) { return call('postOffer', [f]); },
    markFinished: function (uid, offerId, dishId) { return call('markFinished', [offerId, dishId]); },
    removeOffer: function (uid, offerId) { return call('removeOffer', [offerId]); },
    request: function (uid, offerId, dishId, qty) { return call('request', [offerId, dishId, qty]); },
    accept: function (uid, id) { return call('accept', [id]); },
    confirm: function (uid, id) { return call('confirm', [id]); },
    cancel: function (uid, id, reason) { return call('cancel', [id, reason]); },
    noShow: function (uid, id) { return call('noShow', [id]); },
    handOver: function (id) { return call('handOver', [id]); },
    complete: function (uid, id, rating) { return call('complete', [id, rating]); },
    chat: function (uid, id, text) { return call('chat', [id, text]); },
    report: function (uid, id, reason, note) { return call('report', [id, reason, note]); },
    updateProfile: function (uid, f) { return call('updateProfile', [f]); },
    readAll: function () { return call('readAll'); },
    readOne: function (uid, id) { return call('readOne', [id]); },
    resolveReport: function (aid, rid, action, note) { return call('resolveReport', [rid, action, note]); },
    blockUser: function (aid, uid, kinds, reason) { return call('blockUser', [uid, kinds, reason]); },
    unblock: function (aid, bid) { return call('unblock', [bid]); },
    adminCancel: function (aid, oid, reason) { return call('adminCancel', [oid, reason]); },
    updateSettings: function (aid, p) { return call('updateSettings', [p]); },
    saveMenu: function (aid, rows) { return call('saveMenu', [rows]); },
    setMaintenance: function (on, msg) { return call('setMaintenance', [on, msg]); },
    setPostingHours: function (ignore) { return call('setPostingHours', [!!ignore]); },
    addAdmin: function (email) { return call('addAdmin', [email]); },
    removeAdmin: function (email) { return call('removeAdmin', [email]); },
    resetPassword: function (aid, uid) { return call('resetPassword', [uid]); },

    /* ----- read helpers (work on what the server sent) ----- */
    notifs: function (uid) { return S.notifs.filter(function (n) { return n.uid === uid; }); },
    unread: function (uid) { return S.notifs.filter(function (n) { return n.uid === uid && !n.read; }).length; },
    needsAction: function (o, uid) {
      if (o.sid === uid) return o.state === 'pending' || (o.state === 'chat' && !o.confirmS) || o.state === 'placed';
      if (o.bid === uid) return (o.state === 'chat' && !o.confirmB) || o.state === 'handed';
      return false;
    },
    stats: function (uid) {
      var sum = function (a, k) { return a.reduce(function (t, o) { return t + o[k]; }, 0); };
      var bo = S.orders.filter(function (o) { return o.bid === uid; }), so = S.orders.filter(function (o) { return o.sid === uid; });
      var bd = bo.filter(function (o) { return o.state === 'done'; }), sd = so.filter(function (o) { return o.state === 'done'; });
      var rs = sd.filter(function (o) { return o.rating; });
      var rt = S.ratings && S.ratings[uid];
      return {
        buying: bo, selling: so, spent: sum(bd, 'amount'), saved: sum(bd, 'full') - sum(bd, 'amount'), earned: sum(sd, 'amount'),
        plates: sd.reduce(function (t, o) { return t + o.qty; }, 0), bought: bd.reduce(function (t, o) { return t + o.qty; }, 0),
        avg: rt ? rt.avg : (rs.length ? rs.reduce(function (t, o) { return t + o.rating.stars; }, 0) / rs.length : null), n: rt ? rt.n : rs.length,
        noshows: bo.filter(function (o) { return o.state === 'noshow'; }).length,
        cancelled: bo.concat(so).filter(function (o) { return o.state === 'cancelled'; }).length,
        reportsAgainst: S.reports.filter(function (r) { return r.aboutId === uid; }).length,
        reportsBy: S.reports.filter(function (r) { return r.reporterId === uid; }).length
      };
    },
    platform: function () {
      var done = S.orders.filter(function (o) { return o.state === 'done'; });
      var closed = S.orders.filter(function (o) { return ['done', 'cancelled', 'noshow'].indexOf(o.state) > -1; });
      return {
        students: S.users.filter(function (u) { return u.role === 'student'; }).length,
        sellers: S.users.filter(function (u) { return u.role === 'student' && u.messType === 'paid'; }).length,
        orders: S.orders.length, done: done.length,
        plates: done.reduce(function (t, o) { return t + o.qty; }, 0),
        value: done.reduce(function (t, o) { return t + o.amount; }, 0),
        saved: done.reduce(function (t, o) { return t + Math.max(0, o.full - o.amount); }, 0),
        rate: closed.length ? Math.round(done.length / closed.length * 100) : 0,
        active: S.orders.filter(function (o) { return ACTIVE.indexOf(o.state) > -1; }).length,
        openReports: S.reports.filter(function (r) { return r.status === 'open'; }).length,
        liveOffers: S.offers.filter(function (o) { return o.left > 0 && o.dishes.length; }).length
      };
    },
    week: function () {
      var out = [], i, t0 = new Date(now()); t0.setHours(0, 0, 0, 0);
      for (i = 6; i >= 0; i--) {
        (function (i) {
          var a = t0.getTime() - i * DAY, b = a + DAY;
          var os = S.orders.filter(function (o) { return o.t >= a && o.t < b; });
          var dn = os.filter(function (o) { return o.state === 'done'; });
          out.push({ label: new Date(a).toLocaleDateString('en-IN', { weekday: 'short' }), orders: os.length, done: dn.length, value: dn.reduce(function (t, o) { return t + o.amount; }, 0) });
        })(i);
      }
      return out;
    },
    weekFor: function (uid) {
      var out = [], t0 = new Date(now()); t0.setHours(0, 0, 0, 0);
      for (var i = 6; i >= 0; i--) {
        var a = t0.getTime() - i * DAY, b = a + DAY;
        var dn = S.orders.filter(function (o) { return o.sid === uid && o.state === 'done' && o.t >= a && o.t < b; });
        out.push({ label: new Date(a).toLocaleDateString('en-IN', { weekday: 'short' }), value: dn.reduce(function (t, o) { return t + o.amount; }, 0), count: dn.length });
      }
      return out;
    }
  };

  PS.ready = (async function () {
    if (!sb) return;
    sb.auth.onAuthStateChange(function (event) {
      if (event === 'PASSWORD_RECOVERY' && recoveryCb) setTimeout(recoveryCb, 0);
      if (event === 'SIGNED_IN' && !S) setTimeout(function () { refresh().then(function (r) { if (r && r.ok) startRealtime(); }); }, 0);
    });
    await loadStatus();
    var sess = null;
    try { sess = (await sb.auth.getSession()).data.session; } catch (e) {}
    if (sess) { var r = await refresh(); if (r.ok) startRealtime(); }
  })();
  window.PS = PS;
})();
