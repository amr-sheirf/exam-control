"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc, db = A.db;
  var KEY3 = "exam-control-v3", ITER = 250000, IDLE_MS = 20 * 60 * 1000;
  var sess = null, chain = Promise.resolve(), fails = 0, idleT = null;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function b64(buf) { var b = new Uint8Array(buf), s = ""; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function derive(pass, salt, iter) {
    return crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]).then(function (m) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: iter, hash: "SHA-256" }, m, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
  }
  function seal(key, text) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, enc.encode(text)).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; });
  }
  function open(key, iv, ct) {
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(ct)).then(function (p) { return dec.decode(p); });
  }
  function normUser(u) { return String(u || "").trim().toLowerCase(); }

  function fill(d) {
    var b = A.blank();
    Object.keys(b).forEach(function (k) { if (d[k] == null) d[k] = b[k]; });
    Object.keys(b.settings).forEach(function (k) { if (d.settings[k] == null) d.settings[k] = b.settings[k]; });
    Object.keys(b.ui).forEach(function (k) { if (d.ui[k] == null) d.ui[k] = b.ui[k]; });
    ["t1", "t2", "r2"].forEach(function (t) { if (!d.marks[t]) d.marks[t] = {}; });
    return d;
  }
  function replaceDb(d) { Object.keys(db).forEach(function (k) { delete db[k]; }); Object.assign(db, fill(d)); }
  function record() { try { return JSON.parse(localStorage.getItem(KEY3)); } catch (e) { return null; } }

  // encrypted save (snapshot is taken synchronously so order is kept)
  function persist() {
    if (!sess) return Promise.resolve();
    var snap = JSON.stringify({ u: sess.user, db: db }), s = sess;
    chain = chain.then(function () {
      return seal(s.key, snap).then(function (x) {
        localStorage.setItem(KEY3, JSON.stringify({ v: 3, salt: b64(s.salt), iter: s.iter, iv: x.iv, ct: x.ct }));
      });
    }).catch(function () { A.toast("تعذر الحفظ: مساحة التخزين ممتلئة. خذ نسخة احتياطية الآن."); });
    return chain;
  }
  A.save = function (silent) {
    if (!silent) db.ui.dirty = (db.ui.dirty || 0) + 1;
    persist(); return true;
  };

  // ---- gate UI
  function gate(html) {
    var g = $("#gate");
    if (!g) { g = document.createElement("div"); g.id = "gate"; document.body.appendChild(g); }
    g.innerHTML = '<div class="gbox"><div class="glogo">ك</div><h2>كنترول المدرسة</h2>' + html + "</div>";
    document.body.classList.add("locked");
    return g;
  }
  function unlockUI() { var g = $("#gate"); if (g) g.remove(); document.body.classList.remove("locked"); }
  function setMsg(t, ok) { var m = $("#gmsg"); if (m) { m.textContent = t; m.className = ok ? "gmsg ok" : "gmsg bad"; } }
  function busy(b) { var x = $("#gform button.primary"); if (x) { x.disabled = b; if (b) x.dataset.t = x.textContent; x.textContent = b ? "جارٍ المعالجة..." : (x.dataset.t || x.textContent); } }

  function showSetup() {
    var hasOld = false; try { var o = JSON.parse(localStorage.getItem("exam-control-v2")); hasOld = !!(o && o.v === 2); } catch (e) { }
    gate('<p class="muted">أول استخدام: اختر اسم مستخدم وكلمة مرور. لن يفتح النظام إلا بهما.' + (hasOld ? " البيانات الموجودة على هذا الجهاز ستُشفَّر بها." : "") + '</p>' +
      '<form id="gform" autocomplete="off"><label>اسم المستخدم<input id="gu" required autocomplete="username"></label>' +
      '<label>كلمة المرور (٨ أحرف على الأقل)<input id="gp" type="password" required autocomplete="new-password"></label>' +
      '<label>تأكيد كلمة المرور<input id="gp2" type="password" required autocomplete="new-password"></label>' +
      '<div class="gwarn"><b>تنبيه مهم:</b> كلمة المرور لا يمكن استرجاعها إذا نُسيت. البيانات مشفّرة بها ولا يوجد أي طريقة لفتحها بدونها، ولا أحد يستطيع إعادتها لك. احفظها في مكان آمن.</div>' +
      '<label class="chk"><input id="gack" type="checkbox"> فهمت أن كلمة المرور لا تُسترجع</label>' +
      '<button class="primary" type="submit">إنشاء الحساب وبدء الاستخدام</button><div id="gmsg" class="gmsg"></div></form>');
    $("#gform").onsubmit = function (e) {
      e.preventDefault();
      var u = normUser($("#gu").value), p = $("#gp").value;
      if (u.length < 3) return setMsg("اسم المستخدم 3 أحرف على الأقل");
      if (p.length < 8) return setMsg("كلمة المرور 8 أحرف على الأقل");
      if (p !== $("#gp2").value) return setMsg("تأكيد كلمة المرور غير مطابق");
      if (!$("#gack").checked) return setMsg("علّم على الإقرار بأن كلمة المرور لا تُسترجع");
      busy(true);
      var salt = crypto.getRandomValues(new Uint8Array(16));
      derive(p, salt, ITER).then(function (key) {
        sess = { key: key, salt: salt, iter: ITER, user: u };
        var d = A.blank();
        try { var o = JSON.parse(localStorage.getItem("exam-control-v2")); if (o && o.v === 2) d = o; } catch (e) { }
        replaceDb(d);
        return persist();
      }).then(function () {
        if (!localStorage.getItem(KEY3)) throw 0;
        localStorage.removeItem("exam-control-v2"); localStorage.removeItem("exam-control-v1");
        start();
      }).catch(function () { sess = null; busy(false); setMsg("تعذر إنشاء الحساب. تأكد من دعم المتصفح للتشفير وتشغيل الصفحة عبر https."); });
    };
  }

  function showLogin() {
    gate('<form id="gform"><label>اسم المستخدم<input id="gu" required autocomplete="username"></label>' +
      '<label>كلمة المرور<input id="gp" type="password" required autocomplete="current-password"></label>' +
      '<button class="primary" type="submit">دخول</button><div id="gmsg" class="gmsg"></div></form>' +
      '<p class="muted small">نسيت كلمة المرور؟ لا يمكن استرجاعها. الحل الوحيد <a href="#" id="gforgot">مسح كل البيانات من هذا الجهاز</a> والبدء من جديد (أو استرجاع نسخة احتياطية بعدها بكلمة مرورها).</p>');
    $("#gu").focus();
    $("#gforgot").onclick = function (e) {
      e.preventDefault();
      if (window.prompt("سيتم حذف كل البيانات المشفرة على هذا الجهاز نهائيًا ولا يمكن التراجع. اكتب كلمة: مسح") !== "مسح") return;
      localStorage.removeItem(KEY3); localStorage.removeItem("exam-control-v2"); localStorage.removeItem("exam-control-v1");
      showSetup();
    };
    $("#gform").onsubmit = function (e) {
      e.preventDefault();
      var rec = record(), u = normUser($("#gu").value), p = $("#gp").value;
      busy(true); setMsg("");
      var salt = unb64(rec.salt);
      var wait = new Promise(function (r) { setTimeout(r, Math.min(fails, 5) * 1000); });
      derive(p, salt, rec.iter).then(function (key) {
        return open(key, rec.iv, rec.ct).then(function (txt) {
          var o = JSON.parse(txt);
          if (o.u !== u) throw 0;
          return wait.then(function () { sess = { key: key, salt: salt, iter: rec.iter, user: u }; replaceDb(o.db); fails = 0; start(); });
        });
      }).catch(function () {
        wait.then(function () { fails++; busy(false); setMsg("اسم المستخدم أو كلمة المرور غير صحيحة"); $("#gp").value = ""; $("#gp").focus(); });
      });
    };
  }

  function lock() {
    sess = null; clearTimeout(idleT);
    replaceDb(A.blank());
    showLogin();
  }
  function idle() { clearTimeout(idleT); if (sess) idleT = setTimeout(function () { chain.then(lock); }, IDLE_MS); }
  ["click", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, idle, true); });

  function start() { unlockUI(); idle(); A.render(); }
  A.start = function () {
    document.body.classList.add("locked");
    if (!(window.crypto && crypto.subtle)) { gate('<div class="gmsg bad">هذا المتصفح لا يدعم التشفير المطلوب. افتح النظام عبر رابط https في متصفح حديث.</div>'); return; }
    if (record()) showLogin(); else showSetup();
  };

  // ---- backups (same password as the account)
  A.exportBackup = function () {
    var copy = JSON.parse(JSON.stringify(db)); copy.exportedAt = new Date().toISOString(); copy.app = "exam-control";
    return seal(sess.key, JSON.stringify(copy)).then(function (x) {
      A.download("control-backup-" + new Date().toISOString().slice(0, 10) + ".enc.json", JSON.stringify({ app: "exam-control", enc: 1, salt: b64(sess.salt), iter: sess.iter, iv: x.iv, ct: x.ct }), "application/json");
    });
  };
  A.decryptBackup = function (f) {
    var salt = unb64(f.salt);
    var p = (b64(salt) === b64(sess.salt) && f.iter === sess.iter) ? open(sess.key, f.iv, f.ct).catch(function () { return ask(); }) : ask();
    function ask() {
      var pw = window.prompt("هذه النسخة مشفرة بكلمة مرور أخرى. اكتب كلمة مرور النسخة:");
      if (!pw) return Promise.reject();
      return derive(pw, salt, f.iter).then(function (k) { return open(k, f.iv, f.ct); });
    }
    return p.then(function (t) { return JSON.parse(t); });
  };

  // ---- account actions
  A.H.logout = function () { chain.then(lock); };
  A.H.chpass = function () {
    var g = document.createElement("div"); g.id = "gate"; document.body.appendChild(g);
    g.innerHTML = '<div class="gbox"><h3>تغيير كلمة المرور</h3><form id="gform"><label>كلمة المرور الحالية<input id="cp0" type="password" required></label><label>كلمة المرور الجديدة (٨ أحرف على الأقل)<input id="cp1" type="password" required></label><label>تأكيد الجديدة<input id="cp2" type="password" required></label><div class="gwarn">كلمة المرور لا يمكن استرجاعها إذا نُسيت. النسخ الاحتياطية القديمة تبقى مشفرة بكلمة المرور القديمة.</div><div class="row"><button class="primary" type="submit">حفظ</button><button type="button" id="cpx">إلغاء</button></div><div id="gmsg" class="gmsg"></div></form></div>';
    $("#cpx").onclick = function () { g.remove(); };
    $("#gform").onsubmit = function (e) {
      e.preventDefault();
      var n = $("#cp1").value; if (n.length < 8) return setMsg("٨ أحرف على الأقل"); if (n !== $("#cp2").value) return setMsg("التأكيد غير مطابق");
      derive($("#cp0").value, sess.salt, sess.iter).then(function (k) { return open(k, record().iv, record().ct); }).then(function () {
        var salt = crypto.getRandomValues(new Uint8Array(16));
        return derive(n, salt, ITER).then(function (key) { sess.key = key; sess.salt = salt; sess.iter = ITER; return persist(); });
      }).then(function () { g.remove(); A.toast("تم تغيير كلمة المرور"); }, function () { setMsg("كلمة المرور الحالية غير صحيحة"); });
    };
  };
  A.accountCard = function () {
    return '<div class="card"><h3>الحساب والأمان</h3><p>المستخدم: <b>' + esc(sess ? sess.user : "") + '</b>. البيانات مشفّرة على هذا الجهاز (AES-256 ومفتاح مشتق من كلمة المرور). <b>كلمة المرور لا يمكن استرجاعها إذا نُسيت.</b> يُقفل النظام تلقائيًا بعد ٢٠ دقيقة بدون استخدام.</p><div class="toolbar"><button data-act="chpass">تغيير كلمة المرور</button><button data-act="logout">تسجيل الخروج</button></div></div>';
  };
})();
