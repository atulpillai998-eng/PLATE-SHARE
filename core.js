/* PlateShare core: data store, auth and marketplace rules.
   All writes go through tx(), which reloads the latest saved state first, so two tabs
   acting at the same moment can never reserve the same plate. */
(function () {
  'use strict';
  var DAY = 864e5, HOUR = 36e5, ACTIVE = ['pending', 'chat', 'placed'];
  var KEY = 'plateshare.db.v4', SKEY = 'plateshare.sess.v4', DKEY = 'plateshare.dev.v3';

  function mkStore(kind) {
    var mem = {}, ok = true;
    try { var s = window[kind]; s.setItem('__p', '1'); s.removeItem('__p'); } catch (e) { ok = false; }
    return {
      ok: ok,
      get: function (k) { if (ok) { try { return window[kind].getItem(k); } catch (e) {} } return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      set: function (k, v) { if (ok) { try { window[kind].setItem(k, v); return; } catch (e) {} } mem[k] = v; },
      del: function (k) { if (ok) { try { window[kind].removeItem(k); } catch (e) {} } delete mem[k]; }
    };
  }
  var LS = mkStore('localStorage'), SS = mkStore('sessionStorage');
  var dev = LS.get(DKEY);
  if (!dev) { dev = 'DEV-' + Math.random().toString(16).slice(2, 6).toUpperCase(); LS.set(DKEY, dev); }

  var rid = function () { return Math.random().toString(36).slice(2, 10); };
  function lcg(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
  async function sha(t) {
    try {
      if (window.crypto && crypto.subtle) {
        var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
        return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      }
    } catch (e) {}
    var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0;
    return 'x' + h.toString(16);
  }

  function Fail(m) { this.message = m; }
  var fail = function (m) { throw new Fail(m); };
  var S = null, subs = [];
  var MMAP = { '1': 'Mens J Block Paid Mess', '2': 'Mens K Block Paid Mess', '3': 'Mens L Block Paid Mess', '4': 'Mens F Block Paid Mess', '5': 'Mens J Block Paid Mess' };
  var BMAP = { A: 'Mens F Block', B: 'Mens J Block', C: 'Mens K Block', D: 'Mens L Block', E: 'Mens F Block', F: 'Mens M Block' };
  var load = function () {
    var r = LS.get(KEY); if (!r) return null;
    r = r.replace(/Mess ([1-5])\b/g, function (m, d) { return MMAP[d]; }).replace(/Mens Other Block/g, "Mens M Block").replace(/"Block ([A-F])"/g, function (m, d) { return '"' + BMAP[d] + '"'; });
    try { return JSON.parse(r); } catch (e) { return null; }
  };
  var save = function () { LS.set(KEY, JSON.stringify(S)); };
  var emit = function (src) { subs.slice().forEach(function (f) { try { f(src); } catch (e) { console.error(e); } }); };
  var now = function () { return Date.now() + ((S && S.skew) || 0); };

  var U = function (id) { return S.users.find(function (u) { return u.id === id; }); };
  var O = function (id) { return S.orders.find(function (o) { return o.id === id; }); };
  var D = function (id) { return S.menu.find(function (d) { return d.id === id; }) || (S.customs && S.customs[id]); };
  var maxO = function () { return Math.min(130, (S.settings && +S.settings.maxOrig) || 130); };
  var minDisc = function () { var m = S.settings && +S.settings.minDisc; return S.settings && S.settings.discV && m > 0 ? m : 30; };
  var BAD = ('fuck fucker fucking shit bitch bastard asshole dick cock pussy porn porno sex sexy nude nudes slut whore rape raped kill murder suicide terrorist nazi nigger nigga fag faggot retard cunt twat wank cum penis vagina boobs tits ass arse damn crap piss turd poop pee vomit sperm' +
    ' weed ganja charas cocaine heroin meth mdma lsd drug drugs alcohol beer vodka rum whisky whiskey wine liquor brandy tequila cigarette cigarettes tobacco vape condom' +
    ' chutiya madarchod behenchod bhenchod bhosdi bhosdike gandu lund lauda laude randi harami kutta kutti saala gaand chod chodu loda').split(' ');
  var FOOD = ('chicken mutton lamb fish egg eggs paneer biryani biriyani briyani rice fried fry veg vegetable vegetables curry masala butter dal dhal roti chapati chapathi naan parotta paratha parota porotta dosa idli idly vada vadai sambar sambhar upma poori puri pongal noodles manchurian gobi cauliflower aloo potato chilli chili kebab kabab tikka tandoori sandwich burger pizza pasta soup salad meals meal thali sabji sabzi subji korma kurma roast gravy pulao pulav lemon curd raita lassi juice tea coffee milk samosa pakoda pakora bonda bajji cutlet momos momo roll wrap shawarma grill grilled chaat pav bhaji rajma chole chana kadai kadhai palak mushroom soya soy prawn prawns crab beef pork sausage omelette omelet bread toast jam cake sweet halwa kheer payasam jamun jalebi ladoo laddu gulab rasgulla ice cream fruit banana apple schezwan szechuan hakka kothu appam puttu kadala ghee tomato onion sprouts khichdi kichdi poha combo drumstick pepper garlic ginger coconut peas corn cheese tofu bhurji keema nihari haleem mandi kabsa alfaham lollipop wings nuggets fries finger popcorn dum hyderabadi malabar thalassery kerala andhra chettinad butter naan kulcha uttapam uthappam rava pesarattu bisibelebath bath sevai semiya lemon tamarind sambhar rasam avial thoran olan stew fish fillet tuna seer mackerel sardine squid fritters pickle papad pappadam chutney paniyaram kozhukattai biscuit brownie pudding custard pancake waffle smoothie shake milkshake falooda faluda cutlet puff puffs pie quiche omlet bhatura kofta makhani handi sizzler platter steak ribs bbq barbecue manchow hot sour sweetcorn dimsum dumpling dumplings sushi ramen taco tacos burrito nachos hummus falafel pita kathi frankie vadapav misal dhokla thepla khakhra gatte kadhi litti chokha dalia oats cornflakes muesli porridge meat dry choco chocolate lava').split(' ');
  var FOODSUF = /(rice|curry|masala|fry|roti|dosa|dosai|biry?ani|noodles|soup|salad|burger|pizza|pasta|sandwich|roll|kebab|tikka|paratha|pulao|gravy|korma|bhaji|chaat|vada|idli|puri|halwa|kheer|laddu|ladoo|juice|shake|toast|cake|bread)s?$/;
  var DOMAIN = 'vitstudent.ac.in';
  var MESSLIST = [
    { n: 'Mens J Block Paid Mess', short: 'J Block', caterer: 'Rassense Private Limited' },
    { n: 'Mens K Block Paid Mess', short: 'K Block', caterer: 'Foodcy, Zenith Caterers (ZEN)' },
    { n: 'Mens L Block Paid Mess', short: 'L Block', caterer: 'Food Mall, Raja Rajeswari Caterers (RRC / SRRC)' },
    { n: 'Mens F Block Paid Mess', short: 'F Block', caterer: 'SRC Paid Mess, Sri Rajalakshmi Caterer (SRC-FP)' },
    { n: 'Mens F Block Paid Mess - SVC-P', short: 'F Block SVC-P', caterer: "Selvi's Caterer" }
  ];
  var badWord = function (n) {
    var plain = n.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
    var sub = n.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/\$/g, 's').replace(/@/g, 'a');
    var leet = sub.replace(/[^a-z ]/g, ' ').replace(/(.)\1+/g, '$1').split(' ').filter(Boolean);
    var joined = sub.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
    return plain.concat(leet).some(function (t) { return BAD.indexOf(t) > -1; }) || BAD.some(function (w) { return w.length >= 5 && joined.indexOf(w.replace(/(.)\1+/g, '$1')) > -1; });
  };
  var nameCheck = function (raw) {
    var n = String(raw || '').trim().replace(/\s+/g, ' ');
    if (n.length < 2) return { msg: 'Enter your full name.' };
    if (n.length > 50 || !/^[A-Za-z][A-Za-z .'-]*$/.test(n) || (n.match(/[A-Za-z]/g) || []).length < 2) return { msg: 'Incorrect name. Use only letters, as on your ID card.' };
    if (badWord(n)) return { msg: 'Incorrect name. Please enter your real name.', vulgar: true };
    return { msg: '' };
  };
  var checkName = function (raw) { return nameCheck(raw).msg; };
  var checkRoll = function (raw) {
    var r = String(raw || '').trim().toUpperCase(), m = /^(\d{2})([A-Z]{3})(\d{4})$/.exec(r);
    if (!m) return 'Enter your registration number like 24BCE0120 (year, branch, number).';
    var yr = +m[1], now2 = new Date().getFullYear() % 100;
    if (yr < 15 || yr > now2) return 'The joining year in your registration number looks wrong.';
    return '';
  };
  var checkEmail = function (raw, roll, name) {
    var e = String(raw || '').trim().toLowerCase();
    if (e.slice(-(DOMAIN.length + 1)) !== '@' + DOMAIN) return 'Use your VIT student email ending in @' + DOMAIN + '.';
    var m = /^([a-z]+(?:\.[a-z]+)*)(20\d\d)$/.exec(e.slice(0, e.length - DOMAIN.length - 1));
    if (!m) return 'Your email should look like firstname.lastname2024@' + DOMAIN + ' (name, then joining year).';
    if (badWord(m[1].replace(/\./g, ' '))) return 'Incorrect name in the email address.';
    var rr = String(roll || '').trim().toUpperCase();
    if (/^\d{2}[A-Z]{3}\d{4}$/.test(rr) && m[2] !== '20' + rr.slice(0, 2)) return 'The year in your email (' + m[2] + ') does not match your registration number (' + rr.slice(0, 2) + '...).';
    var first = String(name || '').trim().toLowerCase().split(/[ .'-]+/)[0];
    if (first && m[1].replace(/\./g, '').indexOf(first.replace(/[^a-z]/g, '')) !== 0) return 'The name in your email does not match the name you entered.';
    return '';
  };
  var checkFood = function (raw) {
    var n = String(raw || '').trim().replace(/\s+/g, ' ');
    if (n.length < 3) return 'Enter the food name, for example Chicken biryani.';
    if (n.length > 40) return 'Keep the food name under 40 characters.';
    if (!/^[A-Za-z0-9 &'.,()\/+-]+$/.test(n)) return 'Use only letters and numbers in the food name.';
    if ((n.match(/[A-Za-z]/g) || []).length < 3) return 'Enter a real food name, for example Egg curry.';
    var plain = n.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
    var hit = badWord(n);
    if (hit) return 'That name is not allowed. Use a normal food name.';
    var ok = plain.some(function (t) { return FOOD.indexOf(t) > -1 || FOOD.indexOf(t.replace(/s$/, '')) > -1 || FOODSUF.test(t); });
    if (!ok) return 'That does not look like a food item. Use a dish name such as Chicken biryani or Veg fried rice.';
    return '';
  };
  var checkItem = function (orig, price, name) {
    var o = +orig, p = +price, lava = /choco(late)?\s*lava/i.test(String(name || ''));
    if (!(o >= 1) || !(p >= 1)) return 'Enter both the original price and your price.';
    if (o !== Math.floor(o) || p !== Math.floor(p)) return 'Use whole rupees.';
    if (o > maxO()) return 'The original price cannot be more than \u20b9' + maxO() + '.';
    if (o < 20) return 'The original price must be at least \u20b920.';
    if (p >= o && !lava) return 'Your price must be lower than the original price.';
    if (lava) { if (p < 30 || p >= 60) return 'Choco lava can be sold for \u20b930 or more and less than \u20b960.'; return ''; }
    if (p * 100 > o * (100 - minDisc())) return 'Give at least ' + minDisc() + '% off. For a \u20b9' + o + ' item your price can be \u20b9' + Math.floor(o * (100 - minDisc()) / 100) + ' or less.';
    return '';
  };
  var maxP = function () { return (S.settings && +S.settings.maxPrice) || 100; };
  var priceOf = function (d, o) {
    if (o && o.prices && +o.prices[d.id] > 0) return Math.round(+o.prices[d.id]);
    return Math.min(maxP(), Math.round(d.price * S.settings.pricePct / 100));
  };
  var isBlockedU = function (u) {
    return S.blocked.some(function (b) {
      return (b.kinds.indexOf('email') > -1 && b.email === u.email) || (b.kinds.indexOf('device') > -1 && b.devs.indexOf(u.dev) > -1);
    });
  };
  var devBanned = function () { return S.blocked.some(function (b) { return b.kinds.indexOf('device') > -1 && b.devs.indexOf(dev) > -1; }); };

  function notify(uid, text, type, oid) {
    S.notifs.unshift({ id: S.nid++, uid: uid, text: text, type: type || 'info', oid: oid || null, t: now(), read: false });
    if (S.notifs.length > 400) S.notifs.length = 400;
  }
  function audit(actor, text) { S.audit.unshift({ id: S.nid++, t: now(), actor: actor, text: text }); if (S.audit.length > 600) S.audit.length = 600; }
  function adminIds() { return S.users.filter(function (u) { return u.role === 'admin'; }).map(function (u) { return u.id; }); }
  function olog(o, t) { o.log.push([now(), t]); }
  function sys(o, t) { o.chat.push({ from: 'system', text: t, ts: now() }); }
  function sweep() {
    S.orders.forEach(function (o) {
      if (o.expiresAt && now() >= o.expiresAt && !o.hold && !o.chatDeleted) { o.chat = []; o.chatDeleted = true; }
    });
  }

  function tx(fn) {
    var cur = load(); if (cur) S = cur;
    var snap = JSON.stringify(S);
    try {
      sweep();
      var out = fn();
      S.rev = (S.rev || 0) + 1;
      save(); emit('local');
      return { ok: true, data: out };
    } catch (e) {
      if (e instanceof Fail) { S = JSON.parse(snap); return { ok: false, msg: e.message }; }
      S = JSON.parse(snap); console.error(e);
      return { ok: false, msg: 'Something went wrong. Please try again.' };
    }
  }
  function actor(uid, role) {
    var u = U(uid);
    if (!u) fail('Please log in again.');
    if (u.role !== 'admin' && isBlockedU(u)) fail('Your account is blocked.');
    if (role && u.role !== role) fail('You are not allowed to do that.');
    return u;
  }

  /* ---------- seed ---------- */
  async function seed() {
    var T = Date.now(), R = lcg(11), nid = 1000;
    var hp = async function (p) { var salt = rid(); return { salt: salt, passHash: await sha(salt + ':' + p) }; };
    var mkU = async function (id, name, pass, x) {
      var parts = name.split(' ');
      var base = { id: id, name: name, email: parts[0].toLowerCase() + '.' + (parts[1] || 'x')[0].toLowerCase() + '@college.edu', status: 'active', joined: T - 30 * DAY, devs: x.dev ? [x.dev] : [], dev: x.dev || '' };
      var h = await hp(pass), u = {}, k;
      for (k in base) u[k] = base[k]; for (k in h) u[k] = h[k]; for (k in x) u[k] = x[k];
      return u;
    };
    var users = [
      await mkU('u-admin', 'Admin', 'Admin@123', { role: 'admin', email: 'admin@college.edu', roll: 'ADMIN', block: 'Admin office', messType: 'normal', mess: '', upi: 'admin@campusupi', dev: 'DEV-AD01' }),
      await mkU('s1', 'Arjun K.', 'Student@123', { role: 'student', roll: '21CS104', block: 'Mens K Block', messType: 'paid', mess: 'Mens J Block Paid Mess', upi: 'arjun.k@campusupi', dev: 'DEV-7F3A' }),
      await mkU('s2', 'Rahul S.', 'Student@123', { role: 'student', roll: '21EC022', block: 'Mens F Block', messType: 'paid', mess: 'Mens K Block Paid Mess', upi: 'rahul.s@campusupi', dev: 'DEV-91C2' }),
      await mkU('s3', 'Karthik M.', 'Student@123', { role: 'student', roll: '21ME310', block: 'Mens L Block', messType: 'paid', mess: 'Mens L Block Paid Mess', upi: 'karthik.m@campusupi', dev: 'DEV-2B10' }),
      await mkU('s4', 'Vikram P.', 'Student@123', { role: 'student', roll: '22CS071', block: 'Mens J Block', messType: 'paid', mess: 'Mens F Block Paid Mess', upi: 'vikram.p@campusupi', dev: 'DEV-C54E' }),
      await mkU('s5', 'Sai T.', 'Student@123', { role: 'student', roll: '22EE118', block: 'Mens K Block', messType: 'paid', mess: 'Mens J Block Paid Mess', upi: 'sai.t@campusupi', dev: 'DEV-08D9' }),
      await mkU('b1', 'Priya S.', 'Student@123', { role: 'student', roll: '22IT045', block: 'Mens F Block', messType: 'normal', mess: '', upi: 'priya.s@campusupi', dev: 'DEV-B701' }),
      await mkU('b2', 'Aman V.', 'Student@123', { role: 'student', roll: '22CE090', block: 'Mens M Block', messType: 'normal', mess: '', upi: 'aman.v@campusupi', dev: 'DEV-A9D4' }),
      await mkU('b3', 'Neha R.', 'Student@123', { role: 'student', roll: '23BT012', block: 'Mens F Block', messType: 'normal', mess: '', upi: 'neha.r@campusupi', dev: 'DEV-3C6E' })
    ];
    var menu = [
      { id: 'bir', name: 'Chicken biryani', price: 110, on: true },
      { id: 'fr', name: 'Veg fried rice', price: 95, on: true },
      { id: 'cc', name: 'Chicken curry', price: 114, on: true },
      { id: 'ec', name: 'Egg curry', price: 90, on: true },
      { id: 'pb', name: 'Paneer butter masala', price: 105, on: true }
    ];
    var sellers = ['s1', 's2', 's3', 's4', 's5'], buyers = ['b1', 'b2', 'b3'], wts = [5, 2, 6, 2, 4];
    var pickSeller = function () { var r = R() * 19, i = 0; while (i < 4 && r > wts[i]) { r -= wts[i]; i++; } return sellers[i]; };
    var meals = [['Lunch', '1:00 pm'], ['Dinner', '8:00 pm'], ['Lunch', '1:30 pm'], ['Dinner', '8:30 pm']];
    var notes = ['', '', 'Fast and friendly', 'Plate was hot, thanks!', 'Waited a few minutes', 'Smooth handover', ''];
    var orders = [], i;
    for (i = 0; i < 36; i++) {
      var sid = pickSeller(), bid = buyers[Math.floor(R() * 3)], d = menu[Math.floor(R() * menu.length)], qty = R() < 0.3 ? 2 : 1;
      var t = T - (R() * 6.5 * 24 + 30) * HOUR, sl = users.find(function (u) { return u.id === sid; });
      var done = R() < 0.87, ml = meals[Math.floor(R() * 4)];
      var o = { id: nid++, offerId: null, sid: sid, bid: bid, dish: d.id, qty: qty, amount: Math.round(d.price / 2) * qty, full: d.price * qty, mess: sl.mess, day: 'Earlier', slot: ml[0], time: ml[1], state: done ? 'done' : 'cancelled', confirmS: done, confirmB: done, chat: [], chatDeleted: true, expiresAt: t + DAY, hold: false, rating: null, reason: '', by: '', reported: false, t: t, log: [] };
      o.log.push([t, 'Buyer requested ' + qty + ' × ' + d.name]);
      if (done) {
        var rr = R(), stars = rr < 0.62 ? 5 : rr < 0.9 ? 4 : 3;
        o.rating = { stars: stars, note: notes[Math.floor(R() * notes.length)] };
        o.log.push([t + 5 * 60000, 'Seller accepted'], [t + 12 * 60000, 'Order placed'], [t + 3 * HOUR, 'Plate received. Rated ' + stars + '/5']);
      } else {
        o.reason = 'Item finished'; o.by = 'seller';
        o.log.push([t + 8 * 60000, 'Seller cancelled: Item finished']);
      }
      orders.push(o);
    }
    var rt = T - 3 * HOUR;
    var ro = {
      id: nid++, offerId: null, sid: 's2', bid: 'b2', dish: 'bir', qty: 1, amount: 55, full: 110, mess: 'Mens K Block Paid Mess', day: 'Today', slot: 'Dinner', time: '8:00 pm',
      state: 'placed', confirmS: true, confirmB: true, chatDeleted: false, expiresAt: T + 21 * HOUR, hold: true, rating: null, reason: '', by: '', reported: true, t: rt,
      chat: [
        { from: 'system', text: 'Seller accepted. Seller, please send the meeting and payment details. Both of you then tap Confirm order.', ts: rt + 60000 },
        { from: 'seller', text: 'Meet me at the Mens K Block Paid Mess counter around 8:00 pm. Pay ₹55 to rahul.s@campusupi.', ts: rt + 2 * 60000 },
        { from: 'buyer', text: 'Okay, on my way.', ts: rt + 3 * 60000 },
        { from: 'system', text: 'Aman V. confirmed the order.', ts: rt + 4 * 60000 },
        { from: 'system', text: 'Rahul S. confirmed the order.', ts: rt + 5 * 60000 },
        { from: 'system', text: 'Order placed. This chat is deleted 24 hours after the order.', ts: rt + 5 * 60000 },
        { from: 'buyer', text: 'Paid ₹55 and I am at the counter. Where are you?', ts: rt + 40 * 60000 },
        { from: 'buyer', text: 'The staff say your fingerprint was never scanned.', ts: rt + 52 * 60000 }
      ],
      log: [[rt, 'Buyer requested 1 × Chicken biryani'], [rt + 60000, 'Seller accepted'], [rt + 4 * 60000, 'Buyer confirmed'], [rt + 5 * 60000, 'Seller confirmed'], [rt + 5 * 60000, 'Order placed'], [rt + 55 * 60000, 'Buyer reported Rahul S.: Seller did not give the plate']]
    };
    orders.push(ro);
    var report = { id: nid++, oid: ro.id, aboutId: 's2', reporterId: 'b2', reason: 'Seller did not give the plate', note: 'I paid at the counter and the seller never showed up with the plate.', amount: 55, status: 'open', action: '', adminNote: '', t: rt + 55 * 60000 };
    var mkOffer = function (id, sid, day, slot, time, left, dishes) { return { id: id, sid: sid, day: day, slot: slot, time: time, left: left, dishes: dishes, created: T - 40 * 60000 }; };
    var offers = [
      mkOffer(nid++, 's1', 'Today', 'Lunch', '1:00 pm', 2, ['bir', 'fr']),
      mkOffer(nid++, 's2', 'Today', 'Dinner', '8:00 pm', 1, ['bir', 'cc']),
      mkOffer(nid++, 's3', 'Today', 'Dinner', '8:30 pm', 2, ['bir', 'ec', 'fr', 'pb']),
      mkOffer(nid++, 's4', 'Tomorrow', 'Lunch', '1:30 pm', 2, ['cc', 'fr']),
      mkOffer(nid++, 's5', 'Today', 'Lunch', '1:30 pm', 1, ['bir'])
    ];
    return {
      v: 4, rev: 1, skew: 0, nid: nid, users: users.slice(0, 1), menu: menu, offers: [], orders: [], reports: [], blocked: [],
      audit: [{ id: nid++, t: T - 30 * DAY, actor: 'System', text: 'Platform created' }], notifs: [],
      settings: { pricePct: 50, maxPrice: 100, maxOrig: 130, minDisc: 30, discV: 1, retentionH: 24, maxPlates: 2, strikeLimit: 2, domain: 'vitstudent.ac.in' }
    };
  }

  /* ---------- shared helpers ---------- */
  function cancelO(o, reason, by) {
    if (ACTIVE.indexOf(o.state) < 0) return;
    var of = S.offers.find(function (x) { return x.id === o.offerId; }); if (of) of.left += o.qty; // release held plates
    o.reason = reason; o.by = by; o.state = 'cancelled'; o.expiresAt = now() + S.settings.retentionH * HOUR;
    sys(o, 'Order cancelled: ' + reason);
    olog(o, (by === 'buyer' ? 'Buyer' : by === 'admin' ? 'Admin' : 'Seller') + ' cancelled: ' + reason);
    var d = D(o.dish);
    if (by !== 'buyer') notify(o.bid, 'Your order for ' + (d ? d.name : 'a plate') + ' was cancelled: ' + reason, 'error', o.id);
    if (by !== 'seller') notify(o.sid, 'Order #' + o.id + ' was cancelled: ' + reason, 'warn', o.id);
  }
  function finishDish(offerId, dishId, skipId) {
    var of = S.offers.find(function (x) { return x.id === offerId; }); if (!of) return;
    of.dishes = of.dishes.filter(function (d) { return d !== dishId; });
    if (!of.dishes.length) S.offers = S.offers.filter(function (x) { return x !== of; });
    S.orders.filter(function (o) { return o.offerId === offerId && o.dish === dishId && o.id !== skipId && ACTIVE.indexOf(o.state) > -1; })
      .forEach(function (o) { cancelO(o, 'Item finished', 'seller'); });
  }
  function blockUser(u, kinds, reason, by) {
    var ex = S.blocked.find(function (b) { return b.uid === u.id; });
    if (ex) { kinds.forEach(function (k) { if (ex.kinds.indexOf(k) < 0) ex.kinds.push(k); }); ex.reason = reason; }
    else S.blocked.unshift({ id: S.nid++, uid: u.id, name: u.name, email: u.email, devs: u.dev ? [u.dev] : [], kinds: kinds.slice(), reason: reason, t: now(), by: by });
    S.reports.forEach(function (r) { if (r.aboutId === u.id && r.status === 'open') { r.status = 'resolved'; r.action = 'Blocked (' + kinds.join(' + ') + ')'; r.adminNote = reason; r.resolvedAt = now(); releaseHold(r.oid); } });
    S.offers = S.offers.filter(function (o) { return o.sid !== u.id; });
    S.orders.filter(function (o) { return (o.sid === u.id || o.bid === u.id) && ACTIVE.indexOf(o.state) > -1; }).forEach(function (o) { cancelO(o, 'Account blocked', 'admin'); });
    audit(by, 'Blocked ' + u.name + ' (' + kinds.map(function (k) { return k === 'email' ? 'email' : 'device'; }).join(' + ') + '): ' + reason);
  }
  function releaseHold(oid) {
    var o = O(oid); if (!o) return;
    if (S.reports.some(function (r) { return r.oid === oid && r.status === 'open'; })) return;
    o.hold = false; o.expiresAt = now() + S.settings.retentionH * HOUR;
  }
  function makeReport(o, about, reporter, reason, note) {
    o.hold = true; o.reported = true;
    var rp = { id: S.nid++, oid: o.id, aboutId: about.id, reporterId: reporter.id, reason: reason, note: note || '', amount: o.amount, status: 'open', action: '', adminNote: '', t: now() };
    S.reports.unshift(rp);
    adminIds().forEach(function (a) { notify(a, reporter.name + ' reported ' + about.name + ': ' + reason, 'warn', o.id); });
    return rp;
  }
  function validEmail(e, domain) { return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) && e.slice(-(domain.length + 1)) === '@' + domain; }

  /* ---------- public API ---------- */
  var PS = {
    persistent: LS.ok, lastNotice: '',
    ready: null,
    get S() { return S; },
    get dev() { return dev; },
    now: now,
    on: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; },
    tick: function () {
      var cur = load(); if (cur) S = cur;
      var need = S.orders.some(function (o) { return o.expiresAt && now() >= o.expiresAt && !o.hold && !o.chatDeleted; });
      if (need) tx(function () {});
    },
    user: function (id) { return S ? U(id) : null; },
    dish: function (id) { return S ? D(id) : null; },
    price: function (id, offer) { var d = D(id); return d ? priceOf(d, offer) : 0; },
    maxPrice: function () { return S ? maxP() : 100; },
    MESSES: MESSLIST,
    checkFood: checkFood, checkName: checkName, checkRoll: checkRoll, checkEmail: checkEmail, domain: DOMAIN, checkItem: checkItem,
    limits: function () { return S ? { maxOrig: maxO(), minDisc: minDisc() } : { maxOrig: 130, minDisc: 30 }; },
    isBlocked: function (u) { return !!u && isBlockedU(u); },
    me: function () {
      var id = SS.get(SKEY); if (!id || !S) return null;
      var u = U(id); if (!u) { SS.del(SKEY); return null; }
      if (u.role !== 'admin' && (isBlockedU(u) || devBanned())) { SS.del(SKEY); PS.lastNotice = 'blocked'; return null; }
      return u;
    },
    logout: function () { SS.del(SKEY); },

    signup: async function (f) {
      var email = String(f.email || '').trim().toLowerCase(), salt = rid();
      var nc = nameCheck(f.name);
      if (nc.vulgar || badWord(email.split('@')[0].replace(/[^a-z]/g, ' '))) tx(function () { audit('System', 'Flagged a signup attempt with an inappropriate name: \u201c' + String(f.name || '').slice(0, 40) + '\u201d (' + email.slice(0, 60) + ')'); });
      var passHash = await sha(salt + ':' + f.password);
      var r = tx(function () {
        var name = String(f.name || '').trim().replace(/\s+/g, ' '), roll = String(f.roll || '').trim().toUpperCase(), upi = String(f.upi || '').trim().toLowerCase();
        var why = checkName(name) || (roll ? checkRoll(roll) : '') || checkEmail(email, roll, name); if (why) fail(why);
        if (!/^[\w.\-]{2,}@[a-z]{2,}$/i.test(upi)) fail('Enter a valid UPI ID, for example name@bank.');
        if (String(f.password || '').length < 8 || !/[a-z]/i.test(f.password) || !/\d/.test(f.password)) fail('Password needs 8+ characters with a letter and a number.');
        if (devBanned()) fail('This device has been banned from PlateShare.');
        if (S.blocked.some(function (b) { return b.kinds.indexOf('email') > -1 && b.email === email; })) fail('This email has been blocked by the admin.');
        if (S.users.some(function (u) { return u.email === email; })) fail('An account with this email already exists. Try logging in.');
        if (roll && S.users.some(function (u) { return String(u.roll).toUpperCase() === roll; })) fail('That student ID is already registered.');
        var paid = f.messType === 'paid';
        if (paid && MESSLIST.map(function (m) { return m.n; }).indexOf(f.mess) < 0) fail('Pick your paid mess.');
        var u = { id: 'u' + S.nid++, role: 'student', name: name, email: email, roll: roll, block: f.block || 'Mens F Block', messType: paid ? 'paid' : 'normal', mess: paid ? f.mess : '', upi: upi, salt: salt, passHash: passHash, status: 'active', joined: now(), devs: [dev], dev: dev };
        S.users.push(u);
        notify(u.id, 'Welcome to PlateShare, ' + name.split(' ')[0] + '! ' + (paid ? 'Post your spare plates from the Sell tab.' : 'Find a plate in Explore.'), 'success');
        adminIds().forEach(function (a) { notify(a, 'New student joined: ' + name + ' (' + roll + ')', 'info'); });
        return u;
      });
      if (r.ok) SS.set(SKEY, r.data.id);
      return r;
    },
    _att: {},
    login: async function (email, pass, opts) {
      opts = opts || {}; email = String(email || '').trim().toLowerCase();
      var at = PS._att[email] || (PS._att[email] = { n: 0, until: 0 });
      if (at.until > Date.now()) return { ok: false, kind: 'locked', msg: 'Too many attempts. Try again in ' + Math.ceil((at.until - Date.now()) / 1000) + 's.' };
      var cur = load() || S, u0 = cur.users.find(function (u) { return u.email === email; });
      var h = u0 ? await sha(u0.salt + ':' + pass) : await sha('x:' + pass);
      var r = tx(function () {
        var u = S.users.find(function (x) { return x.email === email; });
        if (!u || u.passHash !== h) fail('Wrong email or password.');
        if (u.role !== 'admin') {
          if (isBlockedU(u)) { var e = new Fail('This account has been blocked by the admin.'); e.kind = 'blocked'; throw e; }
          if (devBanned()) { var e2 = new Fail('This device has been banned from PlateShare.'); e2.kind = 'blocked'; throw e2; }
          if (!opts.demo) { u.dev = dev; if (u.devs.indexOf(dev) < 0) u.devs.push(dev); }
        }
        return u;
      });
      if (!r.ok) {
        var blocked = /blocked|banned/.test(r.msg);
        if (!blocked) { at.n++; if (at.n >= 5) { at.until = Date.now() + 30000; at.n = 0; } }
        r.kind = blocked ? 'blocked' : 'bad';
        return r;
      }
      at.n = 0; SS.set(SKEY, r.data.id); return r;
    },

    postOffer: function (uid, f) {
      return tx(function () {
        var u = actor(uid, 'student');
        if (u.messType !== 'paid') fail('Only paid-mess students can sell plates.');
        var items = (f.items || []).filter(function (x) { return x && (String(x.name || '').trim() || x.orig || x.price); });
        if (!items.length) fail('Add at least one food item.');
        if (items.length > 4) fail('You can add up to 4 items per offer.');
        if (['Lunch', 'Dinner'].indexOf(f.slot) < 0 || ['Today', 'Tomorrow'].indexOf(f.day) < 0) fail('Pick a day and a meal.');
        if (S.offers.filter(function (o) { return o.sid === uid; }).length >= 4) fail('You already have 4 active listings. Remove one first.');
        var qty = Math.max(1, Math.min(S.settings.maxPlates, Math.floor(+f.qty || 1)));
        S.customs = S.customs || {};
        var dishes = [], prices = {}, seen = {};
        items.forEach(function (x) {
          var nm = String(x.name || '').trim().replace(/\s+/g, ' '), why = checkFood(nm);
          if (why) fail(nm ? '\u201c' + nm.slice(0, 40) + '\u201d: ' + why : why);
          why = checkItem(x.orig, x.price, nm); if (why) fail(nm + ': ' + why);
          if (seen[nm.toLowerCase()]) fail('You added ' + nm + ' twice.');
          var lc = nm.toLowerCase(), d0 = new Date(now()); d0.setHours(0, 0, 0, 0);
          var nameOf = function (id) { var dd = D(id); return dd ? dd.name.toLowerCase() : ''; };
          var already = S.orders.filter(function (q) { return q.sid === uid && q.day === f.day && q.t >= d0.getTime() && ['cancelled', 'noshow'].indexOf(q.state) < 0 && nameOf(q.dish) === lc; }).reduce(function (t, q) { return t + q.qty; }, 0);
          S.offers.forEach(function (q) { if (q.sid === uid && q.day === f.day && q.dishes.some(function (id) { return nameOf(id) === lc; })) already += q.left; });
          if (already + qty > 2) fail('You can sell at most 2 plates of the same item a day. You already have ' + already + ' of ' + nm + ' for ' + f.day.toLowerCase() + '.');
          seen[nm.toLowerCase()] = 1;
          var id = 'x' + (S.nid++);
          S.customs[id] = { id: id, name: nm.charAt(0).toUpperCase() + nm.slice(1), price: Math.round(+x.orig), on: true, custom: true };
          dishes.push(id); prices[id] = Math.round(+x.price);
        });
        var o = { id: S.nid++, sid: uid, day: f.day, slot: f.slot, time: f.time, left: qty, dishes: dishes, prices: prices, created: now() };
        S.offers.unshift(o); return o;
      });
    },
    markFinished: function (uid, offerId, dishId) {
      return tx(function () {
        actor(uid, 'student');
        var of = S.offers.find(function (x) { return x.id === offerId; });
        if (!of || of.sid !== uid) fail('That listing was already removed.');
        finishDish(offerId, dishId, 0);
      });
    },
    removeOffer: function (uid, offerId) {
      return tx(function () {
        actor(uid, 'student');
        var of = S.offers.find(function (x) { return x.id === offerId; });
        if (!of || of.sid !== uid) fail('That listing was already removed.');
        S.orders.filter(function (o) { return o.offerId === offerId && ACTIVE.indexOf(o.state) > -1; }).forEach(function (o) { cancelO(o, 'Listing removed', 'seller'); });
        S.offers = S.offers.filter(function (x) { return x !== of; });
      });
    },
    request: function (uid, offerId, dishId, qty) {
      return tx(function () {
        var b = actor(uid, 'student');
        var o = S.offers.find(function (x) { return x.id === offerId; });
        if (!o) fail('Sorry, this offer was just removed.');
        var s = U(o.sid);
        if (!s || isBlockedU(s)) fail('This seller is no longer available.');
        if (s.id === b.id) fail('You cannot order from your own listing.');
        var d = D(dishId);
        if (o.dishes.indexOf(dishId) < 0 || !d) fail('Sorry, that dish was just finished.');
        qty = Math.floor(+qty);
        if (!(qty >= 1) || qty > S.settings.maxPlates) fail('You can order 1 to ' + S.settings.maxPlates + ' plates.');
        if (S.orders.some(function (x) { return x.bid === b.id && x.offerId === o.id && ACTIVE.indexOf(x.state) > -1; })) fail('You already have an open request for this offer.');
        if (o.left < qty) fail(o.left === 0 ? 'Sorry, someone else just took the last plate.' : 'Only ' + o.left + ' plate' + (o.left > 1 ? 's' : '') + ' left now.');
        o.left -= qty; // check and reserve in one step, so two buyers can never get the same plate
        var ord = { id: S.nid++, offerId: o.id, sid: o.sid, bid: b.id, dish: dishId, qty: qty, amount: priceOf(d, o) * qty, full: d.price * qty, mess: s.mess, day: o.day, slot: o.slot, time: o.time, state: 'pending', confirmS: false, confirmB: false, chat: [], chatDeleted: false, expiresAt: null, hold: false, rating: null, reason: '', by: '', reported: false, t: now(), log: [] };
        S.orders.unshift(ord);
        olog(ord, b.name + ' requested ' + qty + ' × ' + d.name + ' (plates reserved)');
        notify(s.id, b.name + ' wants ' + qty + ' × ' + d.name + '. Accept or decline.', 'info', ord.id);
        return ord;
      });
    },
    accept: function (uid, id) {
      return tx(function () {
        var s = actor(uid, 'student'), o = O(id);
        if (!o || o.sid !== uid) fail('Order not found.');
        if (o.state !== 'pending') fail('This order just changed.');
        o.state = 'chat';
        sys(o, 'Seller accepted. Seller, please send the meeting and payment details. Both of you then tap Confirm order.');
        olog(o, 'Seller accepted');
        notify(o.bid, s.name + ' accepted your request. Open the chat for meeting details.', 'success', o.id);
      });
    },
    confirm: function (uid, id) {
      return tx(function () {
        var u = actor(uid, 'student'), o = O(id);
        if (!o || (o.sid !== uid && o.bid !== uid)) fail('Order not found.');
        if (o.state !== 'chat') fail('This order just changed.');
        var isS = o.sid === uid;
        if (isS) o.confirmS = true; else o.confirmB = true;
        sys(o, u.name + ' confirmed the order.'); olog(o, (isS ? 'Seller' : 'Buyer') + ' confirmed');
        if (o.confirmS && o.confirmB) {
          o.state = 'placed'; o.expiresAt = now() + S.settings.retentionH * HOUR;
          sys(o, 'Order placed. This chat is deleted ' + S.settings.retentionH + ' hours after the order.'); olog(o, 'Order placed');
          notify(o.sid, 'Order #' + o.id + ' is placed. Scan and hand over the plate at the counter.', 'success', o.id);
          notify(o.bid, 'Order #' + o.id + ' is placed. Go to the counter and collect your plate.', 'success', o.id);
        } else notify(isS ? o.bid : o.sid, u.name + ' confirmed the order. Your turn to confirm.', 'info', o.id);
        return o.state;
      });
    },
    cancel: function (uid, id, reason) {
      return tx(function () {
        var u = actor(uid, 'student'), o = O(id);
        if (!o || (o.sid !== uid && o.bid !== uid)) fail('Order not found.');
        var isS = o.sid === uid;
        if (ACTIVE.indexOf(o.state) < 0) fail('This order just changed.');
        if (!isS && o.state === 'placed') fail('Placed orders can only be cancelled by the seller. Report a problem instead.');
        reason = String(reason || '').slice(0, 80) || 'Cancelled';
        cancelO(o, reason, isS ? 'seller' : 'buyer');
        if (isS && reason === 'Item finished') finishDish(o.offerId, o.dish, o.id);
      });
    },
    noShow: function (uid, id) {
      return tx(function () {
        var s = actor(uid, 'student'), o = O(id);
        if (!o || o.sid !== uid) fail('Order not found.');
        if (o.state !== 'placed') fail('This order just changed.');
        o.state = 'noshow'; sys(o, 'Seller reported: buyer did not show up.'); olog(o, 'Seller reported a no-show');
        var b = U(o.bid);
        makeReport(o, b, s, 'Did not show up', '');
        notify(b.id, 'You were reported as a no-show for order #' + o.id + '.', 'error', o.id);
        var n = S.orders.filter(function (x) { return x.bid === b.id && x.state === 'noshow'; }).length;
        if (n >= S.settings.strikeLimit && !isBlockedU(b)) {
          blockUser(b, ['email'], 'Auto-suspended after ' + n + ' no-shows', 'System');
          adminIds().forEach(function (a) { notify(a, b.name + ' was auto-suspended after ' + n + ' no-shows.', 'warn'); });
        }
      });
    },
    complete: function (uid, id, rating) {
      return tx(function () {
        var b = actor(uid, 'student'), o = O(id);
        if (!o || o.bid !== uid) fail('Order not found.');
        if (o.state !== 'placed') fail('This order just changed.');
        var st = Math.floor(+rating.stars);
        if (!(st >= 1 && st <= 5)) fail('Pick a rating from 1 to 5 stars.');
        o.state = 'done'; o.rating = { stars: st, note: String(rating.note || '').trim().slice(0, 140) };
        sys(o, b.name + ' received the plate and rated ' + U(o.sid).name + ' ' + st + ' out of 5.');
        olog(o, 'Plate received. Rated ' + st + '/5');
        notify(o.sid, b.name + ' confirmed the plate and rated you ' + st + '/5. You earned ₹' + o.amount + '.', 'success', o.id);
      });
    },
    chat: function (uid, id, text) {
      return tx(function () {
        var u = actor(uid, 'student'), o = O(id);
        if (!o || (o.sid !== uid && o.bid !== uid)) fail('Order not found.');
        if (o.state !== 'chat' && o.state !== 'placed') fail('This chat is closed.');
        text = String(text || '').trim().slice(0, 300); if (!text) fail('Type a message first.');
        var isS = o.sid === uid;
        o.chat.push({ from: isS ? 'seller' : 'buyer', text: text, ts: now() });
        var other = isS ? o.bid : o.sid;
        if (!S.notifs.some(function (n) { return n.uid === other && n.oid === o.id && n.type === 'chat' && !n.read; })) notify(other, 'New message from ' + u.name + ' on order #' + o.id, 'chat', o.id);
      });
    },
    report: function (uid, id, reason, note) {
      return tx(function () {
        var u = actor(uid, 'student'), o = O(id);
        if (!o || (o.sid !== uid && o.bid !== uid)) fail('Order not found.');
        if (S.reports.some(function (r) { return r.oid === id && r.reporterId === uid; })) fail('You already reported this order.');
        var about = U(o.sid === uid ? o.bid : o.sid);
        makeReport(o, about, u, String(reason || 'Something else').slice(0, 80), String(note || '').trim().slice(0, 200));
        olog(o, u.name + ' reported ' + about.name + ': ' + reason);
      });
    },
    updateProfile: function (uid, f) {
      return tx(function () {
        var u = actor(uid, null);
        var name = String(f.name || '').trim().replace(/\s+/g, ' '), upi = String(f.upi || '').trim().toLowerCase();
        if (name.length < 2) fail('Enter your full name.');
        if (!/^[\w.\-]{2,}@[a-z]{2,}$/i.test(upi)) fail('Enter a valid UPI ID, for example name@bank.');
        var paid = f.messType === 'paid';
        if (u.role === 'student') {
          if (paid && MESSLIST.map(function (m) { return m.n; }).indexOf(f.mess) < 0) fail('Pick your paid mess.');
          if (!paid && S.offers.some(function (o) { return o.sid === uid; })) fail('Remove your active listings before switching to a normal mess.');
          u.messType = paid ? 'paid' : 'normal'; u.mess = paid ? f.mess : ''; u.block = f.block || u.block;
        }
        u.name = name; u.upi = upi;
        return u;
      });
    },
    changePassword: async function (uid, oldPw, newPw) {
      var cur = load() || S, u0 = cur.users.find(function (u) { return u.id === uid; });
      if (!u0) return { ok: false, msg: 'Please log in again.' };
      var oh = await sha(u0.salt + ':' + oldPw), salt = rid(), nh = await sha(salt + ':' + newPw);
      return tx(function () {
        var u = U(uid);
        if (u.passHash !== oh) fail('Your current password is not correct.');
        if (String(newPw).length < 8 || !/[a-z]/i.test(newPw) || !/\d/.test(newPw)) fail('New password needs 8+ characters with a letter and a number.');
        u.salt = salt; u.passHash = nh;
        if (u.role === 'admin') audit(u.name, 'Changed the admin password');
      });
    },
    readAll: function (uid) { return tx(function () { S.notifs.forEach(function (n) { if (n.uid === uid) n.read = true; }); }); },
    readOne: function (uid, id) { return tx(function () { S.notifs.forEach(function (n) { if (n.uid === uid && n.id === id) n.read = true; }); }); },
    notifs: function (uid) { return S.notifs.filter(function (n) { return n.uid === uid; }); },
    unread: function (uid) { return S.notifs.filter(function (n) { return n.uid === uid && !n.read; }).length; },
    needsAction: function (o, uid) {
      if (o.sid === uid) return o.state === 'pending' || (o.state === 'chat' && !o.confirmS);
      if (o.bid === uid) return (o.state === 'chat' && !o.confirmB) || o.state === 'placed';
      return false;
    },

    stats: function (uid) {
      var sum = function (a, k) { return a.reduce(function (t, o) { return t + o[k]; }, 0); };
      var bo = S.orders.filter(function (o) { return o.bid === uid; }), so = S.orders.filter(function (o) { return o.sid === uid; });
      var bd = bo.filter(function (o) { return o.state === 'done'; }), sd = so.filter(function (o) { return o.state === 'done'; });
      var rs = sd.filter(function (o) { return o.rating; });
      return {
        buying: bo, selling: so, spent: sum(bd, 'amount'), saved: sum(bd, 'full') - sum(bd, 'amount'), earned: sum(sd, 'amount'),
        plates: sd.reduce(function (t, o) { return t + o.qty; }, 0), bought: bd.reduce(function (t, o) { return t + o.qty; }, 0),
        avg: rs.length ? rs.reduce(function (t, o) { return t + o.rating.stars; }, 0) / rs.length : null, n: rs.length,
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
    },

    /* ----- admin ----- */
    resolveReport: function (aid, rid2, action, note) {
      return tx(function () {
        var a = actor(aid, 'admin'), rp = S.reports.find(function (r) { return r.id === rid2; });
        if (!rp) fail('Report not found.');
        if (rp.status !== 'open') fail('This report was already resolved.');
        var u = U(rp.aboutId); note = String(note || '').trim().slice(0, 240);
        if (action === 'dismiss') { rp.status = 'resolved'; rp.action = 'Dismissed'; audit(a.name, 'Dismissed report #' + rp.id + ' about ' + u.name); }
        else if (action === 'warn') { rp.status = 'resolved'; rp.action = 'Warned'; notify(u.id, 'Admin warning: ' + (note || rp.reason) + '. Repeat issues lead to a block.', 'warn', rp.oid); audit(a.name, 'Warned ' + u.name + ' (report #' + rp.id + ')'); }
        else if (action === 'email' || action === 'device' || action === 'both') {
          blockUser(u, action === 'both' ? ['email', 'device'] : [action], note || rp.reason, a.name);
        } else fail('Unknown action.');
        rp.adminNote = note; rp.resolvedAt = now();
        notify(rp.reporterId, 'Thanks for your report about ' + u.name + '. The admin has reviewed it.', 'success', rp.oid);
        releaseHold(rp.oid);
      });
    },
    blockUser: function (aid, uid, kinds, reason) {
      return tx(function () {
        var a = actor(aid, 'admin'), u = U(uid);
        if (!u || u.role === 'admin') fail('You cannot block this account.');
        blockUser(u, kinds, String(reason || 'Blocked by admin').slice(0, 240), a.name);
      });
    },
    unblock: function (aid, bid) {
      return tx(function () {
        var a = actor(aid, 'admin'), b = S.blocked.find(function (x) { return x.id === bid; });
        if (!b) fail('Already unblocked.');
        S.blocked = S.blocked.filter(function (x) { return x !== b; });
        audit(a.name, 'Unblocked ' + b.name);
      });
    },
    adminCancel: function (aid, oid, reason) {
      return tx(function () {
        var a = actor(aid, 'admin'), o = O(oid);
        if (!o) fail('Order not found.');
        if (ACTIVE.indexOf(o.state) < 0) fail('This order is already closed.');
        cancelO(o, String(reason || 'Cancelled by admin').slice(0, 80), 'admin');
        audit(a.name, 'Cancelled order #' + o.id + ': ' + o.reason);
      });
    },
    updateSettings: function (aid, p) {
      return tx(function () {
        var a = actor(aid, 'admin'), s = S.settings, n;
        n = Math.round(+p.maxOrig); if (!(n >= 30 && n <= 130)) fail('Highest original price must be \u20b930 to \u20b9130.'); s.maxOrig = n;
        n = Math.round(+p.minDisc); if (!(n >= 10 && n <= 90)) fail('Minimum discount must be 10% to 90%.'); s.minDisc = n; s.discV = 1;
        n = Math.round(+p.retentionH); if (!(n >= 1 && n <= 168)) fail('Chat retention must be 1 to 168 hours.'); s.retentionH = n;
        n = Math.round(+p.maxPlates); if (!(n >= 1 && n <= 4)) fail('Max plates per order must be 1 to 4.'); s.maxPlates = n;
        n = Math.round(+p.strikeLimit); if (!(n >= 1 && n <= 10)) fail('No-show limit must be 1 to 10.'); s.strikeLimit = n;
        audit(a.name, 'Updated platform settings');
      });
    },
    saveMenu: function (aid, rows) {
      return tx(function () {
        var a = actor(aid, 'admin');
        var clean = rows.map(function (r) {
          var name = String(r.name || '').trim(), price = Math.round(+r.price);
          if (!name) fail('Every dish needs a name.');
          if (!(price >= 20 && price <= 500)) fail('Prices must be between ₹20 and ₹500.');
          return { id: r.id || 'd' + S.nid++, name: name.slice(0, 40), price: price, on: !!r.on };
        });
        if (!clean.some(function (r) { return r.on; })) fail('Keep at least one dish switched on.');
        S.menu = clean; audit(a.name, 'Updated the menu');
      });
    },
    resetPassword: async function (aid, uid) {
      var temp = 'Temp@' + Math.floor(1000 + Math.random() * 9000), salt = rid(), h = await sha(salt + ':' + temp);
      var r = tx(function () {
        var a = actor(aid, 'admin'), u = U(uid);
        if (!u) fail('User not found.');
        u.salt = salt; u.passHash = h; audit(a.name, 'Reset the password for ' + u.name);
      });
      if (r.ok) r.data = temp; return r;
    },
    skip24: function (aid) { return tx(function () { var a = actor(aid, 'admin'); S.skew = (S.skew || 0) + DAY; audit(a.name, 'Demo: moved the clock forward 24 hours'); }); },
    resetDemo: async function () {
      var keep = SS.get(SKEY);
      S = await seed(); save(); if (keep) SS.set(SKEY, 'u-admin'); emit('local'); return { ok: true };
    },
    exportAudit: function () {
      var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
      return 'time,actor,action\n' + S.audit.map(function (a) { return [new Date(a.t).toISOString(), a.actor, a.text].map(q).join(','); }).join('\n');
    }
  };

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { var n = load(); if (n) { S = n; emit('remote'); } }
  });
  PS.ready = (async function () {
    var cur = load();
    if (cur && cur.v === 3) { S = cur; if (S.settings && +S.settings.maxOrig > 130) S.settings.maxOrig = 130; } else { S = await seed(); save(); }
    sweep(); save();
  })();
  window.PS = PS;
})();
