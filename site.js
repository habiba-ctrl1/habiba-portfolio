(function () {
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };

  // Theme
  var themeBtn = $('#theme');
  function label() {
    themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  if (themeBtn) {
    label();
    themeBtn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      label();
    });
  }

  // Mobile menu
  var menu = $('#menu'), nav = $('#nav');
  if (menu) {
    var setMenu = function (open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
    menu.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
    });
  }

  // Lead desk demo. Same thresholds as the Taxi Saudi Arabia back office:
  // three days or less is hot, fourteen or less is warm, and a sent price is chased after a quiet day.
  var list = $('#leads'), clock = $('#clock');
  if (list && clock) {
    var HOT = 3, WARM = 14;
    var seed = [
      { id: 'a', who: 'Riyadh to Doha, family of five', rideIn: 2 },
      { id: 'b', who: 'Jeddah Airport to Makkah, two bags', rideIn: 5 },
      { id: 'c', who: 'Corporate SUV, three days in Riyadh', rideIn: 12 },
      { id: 'd', who: 'Dammam to Bahrain, return trip', rideIn: 21 }
    ];
    var sent = {};
    var heat = function (d) { return d <= HOT ? 'hot' : d <= WARM ? 'warm' : 'cold'; };
    var names = { hot: 'Hot', warm: 'Warm', cold: 'Cold' };
    var state = function (l, day) {
      var left = l.rideIn - day, h = heat(left);
      if (left < 0) return { rank: 9, cls: 'cold', tag: 'Closed', text: 'The travel date has passed', act: null };
      if (sent[l.id] == null || sent[l.id] > day) {
        return { rank: { hot: 0, warm: 2, cold: 4 }[h], cls: h, tag: names[h],
          text: left <= 1 ? 'Send the price now' : h === 'hot' ? 'Send the price today' : 'Send the price', act: 'Send price' };
      }
      if (day - sent[l.id] < 1) return { rank: 6, cls: 'done', tag: 'Waiting', text: 'Price sent. Check again tomorrow', act: null };
      return { rank: 1, cls: 'warm', tag: 'Follow up', text: left <= 1 ? 'Ride is close: ask yes or no now' : 'Ask if they want to confirm', act: 'Chase' };
    };
    var draw = function (focusId) {
      var day = +clock.value;
      $('#clockOut').textContent = day === 0 ? 'Today' : day === 1 ? '1 day later' : day + ' days later';
      clock.setAttribute('aria-valuetext', $('#clockOut').textContent);
      list.textContent = '';
      seed.map(function (l) { return { l: l, s: state(l, day), left: l.rideIn - day }; })
        .sort(function (x, y) { return x.s.rank - y.s.rank || x.left - y.left; })
        .forEach(function (r) {
          var li = document.createElement('li'); li.className = 'lead';
          var b = document.createElement('b'); b.textContent = r.l.who;
          var p = document.createElement('span'); p.className = 'step';
          var em = document.createElement('em'); em.className = r.s.cls; em.textContent = r.s.tag + '. ';
          p.appendChild(em);
          p.appendChild(document.createTextNode(r.s.text + (r.left > 0 ? ' (ride in ' + r.left + (r.left === 1 ? ' day)' : ' days)') : r.left === 0 ? ' (ride is today)' : '')));
          li.appendChild(b); li.appendChild(p);
          if (r.s.act) {
            var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = r.s.act;
            btn.setAttribute('aria-label', r.s.act + ': ' + r.l.who);
            btn.addEventListener('click', function () { sent[r.l.id] = day; draw(r.l.id); });
            li.appendChild(btn);
          }
          li.tabIndex = -1; list.appendChild(li);
          if (focusId === r.l.id) li.focus({ preventScroll: true });
        });
    };
    clock.addEventListener('input', function () { draw(); });
    draw();
  }

  // Chat-to-booking demo. A short version of the idea behind the RideSaudi parser: the latest detail wins.
  var chatIn = $('#chatIn');
  if (chatIn) {
    var samples = [
      'Assalam o alaikum, need pickup from Jeddah Airport to Makkah on 14 January\nWe land at 3:30 pm\n4 people and 5 bags, GMC please',
      'Hi, I need a car from Riyadh to Dammam on 9 January at 10 am\n3 passengers, sedan is fine\nSorry, make it 10 January. My brother is coming too so 5 passengers\nBetter to send an SUV',
      'Hello how much from Madinah to Makkah?\nWe are 6 people'
    ];
    var places = 'jeddah airport|riyadh airport|madinah airport|dammam airport|jeddah|makkah|mecca|madinah|medina|riyadh|dammam|taif|alula|al ula|khobar|tabuk|abha|yanbu|doha|bahrain|dubai|abu dhabi';
    var title = function (s) { return s.replace(/(^|\s)\S/g, function (m) { return m.toUpperCase(); }); };
    var all = function (re, text) { var out = [], m; while ((m = re.exec(text))) out.push(m); return out; };
    var parse = function (text) {
      var t = text.toLowerCase().replace(/[ \t]+/g, ' ');
      var pick = function (list, f) {
        var v = list.map(f), last = v[v.length - 1], old = v.filter(function (x) { return x !== last; });
        return last ? { v: last, was: old.length ? old[old.length - 1] : '' } : null;
      };
      var mon = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
      var route = all(new RegExp('(?:from )?\\b(' + places + ') to (' + places + ')\\b', 'g'), t);
      return [
        ['Pickup', pick(route, function (m) { return title(m[1]); }), 'the pickup place'],
        ['Drop-off', pick(route, function (m) { return title(m[2]); }), 'the drop-off place'],
        ['Date', pick(all(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)? ' + mon + '|\\b(today|tomorrow)\\b', 'g'), t), function (m) { return m[3] ? title(m[3]) : m[1] + ' ' + title(m[2]); }), 'the travel date'],
        ['Time', pick(all(/\b(\d{1,2}(?::\d{2})?) ?(am|pm)\b/g, t), function (m) { return m[1] + ' ' + m[2]; }), 'the pickup time'],
        ['Passengers', pick(all(/\b(\d{1,2}) (?:people|persons?|passengers?|pax|adults?)\b/g, t), function (m) { return m[1]; }), 'the number of passengers'],
        ['Vehicle', pick(all(/\b(gmc|yukon|suburban|tahoe|suv|sedan|van|hiace|coaster|bus)\b/g, t), function (m) { return /gmc|suv/.test(m[1]) ? m[1].toUpperCase() : title(m[1]); }), 'the type of car']
      ];
    };
    var picks = [].slice.call(document.querySelectorAll('.picks button'));
    var show2 = function () {
      var f = parse(chatIn.value), box = $('#slots'), miss = [];
      box.textContent = '';
      f.forEach(function (x) {
        var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = x[0];
        if (x[1]) {
          dd.textContent = x[1].v;
          if (x[1].was) { var s = document.createElement('small'); s.textContent = 'Changed from ' + x[1].was; dd.appendChild(s); }
        } else { d.className = 'gap'; dd.textContent = 'Missing'; miss.push(x[2]); }
        d.appendChild(dt); d.appendChild(dd); box.appendChild(d);
      });
      var g = function (i) { return f[i][1] && f[i][1].v; };
      var ask = miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0];
      $('#chatOut').textContent = !chatIn.value.trim() ? 'Write a message above to see a reply.'
        : miss.length === f.length ? 'Thank you for your message. Where would you like to travel from and to, and on which date?'
        : miss.length ? 'Thank you. To prepare your price, please send ' + ask + '.'
        : 'Thank you. I have ' + g(0) + ' to ' + g(1) + ' on ' + g(2) + ' at ' + g(3) + ' for ' + g(4) + (g(4) === '1' ? ' passenger' : ' passengers') + ', vehicle: ' + g(5) + '. Is that correct? I will then send your price.';
      picks.forEach(function (b, i) { b.setAttribute('aria-pressed', String(chatIn.value === samples[i])); });
    };
    picks.forEach(function (b) { b.addEventListener('click', function () { chatIn.value = samples[+b.dataset.s]; show2(); }); });
    chatIn.addEventListener('input', show2);
    chatIn.value = samples[1]; show2();
  }

  // Search chart readout
  var tip = $('#tip');
  if (tip) {
    document.querySelectorAll('.bars button').forEach(function (b) {
      var show = function () { tip.textContent = b.dataset.t; };
      b.addEventListener('mouseenter', show); b.addEventListener('focus', show); b.addEventListener('click', show);
    });
  }

  // Enquiry form
  var form = $('#enquiry');
  if (form) {
    form.noValidate = true;
    var status = $('#status'), submit = form.querySelector('[type=submit]');
    form.addEventListener('input', function (e) { if (e.target.checkValidity()) e.target.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [].filter.call(form.elements, function (el) {
        var ok = !el.willValidate || el.checkValidity();
        if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
        return !ok;
      });
      if (bad.length) {
        status.textContent = 'Please complete: ' + bad.map(function (el) { return el.dataset.label; }).join(', ') + '.';
        bad[0].focus(); return;
      }
      submit.disabled = true; submit.textContent = 'Sending…'; status.textContent = '';
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.success) throw new Error('rejected');
          form.reset();
          status.textContent = 'Your enquiry has been sent. I will reply to the email address you gave.';
        })
        .catch(function () {
          status.textContent = 'The enquiry did not go through. Your answers are still here: try again, or send them on WhatsApp to +92 306 4222367.';
        })
        .then(function () { submit.disabled = false; submit.textContent = 'Send project enquiry'; status.focus(); });
    });
  }
})();
