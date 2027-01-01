"use strict";
var App = window.App = {};
(function () {
  var KEY = "exam-control-v2", OLD = "exam-control-v1";
  var AR = "٠١٢٣٤٥٦٧٨٩";

  App.$ = function (s, r) { return (r || document).querySelector(s); };
  App.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  App.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  App.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  App.ar2en = function (s) {
    return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }).trim();
  };
  // digits for display (settings: Arabic-Indic digits)
  App.d = function (v) {
    var s = String(v == null ? "" : v);
    return App.db.settings.indic ? s.replace(/\d/g, function (x) { return AR[+x]; }) : s;
  };
  // number input: returns undefined (invalid), null (empty), "غ" (absent) or a number
  App.num = function (v) {
    v = App.ar2en(v).replace(/[٫,]/g, ".");
    if (v === "") return null;
    if (v === "غ" || v === "غائب") return "غ";
    if (!/^\d+(\.\d+)?$/.test(v)) return undefined;
    return parseFloat(v);
  };
  App.r1 = function (n) { return Math.round(n * 100) / 100; };

  // مواد تُرصد وتظهر بدرجاتها وتقديرها ولا تدخل في المجموع الكلي ولا في النسبة
  // [الاسم، التقييمات، التحريري، تدخل في المجموع (0/1)، شرط للنجاح (0/1)، النهاية الصغرى]
  App.OUTSIDE = [
    ["التربية الدينية", 40, 60, 0, 0, 70],
    ["تكنولوجيا المعلومات (ICT)", 34, 66, 0, 0, 50],
    ["التربية البدنية", 40, 60, 0, 0, 50],
    ["التربية الفنية", 40, 60, 0, 0, 50],
    ["التوكاتسو", 40, 60, 0, 0, 50],
    ["المجالات", 40, 60, 0, 0, 50],
    ["الموسيقى", 40, 60, 0, 0, 50]
  ];
  App.ACADEMIC = [["اللغة العربية", 40, 60, 1, 1, 50], ["اللغة الإنجليزية", 40, 60, 1, 1, 50], ["الرياضيات", 40, 60, 1, 1, 50], ["العلوم", 40, 60, 1, 1, 50], ["الدراسات الاجتماعية", 40, 60, 1, 1, 50]];
  App.STAGES = {
    kg: { name: "رياض الأطفال", grades: ["المستوى الأول KG1", "المستوى الثاني KG2"],
      subs: [["اللغة العربية", 40, 60], ["اللغة الإنجليزية", 40, 60], ["الرياضيات", 40, 60], ["الأنشطة والمهارات", 40, 60]] },
    primary: { name: "المرحلة الابتدائية",
      grades: ["الصف الأول الابتدائي", "الصف الثاني الابتدائي", "الصف الثالث الابتدائي", "الصف الرابع الابتدائي", "الصف الخامس الابتدائي", "الصف السادس الابتدائي"],
      subs: App.ACADEMIC.concat(App.OUTSIDE) },
    prep: { name: "المرحلة الإعدادية",
      grades: ["الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي"],
      subs: App.ACADEMIC.concat(App.OUTSIDE) },
    secondary: { name: "المرحلة الثانوية",
      grades: ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
      subs: [["اللغة العربية", 40, 60, 1, 1, 50], ["اللغة الإنجليزية", 40, 60, 1, 1, 50], ["اللغة الأجنبية الثانية", 40, 60, 1, 1, 50], ["الرياضيات", 40, 60, 1, 1, 50], ["العلوم", 40, 60, 1, 1, 50], ["الدراسات الاجتماعية", 40, 60, 1, 1, 50]].concat(App.OUTSIDE) }
  };
  // مواد كل صف في المرحلة الابتدائية - زي ما حددها مسئول الكنترول (الخطة الأسبوعية 2026/2027)
  // أول وتاني وتالت: ست مواد. رابع وخامس وسادس: عشر مواد.
  App.PRIMARY_PLAN = {
    low: ["اللغة العربية", "الرياضيات", "اللغة الإنجليزية", "التربية الدينية", "التربية البدنية", "التوكاتسو"],
    high: ["اللغة العربية", "الرياضيات", "اللغة الإنجليزية", "العلوم", "الدراسات الاجتماعية", "تكنولوجيا المعلومات (ICT)", "المجالات", "التربية الفنية", "الموسيقى", "التربية الدينية", "التربية البدنية"]
  };
  // كل مادة من 100: النهاية الصغرى 50 إلا الدين 70
  App.minFor = function (name) { return /دين/.test(String(name || "")) ? 70 : 50; };
  // مادة خارج المجموع: تُرصد وتظهر بدرجاتها ولا تُضاف إلى المجموع ولا إلى النسبة
  App.outOfTotal = function (name) { return /دين|بدني|فني|موسيق|توكاتسو|مجالات|تكنولوجيا المعلومات|مهارات مهنية/.test(String(name || "")); };
  function planFor(d, g) {
    if (!g || (d.settings || {}).stage !== "primary") return null;
    var i = (d.grades || []).map(function (x) { return x.id; }).indexOf(g.id);
    if (i < 0) return null;
    return i < 3 ? App.PRIMARY_PLAN.low : App.PRIMARY_PLAN.high;
  }
  App.planFor = function (g) { return planFor(App.db, g); };
  // يظبط مواد كل صف على خطته: يضيف الناقص، يرجّع المخفي اللي في الخطة، ويخفي اللي مش في الخطة (درجاته تفضل محفوظة)
  App.applyPlan = function (d) {
    var n = 0;
    (d.grades || []).forEach(function (g) {
      var plan = planFor(d, g); if (!plan) return;
      var subs = (d.subjects || []).filter(function (x) { return x.gradeId === g.id; });
      var want = {};
      plan.forEach(function (name) {
        want[name] = 1;
        var x = subs.filter(function (y) { return y.name === name; })[0];
        if (!x) {
          d.subjects.push({ id: App.uid(), gradeId: g.id, name: name, a: 40, w: 60, min: App.minFor(name), inTotal: !App.outOfTotal(name), mustPass: !App.outOfTotal(name) });
          n++;
        } else {
          x.min = App.minFor(name);
          if (x.hidden) { delete x.hidden; n++; }
        }
      });
      subs.forEach(function (x) { if (!want[x.name] && !x.hidden) { x.hidden = true; n++; } });
    });
    return n;
  };
  App.EDU_TYPES = ["مدارس رسمية", "مدارس رسمية لغات", "مدارس رسمية متميزة لغات", "مدارس خاصة", "مدارس دولية", "تعليم فني", "مدارس تجريبية"];
  App.STATUSES = ["مستجد", "منقول", "معيد", "منقطع"];
  App.SCALE = [{ min: 85, label: "ممتاز", act: "أنشطة إثرائية" }, { min: 75, label: "جيد جدًا", act: "رعاية وتحفيز" }, { min: 65, label: "جيد", act: "رفع كفاءة" }, { min: 50, label: "مقبول", act: "رفع مستوى" }, { min: 0, label: "ضعيف", act: "أنشطة علاجية" }];
  App.TERMS = { t1: "الفصل الدراسي الأول", t2: "الفصل الدراسي الثاني", yr: "المجموع السنوي", r2: "الدور الثاني" };
  App.normScale = function (d) {
    var n = 0;
    ((d.settings && d.settings.scale) || []).forEach(function (b) {
      if (typeof b.act !== "string") {
        var def = App.SCALE.filter(function (x) { return x.min === b.min; })[0];
        b.act = def ? def.act : ""; n++;
      }
    });
    return n;
  };

  // قواعد القرار مطبقة؟ القرار يخص الحلقة الابتدائية، وغياب الإعداد في ملف قديم يُحسم من المرحلة (لا يُعتبر مفعّلًا)
  App.resolveDecree = function (d) {
    var s = d.settings || (d.settings = {});
    if (s.decree === true || s.decree === false) return s.decree;
    s.decree = s.stage === "primary";
    return s.decree;
  };
  App.decreeOn = function () {
    var s = App.db.settings;
    if (s.decree === true) return true;
    if (s.decree === false) return false;
    return s.stage === "primary";
  };
  function blank() {
    return {
      v: 2,
      settings: { directorate: "", admin: "", school: "", eduType: App.EDU_TYPES[0], stage: "", dataOfficer: "", controlHead: "", committeeHead: "", principal: "", year: "2026 / 2027", footer: "", logo: "", indic: false, passPct: 50, maxFails: 2, days1: 0, days2: 0, attMin: 70, scale: JSON.parse(JSON.stringify(App.SCALE)), seatDigits: 5 },
      grades: [], subjects: [], students: [], committees: [], marks: { t1: {}, t2: {}, r2: {} },
      ui: { grade: "", term: "t1", mode: "w", lastBackup: 0, dirty: 0 }
    };
  }
  App.blank = blank;

  function load() {
    var raw = null, d = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    if (raw && raw.v === 2) d = raw;
    else {
      d = blank();
      try {
        var old = JSON.parse(localStorage.getItem(OLD));
        if (old && Array.isArray(old.students) && old.students.length) {
          d.students = old.students;
          d.migrated = true;
        }
      } catch (e) { }
    }
    var b = blank();
    Object.keys(b).forEach(function (k) { if (d[k] == null) d[k] = b[k]; });
    Object.keys(b.settings).forEach(function (k) { if (d.settings[k] == null) d.settings[k] = b.settings[k]; });
    Object.keys(b.ui).forEach(function (k) { if (d.ui[k] == null) d.ui[k] = b.ui[k]; });
    ["t1", "t2", "r2"].forEach(function (t) { if (!d.marks[t]) d.marks[t] = {}; });
    App.normScale(d);
    (d.students || []).forEach(function (s) {
      if (!s.status) s.status = "مستجد";
      // عمود «الدمغ» بقى «الدمج»: القيمة القديمة تتنقل زي ما هي
      if (s.damgh != null) { if (s.merge == null || s.merge === "") s.merge = s.damgh; delete s.damgh; }
    });
    // اللجان بقت مربوطة بالصف: بنحدد صف كل لجنة من طلابها (ولو الرقم مستخدم في أكتر من صف، نسخة لكل صف)
    if (!d.settings.comsFix) {
      var byNo = {};
      (d.students || []).forEach(function (s) {
        if (!s.committee || !s.gradeId) return;
        (byNo[s.committee] = byNo[s.committee] || {})[s.gradeId] = 1;
      });
      var coms = [];
      (d.committees || []).forEach(function (c) {
        if (c.gradeId) { coms.push(c); return; }
        var gs = Object.keys(byNo[c.no] || {});
        if (!gs.length) { c.gradeId = d.ui.grade || (d.grades[0] ? d.grades[0].id : ""); coms.push(c); return; }
        gs.forEach(function (gid, i) {
          if (i === 0) { c.gradeId = gid; coms.push(c); }
          else coms.push({ id: App.uid(), gradeId: gid, no: c.no, cnt: c.cnt, place: c.place });
        });
      });
      d.committees = coms;
      d.settings.comsFix = 1;
    }
    var nn = App.normalizeMax(d); if (nn) d._norm = nn;
    App.resolveDecree(d);
    App.normSubjects(d);
    return d;
  }
  // every subject's maximum is 100: rescale subjects, minimums and recorded marks built on another maximum
  App.MAXSUB = 100;
  App.normalizeMax = function (d) {
    var n = 0;
    (d.subjects || []).forEach(function (s) {
      var a = +s.a || 0, w = +s.w || 0, tot = a + w;
      if (tot === App.MAXSUB) return;
      var k = tot > 0 ? App.MAXSUB / tot : 0;
      s.a = tot > 0 ? Math.round(a * k) : 40;
      s.w = App.MAXSUB - s.a;
      if (s.min != null && s.min !== "" && !isNaN(s.min)) s.min = Math.min(App.MAXSUB, Math.round(+s.min * k));
      if (k) ["t1", "t2", "r2"].forEach(function (tm) {
        var m = d.marks && d.marks[tm]; if (!m) return;
        Object.keys(m).forEach(function (sid) {
          var cell = m[sid] && m[sid][s.id]; if (!cell) return;
          ["a", "w"].forEach(function (f) { if (cell[f] != null && cell[f] !== "غ" && !isNaN(cell[f])) cell[f] = Math.round(+cell[f] * k); });
        });
      });
      n++;
    });
    return n;
  };
  // المواد خارج المجموع: تُرصد وتظهر ولا تدخل المجموع. الدين نهايته الصغرى 70
  App.normSubjects = function (d) {
    var firstRun = (d.settings.subsFix || 0) < 3, planRun = (d.settings.planFix || 0) < 2;  // 2: بعد إضافة التربية البدنية للصفوف 4-6
    var added = 0, kg = d.settings.stage === "kg";
    var hasMin = function (x) { return x.min != null && x.min !== "" && !isNaN(x.min); };
    var nk = function (n) { return String(n || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim(); };
    (d.grades || []).forEach(function (g) {
      var subs = (d.subjects || []).filter(function (x) { return x.gradeId === g.id; });
      if (!subs.length || kg) return;
      subs.forEach(function (x) {
        if (/حاسب|تكنولوجيا المعلومات/.test(x.name)) x.name = "تكنولوجيا المعلومات (ICT)";
        // النهاية الصغرى ثابتة: 50 لكل مادة والدين 70 — أي قيمة قديمة تتصلح
        x.min = App.minFor(x.name);
        if (App.outOfTotal(x.name)) { x.inTotal = false; x.mustPass = false; }
      });
      // المرحلة الابتدائية بتاخد مواد خطتها بس، مش قايمة موحدة لكل الصفوف
      if (firstRun && !planFor(d, g)) App.OUTSIDE.forEach(function (o) {
        var k = nk(o[0]);
        if (subs.some(function (x) { return nk(x.name) === k; })) return;
        d.subjects.push({ id: App.uid(), gradeId: g.id, name: o[0], a: o[1], w: o[2], min: o[5] == null ? null : o[5], inTotal: false, mustPass: false });
        added++;
      });
    });
    if (firstRun) d.settings.subsFix = 3;
    if (planRun) { added += App.applyPlan(d); d.settings.planFix = 2; }
    return added;
  };
  // ---- class statistics (his layout: مقيّدون / حاضرون / غائبون / ناجحون / له برنامج علاجي / النسبة)
  // غائب = «غ» في كل الخانات المرصودة، ولو مادة واحدة بدرجة حقيقية فهو حاضر
  // غايب = الغياب مغطّي الرصد كله: كل مادة ليها رصد وكل الرصد «غ».
  // أي خانة فاضية في الرصد معناها الرصد ناقص (غير مكتمل) مش غياب
  // مادة تُحسب غياب بس لو كل مكوناتها «غ». أي درجة رقمية في مكون = حاضر في المادة،
  // وأي خانة فاضية = غير مكتمل (مش غايب).
  App.absSubT = function (st, term, sub) {   // المادة غياب في ترم واحد
    var m = App.getMark(term, st.id, sub.id), parts = [];
    if (sub.a > 0) parts.push(m.a);
    if (sub.w > 0) parts.push(m.w);
    if (!parts.length) return false;
    for (var k = 0; k < parts.length; k++) {
      if (parts[k] == null || parts[k] === "") return false;   // خانة فاضية = غير مكتمل
      if (parts[k] !== "غ") return false;                       // درجة رقمية = حاضر في المادة
    }
    return true;
  };
  App.absSub = function (st, term, sub) {    // المادة غياب في كل الترمات المطلوبة
    var terms = term === "yr" ? ["t1", "t2"] : [term];
    for (var t = 0; t < terms.length; t++) if (!App.absSubT(st, terms[t], sub)) return false;
    return true;
  };
  App.absAny = function (st, term, subs) {   // غايب في مادة أو أكتر (في أي ترم من الترمات المعروضة)
    subs = subs || App.subjectsOf(st.gradeId);
    var terms = term === "yr" ? ["t1", "t2"] : [term];
    for (var i = 0; i < subs.length; i++) {
      for (var t = 0; t < terms.length; t++) if (App.absSubT(st, terms[t], subs[i])) return true;
    }
    return false;
  };
  App.absAll = function (st, term, subs) {
    subs = subs || App.subjectsOf(st.gradeId);
    if (!subs.length) return false;
    for (var i = 0; i < subs.length; i++) if (!App.absSub(st, term, subs[i])) return false;
    return true;
  };
  // له برنامج علاجي: شايل مادة أو أكتر، أو نسبة حضوره أقل من الحد الأدنى، أو غايب في مادة أو أكتر.
  // نفس الدالة بتستخدم في عمود الإحصاء وفي سطر العدّ تحته.
  App.remedial = function (st, term, subs) {
    var c = App.calc(st, term), at = c.att || App.att(st);
    if (c.fails && c.fails.length) return true;
    if (at && at.fail) return true;
    return App.absAny(st, term, subs);
  };
  App.stat = function (gid, term, cls) {
    var subs = App.subjectsOf(gid), list = App.studentsOf(gid).filter(function (s) { return !cls || s.cls === cls; });
    var mk = function () { return { b: 0, g: 0 }; };
    var o = { enr: mk(), pre: mk(), abs: mk(), pass: mk(), rem: mk() };
    list.forEach(function (st) {
      var male = st.gender !== "أنثى", c = App.calc(st, term), ab = App.absAll(st, term, subs);
      var inc = function (k) { if (male) o[k].b++; else o[k].g++; };
      inc("enr");
      if (ab) inc("abs"); else inc("pre");
      if (!ab && c.result === "ناجح") inc("pass");
      if (App.remedial(st, term, subs)) inc("rem");
    });
    return o;
  };
  App.f2 = function (x) { if (x == null || !isFinite(x)) return "—"; return App.d((Math.round(x * 100) / 100).toFixed(2)); };
  App.statHtml = function (g, term, cls) {
    var o = App.stat(g.id, term, cls);
    var grp = [["مقيّدون", "enr"], ["حاضرون", "pre"], ["غائبون", "abs"], ["ناجحون", "pass"], ["له برنامج علاجي", "rem"]];
    function pct(k) {
      var p = k === "b" ? o.pre.b : k === "g" ? o.pre.g : o.pre.b + o.pre.g;
      var s = k === "b" ? o.pass.b : k === "g" ? o.pass.g : o.pass.b + o.pass.g;
      return p ? App.f2(s / p * 100) : "—";
    }
    var h = '<table class="stab"><thead><tr>';
    grp.forEach(function (x) { h += '<th class="g" colspan="3">' + x[0] + "</th>"; });
    h += '<th class="g pch" colspan="3" rowspan="2">النسبة %</th></tr><tr>';
    grp.forEach(function () { h += '<th class="s">بنون</th><th class="s">بنات</th><th class="s">جملة</th>'; });
    h += "</tr></thead><tbody><tr>";
    grp.forEach(function (x) { var v = o[x[1]]; h += "<td>" + App.d(v.b) + "</td><td>" + App.d(v.g) + '</td><td class="tot">' + App.d(v.b + v.g) + "</td>"; });
    h += "<td>" + pct("b") + "</td><td>" + pct("g") + '</td><td class="tot">' + pct("t") + "</td></tr></tbody></table>";
    return h;
  };
  App.db = load();
  App.migratedFix = function () {
    var db = App.db;
    if (db.migrated) {
      delete db.migrated;
      if (db.grades.length) db.students.forEach(function (s) { if (!s.gradeId) s.gradeId = db.grades[0].id; });
    }
  };

  App.save = function (silent) {
    if (!silent) App.db.ui.dirty = (App.db.ui.dirty || 0) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(App.db)); return true; }
    catch (e) { App.toast("تعذر الحفظ: مساحة التخزين ممتلئة. خذ نسخة احتياطية الآن."); return false; }
  };
  App.toast = function (m) {
    var t = App.$("#toast"); t.textContent = m; t.hidden = false;
    clearTimeout(App.toast.h); App.toast.h = setTimeout(function () { t.hidden = true; }, 2800);
  };

  // ---- shared list toolbar: بحث، تصفية، ترتيب النوع، ترتيب أبجدي، الأرقام الإنجليزية
  // الوضع الافتراضي في كل الكشوفات: البنون أولًا ثم البنات، وداخل كل مجموعة أبجديًا
  App.lst = function (key, natDefault) {
    var ui = App.db.ui;
    if (!ui.lists) ui.lists = {};
    var s = ui.lists[key];
    if (!s) s = ui.lists[key] = { q: "", t: 1, a: 1, f: {}, nat: natDefault ? 1 : 0 };
    if (s.t == null) s.t = 1;
    if (s.a == null) s.a = 1;
    if (!s.f) s.f = {};
    if (s.q == null) s.q = "";
    return s;
  };
  App.lstReset = function (key, natDefault) { var s = App.lst(key); s.q = ""; s.t = 1; s.a = 1; s.f = {}; s.nat = natDefault ? 1 : 0; return s; };
  App.lstBar = function (key, opt) {
    opt = opt || {};
    var s = App.lst(key), E = App.esc, en = !App.db.settings.indic;
    var arr = function (v) { return v > 0 ? "↓" : "↑"; };
    var h = '<div class="lbar">';
    h += '<div class="lsearch"><input type="search" data-lq="' + key + '" value="' + E(s.q) + '" placeholder="بحث باسم الطالب..."><span class="lqico">⌕</span></div>';
    h += '<button class="lbtn lfilter" data-lpanel="' + key + '"><span>تصفية</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18l-7 8.5V20l-4-2v-5.5z"/></svg></button>';
    if (!opt.noSort) h += '<div class="lsort"><button class="lh pink" data-lsrt="' + key + '" data-lk="t"><b>١</b><span>النوع</span><i>' + arr(s.t) + '</i></button>' +
      '<button class="lh blue" data-lsrt="' + key + '" data-lk="a"><b>٢</b><span>الأبجدية</span><i>' + arr(s.a) + '</i></button></div>';
    h += '<button class="lnum' + (en ? " on" : "") + '" data-lnum="1">الأرقام باللغة الإنجليزية</button>';
    h += '</div>';
    h += '<div class="lpanel" id="lp-' + key + '" hidden><div class="lp-in">';
    h += '<button class="lpbtn def" data-lreset="' + key + '">الوضع الافتراضي</button>';
    h += '<button class="lpbtn green" data-lsrt="' + key + '" data-lk="a"><b>٢</b><span>الأبجدية</span><i>' + arr(s.a) + '</i></button>';
    h += '<button class="lpbtn pink" data-lsrt="' + key + '" data-lk="t"><b>١</b><span>النوع</span><i>' + arr(s.t) + '</i></button>';
    (opt.filters || []).forEach(function (f) {
      h += '<label class="lpbtn' + (s.f[f.k] ? " on" : "") + '"><span>' + E(f.label) + '</span><select data-lf="' + key + ':' + f.k + '">' +
        App.opt([{ v: "", l: "الكل" }].concat(f.opts), s.f[f.k] || "") + '</select></label>';
    });
    h += '</div></div>';
    return h;
  };
  App.lstApply = function (key, list, opt) {
    opt = opt || {};
    var s = App.lst(key), q = App.ar2en(s.q || "").toLowerCase().trim(), nameOf = opt.name || function (x) { return x.name || ""; };
    var out = (list || []).filter(function (x) {
      if (q && String(nameOf(x)).toLowerCase().indexOf(q) < 0) return false;
      for (var k in s.f) {
        var v = s.f[k]; if (!v) continue;
        var got = opt.get ? opt.get(x, k) : x[k];
        if (String(got == null ? "" : got) !== String(v)) return false;
      }
      return true;
    });
    if (opt.natural && s.nat) return out;
    out.sort(function (a, b) {
      if (opt.type) {
        var ta = opt.type(a), tb = opt.type(b);
        if (ta !== tb) return (ta > tb ? 1 : -1) * (s.t > 0 ? 1 : -1);
      }
      var na = App.nameKey(nameOf(a)), nb = App.nameKey(nameOf(b));
      return na.localeCompare(nb, "ar") * (s.a > 0 ? 1 : -1);
    });
    return out;
  };
  // ترتيب الطلاب الافتراضي في كل كشف: البنون أولًا ثم البنات، وأبجديًا داخل كل مجموعة
  App.stuType = function (s) { return App.genderOf(s) === "ذكر" ? 0 : 1; };

  // ---- lookups
  App.grade = function (id) { return App.db.grades.filter(function (g) { return g.id === id; })[0]; };
  App.curGrade = function () {
    var db = App.db, g = App.grade(db.ui.grade);
    if (!g && db.grades.length) { g = db.grades[0]; db.ui.grade = g.id; }
    return g || null;
  };
  // مواد الصف الفعّالة فقط: المادة المخفية (مش في خطة الصف) درجاتها محفوظة لكن مش داخلة في أي حساب
  App.subjectsOf = function (gid) { return App.db.subjects.filter(function (s) { return s.gradeId === gid && !s.hidden; }); };
  App.studentsOf = function (gid) {
    return App.db.students.filter(function (s) { return s.gradeId === gid; }).sort(App.cmpStudent);
  };
  App.nameKey = function (n) {
    return String(n || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  };
  // boys first (from the national ID, else the gender field), then girls; alphabetical inside each group
  App.genderOf = function (s) { var i = App.nidInfo(s.nid); return i ? i.gender : (s.gender === "أنثى" ? "أنثى" : "ذكر"); };
  App.cmpStudent = function (a, b) {
    var ga = App.genderOf(a) === "ذكر" ? 0 : 1, gb = App.genderOf(b) === "ذكر" ? 0 : 1;
    if (ga !== gb) return ga - gb;
    return App.nameKey(a.name).localeCompare(App.nameKey(b.name), "ar") || String(a.code || "").localeCompare(String(b.code || ""), "en", { numeric: true });
  };
  App.student = function (id) { return App.db.students.filter(function (s) { return s.id === id; })[0]; };

  App.seedStage = function (stage, keepStudents) {
    var db = App.db, st = App.STAGES[stage];
    if (!st) return;
    db.settings.stage = stage;
    db.settings.decree = stage === "primary";
    var oldGrades = db.grades.slice();
    db.grades = st.grades.map(function (n, i) { return { id: "g" + (i + 1), name: n }; });
    db.subjects = [];
    db.grades.forEach(function (g, i) { App.addDefaultSubjects(g.id, stage, i); });
    if (!keepStudents) { db.students = []; db.marks = { t1: {}, t2: {}, r2: {} }; db.committees = []; }
    else db.students.forEach(function (s) { if (!App.grade(s.gradeId)) s.gradeId = db.grades[0].id; });
    db.ui.grade = db.grades[0].id;
  };
  App.minSet = function (s) { return s.min != null && s.min !== "" && !isNaN(s.min); };
  App.minOf = function (s) { return (s.min != null && !isNaN(s.min)) ? +s.min : Math.ceil((s.a + s.w) * (App.db.settings.passPct || 50) / 100); };
  // attendance: study days of both terms minus recorded absence days
  function num0(v) { return v == null || v === "" || isNaN(v) ? 0 : +v; }
  App.att = function (st) {
    var s = App.db.settings, days = num0(s.days1) + num0(s.days2), min = s.attMin == null ? 70 : +s.attMin;
    var rec = (st.abs1 != null && st.abs1 !== "") || (st.abs2 != null && st.abs2 !== "");
    var abs = num0(st.abs1) + num0(st.abs2);
    var pct = days > 0 ? App.r1(Math.max(0, days - abs) / days * 100) : null;
    return { days: days, abs: abs, recorded: rec, pct: pct, min: min, fail: pct != null && pct + 1e-9 < min };
  };

  App.addDefaultSubjects = function (gid, stage, idx) {
    var stg = stage || App.db.settings.stage, st = App.STAGES[stg]; if (!st) return;
    // المرحلة الابتدائية: كل صف بمواد خطته هو
    if (stg === "primary") {
      var i = idx == null ? App.db.grades.map(function (g) { return g.id; }).indexOf(gid) : idx;
      var plan = i < 3 ? App.PRIMARY_PLAN.low : App.PRIMARY_PLAN.high;
      plan.forEach(function (name) {
        App.db.subjects.push({ id: App.uid(), gradeId: gid, name: name, a: 40, w: 60, min: App.minFor(name), inTotal: !App.outOfTotal(name), mustPass: !App.outOfTotal(name) });
      });
      return;
    }
    st.subs.forEach(function (x) {
      App.db.subjects.push({ id: App.uid(), gradeId: gid, name: x[0], a: x[1], w: x[2], min: x[5] == null ? null : x[5], inTotal: x[3] === 0 ? false : true, mustPass: x[4] === 0 ? false : true });
    });
  };

  // ---- marks and results
  function mk(term, sid, subId) {
    var t = App.db.marks[term]; return (t && t[sid] && t[sid][subId]) || {};
  }
  App.getMark = mk;
  App.setMark = function (term, sid, subId, field, val) {
    var t = App.db.marks[term]; if (!t[sid]) t[sid] = {}; if (!t[sid][subId]) t[sid][subId] = {};
    if (val == null) delete t[sid][subId][field]; else t[sid][subId][field] = val;
  };
  function sv(x) { return x === "غ" ? 0 : x; }
  function gradeBand(pct) {
    var sc = App.db.settings.scale.slice().sort(function (a, b) { return b.min - a.min; });
    for (var i = 0; i < sc.length; i++) if (pct + 1e-9 >= sc[i].min) return sc[i];
    return sc.length ? sc[sc.length - 1] : null;
  }
  function gradeLabel(pct) { var b = gradeBand(pct); return b ? b.label : ""; }
  App.gradeLabel = gradeLabel;
  // the action recommended for a grade band (أنشطة إثرائية ... أنشطة علاجية)
  App.gradeAct = function (pct) { var b = gradeBand(pct); return b && b.act ? b.act : ""; };

  App.T2MIN = 30; // قرار 151/2026 م 6/3: 30% على الأقل من درجة امتحان نهاية الفصل الثاني
  // الشرط يُقاس على درجة التحريري في الفصل الثاني مقابل نهايته العظمى (60 افتراضيًا → 18)، لا على مجموع الفصل
  function examPass(per, s) {
    if (!(s.w > 0)) return true;
    var ex = per.t2 ? per.t2.w : null;
    return ex != null && ex + 1e-9 >= s.w * App.T2MIN / 100;
  }
  App.decreeCovered = function () { return App.db.settings.stage === "primary"; };
  function subTotals(st, s, terms) {
    var per = {}, miss = 0, abs = false;
    terms.forEach(function (tm) {
      var m = mk(tm, st.id, s.id), ta = null, tw = null, mm = 0;
      // درجة كلية مسجلة على المادة (زي كشوف ملف التقييم اللي فيها رقم واحد لكل مادة)
      var hasT = m.t != null && m.t !== "";
      if (hasT && m.t === "غ") abs = true;
      if (s.a > 0) { if (m.a == null) { if (!hasT) mm++; } else { ta = sv(m.a); if (m.a === "غ") abs = true; } }
      if (s.w > 0) { if (m.w == null) { if (!hasT) mm++; } else { tw = sv(m.w); if (m.w === "غ") abs = true; } }
      miss += mm;
      var tt = (ta == null && tw == null) ? ((hasT && m.t !== "غ") ? sv(m.t) : null) : (ta || 0) + (tw || 0);
      per[tm] = { a: ta, w: tw, t: tt };
    });
    return { per: per, miss: miss, abs: abs };
  }
  // حالة المادة على مدار العام: متوسط الفصلين + شرط 30% من امتحان الفصل الثاني. null إذا كانت الدرجات ناقصة
  App.yearPass = function (st, s) {
    var g = subTotals(st, s, ["t1", "t2"]);
    if (g.miss) return null;
    var x1 = g.per.t1.t || 0, x2 = g.per.t2.t || 0;
    var t = App.r1((x1 + x2) / 2);
    var okExam = App.decreeOn() ? examPass(g.per, s) : true;
    return (t + 1e-9 >= App.minOf(s)) && okExam;
  };
  App.calc = function (st, term) {
    var db = App.db, subs = App.subjectsOf(st.gradeId), decree = App.decreeOn();
    if (term === "r2") return calcR2(st, subs);
    var terms = term === "yr" ? ["t1", "t2"] : [term];
    var rows = [], total = 0, max = 0, missing = 0, fails = [];
    subs.forEach(function (s) {
      var g = subTotals(st, s, terms), smax = s.a + s.w, t = null, pass = null, status = "", t2 = null;
      if (!g.miss) {
        if (term === "yr") {
          var x1 = g.per.t1.t || 0, x2 = g.per.t2.t || 0;
          t = App.r1((x1 + x2) / 2); t2 = x2;
          var okTotal = t + 1e-9 >= App.minOf(s);
          var okExam = decree ? examPass(g.per, s) : true;
          pass = okTotal && okExam;
        } else {
          t = g.per[term].t;
          pass = t == null ? null : t + 1e-9 >= App.minOf(s);
        }
        status = (!(s.inTotal || App.minSet(s)) || pass == null) ? "" : (pass ? "ناجح" : (term === "yr" && decree ? "دون المستوى - له دور ثانٍ" : "دون المستوى"));
      } else if (s.inTotal || App.minSet(s)) missing++;  // مادة مطلوبة (في المجموع أو لها نهاية صغرى زي الدين): درجة ناقصة = النتيجة مش نهائية
      var a = term === "yr" ? null : g.per[term].a, w = term === "yr" ? null : g.per[term].w;
      rows.push({ sub: s, a: a, w: w, t: t, t2: t2, max: smax, pass: pass, status: status, abs: g.abs });
      if (s.inTotal) { total += t || 0; max += smax; }
      if ((s.inTotal || App.minSet(s)) && pass === false) fails.push(s);
    });
    var pct = max ? total / max * 100 : 0, res, gate = db.settings.passPct || 50;
    if (missing) res = "غير مكتمل";
    else if (term === "yr") res = fails.length ? (decree ? "دور ثان" : "راسب") : "ناجح";
    else if (term === "t2") {
      // نهاية العام: القرار يعتمد على حالة المادة في الفصلين معًا (قرار 151/2026)
      var yf = [], yfKnown = true;
      subs.forEach(function (s) {
        if (!(s.inTotal || App.minSet(s))) return;
        var v = App.yearPass(st, s);
        if (v === null) yfKnown = false; else if (!v) yf.push(s);
      });
      if (yfKnown) res = yf.length ? (decree ? "دور ثان" : "راسب") : "ناجح";
      else res = fails.length ? (decree ? "دور ثان" : "راسب") : (pct + 1e-9 < gate ? "برنامج علاجي" : "ناجح");
    } else res = pct + 1e-9 < gate ? "برنامج علاجي" : "ناجح";
    // الغايب في كل المواد: نتيجته في الدور الأول «غايب»، وفي الدور الثاني «دور ثان»
    if (term === "t1" && App.absAll(st, term, subs)) res = "غايب";
    var at = App.att(st), attBlock = false;
    if (at.fail && (res === "ناجح" || res === "دور ثان")) { res = "راسب بسبب نسبة الحضور"; attBlock = true; }
    return { rows: rows, total: App.r1(total), max: max, pct: App.r1(pct), grade: missing ? "" : gradeLabel(pct), fails: fails, missing: missing, result: res, complete: !missing, att: at, attFail: attBlock };
  };
  function calcR2(st, subs) {
    var yr = App.calc(st, "yr");
    // الطالب الممنوع من النقل بسبب الحضور بيفضل في كشف الدور الثاني، والسبب بيظهر جنبه
    if (yr.result !== "دور ثان" && !yr.attFail) return { rows: [], total: 0, max: 0, pct: 0, grade: "", fails: [], missing: 0, result: "—", complete: true, na: true, att: App.att(st), attFail: false };
    var rows = [], missing = 0, fails = [];
    yr.fails.forEach(function (s) {
      var m = mk("r2", st.id, s.id), smax = s.a + s.w, t = null;
      if (m.w != null || m.a != null) t = sv(m.a || 0) + sv(m.w || 0); else missing++;
      var pass = t == null ? null : t + 1e-9 >= App.minOf(s);
      rows.push({ sub: s, a: m.a == null ? null : m.a, w: m.w == null ? null : m.w, t: t, max: smax, pass: pass, status: pass === null ? "" : (pass ? "ناجح" : "راسب") });
      if (pass === false) fails.push(s);
    });
    var at2 = App.att(st), res2 = missing ? "غير مكتمل" : (fails.length ? "راسب" : "ناجح"), ab2 = false;
    if (at2.fail && res2 === "ناجح") { res2 = "راسب بسبب نسبة الحضور"; ab2 = true; }
    return { rows: rows, total: 0, max: 0, pct: 0, grade: "", fails: fails, missing: missing, result: res2, complete: !missing, att: at2, attFail: ab2 || !!yr.attFail };
  }
  App.ranks = function (gid, term) {
    var list = App.studentsOf(gid).map(function (s) { return { s: s, c: App.calc(s, term) }; })
      .filter(function (x) { return x.c.complete && !x.c.na; });
    list.sort(function (a, b) { return b.c.total - a.c.total; });
    var map = {}, r = 0, prev = null;
    list.forEach(function (x, i) { if (prev === null || x.c.total !== prev) { r = i + 1; prev = x.c.total; } map[x.s.id] = r; });
    return map;
  };

  // ---- national ID helpers
  // رسالة واحدة للرقم القومي غير الصالح: الطول، رقم القرن، أو تاريخ مش موجود في التقويم
  App.NID_MSG = "الرقم القومي لازم يكون 14 رقم وتاريخ ميلاد صحيح";
  // رقم القرن (أول رقم) لازم 2 أو 3، والتاريخ لازم يكون تاريخ حقيقي (مش 31 فبراير) ومش في المستقبل
  App.nidInfo = function (nid) {
    if (!/^\d{14}$/.test(nid || "")) return null;
    var c = nid[0], yy = nid.slice(1, 3), mm = nid.slice(3, 5), dd = nid.slice(5, 7);
    if (c !== "2" && c !== "3") return null;
    var year = (c === "2" ? 1900 : 2000) + parseInt(yy, 10);
    var m = +mm, d = +dd;
    if (m < 1 || m > 12 || d < 1) return null;
    var dim = [31, (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    if (d > dim) return null;
    var dt = new Date(year, m - 1, d);
    if (dt.getFullYear() !== year || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    if (dt.getTime() > Date.now()) return null;
    return { birth: year + "-" + mm + "-" + dd, gender: parseInt(nid[12], 10) % 2 ? "ذكر" : "أنثى" };
  };

  // ---- generic modal form
  App.openForm = function (title, fields, vals, onSave, validate) {
    var dlg = App.$("#dlg"), h = '<form id="gform"><h2>' + App.esc(title) + '</h2><div class="grid">';
    fields.forEach(function (f) {
      var v = vals[f.k] == null ? "" : vals[f.k];
      h += '<label class="' + (f.full ? "full " : "") + (f.type === "check" ? "chk" : "") + '">';
      if (f.type === "check") h += '<input type="checkbox" name="' + f.k + '"' + (v ? " checked" : "") + '> ' + App.esc(f.label);
      else if (f.type === "select") {
        h += App.esc(f.label) + '<select name="' + f.k + '">' + f.opts.map(function (o) {
          var ov = typeof o === "object" ? o.v : o, ol = typeof o === "object" ? o.l : o;
          return '<option value="' + App.esc(ov) + '"' + (String(ov) === String(v) ? " selected" : "") + '>' + App.esc(ol) + '</option>';
        }).join("") + '</select>';
      } else if (f.type === "textarea") h += App.esc(f.label) + '<textarea name="' + f.k + '" rows="3">' + App.esc(v) + '</textarea>';
      else h += App.esc(f.label) + '<input name="' + f.k + '" type="' + (f.type || "text") + '" value="' + App.esc(v) + '"' + (f.req ? " required" : "") + (f.ph ? ' placeholder="' + App.esc(f.ph) + '"' : "") + (f.max ? ' maxlength="' + f.max + '"' : "") + (f.inputmode ? ' inputmode="' + f.inputmode + '"' : "") + '>';
      h += "</label>";
    });
    h += '</div><p id="gerr" class="err" hidden></p><div class="actions"><button class="primary" type="submit">حفظ</button><button type="button" id="gcancel">إلغاء</button></div></form>';
    dlg.innerHTML = h;
    var form = App.$("#gform", dlg);
    App.$("#gcancel", dlg).onclick = function () { dlg.close(); };
    form.onsubmit = function (e) {
      e.preventDefault();
      var o = {};
      fields.forEach(function (f) {
        var el = form.elements[f.k];
        o[f.k] = f.type === "check" ? el.checked : (f.type === "number" || f.digits ? App.ar2en(el.value) : el.value.trim());
      });
      var err = validate ? validate(o) : "";
      if (err) { var p = App.$("#gerr", dlg); p.textContent = err; p.hidden = false; return; }
      onSave(o); dlg.close();
    };
    dlg.showModal();
    var first = form.querySelector("input,select,textarea"); if (first) first.focus();
  };
  App.modal = function (html) {
    var dlg = App.$("#dlg"); dlg.innerHTML = '<div class="mbody">' + html + '<div class="actions"><button type="button" id="mclose">إغلاق</button></div></div>';
    App.$("#mclose", dlg).onclick = function () { dlg.close(); };
    dlg.showModal(); return dlg;
  };
  App.confirm = function (msg) { return window.confirm(msg); };

  // ---- undo/redo for marks
  var undoS = [], redoS = [];
  App.snap = function () { undoS.push(JSON.stringify(App.db.marks)); if (undoS.length > 60) undoS.shift(); redoS = []; };
  App.undo = function () { if (!undoS.length) return false; redoS.push(JSON.stringify(App.db.marks)); App.db.marks = JSON.parse(undoS.pop()); App.save(); return true; };
  App.redo = function () { if (!redoS.length) return false; undoS.push(JSON.stringify(App.db.marks)); App.db.marks = JSON.parse(redoS.pop()); App.save(); return true; };
  App.canUndo = function () { return undoS.length > 0; };
  App.canRedo = function () { return redoS.length > 0; };

  // ---- data checks
  App.checks = function () {
    var db = App.db, out = [], seats = {}, secrets = {}, nids = {}, codes = {};
    function add(cat, st, msg) { out.push({ cat: cat, id: st ? st.id : "", name: st ? st.name : "", msg: msg }); }
    db.students.forEach(function (s) {
      if (s.seat) (seats[s.seat] = seats[s.seat] || []).push(s);
      if (s.secret) (secrets[s.secret] = secrets[s.secret] || []).push(s);
      if (s.nid) (nids[s.nid] = nids[s.nid] || []).push(s);
      if (s.code) (codes[s.code] = codes[s.code] || []).push(s);
    });
    [[seats, "تكرار", "رقم الجلوس مكرر "], [secrets, "تكرار", "الرقم السري مكرر "], [nids, "تكرار", "الرقم القومي مكرر "], [codes, "تكرار", "كود الطالب مكرر "]].forEach(function (p) {
      Object.keys(p[0]).forEach(function (k) { if (p[0][k].length > 1) p[0][k].forEach(function (s) { add(p[1], s, p[2] + "(" + k + ")"); }); });
    });
    db.students.forEach(function (s) {
      if (!s.name) add("ناقص", s, "الاسم فارغ");
      else if (s.name.split(/\s+/).length < 3) add("ناقص", s, "الاسم أقل من ثلاثة مقاطع");
      if (!s.nid) add("ناقص", s, "الرقم القومي ناقص");
      else if (!App.nidInfo(s.nid)) add("خطأ", s, "الرقم القومي غير صحيح");
      else { var inf = App.nidInfo(s.nid); if (inf.gender !== s.gender) add("خطأ", s, "النوع لا يطابق الرقم القومي"); }
      if (!s.code) add("ناقص", s, "كود الطالب ناقص");
      if (!s.cls) add("ناقص", s, "الفصل غير محدد");
      if (!s.seat) add("ناقص", s, "رقم الجلوس غير محدد");
      if (!s.secret) add("ناقص", s, "الرقم السري غير محدد");
      if (!s.committee) add("ناقص", s, "رقم اللجنة غير محدد");
      var at = App.att(s);
      if (at.days > 0 && !at.recorded) add("حضور", s, "أيام الغياب غير مسجلة");
      else if (at.fail) add("حضور", s, "نسبة الحضور " + at.pct + "% أقل من الحد الأدنى " + at.min + "% (غياب " + at.abs + " يوم من " + at.days + ") - لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026)");
    });
    if ((+db.settings.days1 || 0) + (+db.settings.days2 || 0) <= 0) out.push({ cat: "ناقص", id: "", name: "أيام الدراسة", msg: "أيام الدراسة للفصلين غير مضبوطة، وشرط الحضور لا يُحسب حتى تضبطها من الإعدادات" });
    db.grades.forEach(function (g) {
      var subs = App.subjectsOf(g.id);
      subs.forEach(function (s) { if (s.inTotal && !App.minSet(s)) out.push({ cat: "ناقص", id: "", name: g.name + " - " + s.name, msg: "النهاية الصغرى للمادة غير مضبوطة (يُحسب النجاح مؤقتًا بنسبة " + (App.db.settings.passPct || 50) + "% افتراضيًا وليس قاعدة رسمية)" }); });
      var outSubs = subs.filter(function (s) { return !s.inTotal; });
      if (!outSubs.length) out.push({ cat: "ناقص", id: "", name: g.name, msg: "لا توجد مواد خارج المجموع (الدين، تكنولوجيا المعلومات، التربية البدنية، الفنية، التوكاتسو، المجالات، الموسيقى)" });
      if (!subs.length) out.push({ cat: "خطأ", id: "", name: g.name, msg: "لا توجد مواد دراسية لهذا الصف" });
      App.studentsOf(g.id).forEach(function (s) {
        ["t1", "t2"].forEach(function (tm) {
          var c = App.calc(s, tm);
          if (c.missing && c.missing < subs.length * 2 && Object.keys(db.marks[tm][s.id] || {}).length) add("درجات", s, "درجات ناقصة في " + App.TERMS[tm] + " (" + c.missing + " خانة)");
        });
      });
    });
    return out;
  };
})();
