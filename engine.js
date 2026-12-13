/* PlateShare engine: every marketplace rule lives here.
   It runs on the server (Supabase Edge Function) so the rules cannot be bypassed from a browser,
   and the same file is loaded by the website for instant form checks. */
(function (root) {
  'use strict';
  var DAY = 864e5, HOUR = 36e5, IST = 19800000, ACTIVE = ['pending', 'chat', 'placed', 'handed'];
  function Fail(m, kind) { this.message = m; if (kind) this.kind = kind; }
  var fail = function (m, kind) { throw new Fail(m, kind); };
  var S = null, CTX = null, DIRTY = false;
  var now = function () { return (CTX && CTX.now) ? CTX.now : Date.now(); };
  var dayStart = function (t) { return Math.floor((t + IST) / DAY) * DAY - IST; };

  var U = function (id) { return S.users.find(function (u) { return u.id === id; }); };
  var O = function (id) { return S.orders.find(function (o) { return o.id === id; }); };
  var D = function (id) { return S.menu.find(function (d) { return d.id === id; }) || (S.customs && S.customs[id]); };
  var CS = null; // settings the website passes in for its instant form checks
  var cfg = function () { return (S && S.settings) || CS || {}; };
  var maxO = function () { return Math.min(130, +cfg().maxOrig || 130); };
  var minDisc = function () { var c = cfg(), m = +c.minDisc; return c.discV && m > 0 ? m : 30; };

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

  var maxP = function () { return (S && S.settings && +S.settings.maxPrice) || 100; };
  var priceOf = function (d, o) {
    if (o && o.prices && +o.prices[d.id] > 0) return Math.round(+o.prices[d.id]);
    return Math.min(maxP(), Math.round(d.price * S.settings.pricePct / 100));
  };
  var isBlockedU = function (u) {
    return S.blocked.some(function (b) {
      return (b.kinds.indexOf('email') > -1 && b.email === u.email) || (b.kinds.indexOf('device') > -1 && b.devs.indexOf(u.dev) > -1);
    });
  };
  var devBanned = function () { return !!(CTX && CTX.dev) && S.blocked.some(function (b) { return b.kinds.indexOf('device') > -1 && b.devs.indexOf(CTX.dev) > -1; }); };

  function notify(uid, text, type, oid) {
    S.notifs.unshift({ id: S.nid++, uid: uid, text: text, type: type || 'info', oid: oid || null, t: now(), read: false });
    if (S.notifs.length > 600) S.notifs.length = 600;
  }
  function audit(actorName, text) { S.audit.unshift({ id: S.nid++, t: now(), actor: actorName, text: text }); if (S.audit.length > 800) S.audit.length = 800; }
  function adminIds() { return S.users.filter(function (u) { return u.role === 'admin'; }).map(function (u) { return u.id; }); }
  function olog(o, t) { o.log.push([now(), t]); }
  function sys(o, t) { o.chat.push({ from: 'system', text: t, ts: now() }); }
  /* Daily selling windows, Indian time: lunch plates 12:00-14:30, dinner plates 19:00-21:00.
     Unsold lunch offers vanish at 14:30 and unsold dinner offers at 21:30. */
  var MIN = 6e4, WIN = { lunchOpen: 720, lunchEnd: 870, dinnerOpen: 1140, dinnerPost: 1260, dinnerEnd: 1290 };
  function minsOfDay(t) { return Math.floor(((t + IST) % DAY) / MIN); }
  function sellWindow(t) {
    var m = minsOfDay(t);
    if (S && S.settings && S.settings.ignoreHours) return { open: true, slot: m < 1020 ? 'Lunch' : 'Dinner', msg: 'Test mode: posting hours are switched off.' };
    if (m >= WIN.lunchOpen && m < WIN.lunchEnd) return { open: true, slot: 'Lunch', msg: 'Lunch plates can be posted until 2:30 pm. Unsold ones disappear at 2:30 pm.' };
    if (m >= WIN.dinnerOpen && m < WIN.dinnerPost) return { open: true, slot: 'Dinner', msg: 'Dinner plates can be posted until 9:00 pm. Unsold ones disappear at 9:30 pm.' };
    if (m < WIN.lunchOpen) return { open: false, slot: '', msg: 'Posting is closed right now. Come back today at 12:00 pm to post lunch plates.' };
    if (m < WIN.dinnerOpen) return { open: false, slot: '', msg: 'Lunch is over. Come back at 7:00 pm to post dinner plates.' };
    return { open: false, slot: '', msg: 'Posting is closed for today. Wait for tomorrow 12:00 pm.' };
  }
  function offerEnd(o) { if (S.settings.ignoreHours) return Infinity; return dayStart(o.created) + (o.slot === 'Lunch' ? WIN.lunchEnd : WIN.dinnerEnd) * MIN; }
  function sweepOffers() {
    var gone = S.offers.filter(function (o) { return now() >= offerEnd(o); });
    if (!gone.length) return;
    gone.forEach(function (of) {
      S.orders.filter(function (q) { return q.offerId === of.id && q.state === 'pending'; }).forEach(function (q) { cancelO(q, 'The ' + of.slot.toLowerCase() + ' time is over', 'seller'); });
    });
    S.offers = S.offers.filter(function (o) { return gone.indexOf(o) < 0; }); DIRTY = true;
  }
  function sweep() {
    sweepOffers();
    S.orders.forEach(function (o) {
      if (o.expiresAt && now() >= o.expiresAt && !o.hold && !o.chatDeleted) { o.chat = []; o.chatDeleted = true; DIRTY = true; }
    });
  }
  function actor(role) {
    var u = U(CTX.uid);
    if (!u) fail('Please log in again.');
    if (u.role !== 'admin' && isBlockedU(u)) fail('Your account is blocked.', 'blocked');
    if (role && u.role !== role) fail('You are not allowed to do that.');
    return u;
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

  /* ---------- profile creation on first call after email verification ---------- */
  var BLOCKS = []; for (var bi = 0; bi < 20; bi++) BLOCKS.push('Mens ' + String.fromCharCode(65 + bi) + ' Block');
  function ensureUser() {
    var a = CTX.auth, email = String(a.email || '').trim().toLowerCase(), u = U(a.id);
    if (u) {
      var role = CTX.isAdmin ? 'admin' : 'student';
      if (u.role !== role) { u.role = role; DIRTY = true; audit('System', (role === 'admin' ? 'Granted admin to ' : 'Removed admin from ') + u.name); }
      if (u.email !== email) { u.email = email; DIRTY = true; }
      return u;
    }
    var m = a.meta || {}, name = cleanName(m.name || m.full_name || m.display_name || '', email), fromGoogle = !m.messType;
    if (!CTX.isAdmin) {
      var nc = nameCheck(name);
      if (nc.vulgar || badWord(email.split('@')[0].replace(/[^a-z]/g, ' '))) CTX.flag = 'Flagged a signup attempt with an inappropriate name: “' + name.slice(0, 40) + '” (' + email.slice(0, 60) + ')';
      var why = checkName(name) || checkEmail(email, '', name); if (why) fail(why);
    } else if (name.length < 2) name = 'Admin';
    if (devBanned()) fail('This device has been banned from PlateShare.', 'blocked');
    if (S.blocked.some(function (b) { return b.kinds.indexOf('email') > -1 && b.email === email; })) fail('This email has been blocked by the admin.', 'blocked');
    var paid = m.messType === 'paid';
    if (paid && MESSLIST.map(function (x) { return x.n; }).indexOf(m.mess) < 0) fail('Pick your paid mess.');
    var block = BLOCKS.indexOf(m.block) > -1 ? m.block : 'Mens F Block';
    var needsSetup = fromGoogle && !CTX.isAdmin; // Google gives name + email; mess and hostel block are asked on first sign-in
    u = { id: a.id, role: CTX.isAdmin ? 'admin' : 'student', name: name.slice(0, 50), email: email, roll: '', block: block, messType: paid ? 'paid' : 'normal', mess: paid ? m.mess : '', status: 'active', joined: now(), devs: CTX.dev ? [CTX.dev] : [], dev: CTX.dev || '' };
    if (needsSetup) u.needsSetup = true;
    S.users.push(u); DIRTY = true;
    if (!CTX.isAdmin) {
      notify(u.id, 'Welcome to PlateShare, ' + name.split(' ')[0] + '! ' + (paid ? 'Post your spare plates from the Sell tab.' : 'Find a plate in Explore.'), 'success');
      adminIds().forEach(function (x) { notify(x, 'New student joined: ' + name, 'info'); });
    } else audit('System', 'Admin account created for ' + email);
    return u;
  }

  /* Google display names often carry a registration number or odd characters: keep letters only,
     and fall back to the part of the email before the joining year. */
  function cleanName(raw, email) {
    var tc = function (t) { return t.toLowerCase().replace(/(^|[ '-])([a-z])/g, function (x, p, c) { return p + c.toUpperCase(); }); };
    var n = String(raw || '').replace(/\b\d{2}[A-Za-z]{3}\d{4}\b/g, ' ').replace(/[^A-Za-z .'-]/g, ' ').replace(/\s+/g, ' ').trim();
    if ((n.match(/[A-Za-z]/g) || []).length < 2 || n.length > 50) {
      n = String(email || '').split('@')[0].replace(/\d+$/, '').replace(/[^a-z]+/gi, ' ').trim();
    }
    n = tc(n).slice(0, 50);
    return (n.match(/[A-Za-z]/g) || []).length < 2 ? 'Student' : n;
  }

  /* ---------- actions (each receives the acting user first) ---------- */
  var A = {};
  A.view = function () { return null; };
  A.completeSetup = function (u, f) {
    actor('student'); f = f || {};
    var paid = f.messType === 'paid';
    if (paid && MESSLIST.map(function (x) { return x.n; }).indexOf(f.mess) < 0) fail('Pick your paid mess.');
    if (BLOCKS.indexOf(f.block) < 0) fail('Pick your hostel block.');
    u.messType = paid ? 'paid' : 'normal'; u.mess = paid ? f.mess : ''; u.block = f.block; delete u.needsSetup; DIRTY = true;
    return u;
  };
  A.postOffer = function (u, f) {
    actor('student');
    if (u.messType !== 'paid') fail('Only paid-mess students can sell plates.');
    f = f || {};
    var items = (f.items || []).filter(function (x) { return x && (String(x.name || '').trim() || x.orig || x.price); });
    if (!items.length) fail('Add at least one food item.');
    if (items.length > 4) fail('You can add up to 4 items per offer.');
    var win = sellWindow(now());
    if (!win.open) fail(win.msg);
    f.day = 'Today'; f.slot = win.slot; // only the current meal can be posted, for today
    if (S.offers.filter(function (o) { return o.sid === u.id; }).length >= 4) fail('You already have 4 active listings. Remove one first.');
    var qty = Math.max(1, Math.min(S.settings.maxPlates, Math.floor(+f.qty || 1)));
    S.customs = S.customs || {};
    var dishes = [], prices = {}, seen = {};
    items.forEach(function (x) {
      var nm = String(x.name || '').trim().replace(/\s+/g, ' '), why = checkFood(nm);
      if (why) fail(nm ? '“' + nm.slice(0, 40) + '”: ' + why : why);
      why = checkItem(x.orig, x.price, nm); if (why) fail(nm + ': ' + why);
      if (seen[nm.toLowerCase()]) fail('You added ' + nm + ' twice.');
      var lc = nm.toLowerCase(), d0 = dayStart(now());
      var nameOf = function (id) { var dd = D(id); return dd ? dd.name.toLowerCase() : ''; };
      var already = S.orders.filter(function (q) { return q.sid === u.id && q.day === f.day && q.t >= d0 && ['cancelled', 'noshow'].indexOf(q.state) < 0 && nameOf(q.dish) === lc; }).reduce(function (t, q) { return t + q.qty; }, 0);
      S.offers.forEach(function (q) { if (q.sid === u.id && q.day === f.day && q.dishes.some(function (id) { return nameOf(id) === lc; })) already += q.left; });
      if (already + qty > 2) fail('You can sell at most 2 plates of the same item a day. You already have ' + already + ' of ' + nm + ' for ' + f.day.toLowerCase() + '.');
      seen[lc] = 1;
      var id = 'x' + (S.nid++);
      S.customs[id] = { id: id, name: nm.charAt(0).toUpperCase() + nm.slice(1), price: Math.round(+x.orig), on: true, custom: true };
      dishes.push(id); prices[id] = Math.round(+x.price);
    });
    var time = String(f.time || '').slice(0, 20);
    var o = { id: S.nid++, sid: u.id, day: f.day, slot: f.slot, time: time, left: qty, dishes: dishes, prices: prices, created: now() };
    S.offers.unshift(o); return o;
  };
  A.markFinished = function (u, offerId, dishId) {
    actor('student');
    var of = S.offers.find(function (x) { return x.id === offerId; });
    if (!of || of.sid !== u.id) fail('That listing was already removed.');
    finishDish(offerId, dishId, 0);
  };
  A.removeOffer = function (u, offerId) {
    actor('student');
    var of = S.offers.find(function (x) { return x.id === offerId; });
    if (!of || of.sid !== u.id) fail('That listing was already removed.');
    S.orders.filter(function (o) { return o.offerId === offerId && ACTIVE.indexOf(o.state) > -1; }).forEach(function (o) { cancelO(o, 'Listing removed', 'seller'); });
    S.offers = S.offers.filter(function (x) { return x !== of; });
  };
  A.request = function (b, offerId, dishId, qty) {
    actor('student');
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
    o.left -= qty; // checked and reserved in one committed step: two buyers can never get the same plate
    var ord = { id: S.nid++, offerId: o.id, sid: o.sid, bid: b.id, dish: dishId, qty: qty, amount: priceOf(d, o) * qty, full: d.price * qty, mess: s.mess, day: o.day, slot: o.slot, time: o.time, state: 'pending', confirmS: false, confirmB: false, chat: [], chatDeleted: false, expiresAt: null, hold: false, rating: null, reason: '', by: '', reported: false, t: now(), log: [] };
    S.orders.unshift(ord);
    olog(ord, b.name + ' requested ' + qty + ' × ' + d.name + ' (plates reserved)');
    notify(s.id, b.name + ' wants ' + qty + ' × ' + d.name + '. Accept or decline.', 'info', ord.id);
    return ord;
  };
  A.accept = function (s, id) {
    actor('student'); var o = O(id);
    if (!o || o.sid !== s.id) fail('Order not found.');
    if (o.state !== 'pending') fail('This order just changed.');
    o.state = 'chat';
    sys(o, 'Seller accepted. Chat here to agree the meeting spot and payment. When you are both happy, each tap Confirm order.');
    olog(o, 'Seller accepted');
    notify(o.bid, s.name + ' accepted your request. Open the chat for meeting details.', 'success', o.id);
  };
  A.confirm = function (u, id) {
    actor('student'); var o = O(id);
    if (!o || (o.sid !== u.id && o.bid !== u.id)) fail('Order not found.');
    if (o.state !== 'chat') fail('This order just changed.');
    var isS = o.sid === u.id;
    if (isS) o.confirmS = true; else o.confirmB = true;
    sys(o, u.name + ' confirmed the order.'); olog(o, (isS ? 'Seller' : 'Buyer') + ' confirmed');
    if (o.confirmS && o.confirmB) {
      o.state = 'placed'; o.expiresAt = now() + S.settings.retentionH * HOUR;
      sys(o, 'Order placed. This chat is deleted ' + S.settings.retentionH + ' hours after the order.'); olog(o, 'Order placed');
      notify(o.sid, 'Order #' + o.id + ' is placed. Hand over the plate, then tap Plate handed over.', 'success', o.id);
      notify(o.bid, 'Order #' + o.id + ' is placed. Go to the counter and collect your plate.', 'success', o.id);
    } else notify(isS ? o.bid : o.sid, u.name + ' confirmed the order. Your turn to confirm.', 'info', o.id);
    return o.state;
  };
  A.cancel = function (u, id, reason) {
    actor('student'); var o = O(id);
    if (!o || (o.sid !== u.id && o.bid !== u.id)) fail('Order not found.');
    var isS = o.sid === u.id;
    if (ACTIVE.indexOf(o.state) < 0) fail('This order just changed.');
    if (o.state === 'handed') fail('The plate was already handed over. Report a problem instead.');
    if (!isS && o.state === 'placed') fail('Placed orders can only be cancelled by the seller. Report a problem instead.');
    reason = String(reason || '').slice(0, 80) || 'Cancelled';
    cancelO(o, reason, isS ? 'seller' : 'buyer');
    if (isS && reason === 'Item finished') finishDish(o.offerId, o.dish, o.id);
  };
  A.noShow = function (s, id) {
    actor('student'); var o = O(id);
    if (!o || o.sid !== s.id) fail('Order not found.');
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
  };
  A.handOver = function (s, id) {
    actor('student'); var o = O(id);
    if (!o || o.sid !== s.id) fail('Order not found.');
    if (o.state !== 'placed') fail('This order just changed.');
    o.state = 'handed';
    sys(o, s.name + ' handed over the plate. Buyer, tap Got my plate and rate.'); olog(o, 'Seller marked the plate as handed over');
    notify(o.bid, s.name + ' says the plate is handed over. Tap Got my plate to finish.', 'success', o.id);
  };
  A.complete = function (b, id, rating) {
    actor('student'); var o = O(id); rating = rating || {};
    if (!o || o.bid !== b.id) fail('Order not found.');
    if (o.state === 'placed') fail('Wait for the seller to mark the plate as handed over.');
    if (o.state !== 'handed') fail('This order just changed.');
    var st = Math.floor(+rating.stars);
    if (!(st >= 1 && st <= 5)) fail('Pick a rating from 1 to 5 stars.');
    o.state = 'done'; o.rating = { stars: st, note: String(rating.note || '').trim().slice(0, 140) };
    sys(o, b.name + ' received the plate and rated ' + U(o.sid).name + ' ' + st + ' out of 5.');
    olog(o, 'Plate received. Rated ' + st + '/5');
    notify(o.sid, b.name + ' confirmed the plate and rated you ' + st + '/5. You earned ₹' + o.amount + '.', 'success', o.id);
    var of = S.offers.find(function (x) { return x.id === o.offerId; });
    if (of && of.left <= 0 && !S.orders.some(function (x) { return x.offerId === of.id && ACTIVE.indexOf(x.state) > -1; })) S.offers = S.offers.filter(function (x) { return x !== of; });
  };
  A.chat = function (u, id, text) {
    actor('student'); var o = O(id);
    if (!o || (o.sid !== u.id && o.bid !== u.id)) fail('Order not found.');
    if (['chat', 'placed', 'handed'].indexOf(o.state) < 0) fail('This chat is closed.');
    text = String(text || '').trim().slice(0, 300); if (!text) fail('Type a message first.');
    var isS = o.sid === u.id;
    o.chat.push({ from: isS ? 'seller' : 'buyer', text: text, ts: now() });
    var other = isS ? o.bid : o.sid;
    if (!S.notifs.some(function (n) { return n.uid === other && n.oid === o.id && n.type === 'chat' && !n.read; })) notify(other, 'New message from ' + u.name + ' on order #' + o.id, 'chat', o.id);
  };
  A.report = function (u, id, reason, note) {
    actor('student'); var o = O(id);
    if (!o || (o.sid !== u.id && o.bid !== u.id)) fail('Order not found.');
    if (S.reports.some(function (r) { return r.oid === id && r.reporterId === u.id; })) fail('You already reported this order.');
    var about = U(o.sid === u.id ? o.bid : o.sid);
    reason = String(reason || 'Something else').slice(0, 80);
    makeReport(o, about, u, reason, String(note || '').trim().slice(0, 200));
    olog(o, u.name + ' reported ' + about.name + ': ' + reason);
  };
  A.updateProfile = function (u, f) {
    actor(null); f = f || {};
    var name = String(f.name || '').trim().replace(/\s+/g, ' ');
    var nc = nameCheck(name); if (nc.msg) fail(nc.msg);
    var paid = f.messType === 'paid';
    if (u.role === 'student') {
      if (paid && MESSLIST.map(function (m) { return m.n; }).indexOf(f.mess) < 0) fail('Pick your paid mess.');
      if (!paid && S.offers.some(function (o) { return o.sid === u.id; })) fail('Remove your active listings before switching to a normal mess.');
      u.messType = paid ? 'paid' : 'normal'; u.mess = paid ? f.mess : '';
      if (BLOCKS.indexOf(f.block) > -1) u.block = f.block;
    }
    u.name = name;
    return null;
  };
  A.readAll = function (u) { S.notifs.forEach(function (n) { if (n.uid === u.id) n.read = true; }); };
  A.readOne = function (u, id) { S.notifs.forEach(function (n) { if (n.uid === u.id && n.id === id) n.read = true; }); };

  /* ----- admin ----- */
  A.resolveReport = function (a, rid2, action, note) {
    actor('admin'); var rp = S.reports.find(function (r) { return r.id === rid2; });
    if (!rp) fail('Report not found.');
    if (rp.status !== 'open') fail('This report was already resolved.');
    var u = U(rp.aboutId); note = String(note || '').trim().slice(0, 240);
    if (action === 'dismiss') { rp.status = 'resolved'; rp.action = 'Dismissed'; audit(a.name, 'Dismissed report #' + rp.id + ' about ' + u.name); }
    else if (action === 'warn') { rp.status = 'resolved'; rp.action = 'Warned'; notify(u.id, 'Admin warning: ' + (note || rp.reason) + '. Repeat issues lead to a block.', 'warn', rp.oid); audit(a.name, 'Warned ' + u.name + ' (report #' + rp.id + ')'); }
    else if (action === 'email' || action === 'device' || action === 'both') {
      if (u.role === 'admin') fail('You cannot block an admin account.');
      blockUser(u, action === 'both' ? ['email', 'device'] : [action], note || rp.reason, a.name);
    } else fail('Unknown action.');
    rp.adminNote = note; rp.resolvedAt = now();
    notify(rp.reporterId, 'Thanks for your report about ' + u.name + '. The admin has reviewed it.', 'success', rp.oid);
    releaseHold(rp.oid);
  };
  A.blockUser = function (a, uid, kinds, reason) {
    actor('admin'); var u = U(uid);
    if (!u || u.role === 'admin') fail('You cannot block this account.');
    kinds = (kinds || []).filter(function (k) { return k === 'email' || k === 'device'; });
    if (!kinds.length) fail('Choose what to block.');
    blockUser(u, kinds, String(reason || 'Blocked by admin').slice(0, 240), a.name);
  };
  A.unblock = function (a, bid) {
    actor('admin'); var b = S.blocked.find(function (x) { return x.id === bid; });
    if (!b) fail('Already unblocked.');
    S.blocked = S.blocked.filter(function (x) { return x !== b; });
    audit(a.name, 'Unblocked ' + b.name);
  };
  A.adminCancel = function (a, oid, reason) {
    actor('admin'); var o = O(oid);
    if (!o) fail('Order not found.');
    if (ACTIVE.indexOf(o.state) < 0) fail('This order is already closed.');
    cancelO(o, String(reason || 'Cancelled by admin').slice(0, 80), 'admin');
    audit(a.name, 'Cancelled order #' + o.id + ': ' + o.reason);
  };
  A.updateSettings = function (a, p) {
    actor('admin'); var s = S.settings, n; p = p || {};
    n = Math.round(+p.maxOrig); if (!(n >= 30 && n <= 130)) fail('Highest original price must be ₹30 to ₹130.'); s.maxOrig = n;
    n = Math.round(+p.minDisc); if (!(n >= 10 && n <= 90)) fail('Minimum discount must be 10% to 90%.'); s.minDisc = n; s.discV = 1;
    n = Math.round(+p.retentionH); if (!(n >= 1 && n <= 168)) fail('Chat retention must be 1 to 168 hours.'); s.retentionH = n;
    n = Math.round(+p.maxPlates); if (!(n >= 1 && n <= 4)) fail('Max plates per order must be 1 to 4.'); s.maxPlates = n;
    n = Math.round(+p.strikeLimit); if (!(n >= 1 && n <= 10)) fail('No-show limit must be 1 to 10.'); s.strikeLimit = n;
    audit(a.name, 'Updated platform settings');
  };
  A.saveMenu = function (a, rows) {
    actor('admin');
    var clean = (rows || []).map(function (r) {
      var name = String(r.name || '').trim(), price = Math.round(+r.price);
      if (!name) fail('Every dish needs a name.');
      if (!(price >= 20 && price <= 500)) fail('Prices must be between ₹20 and ₹500.');
      return { id: r.id || 'd' + S.nid++, name: name.slice(0, 40), price: price, on: !!r.on };
    });
    if (!clean.some(function (r) { return r.on; })) fail('Keep at least one dish switched on.');
    S.menu = clean; audit(a.name, 'Updated the menu');
  };
  A.setPostingHours = function (a, ignore) {
    actor('admin'); S.settings.ignoreHours = !!ignore;
    audit(a.name, ignore ? 'Switched posting hours OFF (test mode)' : 'Switched posting hours back ON');
  };
  A.setMaintenance = function (a, on, msg) {
    actor('admin');
    S.settings.maintenance = !!on; S.settings.maintMsg = String(msg || '').trim().slice(0, 160);
    audit(a.name, on ? 'Switched maintenance mode ON' : 'Switched maintenance mode OFF');
  };
  // The server sets the new password itself after this check passes (it needs the auth admin API).
  A.resetPassword = function (a, uid) {
    actor('admin'); var u = U(uid);
    if (!u) fail('User not found.');
    if (u.role === 'admin') fail('Change the admin password from Settings instead.');
    audit(a.name, 'Reset the password for ' + u.name);
    return { id: u.id, email: u.email };
  };
  // Admin list: the real list lives in the admin_emails table; the server passes it in as CTX.admins
  // and writes the table itself after this check passes.
  A.addAdmin = function (a, email) {
    actor('admin'); email = String(email || '').trim().toLowerCase();
    if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email) || email.length > 80) fail('Enter a valid email address.');
    CTX.admins = CTX.admins || [];
    if (CTX.admins.indexOf(email) > -1) fail('That email is already an admin.');
    CTX.admins.push(email); CTX.admins.sort();
    audit(a.name, 'Made ' + email + ' an admin');
    return { op: 'add', email: email };
  };
  A.removeAdmin = function (a, email) {
    actor('admin'); email = String(email || '').trim().toLowerCase();
    CTX.admins = CTX.admins || [];
    if (CTX.admins.indexOf(email) < 0) fail('That email is not an admin.');
    if (email === String(a.email || '').toLowerCase()) fail('You cannot remove yourself. Ask another admin to do it.');
    if (CTX.admins.length <= 1) fail('There must always be at least one admin.');
    CTX.admins = CTX.admins.filter(function (x) { return x !== email; });
    audit(a.name, 'Removed admin access from ' + email);
    return { op: 'remove', email: email };
  };
  A.adminChangedPassword = function (a) { actor('admin'); audit(a.name, 'Changed the admin password'); };

  var READONLY = { view: 1 };
  var OPEN_DURING_MAINTENANCE = { view: 1, readAll: 1, readOne: 1 };

  /* ---------- what each person is allowed to see ---------- */
  function strip(u) { return { id: u.id, name: u.name, block: u.block, mess: u.mess, messType: u.messType, role: u.role, status: u.status, joined: u.joined }; }
  function ratingOf(uid) {
    var rs = S.orders.filter(function (o) { return o.sid === uid && o.state === 'done' && o.rating; });
    return { avg: rs.length ? rs.reduce(function (t, o) { return t + o.rating.stars; }, 0) / rs.length : null, n: rs.length };
  }
  function viewFor(uid) {
    var me = U(uid), admin = !!me && me.role === 'admin';
    var orders = admin ? S.orders : S.orders.filter(function (o) { return o.sid === uid || o.bid === uid; });
    var ids = {}; ids[uid] = 1;
    orders.forEach(function (o) { ids[o.sid] = 1; ids[o.bid] = 1; });
    S.offers.forEach(function (o) { ids[o.sid] = 1; });
    var reports = admin ? S.reports : S.reports.filter(function (r) { return r.reporterId === uid || r.aboutId === uid; });
    var users = admin ? S.users : S.users.filter(function (u) { return ids[u.id]; }).map(function (u) { return u.id === uid ? u : strip(u); });
    var ratings = {}; users.forEach(function (u) { ratings[u.id] = ratingOf(u.id); });
    var customs = {};
    orders.forEach(function (o) { if (S.customs && S.customs[o.dish]) customs[o.dish] = S.customs[o.dish]; });
    S.offers.forEach(function (o) { o.dishes.forEach(function (d) { if (S.customs && S.customs[d]) customs[d] = S.customs[d]; }); });
    return {
      v: 5, now: now(), window: sellWindow(now()), me: me ? me.id : null, users: users, ratings: ratings, menu: S.menu, customs: customs, offers: S.offers, orders: orders, reports: reports,
      blocked: admin ? S.blocked : [], audit: admin ? S.audit : [], notifs: S.notifs.filter(function (n) { return n.uid === uid; }),
      admins: admin ? (CTX.admins || []).slice() : undefined, settings: S.settings, maintenance: { on: !!S.settings.maintenance, msg: S.settings.maintMsg || '' }
    };
  }

  function initialState() {
    var T = Date.now();
    return {
      v: 5, nid: 1000, users: [], customs: {},
      menu: [
        { id: 'bir', name: 'Chicken biryani', price: 110, on: true }, { id: 'fr', name: 'Veg fried rice', price: 95, on: true },
        { id: 'cc', name: 'Chicken curry', price: 114, on: true }, { id: 'ec', name: 'Egg curry', price: 90, on: true }, { id: 'pb', name: 'Paneer butter masala', price: 105, on: true }
      ],
      offers: [], orders: [], reports: [], blocked: [], notifs: [],
      audit: [{ id: 1, t: T, actor: 'System', text: 'Platform created' }],
      settings: { pricePct: 50, maxPrice: 100, maxOrig: 130, minDisc: 30, discV: 1, retentionH: 24, maxPlates: 2, strikeLimit: 2, maintenance: false, maintMsg: '' }
    };
  }

  /* Runs one action against a state object. The state is changed in place, so the caller
     must pass a fresh copy and throw it away if the result is not ok. */
  function apply(state, ctx, action, args) {
    S = state; CTX = ctx; DIRTY = false;
    try {
      S.customs = S.customs || {};
      sweep();
      var u = ensureUser();
      if (u.role !== 'admin') {
        if (isBlockedU(u)) fail('This account has been blocked by the admin.', 'blocked');
        if (devBanned()) fail('This device has been banned from PlateShare.', 'blocked');
        if (CTX.dev) {
          if (u.dev !== CTX.dev) { u.dev = CTX.dev; DIRTY = true; }
          if (!u.devs) u.devs = [];
          if (u.devs.indexOf(CTX.dev) < 0) { u.devs.push(CTX.dev); DIRTY = true; }
        }
        if (S.settings.maintenance && !OPEN_DURING_MAINTENANCE[action]) fail(S.settings.maintMsg || 'PlateShare is paused for maintenance. Please try again soon.', 'maintenance');
      }
      var fn = A[action]; if (!fn) fail('Unknown action.');
      var out = fn.apply(null, [u].concat(args || []));
      if (!READONLY[action]) DIRTY = true;
      return { ok: true, data: out === undefined ? null : out, dirty: DIRTY, view: viewFor(u.id), flag: CTX.flag || '' };
    } catch (e) {
      if (e instanceof Fail) return { ok: false, msg: e.message, kind: e.kind || '', flag: (CTX && CTX.flag) || '' };
      console.error(e);
      return { ok: false, msg: 'Something went wrong. Please try again.' };
    }
  }

  var api = {
    setSettings: function (s) { CS = s; },
    apply: apply, initialState: initialState, ACTIONS: Object.keys(A),
    MESSLIST: MESSLIST, DOMAIN: DOMAIN, BLOCKS: BLOCKS,
    checkFood: checkFood, checkName: checkName, checkRoll: checkRoll, checkEmail: checkEmail, checkItem: checkItem,
    flagText: function (name, email) { return 'Flagged a signup attempt with an inappropriate name: “' + String(name || '').slice(0, 40) + '” (' + String(email || '').slice(0, 60) + ')'; },
    audit: function (state, ctx, text) { S = state; CTX = ctx; audit('System', text); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
