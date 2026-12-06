"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc, db = A.db;
  var KEY3 = "exam-control-v3", PLAIN = "exam-control-v2", ITER = 250000, IDLE_MS = 20 * 60 * 1000;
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
    if (sess) persist();
    else { try { localStorage.setItem(PLAIN, JSON.stringify(db)); } catch (e) { A.toast("تعذر الحفظ: مساحة التخزين ممتلئة. خذ نسخة احتياطية الآن."); return false; } }
    return true;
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

  function closeGate() { var g = $("#gate"); if (g) g.remove(); document.body.classList.remove("locked"); }
  function showSetup() {
    gate('<p class="muted">اختر اسم مستخدم وكلمة مرور. بعدها لن يفتح النظام إلا بهما، وتُشفَّر البيانات الحالية بها.</p>' +
      '<form id="gform" autocomplete="off"><label>اسم المستخدم<input id="gu" required autocomplete="username"></label>' +
      '<label>كلمة المرور (٨ أحرف على الأقل)<input id="gp" type="password" required autocomplete="new-password"></label>' +
      '<label>تأكيد كلمة المرور<input id="gp2" type="password" required autocomplete="new-password"></label>' +
      '<div class="gwarn"><b>تنبيه مهم:</b> كلمة المرور لا يمكن استرجاعها إذا نُسيت. البيانات مشفّرة بها ولا يوجد أي طريقة لفتحها بدونها، ولا أحد يستطيع إعادتها لك. احفظها في مكان آمن.</div>' +
      '<label class="chk"><input id="gack" type="checkbox"> فهمت أن كلمة المرور لا تُسترجع</label>' +
      '<button class="primary" type="submit">تفعيل الحماية</button><button type="button" id="gcancel" style="width:100%;margin-top:8px">إلغاء</button><div id="gmsg" class="gmsg"></div></form>');
    $("#gcancel").onclick = function () { closeGate(); A.render(); };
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
        return persist();
      }).then(function () {
        if (!localStorage.getItem(KEY3)) throw 0;
        localStorage.removeItem(PLAIN); localStorage.removeItem("exam-control-v1");
        document.body.classList.add("prot"); closeGate(); idle(); A.toast("تم تفعيل الحماية بكلمة مرور"); A.render();
      }).catch(function () { sess = null; busy(false); setMsg("تعذر التفعيل. تأكد من دعم المتصفح للتشفير وتشغيل الصفحة عبر https."); });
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
      localStorage.removeItem(KEY3); localStorage.removeItem(PLAIN); localStorage.removeItem("exam-control-v1");
      replaceDb(A.blank()); document.body.classList.remove("prot"); start();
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
          return wait.then(function () { sess = { key: key, salt: salt, iter: rec.iter, user: u }; replaceDb(o.db); fails = 0; document.body.classList.add("prot"); start(); });
        });
      }).catch(function () {
        wait.then(function () { fails++; busy(false); setMsg("اسم المستخدم أو كلمة المرور غير صحيحة"); $("#gp").value = ""; $("#gp").focus(); });
      });
    };
  }

  function lock() {
    if (!sess) return;
    sess = null; clearTimeout(idleT);
    replaceDb(A.blank());
    showLogin();
  }
  function idle() { clearTimeout(idleT); if (sess) idleT = setTimeout(function () { chain.then(lock); }, IDLE_MS); }
  ["click", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, idle, true); });

  function start() { unlockUI(); idle(); A.render(); if (A.db._norm) { delete A.db._norm; A.save(true); A.toast("تم ضبط النهاية العظمى لكل المواد على 100"); } }
  A.start = function () {
    if (record()) { document.body.classList.add("locked"); if (!(window.crypto && crypto.subtle)) { gate('<div class="gmsg bad">هذا المتصفح لا يدعم التشفير المطلوب. افتح النظام عبر رابط https في متصفح حديث.</div>'); return; } showLogin(); }
    else start();
  };

  // ---- backups (same password as the account)
  // كلمة المرور مفعّلة؟ (النسخة بتتشفّر بيها، ومن غيرها الملف JSON عادي)
  A.protOn = function () { return !!record(); };
  // يرجّع Promise بقيمة true لو الملف اتشفّر، وfalse لو الملف JSON عادي
  A.exportBackup = function () {
    var copy = JSON.parse(JSON.stringify(db)); copy.exportedAt = new Date().toISOString(); copy.app = "exam-control";
    if (!sess) { A.download("control-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(copy), "application/json"); return Promise.resolve(false); }
    return seal(sess.key, JSON.stringify(copy)).then(function (x) {
      A.download("control-backup-" + new Date().toISOString().slice(0, 10) + ".enc.json", JSON.stringify({ app: "exam-control", enc: 1, salt: b64(sess.salt), iter: sess.iter, iv: x.iv, ct: x.ct }), "application/json");
      return true;
    });
  };
  A.decryptBackup = function (f) {
    var salt = unb64(f.salt);
    var p = (sess && b64(salt) === b64(sess.salt) && f.iter === sess.iter) ? open(sess.key, f.iv, f.ct).catch(function () { return ask(); }) : ask();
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
    var on = !!sess;
    return '<div class="card"><h3>الحماية بكلمة مرور</h3><label class="chk"><input type="checkbox" id="protSw"' + (on ? " checked" : "") + '> <b>طلب كلمة مرور عند الفتح</b></label>' +
      '<p class="muted">' + (on ? "المستخدم: <b>" + esc(sess.user) + "</b>. البيانات مشفّرة على هذا الجهاز (AES-256 ومفتاح مشتق من كلمة المرور) والنسخ الاحتياطية تُشفَّر بنفس الكلمة. " : "مغلقة الآن: النظام يفتح مباشرة والبيانات محفوظة على هذا الجهاز بدون تشفير. عند التفعيل تُشفَّر البيانات الحالية وتُطلب كلمة المرور عند كل فتح. ") +
      '<b>كلمة المرور لا يمكن استرجاعها إذا نُسيت.</b>' + (on ? " يُقفل النظام تلقائيًا بعد ٢٠ دقيقة بدون استخدام." : "") + '</p>' +
      (on ? '<div class="toolbar"><button data-act="chpass">تغيير كلمة المرور</button><button data-act="logout">تسجيل الخروج</button></div>' : "") + '</div>';
  };
  document.addEventListener("change", function (e) {
    if (e.target.id !== "protSw") return;
    if (!(window.crypto && crypto.subtle)) { alert("المتصفح لا يدعم التشفير، افتح النظام عبر https."); A.render(); return; }
    if (e.target.checked) showSetup(); else showDisable();
  });
  function showDisable() {
    gate('<h3>إيقاف الحماية</h3><p class="muted">اكتب كلمة المرور الحالية للتأكيد. ستُفكّ تشفير البيانات وتُحفظ على هذا الجهاز بدون كلمة مرور، وبعدها يفتح النظام مباشرة.</p>' +
      '<form id="gform"><label>كلمة المرور الحالية<input id="gp" type="password" required autocomplete="current-password"></label>' +
      '<button class="primary" type="submit">إيقاف الحماية</button><button type="button" id="gcancel" style="width:100%;margin-top:8px">إلغاء</button><div id="gmsg" class="gmsg"></div></form>');
    $("#gp").focus();
    $("#gcancel").onclick = function () { closeGate(); A.render(); };
    $("#gform").onsubmit = function (e) {
      e.preventDefault(); busy(true);
      var rec = record();
      derive($("#gp").value, unb64(rec.salt), rec.iter).then(function (k) { return open(k, rec.iv, rec.ct); }).then(function (txt) {
        JSON.parse(txt);
        return chain.then(function () {
          localStorage.setItem(PLAIN, JSON.stringify(db));
          localStorage.removeItem(KEY3); sess = null; clearTimeout(idleT);
          document.body.classList.remove("prot"); closeGate(); A.toast("تم إيقاف الحماية"); A.render();
        });
      }).catch(function () { busy(false); setMsg("كلمة المرور غير صحيحة"); });
    };
  }
})();
